// "Ask Timon" from a context-menu click or a captured zone: what is being asked about, which agent, which quick
// instruction. Sending starts the conversation and opens it in the thread, where the answer is drawn.
import * as api from '../api.js';
import { failureReasons } from '../api.js';
import { domainOf } from '../page.js';
import { QUICK_ACTIONS, questionFor, pageContextOf, offerAgents } from '../ask/core.js';
import { clearPending, loadRecents, rememberAgent } from '../ask/store.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';
import { el, show } from './dom.js';
import { go } from './router.js';
import { state } from './state.js';
import { avatar, header, island, notice, renderFailure } from './frame.js';
import { renderHome } from './home.js';

const SNIPPET_MAX = 400;

/** What the panel does with the request waiting for it: an open conversation, or the ask view. */
export async function openPending(pending) {
  chrome.action.setBadgeText({ text: '' }).catch?.(() => {});
  let agents;
  try {
    agents = (await api.listAgents(state.conn)).flatMap((p) => p.agents ?? []);
  } catch (err) {
    return renderFailure(err, () => openPending(pending));
  }
  if (pending.kind === 'open') {
    await clearPending();
    const agent = agents.find((a) => a.name === pending.agent);
    return agent ? go('thread', agent, agents, { id: pending.mission, status: 'running' }) : renderHome();
  }
  // A routine asked to replay a journey: the person lends the tab it opened.
  if (pending.kind === 'replay') return go('replay', pending, agents);
  return renderAsk(pending, agents);
}

// What the question is about, drawn as text or as the picture itself (a data: image, never markup).
function subject(pending) {
  const label = el('div', { class: 'eyebrow' }, t(`askContext_${pending.kind}`), pending.pageUrl ? ` · ${domainOf(pending.pageUrl)}` : '');
  if (pending.kind === 'zone') {
    const img = el('img', { class: 'zone-preview', alt: t('askContext_zone'), src: `data:${pending.image.media_type};base64,${pending.image.data}` });
    return el('div', { class: 'section' }, label, img);
  }
  const text = pending.text.length > SNIPPET_MAX ? `${pending.text.slice(0, SNIPPET_MAX)}…` : pending.text;
  return el('div', { class: 'section' }, label, el('div', { class: 'quote' }, text));
}

export async function renderAsk(pending, agents) {
  const recents = await loadRecents();
  let chosen = agents.find((a) => a.name === recents[0]) ?? (agents.length === 1 ? agents[0] : null);
  const search = el('input', { type: 'search', placeholder: t('searchAgents'), 'aria-label': t('searchAgents'), autocomplete: 'off' });
  const picker = el('div', { class: 'section' });
  const free = el('textarea', { rows: '2', placeholder: t('askFreePlaceholder') });
  const quick = el('div', { class: 'chips-row' });
  const status = el('div', { class: 'section' });
  const busy = (on) => { for (const b of document.querySelectorAll('#ask-view button')) b.disabled = on; };

  const paintPicker = () => {
    const { recent, others } = offerAgents(agents, recents, search.value);
    const row = (a) => el('button', { class: `row${chosen?.name === a.name ? ' current' : ''}`, type: 'button', onclick: () => { chosen = a; paintPicker(); } }, avatar(a, 'sm'), el('span', { class: 'label' }, a.name));
    const nodes = [];
    if (recent.length) nodes.push(el('h2', { class: 'eyebrow' }, t('askRecent')), el('div', { class: 'list' }, ...recent.map(row)));
    if (others.length) nodes.push(...(recent.length ? [el('h2', { class: 'eyebrow' }, t('askAllAgents'))] : []), el('div', { class: 'list' }, ...others.map(row)));
    picker.replaceChildren(...nodes);
  };
  search.addEventListener('input', paintPicker);
  paintPicker();

  async function submit(action) {
    if (!chosen) { search.focus(); return status.replaceChildren(notice(t('askPickAgent'), 'error')); }
    const text = questionFor(action, free.value, chrome.i18n.getMessage);
    if (!text) { free.focus(); return; }
    busy(true);
    status.replaceChildren();
    try {
      const sent = await api.sendMessage(state.conn, {
        agent: chosen.name, text, pageContext: pageContextOf(pending) ?? undefined, image: pending.image,
      });
      await clearPending();
      await rememberAgent(chosen.name);
      go('thread', chosen, agents, { id: sent.mission, status: 'running' });
    } catch (err) {
      busy(false);
      if (err?.kind === 'unauthorized') return renderFailure(err);
      const box = el('div', { class: 'notice error' }, icon('alert'));
      const body = el('div', {}, err?.kind === 'unreachable' ? t('daemonUnreachable') : t('sendFailed'));
      for (const line of failureReasons(err, t)) body.append(el('div', { class: 'reason' }, line));
      box.append(body);
      status.replaceChildren(box);
    }
  }
  for (const a of QUICK_ACTIONS) quick.append(el('button', { class: 'btn tool', type: 'button', onclick: () => submit(a) }, t(`quickLabel_${a}`)));
  const cancel = el('button', { class: 'btn ghost', type: 'button', onclick: async () => { await clearPending(); renderHome(); } }, t('askCancel'));
  const sendOwn = el('button', { class: 'btn primary', type: 'button', onclick: () => submit('free') }, icon('send'), t('send'));
  const view = el('div', { class: 'scroll', id: 'ask-view' },
    subject(pending),
    el('div', { class: 'section' }, el('h2', { class: 'eyebrow' }, t('askPickAgent')), el('div', { class: 'search' }, icon('search'), search), picker),
    el('div', { class: 'section' }, el('h2', { class: 'eyebrow' }, t('askWhat')), quick, free, el('div', { class: 'actions' }, cancel, sendOwn)),
    status);
  show(header(el('h1', { class: 'name' }, t('askTitle'))), island(view));
}
