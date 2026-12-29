import { randomUUID } from 'node:crypto';
import { hostname } from 'node:os';
import type { Request, Response, Router } from 'express';
import type { AgentScope, ComputerActor, ComputerCommand, PreparedAction } from '../../../orchestrator/src/system-api/computer.js';
import { computerActionDecision } from './action-rules.js';
import { registerComputerHostRoutes } from './hosts-routes.js';
import { timon } from './timon.js';

// A person's session may read the state, list the open windows (to fill the allowed applications) and use the stop switch; nothing else.
const personCommands = new Set<ComputerCommand>(['status', 'list_windows', 'a11y_probe_app', 'stop', 'resume', 'request_permissions', 'reset_permission', 'repair_permissions', 'cua_install', 'cua_update', 'cua_grant', 'cursor_settings', 'restart_app']);
// The user's switch: an agent never stops or resumes itself.
// Setting up the machine (system prompts, restart) is the person's too.
const humanOnly = new Set<ComputerCommand>(['stop', 'resume', 'request_permissions', 'reset_permission', 'repair_permissions', 'cua_install', 'cua_update', 'cua_grant', 'cursor_settings', 'restart_app', 'a11y_probe_app']);

// The caller builds the error with a literal code: the catalogue test reads the codes from the call sites.
function refuse(error: ReturnType<typeof timon.kit.apiError>, status: number): never {
  throw new timon.computer.NativeComputerError(error, status);
}

/** Who the desktop sees behind a command: the daemon's reading of the authentication, never the caller's. */
function actorOf(req: Request, command: ComputerCommand): { actor: ComputerActor; scope?: AgentScope; agent?: string; machine?: string } {
  if (timon.identity.isPersonAuth(req.auth)) {
    if (!personCommands.has(command)) refuse(timon.kit.apiError('computer_mission_token_required', 'A mission-bound token is required to control the computer.'), 403);
    return { actor: 'human' };
  }
  if (req.auth?.kind !== 'api-token' || !req.auth.missionId) {
    refuse(timon.kit.apiError('computer_mission_token_required', 'A mission-bound token is required to control the computer.'), 403);
  }
  if (humanOnly.has(command)) refuse(timon.kit.apiError('computer_command_user_only', 'Stopping, resuming and setting up computer control is reserved for the user.'), 403);
  const mission = timon.computer.mission(timon.identity.viewerFromRequest(req), req.auth.missionId);
  const access = mission ? timon.computer.accessOf(mission) : null;
  if (!access) refuse(timon.kit.apiError('computer_use_disabled', 'Computer use is turned off for this agent.'), 403);
  const { scope, machine } = access;
  // Read here, from the agent's own config, and handed to the desktop with every command: the desktop refuses what is not listed.
  // The mode travels the same way: the desktop enforces it, the caller cannot choose it.
  // The agent's name only labels the pointer the desktop draws over the screen: it grants nothing.
  return { actor: 'agent', scope, ...(mission ? { agent: mission.agent_name } : {}), ...(machine ? { machine } : {}) };
}

/** The agent and mission behind an agent's command, for the journal; null for a person or an unbound token. */
function journalContext(req: Request): { agent: string; missionId: string } | null {
  if (req.auth?.kind !== 'api-token' || !req.auth.missionId) return null;
  const mission = timon.computer.mission(timon.identity.viewerFromRequest(req), req.auth.missionId);
  return mission ? { agent: mission.agent_name, missionId: req.auth.missionId } : null;
}

/** What the card in the thread learns of an answer: the application it acted on, and the capture it carried. */
type Outcome = { app: string | null; thumb: string | null };

/** The tool call a command belongs to, as the computer MCP numbered it (`<instance>.<sequence>`); null for a caller that sends none or a malformed one. */
const CALL_KEY = /^[a-z0-9]{4,16}\.\d{1,9}$/;
function callKeyOf(req: Request): string | null {
  const value = req.headers['x-timon-computer-call'];
  return typeof value === 'string' && CALL_KEY.test(value) ? value : null;
}

function record(ctx: { agent: string; missionId: string } | null, command: ComputerCommand, body: unknown, started: number, result: string, machine?: string, outcome?: Outcome, callKey: string | null = null): void {
  if (!ctx) return;
  // A failing journal never blocks the command it describes.
  try {
    const args = timon.computer.journalArgs(command, body, machine);
    // The application is a name the desktop reported, never text the agent typed.
    if (outcome?.app && command !== 'type') args.app = outcome.app;
    timon.computer.recordJournal({ agent: ctx.agent, mission_id: ctx.missionId, command, args, result, duration_ms: Date.now() - started, thumb: outcome?.thumb ?? null, call_key: callKey });
  } catch { /* nothing to do: the journal is best effort */ }
}

/**
 * Puts the command in the host's queue and waits for its answer. The host's own refusals (codes and
 * statuses) come back as they are; the typed text is scrubbed from their message, which ends in logs.
 */
async function callHost(
  machine: string, name: string, command: string, args: Record<string, unknown>,
  ctx: { agent: string; missionId: string },
  scope: AgentScope,
): Promise<unknown> {
  const host = timon.computer.getHost(machine);
  if (!host?.online) {
    refuse(timon.kit.apiError('computer_host_offline', `The computer ${name} is not connected: open Timon on it and turn on sharing with this machine.`, { machine: name }), 503);
  }
  try {
    return await timon.computer.dispatchToHost(machine, { agent: ctx.agent, missionId: ctx.missionId, command, args, allowedApps: scope.allowedApps, mode: scope.mode, ...(scope.allApps ? { allApps: true as const, excludedApps: scope.excludedApps ?? [] } : {}) });
  } catch (error) {
    if (!(error instanceof timon.computer.NativeComputerError)) throw error;
    let message = error.body.error;
    // The host says (hello) that its person has the request: tell the agent to wait, not to look for a setting.
    if (error.body.code === 'computer_remote_not_allowed' && timon.computer.getHost(machine)?.pendingAgents.includes(ctx.agent)) {
      message = `This computer is waiting for its user to allow the agent ${ctx.agent} on ${name}: the request is on their screen. Ask them to allow it in Timon on ${name}, then try again.`;
    }
    const entered = timon.computer.isGuardedComputerCommand(command) ? timon.computer.parseGuardedComputerCommand(command, args)?.args : args;
    const fields = entered as Record<string, unknown> | undefined;
    for (const value of [fields?.text, fields?.value]) {
      if (typeof value === 'string' && value) message = message.split(value).join('[redacted]');
    }
    throw new timon.computer.NativeComputerError({ ...error.body, error: message }, error.status);
  }
}

/**
 * What a local agent reads when this machine has no Timon screen. It names the two settings that make a computer
 * controllable (sharing, set on the OTHER computer, and the agent's target machine) and sends the agent to the user:
 * it never suggests installing anything elsewhere, because the screen to drive is the one Timon Desktop already runs on.
 */
export function noScreenMessage(reason: string, here: string, hosts: readonly string[]): string {
  const known = hosts.length > 0
    ? `Computers that already share with this machine: ${hosts.join(', ')}.`
    : 'No other computer shares with this machine yet.';
  return `${reason} This agent runs on ${here}, which has no Timon screen. ${known} Two settings are needed to control another computer: `
    + `on that computer, turn on sharing with ${here} in the Machines settings; then set it as this agent's target machine in the agent's settings. `
    + 'Ask the user to do both, or use computer_use_propose to raise the request in the conversation. Do not try to install a daemon on another computer.';
}

/** Read through the caller's viewer, as `watchedMission` is: a token whose account no longer reads the mission raises no card. */
function assertCanConfirm(req: Pick<Request, 'auth'>, ctx: NonNullable<ReturnType<typeof journalContext>>): void {
  if (!watchedMission(req, ctx.missionId)) {
    refuse(timon.kit.apiError('computer_action_confirmation_required', 'This action requires confirmation from a person watching the conversation.'), 403);
  }
}

const cardText = (text: string): string => text.replace(/[\p{Cc}\p{Cf}]/gu, ' ').trim().slice(0, 256);

async function confirmAction(req: Pick<Request, 'auth'>, res: Response, ctx: NonNullable<ReturnType<typeof journalContext>>,
  command: ComputerCommand, args: Record<string, unknown>, target: PreparedAction, machine: string): Promise<void> {
  assertCanConfirm(req, ctx);
  if (res.destroyed) refuse(timon.kit.apiError('computer_action_confirmation_required', 'This action requires confirmation from a person watching the conversation.'), 403);
  const waiting = new AbortController();
  const disconnected = () => waiting.abort();
  res.once('close', disconnected);
  const timeoutMs = 30_000;
  const signal = AbortSignal.any([waiting.signal, AbortSignal.timeout(timeoutMs)]);
  try {
    const decision = await timon.computer.requestPermission({
      mission_id: ctx.missionId, agent: ctx.agent, tool_name: `computer_${command}`,
      input: {
        machine: cardText(machine), application: cardText(target.application),
        ...(target.windowId ? { window: cardText(target.window ?? ''), windowId: target.windowId } : {}),
        ...timon.computer.reducedArgs(command, args),
      },
      tool_use_id: randomUUID(), signal, retireAtOnce: true,
      personOnly: { expiresAt: Date.now() + timeoutMs },
    });
    if (signal.aborted || res.destroyed || decision.behavior !== 'allow' || !watchedMission(req, ctx.missionId)) {
      refuse(timon.kit.apiError('computer_action_confirmation_required', 'The action was not confirmed in time or was declined.'), 403);
    }
  } finally {
    res.off('close', disconnected);
  }
}

/** How long the person has to approve minimising Timon: the call waits for them, then gives up. */
export const MINIMIZE_CARD_MS = 30_000;

/**
 * Someone is in front of the conversation to answer: a running mission that no machine launched. Read through the
 * caller's viewer, like `actorOf`: a token whose account no longer reads the mission learns nothing and raises no card.
 */
function watchedMission(req: Pick<Request, 'auth'>, missionId: string): boolean {
  const mission = timon.computer.mission(timon.identity.viewerFromRequest(req), missionId);
  return !!mission && mission.status === 'running' && !timon.computer.isAutonomousMission(mission);
}

/**
 * The refusal of a Timon window in front, worded for who can answer: the person watching the conversation, nobody
 * (a Kanban task, a routine, a sub-mission), or the person at a shared computer. `open_app` on Timon itself keeps
 * its own text: there, nothing is in front to move.
 */
function withTimonPageAdvice(req: Pick<Request, 'auth'>, error: unknown, ctx: { missionId: string } | null, machine?: string): unknown {
  if (!(error instanceof timon.computer.NativeComputerError) || error.body.code !== 'computer_timon_page' || !ctx) return error;
  if (error.body.error.startsWith('Timon itself')) return error;
  const watched = watchedMission(req, ctx.missionId);
  return new timon.computer.NativeComputerError(timon.kit.apiError('computer_timon_page', timon.computer.timonPageMessage({ watched, ...(machine ? { machine } : {}) })), error.status);
}

/**
 * A fresh decision of a signed-in person, for this call only: a card in the conversation that expires with the
 * call (30 s), offers no remembered approval and that no agent, device or daemon token can answer. Never asked in
 * a conversation nobody watches.
 */
async function confirmMinimize(req: Pick<Request, 'auth'>, res: Response, ctx: { agent: string; missionId: string }): Promise<void> {
  if (!watchedMission(req, ctx.missionId)) {
    refuse(timon.kit.apiError('computer_timon_minimize_unattended', 'Nobody is watching this conversation, so Timon is not minimised and nobody can be asked. '
      + 'Work in another window by its windowId without bringing it to the front, or give up this step and report that Timon was in front.'), 403);
  }
  const waiting = new AbortController();
  const disconnected = () => waiting.abort();
  res.once('close', disconnected);
  const signal = AbortSignal.any([waiting.signal, AbortSignal.timeout(MINIMIZE_CARD_MS)]);
  try {
    const decision = await timon.computer.requestPermission({
      mission_id: ctx.missionId, agent: ctx.agent, tool_name: 'computer_minimize_timon', input: {},
      tool_use_id: randomUUID(), signal, retireAtOnce: true, personOnly: { expiresAt: Date.now() + MINIMIZE_CARD_MS },
    });
    if (signal.aborted || decision.behavior !== 'allow' || !watchedMission(req, ctx.missionId)) {
      refuse(timon.kit.apiError('computer_timon_minimize_declined', 'The user did not approve minimising Timon in time, or declined it: Timon stays where it is. '
        + 'Do not ask again in a loop: work in another window by its windowId, or stop this step and say so.'), 403);
    }
  } finally {
    res.off('close', disconnected);
  }
}

/**
 * At the end of the turn that minimised it (or of its conversation), Timon comes back as it was. Stop puts it
 * back on the desktop's side. A failure leaves it to the person, who restores it from the taskbar or the Dock.
 * Returns the conversations that minimised it, to be filled by the route.
 */
function restoreTimonWhenTurnsEnd(call: ComputerCall): Map<string, string> {
  const minimizedBy = new Map<string, string>();
  timon.events.on((ev) => {
    if (ev.kind !== 'turn_complete' && ev.kind !== 'mission_complete') return;
    const agent = minimizedBy.get(ev.missionId);
    if (agent === undefined) return;
    minimizedBy.delete(ev.missionId);
    void call('restore_timon', {}, 'agent', { agent }).catch(() => { /* the person restores it from the taskbar or the Dock */ });
  });
  return minimizedBy;
}

/** A conversation that ends takes its grants with it. */
function forgetGrantsWhenMissionsEnd(): void {
  timon.events.on((ev) => {
    if (ev.kind !== 'mission_complete') return;
    try { timon.computer.forgetConversationGrants(ev.missionId); } catch { /* the next read erases them */ }
  });
}

/** What the agent reads after Timon was minimised, or after nothing could be. */
function minimizedNote(result: unknown): Record<string, unknown> {
  const count = result && typeof result === 'object' && typeof (result as { minimized?: unknown }).minimized === 'number' ? (result as { minimized: number }).minimized : 0;
  return count > 0
    ? { minimized: count, note: 'Timon is minimised: try your action again. It comes back when your turn ends or when the user presses Stop. A window showing Timon stays refused to you.' }
    : { minimized: 0, note: 'Nothing was minimised: Timon may be open in a browser, or already out of the way. If a Timon window is still in front, ask the user to move it themselves.' };
}

type ComputerCall = typeof timon.computer.callNativeComputer;

/** `call` is injected in HTTP tests; production never accepts a caller-selected endpoint. */
export function registerComputerRoutes(app: Router, deps: { call?: ComputerCall } = {}): void {
  const call = deps.call ?? timon.computer.callNativeComputer;
  timon.computer.registerProposalKind();
  forgetGrantsWhenMissionsEnd();
  const minimizedBy = restoreTimonWhenTurnsEnd(call);
  registerComputerHostRoutes(app);
  // Before `/:command`, which would read "proposals" as an unknown command.
  app.post('/api/computer/proposals', (req: Request, res: Response) => {
    if (!timon.identity.requireAuth(req, res)) return;
    res.setHeader('Cache-Control', 'no-store');
    const out = timon.computer.proposeComputerUse(req, req.body);
    res.status(out.status).json(out.body);
  });
  // Read by people only (session or device): an agent's or a mission's token never reads its own journal.
  app.get('/api/computer/journal', (req: Request, res: Response) => {
    if (!timon.identity.requireAuth(req, res)) return;
    res.setHeader('Cache-Control', 'no-store');
    if (!timon.identity.isPersonAuth(req.auth)) {
      res.status(403).json(timon.kit.apiError('computer_journal_people_only', 'The computer-use journal is reserved to people.'));
      return;
    }
    const missionId = typeof req.query.mission === 'string' ? req.query.mission : '';
    if (missionId) {
      // A conversation's own journal, for its card in the thread: only for someone who can see that conversation.
      if (!timon.computer.mission(timon.identity.viewerFromRequest(req), missionId)) {
        res.status(404).json(timon.kit.apiError('computer_journal_not_found', 'No such conversation.'));
        return;
      }
      res.json({ ok: true, entries: timon.computer.journalOfMission(missionId) });
      return;
    }
    const agent = typeof req.query.agent === 'string' ? req.query.agent : '';
    if (!agent || agent.length > 200) {
      res.status(400).json(timon.kit.apiError('computer_args_invalid', 'An agent name is required.'));
      return;
    }
    const limit = Number(req.query.limit ?? 50);
    res.json({ ok: true, entries: timon.computer.journalOfAgent(agent, Number.isFinite(limit) ? limit : 50) });
  });
  // The capture behind a card's thumbnail, for people who can see its conversation.
  app.get('/api/computer/thumb/:mission/:name', (req: Request, res: Response) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (!timon.identity.isPersonAuth(req.auth)) {
      res.status(403).json(timon.kit.apiError('computer_journal_people_only', 'The computer-use journal is reserved to people.'));
      return;
    }
    const missionId = String(req.params.mission);
    const picture = timon.computer.mission(timon.identity.viewerFromRequest(req), missionId) ? timon.computer.readThumbnail(missionId, String(req.params.name)) : null;
    if (!picture) {
      res.status(404).json(timon.kit.apiError('computer_journal_not_found', 'No such capture.'));
      return;
    }
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.type(picture.mimeType).send(picture.bytes);
  });
  app.post('/api/computer/:command', async (req: Request, res: Response) => {
    if (!timon.identity.requireAuth(req, res)) return;
    res.setHeader('Cache-Control', 'no-store');
    const started = Date.now();
    let ctx: ReturnType<typeof journalContext> = null;
    let known: ComputerCommand | null = null;
    let result = 'ok';
    let machineName: string | undefined;
    let outcome: Outcome | undefined;
    // Only an answer the desktop gave is kept: a refusal throws before, so an excluded or refused window leaves no capture.
    // Any capture an answer carries is kept, whichever command returned it.
    const answered = (raw: unknown): unknown => {
      const answer = timon.computer.withoutThumbData(raw);
      if (ctx) outcome = { app: timon.computer.appOfResult(known ?? '', answer), thumb: timon.computer.saveThumbnail(ctx.missionId, raw) };
      // The card finds its capture by this name, in the text beside the picture the agent reads.
      // An action's live thumbnail (no capture beside it) is for the journal only: the agent's answer stays as it was.
      const captured = !!raw && typeof raw === 'object' && typeof (raw as { data?: unknown }).data === 'string';
      return captured && outcome?.thumb && answer && typeof answer === 'object' ? { ...answer, thumb: outcome.thumb } : answer;
    };
    try {
      const command = String(req.params.command);
      if (!timon.computer.isComputerCommand(command)) refuse(timon.kit.apiError('computer_command_unknown', 'Unknown computer command.'), 400);
      known = command;
      ctx = journalContext(req);
      let { actor, scope, agent, machine } = actorOf(req, command);
      // `actor` and every other key a caller adds are refused: the schema is strict, the body is only the arguments.
      const parsed = timon.computer.SCHEMAS[command].safeParse(req.body ?? {});
      if (!parsed.success) refuse(timon.kit.apiError('computer_args_invalid', 'Invalid arguments for this computer command.'), 400);
      const args = parsed.data as Record<string, unknown>;
      if (command === 'minimize_timon') {
        // Only for an agent's mission (`actorOf` refuses anyone else), and on this machine: the person who approves
        // is in front of this Timon, not of a shared computer's.
        if (!ctx) refuse(timon.kit.apiError('computer_mission_token_required', 'A mission-bound token is required to control the computer.'), 403);
        if (machine) {
          const name = timon.computer.machineDisplayName(machine);
          refuse(timon.kit.apiError('computer_timon_minimize_remote', `Timon cannot be minimised on ${name} from here: ask the person at ${name} to move it out of the way, then try again.`, { machine: name }), 409);
        }
        // The action rules apply here too; any decision but deny still ends on the person's own card.
        if (computerActionDecision(command, args, timon.computer.actionRules()) === 'deny') {
          refuse(timon.kit.apiError('computer_action_denied', 'The computer-use rules refused this action.'), 403);
        }
        await confirmMinimize(req, res, ctx);
        // Computer use, or the rules, may have changed while the card was open.
        actorOf(req, command);
        if (computerActionDecision(command, args, timon.computer.actionRules()) === 'deny') {
          refuse(timon.kit.apiError('computer_action_denied', 'The computer-use rules refused this action.'), 403);
        }
        const done = await call('minimize_timon', {}, 'agent', { ...(scope ?? {}), ...(agent ? { agent } : {}) });
        const answer = minimizedNote(done);
        if (answer.minimized !== 0) minimizedBy.set(ctx.missionId, agent ?? ctx.agent);
        res.json({ ok: true, result: answer });
        return;
      }
      if (machine && ctx) machineName = timon.computer.machineDisplayName(machine);
      const dispatch = (verb: string, body: Record<string, unknown>) => machine && ctx
        ? callHost(machine, machineName ?? timon.computer.machineDisplayName(machine), verb, body, ctx, scope ?? { allowedApps: [], mode: 'foreground' })
        : call(verb, body, actor, { ...(scope ? { ...scope, ...(agent ? { agent } : {}) } : {}), ...timon.computer.commandTimeout(command) });
      try {
        const decision = actor === 'agent' ? computerActionDecision(command, args, timon.computer.actionRules()) : 'allow';
        if (decision === 'deny') refuse(timon.kit.apiError('computer_action_denied', 'The computer-use rules refused this action.'), 403);
        if (decision === 'confirm') {
          if (!ctx) refuse(timon.kit.apiError('computer_action_confirmation_required', 'This action requires confirmation from a person watching the conversation.'), 403);
          assertCanConfirm(req, ctx);
          const target = timon.computer.preparedAction.safeParse(await dispatch('prepare_action', { command, args }));
          if (!target.success || (command !== 'open_app' && !target.data.windowId)) {
            refuse(timon.kit.apiError('computer_action_target_changed', 'The host could not identify a target for this action.'), 409);
          }
          await confirmAction(req, res, ctx, command, args, target.data, machineName ?? hostname());
          // Permission to act may have changed while the card was open.
          const current = actorOf(req, command);
          if (current.machine !== machine || computerActionDecision(command, args, timon.computer.actionRules()) === 'deny') {
            refuse(timon.kit.apiError('computer_action_denied', 'The computer-use rules refused this action.'), 403);
          }
          ({ actor, scope, agent, machine } = current);
          res.json({ ok: true, result: answered(await dispatch('confirmed_action', { command, args, approval: target.data.approval })) });
          return;
        }
        if (command === 'wait') {
          await new Promise((resolve) => setTimeout(resolve, args.ms as number));
          res.json({ ok: true, result: { waited: args.ms } });
          return;
        }
        res.json({ ok: true, result: answered(await dispatch(command, args)) });
      } catch (error) {
        // An agent with no desktop to reach is told where it runs, which computers already share, and the two settings that aim it at one.
        if (actor === 'agent' && timon.computer.isDesktopMissing(error)) {
          const known = timon.computer.listHosts({ userId: req.auth?.user?.id ?? null, isSuperadmin: req.auth?.isSuperadmin === true }).map((host) => `${host.name} (${host.online ? 'online' : 'offline'})`);
          throw new timon.computer.NativeComputerError(timon.kit.apiError('computer_unavailable', noScreenMessage(timon.computer.computerErrorBody(error).error, hostname(), known)), 503);
        }
        // An application the person could allow: the card goes in the conversation, the agent is told to wait for it.
        if (!machine && actor === 'agent' && ctx && error instanceof timon.computer.NativeComputerError && error.refusedApp
          && (error.body.code === 'computer_app_not_allowed' || error.body.code === 'computer_background_only' || error.body.code === 'computer_virtual_input_unsupported')) {
          let offer: ReturnType<typeof timon.computer.offerAfterRefusal> = null;
          try { offer = timon.computer.offerAfterRefusal(ctx.missionId, error.refusedApp); } catch { /* the refusal itself still reaches the agent */ }
          if (offer) throw new timon.computer.NativeComputerError({ ...error.body, error: `${error.body.error} ${timon.computer.refusalOfferMessage(offer)}` }, error.status);
        }
        throw error;
      }
    } catch (caught) {
      const error = withTimonPageAdvice(req, caught, ctx, machineName);
      result = timon.computer.computerErrorBody(error).code;
      res.status(error instanceof timon.computer.NativeComputerError ? error.status : 400).json(timon.computer.computerErrorBody(error));
    } finally {
      if (known) record(ctx, known, req.body, started, result, machineName, outcome, callKeyOf(req));
    }
  });
}
