/**
 * `/api/integrations/connections` — who may talk to an agent through a messaging
 * connection, and where an agent may write on its own.
 *
 * Every setting needs a signed-in person, and that person's own connection: the
 * owner a claim names approves permissions for the account, so not even an
 * administrator claims somebody else's. A connection a plugin owns itself has
 * nobody else to manage it, so an administrator does.
 *
 * An agent has two gestures, `connection_places` and `connection_post`, bound to
 * the connections of its mission's owner and to the places that person opened.
 * The daemon token names no account: it is refused everywhere.
 */
import type { Request, Response, Router } from 'express';
import { z } from 'zod';
import { apiError } from '../api-error.js';
import { auditRequest } from '../users/audit-actor.js';
import { isPersonAuth, spawnOwnerOf } from '../users/identity.js';
import { IntegrationQueueError } from './integration-error.js';
import { integrationRegistries } from './integration-host.js';
import type { IntegrationService } from './integration-service.js';
import type { PluginMessagingConnection } from './integration-types.js';

const CONNECTION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const platformId = z.string().min(1).max(256);
const placeBody = z.object({
  id: platformId, name: z.string().max(120).optional(), kind: z.enum(['direct', 'group']),
  members: z.enum(['listed', 'everyone']), post: z.boolean(),
}).strict();
const removedPlace = z.object({ id: platformId }).strict();
const personBody = z.object({ place: platformId, sender: platformId, decision: z.enum(['allow', 'refuse', 'forget']) }).strict();
const postBody = z.object({ place: platformId, text: z.string().min(1).max(64_000) }).strict();
const placesQuery = z.object({ cursor: z.string().min(1).max(1_000).optional() }).strict();

type Account = { userId: string; managesPlugins: boolean };

function person(req: Request, res: Response): Account | null {
  if (!req.auth) { res.status(401).json({ error: 'unauthorized' }); return null; }
  if (!isPersonAuth(req.auth)) { res.status(403).json(apiError('person_required', 'a connection is set up by a signed-in person')); return null; }
  if (!req.auth.user) { res.status(403).json(apiError('connection_account_required', 'a connection belongs to an account; sign in as a user')); return null; }
  return { userId: req.auth.user.id, managesPlugins: req.auth.isSuperadmin };
}
/** Whose connections a post may use: the owner of the mission, or the person at the command line. */
function poster(req: Request, res: Response): string | null {
  if (!req.auth) { res.status(401).json({ error: 'unauthorized' }); return null; }
  const owner = spawnOwnerOf(req.auth);
  if (!owner) { res.status(403).json(apiError('connection_account_required', 'a connection belongs to an account; sign in as a user')); return null; }
  return owner;
}
const manages = (account: Account, connection: PluginMessagingConnection): boolean =>
  connection.identity.ownerUserId === account.userId
  || (account.managesPlugins && connection.identity.ownerUserId === `plugin:${connection.pluginId}`);

function refused(res: Response, error: unknown): void {
  if (error instanceof IntegrationQueueError) { res.status(error.status).json(apiError('messaging_connection_refused', error.message, { detail: error.message })); return; }
  console.error('[integrations] connection request failed:', error instanceof Error ? error.name : 'error');
  res.status(500).json(apiError('messaging_connection_failed', 'connection request failed'));
}
const invalid = (res: Response): void => { res.status(400).json(apiError('invalid_request', 'invalid request')); };
const missing = (res: Response): void => { res.status(404).json(apiError('not_found', 'not found')); };

export function registerIntegrationConnectionRoutes(router: Router, service: IntegrationService): void {
  const { store } = service;
  const find = (req: Request): PluginMessagingConnection | undefined => {
    const id = String(req.params.id ?? '');
    return CONNECTION_ID.test(id) ? store.getConnection(id) : undefined;
  };
  /** The connection of this person, or the 404 that also hides another account's. */
  const managed = (req: Request, res: Response): PluginMessagingConnection | null => {
    const account = person(req, res); if (!account) return null;
    const connection = find(req);
    if (!connection || !manages(account, connection)) { missing(res); return null; }
    return connection;
  };
  const offers = (connection: PluginMessagingConnection) => {
    const definition = integrationRegistries.transports.get(connection.transport)?.definition;
    return {
      listens: !!definition?.listen, choosesPlaces: !!definition?.places, posts: !!definition?.post,
      // The transport settles who may write itself: Timon's lists do not apply.
      hostAccess: definition ? definition.access === 'host' : false,
    };
  };

  router.get('/api/integrations/connections', (req, res) => {
    const account = person(req, res); if (!account) return;
    try {
      const connections = store.connectionsOf(null).filter((connection) => manages(account, connection)).map((connection) => ({
        id: connection.id, pluginId: connection.pluginId, transport: connection.transport, agent: connection.agent, enabled: connection.enabled,
        status: service.listeners.status(connection.id), claimExpiresAt: store.access.claimOpen(connection.id),
        access: store.access.read(connection.id), offers: offers(connection),
      }));
      res.json({ connections });
    } catch (error) { refused(res, error); }
  });

  router.post('/api/integrations/connections/:id/claim', (req, res) => {
    const connection = managed(req, res); if (!connection) return;
    try {
      const claim = store.access.startClaim(connection.id);
      auditRequest(req, 'integration_connection.claim_start', connection.id);
      res.set('cache-control', 'no-store').json(claim);
    } catch (error) { refused(res, error); }
  });
  router.delete('/api/integrations/connections/:id/owner', (req, res) => {
    const connection = managed(req, res); if (!connection) return;
    try {
      store.access.forgetOwner(connection.id);
      auditRequest(req, 'integration_connection.owner_forget', connection.id);
      res.json({ ok: true });
    } catch (error) { refused(res, error); }
  });

  router.put('/api/integrations/connections/:id/people', (req, res) => {
    const connection = managed(req, res); if (!connection) return;
    const body = personBody.safeParse(req.body);
    if (!body.success) { invalid(res); return; }
    const { place, sender, decision } = body.data;
    try {
      if (!store.access.decide(connection.id, place, sender, decision)) { missing(res); return; }
      auditRequest(req, `integration_connection.person_${decision}`, `${connection.id}: ${sender}`);
      res.json({ ok: true });
    } catch (error) { refused(res, error); }
  });

  router.get('/api/integrations/connections/:id/places', (req, res) => {
    const connection = managed(req, res); if (!connection) return;
    const query = placesQuery.safeParse(req.query);
    if (!query.success) { invalid(res); return; }
    service.availablePlaces(connection, query.data.cursor).then((places) => { res.json(places); }, (error: unknown) => { refused(res, error); });
  });
  router.put('/api/integrations/connections/:id/places', (req, res) => {
    const connection = managed(req, res); if (!connection) return;
    const body = placeBody.safeParse(req.body);
    if (!body.success) { invalid(res); return; }
    try {
      store.access.putPlace(connection.id, body.data);
      auditRequest(req, 'integration_connection.place_set', `${connection.id}: ${body.data.id} members=${body.data.members} post=${body.data.post}`);
      res.json({ ok: true });
    } catch (error) { refused(res, error); }
  });
  router.delete('/api/integrations/connections/:id/places', (req, res) => {
    const connection = managed(req, res); if (!connection) return;
    const body = removedPlace.safeParse(req.body);
    if (!body.success) { invalid(res); return; }
    try {
      if (!store.access.removePlace(connection.id, body.data.id)) { missing(res); return; }
      auditRequest(req, 'integration_connection.place_remove', `${connection.id}: ${body.data.id}`);
      res.json({ ok: true });
    } catch (error) { refused(res, error); }
  });

  // An agent's two gestures (`connection_places`, `connection_post`).
  router.get('/api/integrations/post-places', (req, res) => {
    const owner = poster(req, res); if (!owner) return;
    try {
      const connections = store.connectionsOf(owner).filter((connection) => connection.enabled)
        .map((connection) => ({
          id: connection.id, transport: connection.transport, agent: connection.agent,
          places: service.postPlaces(connection).map(({ id, name, kind }) => ({ id, kind, ...(name ? { name } : {}) })),
        }))
        .filter((connection) => connection.places.length > 0);
      res.json({ connections });
    } catch (error) { refused(res, error); }
  });
  router.post('/api/integrations/connections/:id/post', (req, res) => {
    const owner = poster(req, res); if (!owner) return;
    const connection = find(req);
    if (!connection || connection.identity.ownerUserId !== owner) { missing(res); return; }
    const body = postBody.safeParse(req.body);
    if (!body.success) { invalid(res); return; }
    service.post(connection, body.data.place, body.data.text)
      .then((sent) => { res.status(201).json({ ok: true, ...sent }); }, (error: unknown) => { refused(res, error); });
  });
}
