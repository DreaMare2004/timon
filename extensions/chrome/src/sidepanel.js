import { loadConnection, saveConnection, clearConnection, CONNECTION_KEY } from './config.js';
import { DEFAULT_BASE_URL, normalizeBaseUrl } from './pairing.js';
import { parseMention, suggestAgents } from './mention.js';
import * as api from './api.js';
import { failureReasons } from './api.js';
import { captureActiveTab } from './capture.js';
import { domainOf } from './page.js';
import { groupByWorkspace, filterGroups, relativeTime, isRunning, safeColor } from './home.js';
import { createLendController } from './lend/controller.js';
import { siteOf } from './lend/policy.js';
import { t } from './i18n.js';

const app = document.getElementById('app');
let conn = null;
let abort = null;
// What the person lent from this conversation. It ends with the conversation: leaving, signing out, closing the panel.
let lendCtl = null;
// The conversation the person last had open: the panel comes back to it when it is reopened.
const LAST_KEY = 'timon.lastConversation';
const remember = (agent, id) => { chrome.storage.session.set({ [LAST_KEY]: { agent, id } }).catch(() => {}); };
const forget = () => { chrome.storage.session.remove(LAST_KEY).catch(() => {}); };
// Above this many agents, projects start folded so the home stays readable.
const FOLD_ABOVE = 12;
function endLend() { const ctl = lendCtl; lendCtl = null; ctl?.end().catch(() => {}); }
window.addEventListener('pagehide', endLend);

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') node.className = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  }
  node.append(...children);
  return node;
}
const show = (...nodes) => app.replaceChildren(...nodes);

function avatar(agent) {
  if (agent.iconUrl && conn) {
    const img = el('img', { class: 'avatar', alt: '' });
    // The icon is served behind the token: fetched with it, shown from a blob URL.
    api.fetchIcon(conn, agent.iconUrl).then((src) => { if (src) img.src = src; });
    return img;
  }
  return el('span', { class: 'avatar', 'aria-hidden': 'true' }, agent.emoji || agent.name.slice(0, 1).toUpperCase());
}

async function signOut() {
  abort?.abort();
  endLend();
  await chrome.runtime.sendMessage({ type: 'sign-out' }).catch(() => {});
  forget();
  await clearConnection();
  conn = null;
  renderSetup();
}

function header(title, left) {
  return el('div', { class: 'bar' }, left ?? el('h1', {}, title), el('button', { class: 'link', onclick: signOut }, t('disconnect')));
}

// ---- setup (not paired) ----------------------------------------------------
function renderSetup(error) {
  const address = el('input', { id: 'addr', value: DEFAULT_BASE_URL, autocomplete: 'off' });
  const code = el('input', { id: 'code', autocomplete: 'off', inputmode: 'text' });
  const message = el('div', { class: 'notice error', hidden: '' }, error ?? '');
  message.hidden = !error;
  const form = el(
    'form',
    { class: 'stack', onsubmit: async (e) => {
      e.preventDefault();
      const baseUrl = normalizeBaseUrl(address.value);
      if (!baseUrl || !code.value.trim()) return renderSetup(t('pairingFailed'));
      try {
        const token = await api.pair(baseUrl, code.value.trim());
        conn = { baseUrl, token };
        await saveConnection(conn);
        await chrome.runtime.sendMessage({ type: 'ensure-offscreen' }).catch(() => {});
        renderHome();
      } catch (err) {
        renderSetup(err.kind === 'unreachable' ? t('daemonUnreachable') : t('pairingFailed'));
      }
    } },
    el('h1', {}, t('setupTitle')),
    el('p', { class: 'notice' }, t('setupIntro')),
    el('label', {}, t('daemonAddress'), address),
    el('label', {}, t('pairingCode'), code),
    message,
    el('button', { class: 'primary', type: 'submit' }, t('connect')),
  );
  show(form);
}

// ---- failures --------------------------------------------------------------
function renderFailure(err, retry) {
  if (err?.kind === 'unauthorized') {
    clearConnection().then(() => { conn = null; renderSetup(t('sessionExpired')); });
    return;
  }
  const text = err?.kind === 'unreachable' ? t('daemonUnreachable') : t('sendFailed');
  show(header('Timon'), el('div', { class: 'notice error' }, text), el('button', { onclick: retry }, t('retry')));
}

// ---- home: recent conversations, then projects -> agents -------------------
const dot = (color) => {
  const node = el('span', { class: 'dot', 'aria-hidden': 'true' });
  const safe = safeColor(color);
  if (safe) node.style.setProperty('background', safe);
  return node;
};

// One conversation: its title, then how long ago and whether it is still answering.
function conversationLabel(c, fallback) {
  const when = relativeTime(c.ended_at ?? c.started_at, Date.now(), chrome.i18n.getUILanguage());
  const meta = [when, isRunning(c) ? t('inProgress') : ''].filter(Boolean).join(' · ');
  return el('span', { class: 'conv' }, el('span', { class: 'conv-title' }, c.title || c.preview || fallback || t('untitledConversation')), el('span', { class: 'conv-meta' }, meta));
}

// A click on an agent reopens its latest conversation; with none, a new one opens.
async function openAgent(agent, agents) {
  try {
    const [latest] = await api.listConversations(conn, agent.name, 1);
    renderThread(agent, agents, latest);
  } catch (err) {
    if (err?.kind === 'unauthorized') return renderFailure(err);
    renderThread(agent, agents);
  }
}

async function renderHome() {
  abort?.abort();
  endLend();
  forget();
  show(header('Timon'), el('div', { class: 'notice' }, t('loading')));
  let projects;
  try {
    projects = await api.listAgents(conn);
  } catch (err) {
    return renderFailure(err, renderHome);
  }
  const agents = projects.flatMap((p) => p.agents ?? []);
  if (!agents.length) return show(header('Timon'), el('div', { class: 'notice' }, t('noAgents')));
  const search = el('input', { type: 'search', placeholder: t('searchAgents'), 'aria-label': t('searchAgents'), autocomplete: 'off' });
  const recentBox = el('div', { class: 'tight' });
  const listBox = el('div', { class: 'stack' });
  const paintList = () => {
    const query = search.value.trim();
    const poles = groupByWorkspace(filterGroups(projects, query));
    const named = poles.some((p) => p.workspace);
    const nodes = [];
    for (const pole of poles) {
      // Projects of no pole get a heading only when there are poles to tell them apart from.
      if (pole.workspace) nodes.push(el('h2', {}, dot(pole.workspace.color), pole.workspace.name));
      else if (named) nodes.push(el('h2', {}, t('noPole')));
      for (const project of pole.projects) {
        const rows = el('div', { class: 'list' }, ...project.agents.map((a) =>
          el('button', { class: 'row', onclick: () => openAgent(a, agents) }, avatar(a), a.name)));
        if (!project.name) { nodes.push(rows); continue; }
        const folded = !query && agents.length > FOLD_ABOVE;
        const box = el('details', { class: 'project' }, el('summary', {}, project.name, el('span', { class: 'count' }, String(project.agents.length))), rows);
        box.open = !folded;
        nodes.push(box);
      }
    }
    listBox.replaceChildren(...nodes);
  };
  search.addEventListener('input', paintList);
  paintList();
  show(header('Timon'), el('div', { class: 'stack' }, search, recentBox, listBox));
  try {
    const recent = await api.listConversations(conn, undefined, 10);
    recentBox.append(el('h2', {}, t('recent')));
    if (!recent.length) recentBox.append(el('div', { class: 'notice' }, t('noConversations')));
    else recentBox.append(el('div', { class: 'list' }, ...recent.map((c) => {
      const agent = agents.find((a) => a.name === c.agent) ?? { name: c.agent ?? '?' };
      return el('button', { class: 'row', onclick: () => renderThread(agent, agents, c) }, avatar(agent), conversationLabel(c, agent.name));
    })));
  } catch (err) {
    if (err?.kind === 'unauthorized') return renderFailure(err, renderHome);
    recentBox.append(el('h2', {}, t('recent')), el('div', { class: 'notice error' }, err?.kind === 'unreachable' ? t('daemonUnreachable') : t('recentFailed')));
  }
}

// ---- thread ----------------------------------------------------------------
function renderThread(agent, agents, conversation, initialText = '') {
  abort?.abort();
  endLend();
  let conversationId = conversation?.id;
  if (conversationId) remember(agent.name, conversationId);
  const thread = el('div', { class: 'thread' });
  const input = el('textarea', { rows: '2', placeholder: t('composerPlaceholder') });
  const suggest = el('div', { class: 'suggest', hidden: '' });
  suggest.hidden = true;
  const sendBtn = el('button', { class: 'primary', type: 'submit' }, t('send'));
  // The page the person chose to attach: read on click only, sent with the next message.
  let page = null;
  const chip = el('div', { class: 'chip', hidden: '' });
  chip.hidden = true;
  const attach = el('button', { type: 'button', class: 'link', id: 'attach' }, t('attachPage'));
  const showChip = () => {
    chip.hidden = !page;
    if (!page) return chip.replaceChildren();
    const label = el('span', { class: 'chip-label' }, el('strong', {}, page.title || domainOf(page.url)), el('span', {}, ` · ${domainOf(page.url)}${page.selection ? ` · ${t('selectionOnly')}` : ''}${page.truncated ? ` · ${t('pageTruncated')}` : ''}`));
    const remove = el('button', { type: 'button', class: 'link', title: t('removePage'), 'aria-label': t('removePage'), onclick: () => { page = null; showChip(); } }, '×');
    chip.replaceChildren(label, remove);
  };
  attach.addEventListener('click', async () => {
    attach.disabled = true;
    try {
      const out = await captureActiveTab();
      if (out.ok) { page = out.context; showChip(); } else note(t(`attachFailed_${out.reason}`));
    } catch {
      note(t('attachFailed_failed'));
    } finally {
      attach.disabled = false;
    }
  });
  // ---- lending a tab: explicit, one tab at a time, revocable ----
  const lent = el('div', { class: 'stack lent', hidden: '' });
  lent.hidden = true;
  const lendBtn = el('button', { type: 'button', class: 'link', id: 'lend' }, t('lendTab'));
  const ctl = (lendCtl = createLendController({
    agent: agent.name,
    api: { presence: (body) => api.postPresence(conn, body), result: (body) => api.postResult(conn, body) },
    ui: { ask: askApproval, changed: paintLent },
  }));
  if (conversationId) ctl.setMission(conversationId);
  function paintLent() {
    const rows = ctl.ids().map((id) => {
      const info = ctl.info(id);
      return el('div', { class: 'chip' },
        el('span', { class: 'chip-label' }, el('strong', {}, info?.title || domainOf(info?.url ?? '')), el('span', {}, ` · ${t('lentTo', agent.name)}`)),
        el('button', { type: 'button', class: 'link', onclick: () => ctl.revoke(id) }, t('stopLending')));
    });
    lent.replaceChildren(...rows);
    lent.hidden = !rows.length;
  }
  // The card the person answers: once (this turn), always (this site), or no. Silence is a refusal (policy.js).
  function askApproval(site, reason, { always }) {
    return new Promise((resolve) => {
      const done = (answer) => { card.remove(); resolve(answer); };
      const card = el('div', { class: 'notice approval', role: 'alertdialog' },
        el('div', {}, t(`approve_${reason}`, agent.name, new URL(site).host)),
        el('div', { class: 'actions' },
          el('button', { type: 'button', class: 'primary', onclick: () => done('once') }, t('allowOnce')),
          ...(always ? [el('button', { type: 'button', onclick: () => done('always') }, t('allowAlways'))] : []),
          el('button', { type: 'button', onclick: () => done('deny') }, t('deny'))));
      thread.append(card);
      thread.scrollTop = thread.scrollHeight;
    });
  }
  lendBtn.addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true }).catch(() => []);
    if (!tab || !siteOf(tab.url ?? '')) return note(t('lendRefused'));
    if (ctl.ids().includes(tab.id)) return;
    await ctl.lend(tab);
  });
  const empty = el('div', { class: 'notice' }, t('emptyThread', agent.name));
  thread.append(empty);
  input.value = initialText;

  const bubble = (who, text, withPage) => {
    empty.remove();
    const node = el('div', { class: `msg ${who}` }, text);
    if (withPage) node.append(el('div', { class: 'page-tag' }, `📎 ${withPage}`));
    thread.append(node);
    thread.scrollTop = thread.scrollHeight;
    return node;
  };
  const note = (text) => thread.append(el('div', { class: 'notice error' }, text));
  // The generic error, then the daemon's reason under it (text nodes only, never HTML).
  const noteSendFailure = (err) => {
    const box = el('div', { class: 'notice error' }, t('sendFailed'));
    for (const line of failureReasons(err, t)) box.append(el('div', { class: 'reason' }, line));
    thread.append(box);
  };

  input.addEventListener('input', () => {
    const matches = suggestAgents(input.value, agents);
    suggest.replaceChildren(...matches.map((a) => el('button', { type: 'button', onclick: () => {
      openAgent(a, agents);
    } }, `@${a.name}`)));
    suggest.hidden = !matches.length;
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); }
  });

  // Draws the reply of the current turn, live, until the turn ends (a new message, or a reply already under way).
  async function follow(since, reply) {
    // The reply is the finished blocks plus the fragment being drawn.
    let done = '';
    let live = '';
    const paint = () => { reply.textContent = done && live ? `${done}\n\n${live}` : done || live; thread.scrollTop = thread.scrollHeight; };
    abort = new AbortController();
    try {
      await api.streamMission(conn, conversationId, {
        signal: abort.signal,
        since,
        onDelta: (d, mode) => { live = mode === 'replace' ? d : live + d; paint(); },
        onCommand: (command) => ctl.onCommand(command),
        onText: (full) => { done = done ? `${done}\n\n${full}` : full; live = ''; paint(); },
      });
    } catch (err) {
      if (err?.name === 'AbortError') return;
      if (err?.kind === 'unauthorized') return renderFailure(err);
      if (err?.kind === 'gone') { conversationId = undefined; forget(); return note(t('conversationGone')); }
      note(err?.kind === 'unreachable' ? t('daemonUnreachable') : reply.textContent ? t('replyFailed') : t('sendFailed'));
    } finally {
      ctl.endTurn();
      reply.classList.remove('streaming');
      if (!reply.textContent) reply.remove();
      sendBtn.disabled = false;
    }
  }

  const form = el('form', { class: 'composer', onsubmit: async (e) => {
    e.preventDefault();
    const parsed = parseMention(input.value, agents);
    if (parsed.unknown) return note(t('unknownAgent', parsed.unknown));
    if (parsed.agent && parsed.agent.name !== agent.name) {
      // Switching agent starts a fresh thread, carrying the typed text over.
      renderThread(parsed.agent, agents, undefined, parsed.text);
      return;
    }
    const text = parsed.text;
    if (!text) return;
    input.value = '';
    sendBtn.disabled = true;
    const attached = page;
    page = null;
    showChip();
    bubble('user', text, attached && (attached.title || domainOf(attached.url)));
    const reply = bubble('agent streaming', '');
    const sentAt = Date.now();
    let sent;
    try {
      sent = await api.sendMessage(conn, { agent: agent.name, text, conversation: conversationId, pageContext: attached ?? undefined });
    } catch (err) {
      // Nothing was delivered: give back the text and the attached page, to retry.
      if (!input.value) input.value = text;
      if (attached && !page) { page = attached; showChip(); }
      ctl.endTurn();
      reply.remove();
      sendBtn.disabled = false;
      if (err?.kind === 'unauthorized') return renderFailure(err);
      if (err?.kind === 'gone') { conversationId = undefined; forget(); return note(t('conversationGone')); }
      if (err?.kind === 'http') return noteSendFailure(err);
      return note(err?.kind === 'unreachable' ? t('daemonUnreachable') : t('sendFailed'));
    }
    conversationId = sent.mission;
    remember(agent.name, conversationId);
    ctl.setMission(conversationId);
    if (sent.pageTruncated) note(t('pageTruncated'));
    await follow(sentAt - 2000, reply);
  } }, suggest, chip, lent, input, el('div', { class: 'actions' }, el('span', {}, attach, lendBtn), sendBtn));

  const back = el('button', { class: 'link', onclick: renderHome }, `← ${t('back')}`);
  // The agent's earlier conversations, one click away; the latest one is what opening the agent already shows.
  const past = el('div', { class: 'list', hidden: '' });
  past.hidden = true;
  const pastBtn = el('button', { type: 'button', class: 'link', 'aria-expanded': 'false', onclick: async () => {
    past.hidden = !past.hidden;
    pastBtn.setAttribute('aria-expanded', String(!past.hidden));
    pastBtn.textContent = past.hidden ? t('conversationsList') : t('hideConversations');
    if (past.hidden) return;
    past.replaceChildren(el('div', { class: 'notice' }, t('loading')));
    try {
      const rows = await api.listConversations(conn, agent.name, 15);
      past.replaceChildren(...(rows.length ? rows.map((c) =>
        el('button', { class: `row${c.id === conversationId ? ' current' : ''}`, onclick: () => renderThread(agent, agents, c) }, conversationLabel(c)))
        : [el('div', { class: 'notice' }, t('noPastConversations'))]));
    } catch (err) {
      if (err?.kind === 'unauthorized') return renderFailure(err);
      past.replaceChildren(el('div', { class: 'notice error' }, err?.kind === 'unreachable' ? t('daemonUnreachable') : t('recentFailed')));
    }
  } }, t('conversationsList'));
  const fresh = el('button', { type: 'button', class: 'link', id: 'new-conversation', onclick: () => { forget(); renderThread(agent, agents); } }, t('newConversation'));
  show(header(agent.name, el('div', { class: 'lead' }, back, el('h1', {}, agent.name))), el('div', { class: 'bar' }, fresh, pastBtn), past, thread, form);
  input.focus();
  if (conversationId) loadHistory().then(() => {
    // A reply still being written when the thread opens keeps drawing live.
    if (conversationId && isRunning(conversation)) { follow(Date.now(), bubble('agent streaming', '')); }
  });

  // An existing thread opens with what it already says.
  async function loadHistory() {
    try {
      const messages = await api.getHistory(conn, conversationId);
      for (const m of messages) bubble(m.role === 'user' ? 'user' : 'agent', m.text, m.page_attached ? t('pageAttachedEarlier') : '');
    } catch (err) {
      if (err?.kind === 'unauthorized') return renderFailure(err);
      if (err?.kind === 'gone') { conversationId = undefined; forget(); return note(t('conversationGone')); }
      note(err?.kind === 'unreachable' ? t('daemonUnreachable') : t('historyFailed'));
    }
  }
}

// ---- start -----------------------------------------------------------------
async function start() {
  conn = await loadConnection();
  if (!conn) return renderSetup();
  chrome.runtime.sendMessage({ type: 'ensure-offscreen' }).catch(() => {});
  // Back to the conversation that was open when the panel closed.
  const last = (await chrome.storage.session.get(LAST_KEY).catch(() => ({})))[LAST_KEY];
  if (last?.agent && last?.id) {
    try {
      const agents = (await api.listAgents(conn)).flatMap((p) => p.agents ?? []);
      const agent = agents.find((a) => a.name === last.agent);
      if (agent) {
        const known = (await api.listConversations(conn, agent.name, 30).catch(() => [])).find((c) => c.id === last.id);
        return renderThread(agent, agents, known ?? { id: last.id });
      }
    } catch (err) {
      if (err?.kind === 'unauthorized') return renderFailure(err);
    }
  }
  renderHome();
}

// A pairing received from the web app while the panel is open.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes[CONNECTION_KEY]?.newValue && !conn) start();
});

start();
