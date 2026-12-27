/**
 * HTML documents an agent, a user or a plugin shows in a mission's
 * conversation: their routes, and their end. Stored by the daemon, served
 * under a policy the host sets to a sandboxed frame of the chat.
 */
import { registerRoutes } from './routes.js';
import { useTimon, type Timon } from './timon.js';

const PURGE_EVERY_MS = 3_600_000;

export function apply(ctx: { timon: Timon; effect(fn: () => () => void): void }): void {
  useTimon(ctx.timon);
  registerRoutes(ctx.timon.http.router());
  ctx.effect(() => {
    ctx.timon.documents.purge();
    const timer = setInterval(() => ctx.timon.documents.purge(), PURGE_EVERY_MS);
    timer.unref?.();
    return () => clearInterval(timer);
  });
}
