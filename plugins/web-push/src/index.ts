/**
 * System notifications on the phone, through Web Push.
 *
 * Push is not a parallel channel: it relays what the notification centre
 * creates, so this package requires that module, and without VAPID keys it is
 * inert. The centre does not know about push, it knows a contract: removing the
 * package removes the sink, hence the fan-out, and the centre is untouched. The
 * subscribed devices stay in the database, for a reinstall to find.
 */
import { pushCloseTag, pushNotification, pushTag, pushTagForAnchor } from './push.js';
import { registerRoutes } from './routes.js';
import { useTimon, type Timon } from './timon.js';

export function apply(ctx: { timon: Timon }): void {
  useTimon(ctx.timon);
  // Mounted at the root: the routes already carry their public prefix,
  // moving them would break the front proxy and the browser subscription.
  registerRoutes(ctx.timon.http.router());
  ctx.timon.push.registerSink({
    notify: (n, opts) => pushNotification(n, { permissionId: opts.permissionId }),
    closeFor: (n) => pushCloseTag(pushTag(n)),
    closeForAnchor: (anchor) => pushCloseTag(pushTagForAnchor(anchor)),
  });
}
