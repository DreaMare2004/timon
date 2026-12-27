import { randomUUID } from 'node:crypto';
import { bus, type BusEvent } from '../bus.js';
import { daemonMessage } from '../daemon-message.js';
import { dbApi, type MissionRow } from '../db.js';
import { INTEGRATIONS_DB_PATH } from '../paths.js';
import { settingInt } from '../settings.js';
import { findChannelMission, serializeReceipt } from '../channel-receipts.js';
import { readPluginSecret } from '../secrets/plugins.js';
import { redactDeep } from '../secrets/redact.js';
import { describeCardCarriage } from '../ui-documents/model.js';
import { cardFits, oversizedCardNote } from './integration-cards.js';
import { visibleLabel } from '../third-party-text.js';
import type { UserEventOrigin } from '../user-origin.js';
import { assertSpawnAllowed, assertSpawnApproved } from './policy.js';
import { assertIntegrationPermission, integrationRegistries, integrationRequestIdentity } from './integration-host.js';
import { inboundPrompt, type DeliveredFile } from './integration-inbound.js';
import type { PromptCard } from './integration-prompts.js';
import { IntegrationStore, type IntegrationReceipt } from './integration-store.js';
import { IntegrationService, startIntegrationWorker, type InboundTurn, type IntegrationHost } from './integration-service.js';
import type { PluginMessagingConnection } from './integration-types.js';

const CARD_EVERY_MS = 3_600_000;
const lastGaveUpCard = new Map<string, number>();
const lastRequestCard = new Map<string, number>();

/** A provider outage fails a whole backlog within minutes, a busy group asks a hundred times: one card per connection and per hour says it just as well. */
function cardDue(last: Map<string, number>, connectionId: string): boolean {
  const now = Date.now();
  if (now - (last.get(connectionId) ?? 0) < CARD_EVERY_MS) return false;
  last.set(connectionId, now);
  return true;
}
/** A connection the plugin owns itself names no account: the card goes to the administrators. */
const cardOwner = (connection: PluginMessagingConnection): string | null =>
  connection.identity.ownerUserId.startsWith('plugin:') ? null : connection.identity.ownerUserId;
const sourceOf = (connection: PluginMessagingConnection): string => `plugin:${connection.pluginId}`;

/** Never another connection's mission, nor another account's, whatever a stored id says. */
function ownMission(connection: PluginMessagingConnection, missionId: string): MissionRow | undefined {
  const mission = dbApi.getMission(missionId, { id: connection.identity.ownerUserId, isSuperadmin: false, permissions: [] });
  if (!mission || mission.owner_user_id !== connection.identity.ownerUserId || mission.source_channel !== sourceOf(connection)) return;
  return connectionOfMission(mission) === connection.id ? mission : undefined;
}
function connectionOfMission(mission: MissionRow | undefined | null): string | undefined {
  if (!mission?.source_channel?.startsWith('plugin:') || !mission.source_meta) return;
  try {
    const id = (JSON.parse(mission.source_meta) as { integration_connection_id?: unknown } | null)?.integration_connection_id;
    return typeof id === 'string' ? id : undefined;
  } catch { return; }
}
/** The `user` event a receipt's turn was recorded as: proof that it was sent, and where its answer starts. */
function turnStart(missionId: string, receiptId: string): number | undefined {
  const [row] = dbApi.scanMissionEvents(missionId, {
    columns: 'id', where: "type='user' AND json_valid(payload) AND json_extract(payload,'$.origin.receipt_id')=?", params: [receiptId], order: 'DESC', limit: 1,
  }) as { id: number }[];
  return row?.id;
}

const HOUR_MS = 3_600_000;
export const MAX_CONVERSATION_TURNS_PER_HOUR = 60;
const turnTimes = new Map<string, number[]>();
/**
 * The ceiling of a plugin's turns in the conversations of one account, that of
 * an account link. The five launches an hour of a plugin would end a chat at
 * its sixth message; none at all would let a plugin drive an agent through a
 * listener of its own. Past it the message waits, and its receipt says why.
 */
function spendTurn(connection: PluginMessagingConnection, now = Date.now()): void {
  const key = JSON.stringify([connection.pluginId, connection.identity.ownerUserId]);
  const recent = (turnTimes.get(key) ?? []).filter((at) => now - at < HOUR_MS);
  if (recent.length >= MAX_CONVERSATION_TURNS_PER_HOUR) throw new Error(`Over ${MAX_CONVERSATION_TURNS_PER_HOUR} conversation turns in an hour: the message waits`);
  recent.push(now);
  turnTimes.set(key, recent);
}

type PreparedTurn = { prompt: string; shown: string; origin: UserEventOrigin; discard(): void };

/** Writes the files where the mission may read them, and builds what the agent reads and what the thread shows. */
async function prepareTurn(connection: PluginMessagingConnection, receipt: IntegrationReceipt, missionId: string, turn: InboundTurn, backend: string): Promise<PreparedTurn> {
  const { persistChatAttachments, discardChatAttachments } = await import('../chat-attachments.js');
  const { backendCapabilities } = await import('../backends/capabilities.js');
  const { message, attachments } = turn;
  const takesFiles = backendCapabilities(backend).attachments;
  // A name of the host's own: the received one could be a path, a device name or a lure.
  const saved = !takesFiles || !attachments.length ? [] : persistChatAttachments(missionId, attachments.map((file, index) => {
    const extension = /\.([A-Za-z0-9]{1,8})$/.exec(file.name)?.[1];
    return { name: `file-${index + 1}${extension ? `.${extension.toLowerCase()}` : ''}`, mime: file.mime, data: file.data.toString('base64') };
  }));
  const files: DeliveredFile[] = saved.map((file, index) => ({ path: file.path, name: attachments[index]!.name, mime: file.mime, size: file.size }));
  const prompt = inboundPrompt({
    message, transport: connection.transport, fromOwner: turn.fromOwner, files, filesRefused: takesFiles ? 0 : attachments.length,
    cardsGuide: integrationRegistries.transports.get(connection.transport)?.definition.cards?.guide,
  });
  return {
    prompt,
    shown: [message.text, ...attachments.map((file) => `[${file.name}]`)].filter((line) => line.trim()).join('\n'),
    origin: { kind: 'channel', from: message.sender?.name ?? visibleLabel(message.sender?.id ?? connection.transport, 120), receipt_id: receipt.id },
    discard: () => discardChatAttachments(saved),
  };
}
async function backendOf(agent: string, override?: string | null): Promise<string> {
  const { loadConfig } = await import('../agent-config.js');
  const { defaultBackendName } = await import('../backends/index.js');
  return override ?? loadConfig(agent).backend ?? defaultBackendName();
}

export function daemonIntegrationHost(): IntegrationHost {
  const serialized = (connection: PluginMessagingConnection, receipt: IntegrationReceipt, work: () => Promise<void>) =>
    serializeReceipt(JSON.stringify(['integration', connection.identity.ownerUserId, receipt.id]), work);
  return {
    assert: assertIntegrationPermission,
    secret: readPluginSecret,
    async spawn(connection, receipt, signal, turn) {
      let missionId: string | undefined;
      await serialized(connection, receipt, async () => {
        signal.throwIfAborted();
        missionId = findChannelMission({ channel: sourceOf(connection), id: receipt.id }, connection.identity.ownerUserId);
        if (missionId) return;
        const { spawnAgent } = await import('../agent.js');
        signal.throwIfAborted();
        assertSpawnAllowed(connection.pluginId);
        const source = { channel: sourceOf(connection), meta: { channel_receipt_id: receipt.id, integration_connection_id: connection.id } };
        const base = { ownerUserId: connection.identity.ownerUserId, explicitResume: null };
        const { message, attachments } = turn;
        // A message with none of what contract 40 adds is the transport's own prompt.
        if (!message.sender && message.conversationKey === undefined && !attachments.length) {
          missionId = await spawnAgent(connection.agent, message.text, source, {
            ...base, origin: { kind: 'channel', from: connection.transport, receipt_id: receipt.id },
          });
          return;
        }
        const id = randomUUID();
        const prepared = await prepareTurn(connection, receipt, id, turn, await backendOf(connection.agent));
        try {
          signal.throwIfAborted();
          missionId = await spawnAgent(connection.agent, prepared.prompt, source, { ...base, missionId: id, logMessage: prepared.shown, origin: prepared.origin });
        } catch (error) { prepared.discard(); throw error; }
      });
      return missionId!;
    },
    async send(connection, receipt, missionId, signal, turn) {
      let outcome: 'sent' | 'busy' | 'gone' = 'gone';
      await serialized(connection, receipt, async () => {
        signal.throwIfAborted();
        const mission = ownMission(connection, missionId);
        if (!mission) return;
        if (turnStart(missionId, receipt.id) !== undefined) { outcome = 'sent'; return; }
        const { missionTurnActive } = await import('../agent.js');
        const { sendMissionTurn } = await import('../plugins-bundled/missions/routes.js');
        // Written into a running turn, the message would get no answer of its own.
        if (missionTurnActive(missionId)) { outcome = 'busy'; return; }
        // The next message of a conversation opens no mission: it takes the approval, not a launch of the quota.
        assertSpawnApproved(connection.pluginId, 'ctx.transports');
        spendTurn(connection);
        const prepared = await prepareTurn(connection, receipt, missionId, turn,await backendOf(mission.agent_name, mission.backend_override));
        let delivered = false;
        try {
          signal.throwIfAborted();
          const { status, body } = await sendMissionTurn(mission, { input: prepared.prompt }, prepared.origin,
            { text: prepared.shown, presentation: { version: 1, parts: [{ kind: 'text', text: prepared.shown }] } },
            { id: connection.identity.ownerUserId, isSuperadmin: false, permissions: [] });
          if (status < 300) { delivered = true; outcome = 'sent'; }
          else if (body.code === 'turn_in_progress') outcome = 'busy';
          // Its session or its folder is gone for good: the conversation goes on in a new mission.
          else if (status !== 404 && body.code !== 'cwd_unusable') throw new Error(typeof body.error === 'string' ? body.error : `The turn was refused (${status})`);
        } finally { if (!delivered) prepared.discard(); }
      });
      return outcome;
    },
    async mission(id, ownerUserId, receiptId) {
      const mission = dbApi.getMission(id, { id: ownerUserId, isSuperadmin: false, permissions: [] });
      if (!mission) return;
      const { listPending } = await import('../permissions.js');
      const start = turnStart(id, receiptId);
      const rows = dbApi.scanMissionEvents(id, {
        columns: 'id, type, payload',
        where: "id>? AND (type IN ('assistant','result','ui_document') OR (type='media' AND json_valid(payload) AND json_extract(payload,'$.agentTurn')=?))",
        params: [start ?? 0, start ?? -1], order: 'ASC',
      }) as { type: string; payload: string }[];
      return {
        status: mission.status, waiting: listPending(id).length > 0,
        events: rows.map((event) => ({ type: event.type, payload: JSON.parse(event.payload) as unknown })),
      };
    },
    card(missionId, documentId) {
      const row = dbApi.getUiDocument(documentId);
      if (!row || row.mission_id !== missionId || row.origin_kind !== 'agent') return;
      return { html: row.html, expectsReply: row.expects_reply === 1, height: row.height };
    },
    interrupt(missionId) {
      void import('../agent.js').then(({ interruptAgent }) => { interruptAgent(missionId); })
        .catch(() => { console.error('[integrations] could not stop a turn'); });
    },
    answerQuestion(connection, cardId, answers) {
      const { viewer } = integrationRequestIdentity(connection.pluginId, connection.identity.ownerUserId);
      return cards?.answer(connection.pluginId, viewer, cardId, answers) ?? false;
    },
    decidePermission(connection, cardId, allow) { return cards?.decide(connection, cardId, allow) ?? false; },
    accessRequested(connection, sender) {
      if (!cardDue(lastRequestCard, connection.id)) return;
      const name = visibleLabel(sender.name ?? sender.id, 80);
      void import('../notifications.js').then(({ createNotification }) => {
        createNotification({
          type: 'action_required',
          title: `${name} asks to talk to ${connection.agent}`,
          body: `The request came through ${connection.transport}. Allow or refuse it in the settings of the plugin.`,
          message: daemonMessage('integration_access_requested', { name, agent: connection.agent, transport: connection.transport }),
          ownerUserId: cardOwner(connection),
        });
      }).catch(() => { console.error('[integrations] could not report an access request'); });
    },
    gaveUp(connection) {
      if (!cardDue(lastGaveUpCard, connection.id)) return;
      void import('../notifications.js').then(({ createNotification }) => {
        createNotification({
          type: 'alert',
          title: 'A messaging integration stopped retrying a message',
          body: `A message on the ${connection.transport} connection could not be processed. Replay it from Settings › Secrets › Connections.`,
          message: daemonMessage('integration_gave_up', { transport: connection.transport }),
          ownerUserId: cardOwner(connection),
        });
      }).catch(() => { console.error('[integrations] could not report a failed receipt'); });
    },
  };
}

/**
 * The cards of `permissions.ts`, loaded with the runtime: that module imports
 * the agents, which import the plugins, which import this file.
 */
type Cards = {
  of(missionId: string, payload: Record<string, unknown>): PromptCard | null;
  answer(pluginId: string, viewer: ReturnType<typeof integrationRequestIdentity>['viewer'], cardId: string, answers: Record<string, unknown>): boolean;
  decide(connection: PluginMessagingConnection, cardId: string, allow: boolean): boolean;
};
let cards: Cards | undefined;
async function loadCards(): Promise<Cards> {
  const [{ getPending, questionSnapshot, resolvePermission, DENY_REASONS }, { projectQuestion, questionsFor, PluginQuestionError }] =
    await Promise.all([import('../permissions.js'), import('./questions-facade.js')]);
  return {
    of(missionId, payload) {
      const pending = typeof payload.id === 'string' ? getPending(payload.id) : undefined;
      if (!pending || pending.mission_id !== missionId) return null;
      const base = { id: pending.id, missionId, expiresAt: pending.timeout_ms > 0 ? pending.created_at + pending.timeout_ms : null };
      if (pending.tool_name === 'ask_user') {
        const snapshot = questionSnapshot(pending);
        if (snapshot?.kind !== 'question') return null;
        return {
          ...base, kind: 'question',
          questions: projectQuestion(snapshot).questions.map((question) => ({
            question: question.question, multiple: question.multiSelect,
            options: question.options.map(({ label, description }) => ({ label, description })),
          })),
        };
      }
      // Cards that show more than a chat can, or that only a signed-in person may allow.
      if (payload.person_only === true || pending.script_previews?.length || pending.cross_project?.length
        || (pending.choices && !pending.choices.includes('allow'))) return null;
      return { ...base, kind: 'permission', toolName: pending.tool_name, input: pending.input };
    },
    answer(pluginId, viewer, cardId, answers) {
      try { questionsFor({ pluginId, viewer }).resolve(cardId, { answers } as Parameters<ReturnType<typeof questionsFor>['resolve']>[1]); return true; }
      catch (error) { if (error instanceof PluginQuestionError) return false; throw error; }
    },
    decide(connection, cardId, allow) {
      const pending = getPending(cardId);
      if (!pending || !ownMission(connection, pending.mission_id)) return false;
      // Never as a signed-in person: a card that wants one refuses this answer.
      return resolvePermission(cardId, allow ? { behavior: 'allow' } : { behavior: 'deny', message: DENY_REASONS.userDenied }, 'plugin',
        { kind: 'plugin', id: connection.pluginId });
    },
  };
}

/** Follows the missions that connections opened: an answer is read when it is there, a question carried when it is asked. */
function followMissions(service: IntegrationService): () => void {
  const onEvent = (event: BusEvent): void => {
    try {
      if (event.kind === 'turn_complete' || event.kind === 'mission_complete') { service.store.wake(event.missionId); return; }
      if (event.kind !== 'event' || !event.type.startsWith('permission_')) return;
      const payload = event.payload && typeof event.payload === 'object' ? event.payload as Record<string, unknown> : {};
      if (event.type === 'permission_request') {
        if (!connectionOfMission(dbApi.getMission(event.missionId))) return;
        const card = cards?.of(event.missionId, payload);
        if (card) service.offerCard(card);
      } else if (typeof payload.id === 'string') service.closeCard(payload.id);
    } catch { console.error('[integrations] could not follow a mission'); }
  };
  bus.on('event', onEvent);
  return () => { bus.off('event', onEvent); };
}

/**
 * A card shown while a message of a connection is being answered, and over what
 * its service takes: the agent hears it while it can still shorten the card.
 */
export function cardCarriageNote(store: IntegrationStore, mission: MissionRow, html: string): string | undefined {
  const connectionId = connectionOfMission(mission);
  if (!connectionId) return;
  const [latest] = dbApi.scanMissionEvents(mission.id, { columns: 'payload', where: "type='user'", order: 'DESC', limit: 1 }) as { payload: string }[];
  // Somebody typing in Timon opened this turn: nothing of it goes to the service.
  if (!latest || (JSON.parse(latest.payload) as { origin?: { kind?: unknown } }).origin?.kind !== 'channel') return;
  const connection = store.getConnection(connectionId);
  if (!connection?.enabled) return;
  const limits = integrationRegistries.transports.get(connection.transport)?.definition.cards;
  return limits && !cardFits(String(redactDeep(html)), limits) ? oversizedCardNote(limits) : undefined;
}

const RECEIPT_PRUNE_EVERY_MS = 3_600_000;

/** Applies `TIMON_INTEGRATION_RECEIPT_RETENTION_DAYS` once, now. 0 keeps every receipt. */
export function pruneIntegrationReceipts(store: IntegrationStore, now = Date.now()): number {
  const days = settingInt('TIMON_INTEGRATION_RECEIPT_RETENTION_DAYS');
  if (!(days > 0)) return 0;
  const cutoff = now - days * 86_400_000;
  store.pruneCards(cutoff);
  const delivered = store.pruneDelivered(cutoff);
  const failed = store.pruneFailed(cutoff);
  if (delivered) console.log(`[integrations] ${delivered} delivered receipt(s) older than ${days} days removed`);
  if (failed) console.log(`[integrations] ${failed} failed receipt(s) not replayed within ${days} days removed`);
  return delivered + failed;
}

function startReceiptRetention(store: IntegrationStore): () => void {
  const run = (): void => {
    try { pruneIntegrationReceipts(store); }
    catch (error) { console.error(`[integrations] receipt cleanup failed: ${(error as Error).message}`); }
  };
  run();
  const timer = setInterval(run, RECEIPT_PRUNE_EVERY_MS);
  timer.unref?.();
  return () => clearInterval(timer);
}

let current: IntegrationService | undefined;
export function integrationService(): IntegrationService {
  if (!current) throw new Error('Integration runtime unavailable');
  return current;
}
export function startIntegrationRuntime(): { service: IntegrationService; stop: () => Promise<void> } {
  if (current) throw new Error('Integration runtime already started');
  const store = new IntegrationStore(INTEGRATIONS_DB_PATH);
  const service = new IntegrationService(store, daemonIntegrationHost());
  current = service;
  void loadCards().then((loaded) => { cards = loaded; }, () => { console.error('[integrations] questions stay in Timon: their module did not load'); });
  const unfollow = followMissions(service);
  const forgetCarriage = describeCardCarriage((mission, html) => cardCarriageNote(store, mission, html));
  const stopWorker = startIntegrationWorker(service);
  const stopPrune = startReceiptRetention(store);
  return { service, stop: async () => {
    if (current !== service) return;
    current = undefined;
    stopPrune();
    unfollow();
    forgetCarriage();
    await stopWorker();
    store.close();
  } };
}
