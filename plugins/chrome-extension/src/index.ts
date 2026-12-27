/**
 * The daemon side of the Chrome side panel.
 *
 * The extension is one more client of the daemon's API, like the web app: it
 * lists projects and agents, reads recent conversations, sends a message
 * (optionally with the page the person attached) and follows the reply on the
 * same event stream the app uses. This package only adds what was missing: the
 * pairing, and the routes the extension's own token may call.
 *
 * The tokens, the gate that checks them, the lent tabs and the agents' window in
 * Chrome stay in the daemon: removing this package unpairs nobody.
 */
import { useTimon, type PluginScope } from './timon.js';

export async function apply(ctx: PluginScope): Promise<void> {
  useTimon(ctx.timon);
  // Read once the system API is there: the routes build their schemas with its zod.
  const { start } = await import('./start.js');
  start(ctx);
}
