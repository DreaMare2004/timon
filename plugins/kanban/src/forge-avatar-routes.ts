/**
 * The GitHub picture of a person named on a pull request's page
 * (`forge-avatar.ts`), for the detail window of the Pull requests widget:
 *
 *   GET /api/forge/avatar?url=https://avatars.githubusercontent.com/u/<id>?…
 *
 * A person at a screen only (a session, or a paired device relaying one),
 * holding `projects:manage` as the page itself requires: an image tag sends
 * the session cookie, nothing else needs a picture. The daemon token and the
 * missions' tokens are refused: an agent has no face to look at, and this
 * route is a fetch on the daemon's behalf, kept as narrow as it can be.
 */
import type { Request, Response, Router } from 'express';
import type { AvatarDeps } from '../../../orchestrator/src/forge-avatar.js';
import { timon } from './timon.js';

const { z } = timon.kit;

const AvatarQuery = z.object({ url: z.string().min(1).max(500) }).strict();

export function registerForgeAvatarRoutes(app: Router, deps: AvatarDeps = {}): void {
  app.get('/api/forge/avatar', async (req: Request, res: Response) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (!timon.identity.isPersonAuth(req.auth)) {
      res.status(403).json(timon.kit.apiError('person_required', 'a picture is served to a signed-in person'));
      return;
    }
    if (timon.identity.rejectIfDenied(req, res, 'projects:manage')) return;
    const query = AvatarQuery.safeParse(req.query);
    if (!query.success) {
      res.status(400).json(timon.kit.apiError('avatar_url_refused', 'only a picture of avatars.githubusercontent.com is served'));
      return;
    }
    try {
      const out = await timon.forge.readForgeAvatar(query.data.url, deps);
      if (!out.ok) {
        res.status(out.status).json(out.code === 'avatar_url_refused'
          ? timon.kit.apiError('avatar_url_refused', out.reason)
          : timon.kit.apiError('avatar_unavailable', out.reason));
        return;
      }
      res.set({
        'content-type': out.avatar.mime,
        'content-length': String(out.avatar.bytes.length),
        // Private: the answer depends on who asked. Short: a new picture shows within minutes.
        'cache-control': `private, max-age=${Math.floor(timon.forge.AVATAR_CACHE_MS / 1000)}`,
        'x-content-type-options': 'nosniff',
        'content-security-policy': "default-src 'none'; sandbox",
        'cross-origin-resource-policy': 'same-origin',
      });
      res.end(out.avatar.bytes);
    } catch (err) {
      console.error('[kanban] forge avatar failed:', (err as Error).message);
      res.status(502).json(timon.kit.apiError('avatar_unavailable', 'the picture could not be downloaded'));
    }
  });
}
