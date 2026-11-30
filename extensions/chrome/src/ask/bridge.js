// The background half of the bubble. The page-side script never holds the token: it asks here, and only from a
// site the person turned the bubble on for. What it sends is checked field by field before anything reaches the daemon.
import * as api from '../api.js';
import { loadConnection } from '../config.js';
import { buildPageContext } from '../page.js';
import { questionFor, defaultAgent, QUICK_ACTIONS } from './core.js';
import { loadAppearance } from '../appearance.js';
import { PENDING_KEY, loadBubbleSettings, loadBubbleSites, loadRecents, rememberAgent } from './store.js';
import { bubbleOrigin } from './sites.js';

const NAME_MAX = 128;
const TEXT_MAX = 20_000;

/** The origin of a message's sender when it is a tab of a site the bubble is on for, else null. */
async function trustedOrigin(sender, c) {
  if (sender?.id !== c.runtime.id || sender.tab?.id === undefined) return null;
  const origin = bubbleOrigin(sender.url);
  return origin && (await loadBubbleSites(c)).includes(origin) ? origin : null;
}

/** What a port message may carry. Anything else is dropped. */
export function parseAsk(msg) {
  if (!msg || typeof msg !== 'object') return null;
  const { agent, action, free, text, url, title } = msg;
  if (typeof agent !== 'string' || !agent || agent.length > NAME_MAX) return null;
  if (action !== 'free' && !QUICK_ACTIONS.includes(action)) return null;
  if (typeof text !== 'string' || !text.trim() || text.length > TEXT_MAX) return null;
  if (typeof free !== 'string' || free.length > TEXT_MAX) return null;
  return { agent, action, free, text, url: typeof url === 'string' ? url : '', title: typeof title === 'string' ? title.slice(0, 512) : '' };
}

// What the card needs to dress an agent's head (its mascot look, colour, emoji), never its picture: that sits behind the token.
const flatten = (groups) => groups.flatMap((g) => g.agents ?? []).map((a) => ({ name: a.name, emoji: a.emoji ?? null, color: a.color ?? null, role: a.role ?? null, look: a.look ?? null, avatar: a.avatar ?? null }));
const failure = (err) => ({ type: 'error', reason: err?.kind === 'unreachable' || err?.kind === 'unauthorized' ? err.kind : 'failed' });

export function registerBubbleBridge(c = chrome) {
  c.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message?.type !== 'bubble-config' && message?.type !== 'bubble-agents' && message?.type !== 'bubble-open') return false;
    (async () => {
      const origin = await trustedOrigin(sender, c);
      // A site the bubble was turned off for stops its script at the next selection.
      if (!origin) return sendResponse({ enabled: false });
      if (message.type === 'bubble-config') return sendResponse({ enabled: true, inputs: (await loadBubbleSettings(c)).inputs, appearance: await loadAppearance(c) });
      const conn = await loadConnection();
      if (!conn) return sendResponse({ ok: false, reason: 'unauthorized' });
      if (message.type === 'bubble-agents') {
        try {
          const agents = flatten(await api.listAgents(conn));
          const recents = await loadRecents(c);
          return sendResponse({ ok: true, agents, recents, current: defaultAgent(agents, recents)?.name ?? null });
        } catch (err) {
          return sendResponse({ ok: false, reason: err?.kind === 'unreachable' ? 'unreachable' : 'unauthorized' });
        }
      }
      // bubble-open: the panel opens on this conversation. It needs the click that sent this message.
      if (typeof message.agent !== 'string' || typeof message.mission !== 'string' || !/^[0-9a-f-]{36}$/i.test(message.mission)) return sendResponse({ ok: false });
      await c.storage.session.set({ [PENDING_KEY]: { kind: 'open', agent: message.agent, mission: message.mission, at: Date.now() } });
      c.sidePanel.open({ tabId: sender.tab.id }).then(() => sendResponse({ ok: true }), () => sendResponse({ ok: false }));
    })().catch(() => sendResponse({ ok: false }));
    return true;
  });

  c.runtime.onConnect.addListener((port) => {
    if (port.name !== 'timon-bubble-ask') return;
    let gone = false;
    const abort = new AbortController();
    port.onDisconnect.addListener(() => { gone = true; abort.abort(); });
    const post = (m) => { if (!gone) { try { port.postMessage(m); } catch { gone = true; } } };
    port.onMessage.addListener(async (raw) => {
      const origin = await trustedOrigin(port.sender, c);
      const ask = parseAsk(raw);
      if (!origin || !ask) return post({ type: 'error', reason: 'failed' });
      const conn = await loadConnection();
      if (!conn) return post({ type: 'error', reason: 'unauthorized' });
      const text = questionFor(ask.action, ask.free, c.i18n.getMessage);
      if (!text) return post({ type: 'error', reason: 'failed' });
      const since = Date.now() - 2000;
      try {
        const sent = await api.sendMessage(conn, { agent: ask.agent, text, pageContext: buildPageContext({ url: ask.url, title: ask.title, selection: ask.text }) ?? undefined });
        await rememberAgent(ask.agent, c);
        post({ type: 'started', mission: sent.mission });
        let done = '';
        let live = '';
        const paint = () => post({ type: 'reply', text: done && live ? `${done}\n\n${live}` : done || live });
        await api.streamMission(conn, sent.mission, {
          signal: abort.signal,
          since,
          onDelta: (d, mode) => { live = mode === 'replace' ? d : live + d; paint(); },
          onText: (full) => { done = done ? `${done}\n\n${full}` : full; live = ''; paint(); },
        });
        post({ type: 'done' });
      } catch (err) {
        if (err?.name !== 'AbortError') post(failure(err));
      }
    });
  });
}

