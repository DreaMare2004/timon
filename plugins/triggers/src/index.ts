/**
 * The triggers: a source (schedule, webhook, event of the daemon or of a
 * plugin), a filter, actions (TO DO idea, task for an agent, notification,
 * script, webhook, workflow) and a call journal.
 *
 * Independent of the workflows on purpose: they plug their action into these
 * triggers, never the reverse. Asks for the Kanban because two of its actions
 * write to the board.
 *
 * Routines are stored as schedule triggers, but the `routines` package keeps
 * its own clock and does not depend on this one: a Free licence names what it
 * runs, and one minted before the triggers existed must not switch the
 * routines off with them.
 */
import type { BusEvent } from '../../../orchestrator/src/bus.js';
import type { UnapprovedTrigger } from '../../../orchestrator/src/system-api/triggers.js';
import { registerRoutes } from './routes.js';
import { timon, useTimon, type Timon } from './timon.js';

/** Same cadence as the historical routines tick. */
const SCHEDULE_TICK_MS = 30_000;
const BUS_KINDS = new Set<BusEvent['kind']>(['task_done', 'task_blocked', 'mission_complete', 'agent_message', 'notifications_changed', 'todo_done', 'todo_resolved']);

/**
 * The first tick claims and fires the occurrences missed while the daemon was
 * down, and a script action may call the daemon back: it waits for the HTTP
 * server to listen (#290). Nothing is claimed before, so no occurrence is lost
 * or doubled — it simply fires a few seconds later. `armSchedules` stays
 * immediate: it only computes next dates.
 */
export function startScheduleSource(
  whenReady: (fn: () => void) => () => void = timon.http.whenListening,
  run: () => void = timon.triggers.tickSchedules,
): () => void {
  timon.triggers.armSchedules();
  const tick = () => {
    try { run(); } catch (err) { console.error('[triggers] schedule tick error:', err); }
  };
  let timer: NodeJS.Timeout | undefined;
  const cancelWait = whenReady(() => {
    tick();
    timer = setInterval(tick, SCHEDULE_TICK_MS);
  });
  console.log(`[triggers] schedule source started (interval=${SCHEDULE_TICK_MS}ms, first tick once the API listens)`);
  return () => { cancelWait(); if (timer) clearInterval(timer); };
}

/**
 * The bus listener of the event source. Deferred: a bus event is often
 * published from inside another module's write (a task closing); the trigger
 * runs once that write is done, not in the middle of it.
 */
export function deferredEventListener(dispatch: (ev: BusEvent) => void): (ev: BusEvent) => void {
  return (ev) => {
    if (BUS_KINDS.has(ev.kind)) setImmediate(() => dispatch(ev));
  };
}

/**
 * Secrets written before they were sealed. A vault that cannot open is
 * reported and the boot goes on: those rows still verify, in the clear, until
 * the next boot that can seal them.
 */
function sealLegacySecrets(): void {
  try {
    const sealed = timon.triggers.sealLegacyTriggerSecrets();
    if (sealed > 0) console.log(`[triggers] ${sealed} secret(s) stored in the clear are now sealed`);
  } catch (err) {
    console.warn(`[triggers] could not seal the secrets stored in the clear: ${(err as Error).message}`);
  }
}

/**
 * An agent's trigger made before that rule runs without anyone having switched it
 * on, and outlives the mission and token that made it. Switched
 * off before any source is armed; each owner is told which ones, so an
 * automation they rely on is one click away, never cut in silence.
 */
export function switchOffUnapprovedAgentTriggers(): UnapprovedTrigger[] {
  let off: UnapprovedTrigger[];
  try {
    off = timon.triggers.disableUnapprovedAgentTriggers();
  } catch (err) {
    console.warn(`[triggers] could not switch off the agents' unapproved triggers: ${(err as Error).message}`);
    return [];
  }
  if (off.length === 0) return off;
  console.warn(`[triggers] ${off.length} agent trigger(s) nobody switched on are now off: ${off.map((t) => t.id).join(', ')}`);
  const byOwner = new Map<string | null, UnapprovedTrigger[]>();
  for (const trigger of off) byOwner.set(trigger.owner_user_id, [...byOwner.get(trigger.owner_user_id) ?? [], trigger]);
  for (const [owner, triggers] of byOwner) {
    const lines = triggers.map((t) => `- ${t.name} (${t.source}${t.creator_agent ? `, set up by ${t.creator_agent}` : ''})`);
    timon.notifications.create({
      type: 'alert',
      title: triggers.length === 1 ? 'An agent\'s trigger was switched off' : `${triggers.length} agents' triggers were switched off`,
      body: 'An agent set these up and nobody had switched them on. A trigger an agent makes now waits for you: '
        + `review each one on the Triggers page and switch it back on if you want it.\n${lines.join('\n')}`,
      ownerUserId: owner,
      message: timon.notifications.daemonMessage('agent_triggers_switched_off', { count: triggers.length, list: lines.join('\n') }),
    });
  }
  for (const trigger of off) {
    const row = timon.triggers.getTriggerRow(trigger.id);
    if (row) timon.automations.emitAutomationEvent({ kind: 'trigger_updated', row, origin: { kind: 'system', id: null } });
  }
  return off;
}

export function apply(ctx: { timon: Timon; effect(setup: () => () => void): unknown }): void {
  useTimon(ctx.timon);
  const { triggers } = timon;
  sealLegacySecrets();
  switchOffUnapprovedAgentTriggers();
  const router = timon.http.router();
  // The public hook first: `/api/triggers/hooks/<slug>` must not be read as
  // `/api/triggers/:id/…` by the management routes.
  triggers.registerTriggerWebhook(router);
  registerRoutes(router);

  ctx.effect(() => startScheduleSource());
  timon.events.on(deferredEventListener(triggers.createEventDispatcher()));
  // Plugin business events, through the same listeners as a plugin's `ctx.businessEvents.on`.
  ctx.effect(() => triggers.startBusinessEventSource());
  ctx.effect(() => triggers.startWebhookOutbox());
  ctx.effect(() => () => triggers.stopCoalescing());
  ctx.effect(() => () => triggers.stopScripts());
}
