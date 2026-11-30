// What the person kept from the web: "Keep this" (a form) and the list to search, reopen, delete and ask an agent about.
import * as api from '../api.js';
import { captureActiveTab } from '../capture.js';
import { buildClip, clipSnippet, composeSynthesis, PENDING_KEY, NOTE_MAX, TITLE_MAX } from '../clips.js';
import { relativeTime } from '../home.js';
import { domainOf } from '../page.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';
import { el, show } from './dom.js';
import { go } from './router.js';
import { state, endLend, forget } from './state.js';
import { header, island, mascotEmpty, notice, renderFailure, accessMessage } from './frame.js';

const back = () => el('button', { class: 'icon-btn', type: 'button', title: t('back'), 'aria-label': t('back'), onclick: () => go('home') }, icon('back'));
const top = (title) => header(el('div', { class: 'brand' }, back(), el('span', { class: 'name' }, title)));
const failureText = (err) => (err?.kind === 'unreachable' ? t('daemonUnreachable') : t('keptFailed'));

/** A page left by the context menu, taken out of the session storage so it opens the form once. */
export async function takePendingClip() {
  const found = (await chrome.storage.session.get(PENDING_KEY).catch(() => ({})))[PENDING_KEY];
  if (found) await chrome.storage.session.remove(PENDING_KEY).catch(() => {});
  return found?.url ? found : null;
}

// ── The form ───────────────────────────────────────────────────────────────

/** `page`: { url, title, selection } of the page to keep; absent, the tab the person is on. */
export async function renderKeep(page) {
  state.abort?.abort();
  endLend();
  forget();
  let target = page;
  if (!target) {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true }).catch(() => []);
    target = { url: tab?.url ?? '', title: tab?.title ?? '', selection: '' };
  }
  const usable = buildClip({ url: target.url }) !== null;
  if (!usable) return show(top(t('keepTitle')), island(notice(t('keepUnavailable'), 'error')));
  const title = el('input', { type: 'text', maxlength: String(TITLE_MAX), value: target.title, 'aria-label': t('keepTitleField') });
  const address = el('div', { class: 'clip-url' }, domainOf(target.url) || target.url);
  const excerpt = el('textarea', { rows: '4', placeholder: t('keepExcerpt'), 'aria-label': t('keepExcerpt') });
  excerpt.value = target.selection;
  const note = el('textarea', { rows: '2', maxlength: String(NOTE_MAX), placeholder: t('keepNote'), 'aria-label': t('keepNote') });
  const project = el('select', { 'aria-label': t('keepProject') }, el('option', { value: '' }, t('keepNoProject')));
  const messages = el('div', { class: 'section' });
  api.listAgents(state.conn).then((groups) => {
    for (const g of groups) if (g.id) project.append(el('option', { value: g.id }, g.name || g.id));
  }).catch(() => {});
  // The selection is read on this click only, like "Attach this page": the form does not ask for access by itself.
  const useSelection = el('button', { type: 'button', class: 'btn tool', onclick: async () => {
    useSelection.disabled = true;
    try {
      const out = await captureActiveTab();
      if (!out.ok) return messages.replaceChildren(notice(accessMessage(out.reason), 'error'));
      excerpt.value = out.context.selection ?? out.context.text?.slice(0, 1500) ?? '';
    } catch {
      messages.replaceChildren(notice(t('attachFailed_failed'), 'error'));
    } finally {
      useSelection.disabled = false;
    }
  } }, icon('paperclip'), t('keepUseSelection'));
  const save = el('button', { class: 'btn primary', type: 'submit' }, icon('bookmark'), t('keepSave'));
  const form = el('form', { class: 'keep', onsubmit: async (e) => {
    e.preventDefault();
    const body = buildClip({ title: title.value, url: target.url, excerpt: excerpt.value, note: note.value, project: project.value });
    if (!body) return;
    save.disabled = true;
    try {
      await api.addClip(state.conn, body);
      renderKept({ saved: true });
    } catch (err) {
      save.disabled = false;
      if (err?.kind === 'unauthorized') return renderFailure(err);
      messages.replaceChildren(notice(err?.code === 'clips_limit' ? t('keepLimit') : failureText(err), 'error'));
    }
  } }, title, address, excerpt, useSelection, note, project, messages, el('div', { class: 'actions' }, el('button', { class: 'btn ghost', type: 'button', onclick: () => go('home') }, t('cancel')), save));
  show(top(t('keepTitle')), island(el('div', { class: 'scroll' }, form)));
  title.focus();
}

// ── The list ───────────────────────────────────────────────────────────────

export async function renderKept({ saved = false } = {}) {
  state.abort?.abort();
  endLend();
  forget();
  const search = el('input', { type: 'search', placeholder: t('keptSearch'), 'aria-label': t('keptSearch'), autocomplete: 'off' });
  const results = el('div', { class: 'list' });
  const status = el('div', { class: 'section kept-status' });
  const picked = new Set();
  let clips = [];
  let seq = 0;

  const asker = el('div', { class: 'ask', hidden: '' });
  asker.hidden = true;
  const paintAsker = () => {
    asker.hidden = clips.length === 0;
    asker.replaceChildren(el('button', { class: 'btn primary', type: 'button', onclick: askAgent }, icon('chat'), picked.size ? t('keptAskSelected', String(picked.size)) : t('keptAskAll')));
  };
  async function askAgent() {
    const chosen = clips.filter((c) => !picked.size || picked.has(c.id));
    if (!chosen.length) return;
    try {
      const groups = await api.listAgents(state.conn);
      const agents = groups.flatMap((g) => g.agents ?? []);
      if (!agents.length) return status.replaceChildren(notice(t('noAgents'), 'error'));
      pickAgent(agents, chosen);
    } catch (err) {
      if (err?.kind === 'unauthorized') return renderFailure(err);
      status.replaceChildren(notice(failureText(err), 'error'));
    }
  }
  // Which agent answers: a plain list, then the conversation opens with the question already sent.
  function pickAgent(agents, chosen) {
    const rows = agents.map((a) => el('button', { class: 'row', type: 'button', onclick: async () => {
      try {
        const sent = await api.sendMessage(state.conn, { agent: a.name, text: composeSynthesis(t('keptAskPrompt'), chosen) });
        // `running`: the question was just sent, so the thread must follow the answer as it is written (as the ask view does).
        go('thread', a, agents, { id: sent.mission, status: 'running' });
      } catch (err) {
        if (err?.kind === 'unauthorized') return renderFailure(err);
        status.replaceChildren(notice(err?.kind === 'http' ? t('sendFailed') : failureText(err), 'error'));
      }
    } }, el('span', { class: 'label' }, a.name)));
    status.replaceChildren(el('h2', { class: 'eyebrow' }, t('keptAskWho')), el('div', { class: 'list' }, ...rows));
  }

  const paint = () => {
    paintAsker();
    if (!clips.length) return results.replaceChildren(mascotEmpty(search.value.trim() ? t('keptNoMatch') : t('keptEmpty')));
    results.replaceChildren(...clips.map((c) => clipRow(c)));
  };
  const clipRow = (c) => {
    const when = relativeTime(c.created_at, Date.now(), chrome.i18n.getUILanguage());
    const check = el('input', { type: 'checkbox', class: 'clip-check', 'aria-label': t('keptSelect') });
    check.checked = picked.has(c.id);
    check.addEventListener('change', () => { if (check.checked) picked.add(c.id); else picked.delete(c.id); paintAsker(); });
    const open = el('button', { type: 'button', class: 'clip-open', title: t('keptOpen'), onclick: () => chrome.tabs.create({ url: c.url }) },
      el('span', { class: 'conv-title' }, c.title), el('span', { class: 'conv-meta' }, [domainOf(c.url), c.project, when].filter(Boolean).join(' · ')),
      ...(clipSnippet(c) ? [el('span', { class: 'clip-snippet' }, clipSnippet(c))] : []));
    const remove = el('button', { type: 'button', class: 'icon-btn', title: t('keptDelete'), 'aria-label': t('keptDelete'), onclick: async () => {
      remove.disabled = true;
      try {
        await api.deleteClip(state.conn, c.id);
        picked.delete(c.id);
        clips = clips.filter((x) => x.id !== c.id);
        paint();
      } catch (err) {
        remove.disabled = false;
        if (err?.kind === 'unauthorized') return renderFailure(err);
        status.replaceChildren(notice(failureText(err), 'error'));
      }
    } }, icon('trash'));
    return el('div', { class: 'clip row' }, check, open, remove);
  };

  async function load() {
    const mine = ++seq;
    try {
      const found = await api.listClips(state.conn, { query: search.value, limit: 50 });
      if (mine !== seq) return; // a newer search is already on its way
      clips = found;
      for (const id of [...picked]) if (!clips.some((c) => c.id === id)) picked.delete(id);
      status.replaceChildren(...(saved ? [notice(t('keptSaved'))] : []));
      saved = false;
      paint();
    } catch (err) {
      if (err?.kind === 'unauthorized') return renderFailure(err, renderKept);
      status.replaceChildren(notice(failureText(err), 'error'));
    }
  }
  let timer = 0;
  search.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(load, 250); });
  const keepHere = el('button', { class: 'btn tool', type: 'button', onclick: () => renderKeep() }, icon('plus'), t('keptKeepThis'));
  show(top(t('keptTitle')), island(el('div', { class: 'search' }, icon('search'), search), el('div', { class: 'scroll' }, keepHere, status, results, asker)));
  load();
}
