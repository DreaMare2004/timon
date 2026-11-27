// The only module that talks to the daemon. Contract (chrome-extension routes):
//   POST /api/chrome-extension/pair            { code }                 -> { token }
//   GET  /api/chrome-extension/agents                                   -> { projects: [{ id, name, agents: [{ name, avatar? }] }] }
//   GET  /api/chrome-extension/conversations?agent=<name>               -> { conversations: [{ id, title, agent, updated_at }] }
//   POST /api/chrome-extension/messages        { agent, text, conversation?, page_context? } -> { mission, conversation }
//   GET  /api/chrome-extension/stream?mission=<id>   (SSE: delta / done / error)
// Authenticated calls send "Authorization: Bearer <token>".

import { createSseParser, interpretStreamEvent } from './sse.js';

const BASE = '/api/chrome-extension';

export class ApiError extends Error {
  constructor(kind, status) {
    super(kind);
    this.kind = kind; // 'unreachable' | 'unauthorized' | 'http'
    this.status = status;
  }
}

async function call(conn, path, { method = 'GET', body, signal } = {}) {
  let res;
  try {
    res = await fetch(conn.baseUrl + BASE + path, {
      method,
      signal,
      headers: {
        ...(conn.token ? { authorization: `Bearer ${conn.token}` } : {}),
        ...(body ? { 'content-type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new ApiError('unreachable');
  }
  if (res.status === 401 || res.status === 403) throw new ApiError('unauthorized', res.status);
  if (!res.ok) throw new ApiError('http', res.status);
  return res;
}

export async function pair(baseUrl, code) {
  const res = await call({ baseUrl }, '/pair', { method: 'POST', body: { code } });
  const { token } = await res.json();
  if (typeof token !== 'string' || !token) throw new ApiError('http', 200);
  return token;
}

export async function listAgents(conn) {
  const data = await (await call(conn, '/agents')).json();
  return Array.isArray(data?.projects) ? data.projects : [];
}

export async function listConversations(conn, agent) {
  const query = agent ? `?agent=${encodeURIComponent(agent)}` : '';
  const data = await (await call(conn, `/conversations${query}`)).json();
  return Array.isArray(data?.conversations) ? data.conversations : [];
}

export async function sendMessage(conn, { agent, text, conversation, pageContext }) {
  const body = { agent, text };
  if (conversation) body.conversation = conversation;
  if (pageContext) body.page_context = pageContext;
  return (await call(conn, '/messages', { method: 'POST', body })).json();
}

/** Streams a mission's reply; resolves when it ends. Callbacks: onDelta(text). Rejects on error. */
export async function streamMission(conn, mission, { onDelta, signal }) {
  const res = await call(conn, `/stream?mission=${encodeURIComponent(mission)}`, { signal });
  const decoder = new TextDecoder();
  let finished = false;
  let failure = null;
  const parser = createSseParser((evt) => {
    const action = interpretStreamEvent(evt);
    if (action.kind === 'delta') onDelta(action.text);
    else if (action.kind === 'done') finished = true;
    else if (action.kind === 'error') failure = new ApiError('http', 500);
  });
  for await (const chunk of res.body) {
    parser.push(decoder.decode(chunk, { stream: true }));
    if (finished || failure) break;
  }
  if (failure) throw failure;
}

/** Cheap reachability probe used by the offscreen document. */
export async function ping(conn) {
  try {
    await call(conn, '/agents');
    return 'ok';
  } catch (err) {
    return err instanceof ApiError ? err.kind : 'unreachable';
  }
}
