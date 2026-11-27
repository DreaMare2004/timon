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
import { renderMarkdown } from './markdown.js';
import { icon } from './icons.js';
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

// The agent's head, as in the app: its picture, else its emoji, else its initial, on a disc of its colour.
// (The mascot look is not served to the extension: an agent with neither picture nor emoji shows its initial.)
function avatar(agent, size = '') {
  const cls = `avatar${size ? ` ${size}` : ''}`;
  const color = safeColor(agent.color);
  const tint = (node) => { if (color) node.style.setProperty('--agent', color); return node; };
  if (agent.iconUrl && conn) {
    const img = tint(el('img', { class: cls, alt: '' }));
    // The icon is served behind the token: fetched with it, shown from a blob URL.
    api.fetchIcon(conn, agent.iconUrl).then((src) => { if (src) img.src = src; });
    return img;
  }
  return tint(el('span', { class: cls, 'aria-hidden': 'true' }, agent.emoji || agent.name.slice(0, 1).toUpperCase()));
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

// The frame of every view: the Timon mark on the chrome colour, then what the view puts there, then sign-out.
function header(left) {
  const brand = el('div', { class: 'brand' }, el('img', { class: 'logo', src: '../icons/icon48.png', alt: '' }), el('span', { class: 'name' }, 'Timon'));
  const out = el('button', { class: 'icon-btn', type: 'button', title: t('disconnect'), 'aria-label': t('disconnect'), onclick: signOut }, icon('logout'));
  return el('header', { class: 'topbar' }, left ?? brand, out);
}
const island = (...nodes) => el('div', { class: 'island' }, ...nodes);
const notice = (text, kind = '') => el('div', { class: `notice${kind ? ` ${kind}` : ''}` }, ...(kind === 'error' ? [icon('alert')] : []), el('div', {}, text));

// ---- setup (not paired) ----------------------------------------------------
function renderSetup(error) {
  const address = el('input', { id: 'addr', value: DEFAULT_BASE_URL, autocomplete: 'off' });
  const code = el('input', { id: 'code', autocomplete: 'off', inputmode: 'text' });
  const message = notice(error ?? '', 'error');
  message.hidden = !error;
  const form = el(
    'form',
    { class: 'setup', onsubmit: async (e) => {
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
    el('div', { class: 'hero' }, el('img', { src: '../icons/icon128.png', alt: '' }), el('h1', {}, t('setupTitle')), el('p', {}, t('setupIntro'))),
    el('label', {}, t('daemonAddress'), address),
    el('label', {}, t('pairingCode'), code),
    message,
    el('button', { class: 'btn primary', type: 'submit' }, t('connect')),
  );
  show(el('header', { class: 'topbar' }, el('div', { class: 'brand' }, el('img', { class: 'logo', src: '../icons/icon48.png', alt: '' }), el('span', { class: 'name' }, 'Timon'))), island(form));
}

// ---- failures --------------------------------------------------------------
function renderFailure(err, retry) {
  if (err?.kind === 'unauthorized') {
    clearConnection().then(() => { conn = null; renderSetup(t('sessionExpired')); });
    return;
  }
  const text = err?.kind === 'unreachable' ? t('daemonUnreachable') : t('sendFailed');
  show(header(), island(notice(text, 'error'), el('button', { class: 'btn', type: 'button', onclick: retry }, t('retry'))));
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
  const meta = el('span', { class: 'conv-meta' }, ...(when ? [when] : []), ...(isRunning(c) ? [el('span', { class: 'live' }, t('inProgress'))] : []));
  return el('span', { class: 'conv' }, el('span', { class: 'conv-title' }, c.title || c.preview || fallback || t('untitledConversation')), meta);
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
  show(header(), island(el('div', { class: 'loading' }, t('loading'))));
  let projects;
  try {
    projects = await api.listAgents(conn);
  } catch (err) {
    return renderFailure(err, renderHome);
  }
  const agents = projects.flatMap((p) => p.agents ?? []);
  if (!agents.length) return show(header(), island(el('div', { class: 'empty' }, icon('chat'), el('div', {}, t('noAgents')))));
  const search = el('input', { type: 'search', placeholder: t('searchAgents'), 'aria-label': t('searchAgents'), autocomplete: 'off' });
  const recentBox = el('div', { class: 'section' });
  const listBox = el('div', { class: 'section' });
  const paintList = () => {
    const query = search.value.trim();
    const poles = groupByWorkspace(filterGroups(projects, query));
    const named = poles.some((p) => p.workspace);
    const nodes = [];
    for (const pole of poles) {
      // Projects of no pole get a heading only when there are poles to tell them apart from.
      if (pole.workspace) nodes.push(el('h2', { class: 'eyebrow' }, dot(pole.workspace.color), pole.workspace.name));
      else if (named) nodes.push(el('h2', { class: 'eyebrow' }, t('noPole')));
      for (const project of pole.projects) {
        const rows = el('div', { class: 'list' }, ...project.agents.map((a) =>
          el('button', { class: 'row', type: 'button', onclick: () => openAgent(a, agents) }, avatar(a), el('span', { class: 'label' }, a.name))));
        if (!project.name) { nodes.push(rows); continue; }
        const folded = !query && agents.length > FOLD_ABOVE;
        const box = el('details', { class: 'project' }, el('summary', {}, icon('chevron'), project.name, el('span', { class: 'count' }, String(project.agents.length))), rows);
        box.open = !folded;
        nodes.push(box);
      }
    }
    listBox.replaceChildren(...nodes);
  };
  search.addEventListener('input', paintList);
  paintList();
  show(header(), island(el('div', { class: 'search' }, icon('search'), search), el('div', { class: 'scroll' }, recentBox, listBox)));
  try {
    const recent = await api.listConversations(conn, undefined, 10);
    recentBox.append(el('h2', { class: 'eyebrow' }, t('recent')));
    if (!recent.length) recentBox.append(notice(t('noConversations')));
    else recentBox.append(el('div', { class: 'list' }, ...recent.map((c) => {
      const agent = agents.find((a) => a.name === c.agent) ?? { name: c.agent ?? '?' };
      return el('button', { class: 'row', type: 'button', onclick: () => renderThread(agent, agents, c) }, avatar(agent), conversationLabel(c, agent.name));
    })));
  } catch (err) {
    if (err?.kind === 'unauthorized') return renderFailure(err, renderHome);
    recentBox.append(el('h2', { class: 'eyebrow' }, t('recent')), notice(err?.kind === 'unreachable' ? t('daemonUnreachable') : t('recentFailed'), 'error'));
  }
}

// ---- thread ----------------------------------------------------------------
const clock = (at) => new Intl.DateTimeFormat(chrome.i18n.getUILanguage(), { hour: '2-digit', minute: '2-digit' }).format(at);

function renderThread(agent, agents, conversation, initialText = '') {
  abort?.abort();
  endLend();
  let conversationId = conversation?.id;
  if (conversationId) remember(agent.name, conversationId);
  const thread = el('div', { class: 'thread' });
  const input = el('textarea', { rows: '2', placeholder: t('composerPlaceholder') });
  const suggest = el('div', { class: 'suggest', hidden: '' });
  suggest.hidden = true;
  const sendBtn = el('button', { class: 'icon-btn send', type: 'submit', title: t('send'), 'aria-label': t('send') }, icon('send'));
  // The page the person chose to attach: read on click only, sent with the next message.
  let page = null;
  const chip = el('div', { class: 'chip', hidden: '' });
  chip.hidden = true;
  const attach = el('button', { type: 'button', class: 'btn tool', id: 'attach' }, icon('paperclip'), t('attachPage'));
  const showChip = () => {
    chip.hidden = !page;
    if (!page) return chip.replaceChildren();
    const label = el('span', { class: 'chip-label' }, el('strong', {}, page.title || domainOf(page.url)), el('span', {}, ` · ${domainOf(page.url)}${page.selection ? ` · ${t('selectionOnly')}` : ''}${page.truncated ? ` · ${t('pageTruncated')}` : ''}`));
    const remove = el('button', { type: 'button', class: 'icon-btn', title: t('removePage'), 'aria-label': t('removePage'), onclick: () => { page = null; showChip(); } }, icon('close'));
    chip.replaceChildren(icon('paperclip'), label, remove);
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
  const lent = el('div', { class: 'chips', hidden: '' });
  lent.hidden = true;
  const lendBtn = el('button', { type: 'button', class: 'btn tool', id: 'lend' }, icon('tab'), t('lendTab'));
  const ctl = (lendCtl = createLendController({
    agent: agent.name,
    api: { presence: (body) => api.postPresence(conn, body), result: (body) => api.postResult(conn, body) },
    ui: { ask: askApproval, changed: paintLent },
  }));
  if (conversationId) ctl.setMission(conversationId);
  function paintLent() {
    const rows = ctl.ids().map((id) => {
      const info = ctl.info(id);
      return el('div', { class: 'chip lent' }, icon('tab'),
        el('span', { class: 'chip-label' }, el('strong', {}, info?.title || domainOf(info?.url ?? '')), el('span', {}, t('lentTo', agent.name))),
        el('button', { type: 'button', class: 'btn small', onclick: () => ctl.revoke(id) }, t('stopLending')));
    });
    lent.replaceChildren(...rows);
    lent.hidden = !rows.length;
    lendBtn.classList.toggle('on', rows.length > 0);
  }
  // The card the person answers: once (this turn), always (this site), or no. Silence is a refusal (policy.js).
  function askApproval(site, reason, { always }) {
    return new Promise((resolve) => {
      const done = (answer) => { card.remove(); resolve(answer); };
      const card = el('div', { class: 'approval', role: 'alertdialog' },
        el('div', { class: 'ask' }, icon('shield'), el('div', {}, t(`approve_${reason}`, agent.name, new URL(site).host))),
        el('div', { class: 'actions' },
          el('button', { type: 'button', class: 'btn primary small', onclick: () => done('once') }, t('allowOnce')),
          ...(always ? [el('button', { type: 'button', class: 'btn small', onclick: () => done('always') }, t('allowAlways'))] : []),
          el('button', { type: 'button', class: 'btn ghost small', onclick: () => done('deny') }, t('deny'))));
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
  const empty = el('div', { class: 'empty' }, avatar(agent, 'lg'), el('div', { class: 'title' }, agent.name), el('div', {}, t('emptyThread', agent.name)));
  thread.append(empty);
  input.value = initialText;

  const scrollDown = () => { thread.scrollTop = thread.scrollHeight; };
  // One turn: the person's words on the right, the agent's on the left behind its head. `live` turns carry the time.
  const bubble = (who, text, withPage, at) => {
    empty.remove();
    const isUser = who === 'user';
    const msg = el('div', { class: `msg${isUser ? '' : ' md'}` });
    if (isUser) msg.append(text);
    else msg.append(...renderMarkdown(text));
    if (withPage) msg.append(el('div', { class: 'page-tag' }, icon('paperclip'), withPage));
    const stack = el('div', { class: 'stack' }, msg, ...(at ? [el('span', { class: 'stamp' }, clock(at))] : []));
    const turn = el('div', { class: `turn ${isUser ? 'user' : 'agent'}` }, ...(isUser ? [] : [avatar(agent, 'sm')]), stack);
    thread.append(turn);
    scrollDown();
    return { turn, msg, stack };
  };
  const note = (text) => { thread.append(notice(text, 'error')); scrollDown(); };
  // The generic error, then the daemon's reason under it (text nodes only, never HTML).
  const noteSendFailure = (err) => {
    const box = el('div', { class: 'notice error' }, icon('alert'));
    const body = el('div', {}, t('sendFailed'));
    for (const line of failureReasons(err, t)) body.append(el('div', { class: 'reason' }, line));
    box.append(body);
    thread.append(box);
    scrollDown();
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

  // The reply being written: three dots until the first words arrive, then the answer, drawn as it comes.
  const startReply = () => {
    const parts = bubble('agent', '', undefined);
    parts.msg.classList.add('streaming');
    const dots = el('span', { class: 'typing', role: 'status', 'aria-label': t('writing', agent.name) }, el('i'), el('i'), el('i'));
    parts.msg.append(dots);
    scrollDown();
    return { ...parts, dots };
  };

  // Draws the reply of the current turn, live, until the turn ends (a new message, or a reply already under way).
  async function follow(since, reply) {
    // The reply is the finished blocks plus the fragment being drawn.
    let done = '';
    let live = '';
    let text = '';
    const paint = () => {
      text = done && live ? `${done}\n\n${live}` : done || live;
      reply.msg.replaceChildren(...renderMarkdown(text));
      scrollDown();
    };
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
      note(err?.kind === 'unreachable' ? t('daemonUnreachable') : text ? t('replyFailed') : t('sendFailed'));
    } finally {
      ctl.endTurn();
      reply.msg.classList.remove('streaming');
      if (!text) reply.turn.remove();
      else if (!reply.stack.querySelector('.stamp')) reply.stack.append(el('span', { class: 'stamp' }, clock(Date.now())));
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
    bubble('user', text, attached && (attached.title || domainOf(attached.url)), Date.now());
    const reply = startReply();
    const sentAt = Date.now();
    let sent;
    try {
      sent = await api.sendMessage(conn, { agent: agent.name, text, conversation: conversationId, pageContext: attached ?? undefined });
    } catch (err) {
      // Nothing was delivered: give back the text and the attached page, to retry.
      if (!input.value) input.value = text;
      if (attached && !page) { page = attached; showChip(); }
      ctl.endTurn();
      reply.turn.remove();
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
  } }, suggest, el('div', { class: 'chips' }, chip), lent, input, el('div', { class: 'actions' }, el('div', { class: 'tools' }, attach, lendBtn), sendBtn));

  const back = el('button', { class: 'icon-btn', type: 'button', title: t('back'), 'aria-label': t('back'), onclick: renderHome }, icon('back'));
  // The agent's earlier conversations, one click away; the latest one is what opening the agent already shows.
  const past = el('div', { class: 'list', hidden: '' });
  past.hidden = true;
  const pastLabel = el('span', {}, t('conversationsList'));
  const pastBtn = el('button', { type: 'button', class: 'btn ghost small', 'aria-expanded': 'false', onclick: async () => {
    past.hidden = !past.hidden;
    pastBtn.setAttribute('aria-expanded', String(!past.hidden));
    pastLabel.textContent = past.hidden ? t('conversationsList') : t('hideConversations');
    if (past.hidden) return;
    past.replaceChildren(el('div', { class: 'loading' }, t('loading')));
    try {
      const rows = await api.listConversations(conn, agent.name, 15);
      past.replaceChildren(...(rows.length ? rows.map((c) =>
        el('button', { class: `row${c.id === conversationId ? ' current' : ''}`, type: 'button', onclick: () => renderThread(agent, agents, c) }, conversationLabel(c)))
        : [notice(t('noPastConversations'))]));
    } catch (err) {
      if (err?.kind === 'unauthorized') return renderFailure(err);
      past.replaceChildren(notice(err?.kind === 'unreachable' ? t('daemonUnreachable') : t('recentFailed'), 'error'));
    }
  } }, icon('history'), pastLabel);
  const fresh = el('button', { type: 'button', class: 'btn ghost small', id: 'new-conversation', onclick: () => { forget(); renderThread(agent, agents); } }, icon('plus'), t('newConversation'));
  show(
    header(el('div', { class: 'who' }, back, avatar(agent, 'sm'), el('h1', { class: 'name' }, agent.name))),
    island(el('div', { class: 'subbar' }, fresh, pastBtn), past, thread, form),
  );
  input.focus();
  if (conversationId) loadHistory().then(() => {
    // A reply still being written when the thread opens keeps drawing live.
    if (conversationId && isRunning(conversation)) { follow(Date.now(), startReply()); }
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
