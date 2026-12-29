/** What the screens ask of their plugin (`../routes.ts`, whose answers are `../views.ts`). Access, codes and places are Timon's: `useMessagingConnections`. */
import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react';
import { sharedGet } from '@timon/system';
import { getLocale } from '@timon/ui';
import type { ConnectionView, LinkView, MessagingView, OfficialAvailability, RefusalReason } from '../views.js';
import { t } from './strings.js';

export type { ConnectionView, LinkView };

/** What a plugin tells its screens. */
export type MessagingScreens = {
  pluginId: string;
  /** What the bot's address does when it does not open a chat with it: "Invite the bot". */
  botLink?: string;
  /** The platform, as people call it. */
  name: string;
  /** The own mode: what a person types, in their language, and where to find it. */
  own?: {
    fields: readonly { name: string; label: string; placeholder?: string }[];
    help?: { label: string; url: string; template?: { label: string; value: string } };
  };
  /** Translate known credential errors only. Unknown responses keep the generic refusal. */
  credentialError?: (error: string) => string | undefined;
  official?: {
    /** What a person must know before they connect: short sentences, one a line. */
    notice?: readonly string[];
    /** Draws the link for a phone to scan. */
    scan?: ComponentType<{ url: string }>;
    /** What to think when the platform does not answer the link. */
    silent?: string;
  };
  /** The platform has direct chats alone: no channel nor group to open. `posts`: when the agent may write there on its own. */
  directOnly?: { posts: string };
};

const REASONS: readonly RefusalReason[] = [
  'person_required', 'not_found', 'invalid', 'bot_refused', 'bot_unreachable', 'host_closed', 'bot_taken', 'bot_other', 'official_off', 'relay_unreachable', 'relay_busy', 'failed',
];
const sentence = (reason: unknown, name: string): string => t(`error.${REASONS.find((known) => known === reason) ?? 'failed'}`, { name });

export type MessagingApi = ReturnType<typeof messagingApi>;

export function messagingApi({ pluginId, name, credentialError }: MessagingScreens) {
  const call = async <T>(method: string, path: string, body?: unknown): Promise<T> => {
    let response: Response;
    try {
      response = await fetch(`/api/ui/plugins/${encodeURIComponent(pluginId)}${path}`, {
        method, cache: 'no-store', ...(body === undefined ? {} : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
      });
    } catch { throw new Error(sentence('failed', name)); }
    const answer: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const { reason, error } = (answer ?? {}) as { reason?: unknown; error?: unknown };
      const detail = reason === 'bot_refused' && typeof error === 'string' ? credentialError?.(error) : undefined;
      throw new Error(detail ?? sentence(reason, name));
    }
    return answer as T;
  };
  const one = (id: string): string => `/connections/${encodeURIComponent(id)}`;
  return {
    list: () => call<MessagingView>('GET', '/connections'),
    official: async () => (await call<{ availability: OfficialAvailability }>('GET', '/official')).availability,
    connect: async (input: { mode: 'own' | 'official'; agent: string; secrets?: Record<string, string> }) =>
      (await call<{ connection: ConnectionView }>('POST', '/connections', { ...input, language: getLocale() })).connection,
    change: async (id: string, patch: { agent?: string; enabled?: boolean; secrets?: Record<string, string> }) => { await call('PATCH', one(id), patch); },
    disconnect: async (id: string) => { await call('DELETE', one(id)); },
    link: (id: string) => call<LinkView>('POST', `${one(id)}/link`, {}),
    unlink: async (id: string, route: string) => { await call('DELETE', `${one(id)}/routes/${encodeURIComponent(route)}`); },
  };
}

const POLL_MS = 5_000;

/** The connections as the plugin knows them. `undefined` until the first answer. */
export function useMessagingView(api: MessagingApi): { view: MessagingView | undefined; error: string | null; refresh: () => Promise<void> } {
  const [state, setState] = useState<{ view?: MessagingView; error: string | null }>({ error: null });
  const latest = useRef(0);
  const refresh = useCallback(async () => {
    const turn = ++latest.current;
    let view: MessagingView | undefined;
    let error: string | null = null;
    try { view = await api.list(); } catch (cause) { error = (cause as Error).message; }
    // A slow answer never covers the one read after a gesture.
    if (turn === latest.current) setState((before) => ({ view: view ?? before.view, error }));
  }, [api]);
  useEffect(() => {
    void refresh();
    const timer = setInterval(() => { if (document.visibilityState !== 'hidden') void refresh(); }, POLL_MS);
    return () => { clearInterval(timer); latest.current++; };
  }, [refresh]);
  return { view: state.view, error: state.error, refresh };
}

export type AgentChoice = { name: string; label: string };

/** The agents a person can choose from. */
export function useAgentChoices(): AgentChoice[] {
  const [agents, setAgents] = useState<AgentChoice[]>([]);
  useEffect(() => {
    let gone = false;
    void (async () => {
      try {
        const response = await sharedGet('/api/ui/agents');
        const { agents: rows } = await response.json() as { agents?: { name?: unknown; display_name?: unknown; ephemeral?: unknown }[] };
        if (gone || !response.ok || !Array.isArray(rows)) return;
        setAgents(rows.flatMap(({ name, display_name: shown, ephemeral }) => (typeof name === 'string' && ephemeral !== true ? [{ name, label: typeof shown === 'string' && shown.trim() ? shown.trim() : name }] : [])));
      } catch { /* the list stays empty, and the name kept with the connection still shows */ }
    })();
    return () => { gone = true; };
  }, []);
  return agents;
}

/** Runs `work` every `everyMs` while the screen is open, never twice at once. */
export function useWatch(work: () => Promise<void>, everyMs: number, active: boolean): void {
  const latest = useRef(work);
  latest.current = work;
  useEffect(() => {
    if (!active) return;
    let gone = false;
    let timer: ReturnType<typeof setTimeout>;
    const turn = async (): Promise<void> => {
      await latest.current().catch(() => undefined);
      if (!gone) timer = setTimeout(() => void turn(), everyMs);
    };
    timer = setTimeout(() => void turn(), everyMs);
    return () => { gone = true; clearTimeout(timer); };
  }, [everyMs, active]);
}
