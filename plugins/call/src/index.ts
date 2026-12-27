/** The `call` package: a spoken conversation with a mission, and what it leaves there, whichever voice carries it. */
import type { PluginContext } from '../../../orchestrator/src/plugins/context.js';
import { followCards, followTurnEnds } from './answer.js';
import { createCalls } from './calls.js';
import type { JobSettled } from './news.js';
import { registerRoutes } from './routes.js';
import { useTimon, type Timon } from './timon.js';

type Context = Pick<PluginContext, 'realtime'> & {
  timon: Timon;
  effect(run: () => () => void): unknown;
  events: { on(kind: 'job_settled', handler: (job: JobSettled) => void): unknown };
};

export function apply(ctx: Context): void {
  useTimon(ctx.timon);
  const publish = (topic: string, payload: unknown, ownerUserId: string) => {
    // Refused, or the package is going: the page asks again by itself a few seconds later, and stops keeping quiet on its own.
    try { ctx.realtime.publish(topic, payload, { ownerUserId }); } catch { console.warn('[call] the page could not be told'); }
  };
  const calls = createCalls({
    voice: ctx.timon.voice,
    changed: (ownerUserId, callId) => publish('changed', { callId }, ownerUserId),
    live: (ownerUserId, live) => publish('live', { live }, ownerUserId),
  });
  registerRoutes(ctx.timon.http.router(), calls);
  // Package turned off or removed, daemon stopping: every engine is told its call is over.
  ctx.effect(() => () => calls.dispose());
  ctx.timon.voice.onPage(calls.page);
  followTurnEnds(calls);
  followCards(calls);
  // The public API, as any plugin has it: it hands over the jobs of an account in that account's name.
  ctx.events.on('job_settled', (job) => calls.jobSettled(job));
}
