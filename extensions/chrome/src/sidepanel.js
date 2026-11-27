import { loadConnection, saveConnection, clearConnection, CONNECTION_KEY } from './config.js';
import { DEFAULT_BASE_URL, normalizeBaseUrl } from './pairing.js';
import { parseMention, suggestAgents } from './mention.js';
import * as api from './api.js';
import { errorLabel } from './api.js';
import { captureActiveTab } from './capture.js';
import { domainOf } from './page.js';
import { createLendController } from './lend/controller.js';
import { siteOf } from './lend/policy.js';
import { t } from './i18n.js';

const app = document.getElementById('app');
let conn = null;
let abort = null;
// What the person lent from this conversation. It ends with the conversation: leaving, signing out, closing the panel.
let lendCtl = null;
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

// ---- home: projects -> agents, recent conversations ------------------------
async function renderHome() {
  abort?.abort();
  endLend();
  show(header('Timon'), el('div', { class: 'notice' }, t('loading')));
  let projects;
  try {
    projects = await api.listAgents(conn);
  } catch (err) {
    return renderFailure(err, renderHome);
  }
  const agents = projects.flatMap((p) => p.agents ?? []);
  const body = el('div', { class: 'stack' });
  if (!agents.length) body.append(el('div', { class: 'notice' }, t('noAgents')));
  for (const project of projects) {
    if (!project.agents?.length) continue;
    if (project.name) body.append(el('h2', {}, project.name));
    body.append(el('div', { class: 'list' }, ...project.agents.map((a) =>
      el('button', { class: 'row', onclick: () => renderThread(a, agents) }, avatar(a), a.name))));
  }
  show(header('Timon'), body);
  if (!agents.length) return;
  try {
    const recent = await api.listConversations(conn);
    body.append(el('h2', {}, t('recent')));
    if (!recent.length) body.append(el('div', { class: 'notice' }, t('noConversations')));
    else body.append(el('div', { class: 'list' }, ...recent.slice(0, 10).map((c) => {
      const agent = agents.find((a) => a.name === c.agent) ?? { name: c.agent ?? '?' };
      return el('button', { class: 'row', onclick: () => renderThread(agent, agents, c) }, avatar(agent), c.title || agent.name);
    })));
  } catch (err) {
    if (err?.kind === 'unauthorized') renderFailure(err, renderHome);
  }
}

// ---- thread ----------------------------------------------------------------
function renderThread(agent, agents, conversation, initialText = '') {
  abort?.abort();
  endLend();
  let conversationId = conversation?.id;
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
    const known = errorLabel(err.code);
    const reason = known ? t(known) : err.detail;
    const box = el('div', { class: 'notice error' }, t('sendFailed'));
    if (reason) box.append(el('div', { class: 'reason' }, reason));
    thread.append(box);
  };

  input.addEventListener('input', () => {
    const matches = suggestAgents(input.value, agents);
    suggest.replaceChildren(...matches.map((a) => el('button', { type: 'button', onclick: () => {
      renderThread(a, agents);
    } }, `@${a.name}`)));
    suggest.hidden = !matches.length;
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); }
  });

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
    // The reply is the finished blocks plus the fragment being drawn.
    let done = '';
    let live = '';
    const paint = () => { reply.textContent = done && live ? `${done}\n\n${live}` : done || live; thread.scrollTop = thread.scrollHeight; };
    abort = new AbortController();
    let delivered = false;
    try {
      const sentAt = Date.now();
      const sent = await api.sendMessage(conn, { agent: agent.name, text, conversation: conversationId, pageContext: attached ?? undefined });
      delivered = true;
      conversationId = sent.mission;
      ctl.setMission(conversationId);
      if (sent.pageTruncated) note(t('pageTruncated'));
      await api.streamMission(conn, sent.mission, {
        signal: abort.signal,
        since: sentAt - 2000,
        onDelta: (d, mode) => { live = mode === 'replace' ? d : live + d; paint(); },
        onCommand: (command) => ctl.onCommand(command),
        onText: (full) => { done = done ? `${done}\n\n${full}` : full; live = ''; paint(); },
      });
    } catch (err) {
      if (err?.name === 'AbortError') return;
      if (err?.kind === 'unauthorized') return renderFailure(err);
      if (err?.kind === 'gone') { conversationId = undefined; return note(t('conversationGone')); }
      if (!delivered && !input.value) input.value = text; // nothing left: keep the message to retry
      if (!delivered && err?.kind === 'http') return noteSendFailure(err);
      note(err?.kind === 'unreachable' ? t('daemonUnreachable') : reply.textContent ? t('replyFailed') : t('sendFailed'));
    } finally {
      ctl.endTurn();
      reply.classList.remove('streaming');
      if (!reply.textContent) reply.remove();
      sendBtn.disabled = false;
    }
  } }, suggest, chip, lent, input, el('div', { class: 'actions' }, el('span', {}, attach, lendBtn), sendBtn));

  const back = el('button', { class: 'link', onclick: renderHome }, `← ${t('back')}`);
  show(header(agent.name, el('div', { class: 'lead' }, back, el('h1', {}, agent.name))), thread, form);
  input.focus();
  if (conversationId) loadHistory();

  // An existing thread opens with what it already says.
  async function loadHistory() {
    try {
      const messages = await api.getHistory(conn, conversationId);
      for (const m of messages) bubble(m.role === 'user' ? 'user' : 'agent', m.text, m.page_attached ? t('pageAttachedEarlier') : '');
    } catch (err) {
      if (err?.kind === 'unauthorized') return renderFailure(err);
      if (err?.kind === 'gone') { conversationId = undefined; return note(t('conversationGone')); }
      note(err?.kind === 'unreachable' ? t('daemonUnreachable') : t('historyFailed'));
    }
  }
}

// ---- start -----------------------------------------------------------------
async function start() {
  conn = await loadConnection();
  if (!conn) return renderSetup();
  chrome.runtime.sendMessage({ type: 'ensure-offscreen' }).catch(() => {});
  renderHome();
}

// A pairing received from the web app while the panel is open.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes[CONNECTION_KEY]?.newValue && !conn) start();
});

start();
