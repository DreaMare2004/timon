'use client';

/**
 * The messaging connections of the signed-in person (client API 41), for the
 * settings of a plugin that owns a transport: is it listening, who may talk to
 * the agent, where the agent may write. The daemon checks every gesture; a
 * refusal comes back as an `Error` whose message is already worded.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { responseErrorMessage } from '@/lib/api-error';

export type MessagingPlace = { id: string; name?: string; kind: 'direct' | 'group' };
/** `members`: only the people allowed there, or anyone who can write there. `post`: an agent may write there on its own. */
export type MessagingOpenPlace = MessagingPlace & { members: 'listed' | 'everyone'; post: boolean };
export type MessagingPerson = { id: string; name: string | null; place: MessagingPlace; at: number };
export type MessagingConnection = {
  id: string;
  pluginId: string;
  transport: string;
  agent: string;
  enabled: boolean;
  status: { state: 'off' | 'connecting' | 'online' | 'error'; reason: string | null; since: number; retryAt: number | null };
  /** When the code being waited for stops working, or `null`. */
  claimExpiresAt: number | null;
  access: {
    owner: { id: string; name: string | null } | null;
    places: MessagingOpenPlace[];
    people: MessagingPerson[];
    requests: MessagingPerson[];
    refused: MessagingPerson[];
  };
  /** What the transport can do; all false while its plugin is off. `hostAccess`: Timon's lists decide who may write. */
  offers: { listens: boolean; choosesPlaces: boolean; posts: boolean; hostAccess: boolean };
};
export type MessagingConnections = {
  connections: MessagingConnection[];
  /** Nothing was read yet. */
  loading: boolean;
  /** The last read failed; `connections` holds the one before. */
  failed: boolean;
  refresh: () => Promise<void>;
  /** A one-use code, shown once: whoever sends it to the bot becomes the owner. An earlier one stops working. */
  startClaim: (connectionId: string) => Promise<{ code: string; expiresAt: number }>;
  forgetOwner: (connectionId: string) => Promise<void>;
  /** Answers a request, or changes an answer. `forget` lets the person ask again. */
  decide: (connectionId: string, person: { place: string; sender: string }, decision: 'allow' | 'refuse' | 'forget') => Promise<void>;
  /** The places the bot can see, a page at a time. */
  availablePlaces: (connectionId: string, cursor?: string) => Promise<{ places: MessagingPlace[]; cursor?: string }>;
  setPlace: (connectionId: string, place: MessagingOpenPlace) => Promise<void>;
  removePlace: (connectionId: string, placeId: string) => Promise<void>;
};

const BASE = '/api/ui/integration-connections';
/** A listener changes state and people ask with nobody clicking here. */
const POLL_MS = 5_000;

async function call<T>(method: string, path = '', body?: unknown): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    method, cache: 'no-store',
    ...(body === undefined ? {} : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
  });
  if (!response.ok) throw new Error(await responseErrorMessage(response));
  return await response.json() as T;
}
const at = (connectionId: string, what: string): string => `/${encodeURIComponent(connectionId)}/${what}`;

/** `pluginId`: only the connections of that plugin. */
export function useMessagingConnections(pluginId?: string): MessagingConnections {
  const [state, setState] = useState<{ all: MessagingConnection[]; loading: boolean; failed: boolean }>({ all: [], loading: true, failed: false });
  const latest = useRef(0);
  const refresh = useCallback(async () => {
    const turn = ++latest.current;
    let next: MessagingConnection[] | null = null;
    try { next = (await call<{ connections: MessagingConnection[] }>('GET')).connections; } catch { /* said by `failed` */ }
    // A slow answer never covers the state read after a gesture.
    if (turn !== latest.current) return;
    setState((before) => ({ all: next ?? before.all, loading: false, failed: next === null }));
  }, []);
  useEffect(() => {
    void refresh();
    const timer = setInterval(() => { if (document.visibilityState !== 'hidden') void refresh(); }, POLL_MS);
    return () => { clearInterval(timer); latest.current++; };
  }, [refresh]);

  const gestures = useMemo(() => {
    const change = async <T,>(work: Promise<T>): Promise<T> => {
      try { return await work; } finally { await refresh(); }
    };
    return {
      startClaim: (id: string) => change(call<{ code: string; expiresAt: number }>('POST', at(id, 'claim'))),
      forgetOwner: async (id: string) => { await change(call('DELETE', at(id, 'owner'))); },
      decide: async (id: string, person: { place: string; sender: string }, decision: 'allow' | 'refuse' | 'forget') => {
        await change(call('PUT', at(id, 'people'), { place: person.place, sender: person.sender, decision }));
      },
      availablePlaces: (id: string, cursor?: string) =>
        call<{ places: MessagingPlace[]; cursor?: string }>('GET', at(id, `places${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`)),
      setPlace: async (id: string, place: MessagingOpenPlace) => {
        const { name, kind, members, post } = place;
        await change(call('PUT', at(id, 'places'), { id: place.id, ...(name ? { name } : {}), kind, members, post }));
      },
      removePlace: async (id: string, placeId: string) => { await change(call('DELETE', at(id, 'places'), { id: placeId })); },
    };
  }, [refresh]);
  const connections = useMemo(() => pluginId === undefined ? state.all : state.all.filter((one) => one.pluginId === pluginId), [state.all, pluginId]);
  return { connections, loading: state.loading, failed: state.failed, refresh, ...gestures };
}
