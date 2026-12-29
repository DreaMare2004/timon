/**
 * What the settings screens talk to, in memory: the plugin's routes, Timon's
 * access lists and its agents. For a test in a DOM, and for a page to look at.
 * Nothing here decides anything: the rules are tested in a daemon.
 */
import type { ConnectionView, LinkView, MessagingView, OfficialAvailability, RefusalReason } from '../src/views.js';

type Place = { id: string; name?: string; kind: 'direct' | 'group' };
type Person = { id: string; name: string | null; place: Place; at: number };
/** A connection as `/api/ui/integration-connections` tells it. */
export type TimonView = {
  id: string; pluginId: string; transport: string; agent: string; enabled: boolean;
  status: { state: 'off' | 'connecting' | 'online' | 'error'; reason: string | null; since: number; retryAt: number | null };
  claimExpiresAt: number | null;
  access: { owner: { id: string; name: string | null } | null; places: (Place & { members: 'listed' | 'everyone'; post: boolean })[]; people: Person[]; requests: Person[]; refused: Person[] };
  offers: { listens: boolean; choosesPlaces: boolean; posts: boolean; hostAccess: boolean };
};
export type FakeSettingsCall = { method: string; path: string; body: Record<string, unknown> | undefined };

const CODE = 'TIMON-7K2M-9QXD-4HWN';

export class FakeSettings {
  readonly calls: FakeSettingsCall[] = [];
  modes: MessagingView['modes'] = { own: true, official: true };
  availability: OfficialAvailability = 'available';
  agents = [{ name: 'timon.tim', display_name: 'Tim' }, { name: 'timon.researcher', display_name: 'Researcher' }];
  places: Place[] = [{ id: 'general', name: 'General', kind: 'group' }, { id: 'news', name: 'Newsroom', kind: 'group' }];
  link: LinkView = { url: 'https://chat.example.test/link', check: '042917', expiresAt: Date.now() + 900_000 };
  /** The next call of the plugin is refused that way. */
  refusal: { status: number; reason: RefusalReason } | null = null;
  readonly #connections = new Map<string, { view: ConnectionView; timon: TimonView }>();
  #next = 1;

  constructor(private readonly pluginId: string) {}

  add(mode: ConnectionView['mode'], agent = this.agents[0]!.name): { view: ConnectionView; timon: TimonView } {
    const id = `c${this.#next++}`;
    const made = {
      view: {
        id, mode, bot: mode === 'own' ? { name: 'Tim', url: 'https://chat.example.test/bot?start={code}' } : null,
        relay: mode === 'official' ? { online: true, routes: [] as { id: string; label: string }[] } : null,
      },
      timon: {
        id, pluginId: this.pluginId, transport: `${this.pluginId}:chat@1`, agent, enabled: true, status: { state: 'online' as const, reason: null, since: Date.now(), retryAt: null }, claimExpiresAt: null,
        access: { owner: null, places: [], people: [], requests: [], refused: [] }, offers: { listens: true, choosesPlaces: true, posts: true, hostAccess: true },
      } as TimonView,
    };
    this.#connections.set(id, made);
    return made;
  }

  /** A person sent the code, or opened the link. */
  claimed(id: string, owner = { id: 'ada', name: 'Ada' }): void { Object.assign(this.#connections.get(id)!.timon, { claimExpiresAt: null }).access.owner = owner; }

  /** A person confirmed a link on the platform. */
  linked(id: string, route: { id: string; label: string }): void { this.#connections.get(id)!.view.relay!.routes.push(route); }

  readonly fetch = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const { pathname } = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, 'http://localhost');
    const method = init?.method ?? 'GET';
    const body = init?.body ? JSON.parse(String(init.body)) as Record<string, unknown> : undefined;
    if (pathname === '/api/ui/agents') return Response.json({ agents: this.agents });
    const plugin = `/api/ui/plugins/${this.pluginId}`;
    const timon = '/api/ui/integration-connections';
    const path = pathname.startsWith(plugin) ? pathname.slice(plugin.length) : pathname.startsWith(timon) ? `timon:${pathname.slice(timon.length)}` : null;
    if (path === null) return Response.json({ error: 'not found' }, { status: 404 });
    if (method !== 'GET') this.calls.push({ method, path, body });
    const answer = path.startsWith('timon:') ? this.#timon(method, path.slice(6), body) : this.#plugin(method, path, body);
    return answer ?? Response.json({ error: 'not found', reason: 'not_found' }, { status: 404 });
  };

  #plugin(method: string, path: string, body: Record<string, unknown> = {}): Response | undefined {
    if (this.refusal && method !== 'GET') {
      const { status, reason } = this.refusal;
      this.refusal = null;
      return Response.json({ error: 'refused', reason }, { status });
    }
    if (path === '/official') return Response.json({ availability: this.availability });
    if (path === '/connections') {
      return method === 'POST' ? Response.json({ connection: this.add(body.mode as ConnectionView['mode'], String(body.agent)).view })
        : Response.json({ modes: this.modes, connections: [...this.#connections.values()].map(({ view }) => view) } satisfies MessagingView);
    }
    const [, , id = '', what, route] = path.split('/');
    const found = this.#connections.get(id);
    if (!found) return undefined;
    if (what === 'link') return Response.json(this.link);
    if (what === 'routes' && found.view.relay) found.view.relay.routes = found.view.relay.routes.filter((one) => one.id !== route);
    else if (method === 'DELETE') this.#connections.delete(id);
    else {
      if (typeof body.agent === 'string') found.timon.agent = body.agent;
      if (typeof body.enabled === 'boolean') found.timon.enabled = body.enabled;
    }
    return Response.json({ ok: true });
  }

  #timon(method: string, path: string, body: Record<string, unknown> = {}): Response | undefined {
    if (path === '') return Response.json({ connections: [...this.#connections.values()].map(({ timon }) => timon) });
    const [, id = '', what] = path.split('/');
    const timon = this.#connections.get(id)?.timon;
    if (!timon) return undefined;
    const { access } = timon;
    if (what === 'claim') {
      timon.claimExpiresAt = Date.now() + 900_000;
      return Response.json({ code: CODE, expiresAt: timon.claimExpiresAt });
    }
    if (what === 'places') {
      if (method === 'GET') return Response.json({ places: this.places });
      access.places = access.places.filter((place) => place.id !== body.id);
      if (method === 'PUT') access.places.push(body as TimonView['access']['places'][number]);
      return Response.json({ ok: true });
    }
    if (what === 'people') {
      const all = [...access.requests, ...access.people, ...access.refused];
      const person = all.find((one) => one.id === body.sender && one.place.id === body.place);
      for (const list of ['requests', 'people', 'refused'] as const) access[list] = access[list].filter((one) => one !== person);
      if (person && body.decision === 'allow') access.people.push(person);
      if (person && body.decision === 'refuse') access.refused.push(person);
      return Response.json({ ok: true });
    }
    return undefined;
  }
}
