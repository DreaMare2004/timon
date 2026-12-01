// What the agent did in the lent tab: a frieze of steps in the conversation, and the History sheet
// (undo the last step, stop everything, save a report). Nodes and text only; everything stays on this machine.
import { buildReport, zip } from '../lend/journal.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';
import { el } from './dom.js';

const clock = (ms) => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

/** The one-line, translated description of a step. Never contains typed text. */
export function describe(e) {
  const { target: x } = e;
  const text = (() => {
    switch (e.action) {
      case 'navigate': return t('step_navigate', e.urlAfter.replace(/^https?:\/\//, '') || x.url?.replace(/^https?:\/\/([^/?#]*).*$/, '$1') || '');
      case 'click': return x.label ? t('step_click', x.label) : t('step_click_plain');
      case 'type': return x.label ? t('step_type', String(x.chars ?? 0), x.label) : t('step_type_plain', String(x.chars ?? 0));
      case 'press': return t('step_press', x.key ?? '');
      case 'scroll': return t('step_scroll', x.direction ?? '');
      case 'undo': return t('step_undo');
      default: return t(`step_${e.action}`);
    }
  })();
  return e.ok ? text : `${text} (${t('step_failed', e.error ?? '')})`;
}

const THUMB = (e) => (e.thumb ? el('img', { class: 'step-thumb', alt: '', src: `data:image/jpeg;base64,${e.thumb}` }) : null);

function stepRow(e, { big = false } = {}) {
  const row = el('div', { class: `step${e.ok ? '' : ' failed'}${e.undone ? ' undone' : ''}`, 'data-step': e.id },
    el('div', { class: 'step-body' },
      el('span', { class: 'step-text' }, describe(e)),
      el('span', { class: 'stamp' }, clock(e.at), ...(e.undone ? [` · ${t('journalUndone')}`] : []))));
  const thumb = THUMB(e);
  if (thumb && big) row.append(thumb);
  else if (thumb) row.prepend(thumb);
  return row;
}

/**
 * `getCtl()` is the lend controller (created after this section). Returns { button, onChange }: `onChange(entry)`
 * is what the controller calls when the journal changes (a new step, a step undone, or null when emptied).
 */
export function createHistorySection({ agent, thread, note, getCtl }) {
  const count = el('span', { class: 'count' });
  const button = el('button', { type: 'button', class: 'btn tool', id: 'journal', hidden: '', onclick: () => open() }, icon('history'), t('journalOpen'), count);
  button.hidden = true;
  let sheet = null;

  // The frieze: consecutive steps share one block of the conversation; a message in between starts a new one.
  const friezeRows = new Map();
  function frieze(e) {
    let block = thread.lastElementChild?.classList.contains('frieze') ? thread.lastElementChild : null;
    if (!block) { block = el('div', { class: 'frieze', role: 'list' }); thread.append(block); }
    const row = stepRow(e);
    row.setAttribute('role', 'listitem');
    block.append(row);
    friezeRows.set(e.id, row);
    thread.scrollTop = thread.scrollHeight;
  }

  function refreshSheet() {
    if (!sheet) return;
    const ctl = getCtl();
    const entries = ctl.journal();
    const plan = ctl.undoPlan();
    sheet.list.replaceChildren(...(entries.length ? entries.slice().reverse().map((e) => stepRow(e, { big: true })) : [el('div', { class: 'empty' }, t('journalEmpty'))]));
    // A step that cannot be undone keeps the button on: pressing it says why, instead of a silent grey button.
    sheet.undo.disabled = !plan;
    sheet.stop.disabled = !ctl.ids().length;
    sheet.report.disabled = !entries.length;
  }

  function onChange(e) {
    const ctl = getCtl();
    const n = ctl?.journal().length ?? 0;
    count.textContent = n ? ` ${n}` : '';
    button.hidden = !n;
    if (!e) { for (const row of friezeRows.values()) row.remove(); friezeRows.clear(); thread.querySelectorAll('.frieze:empty').forEach((b) => b.remove()); }
    else if (friezeRows.has(e.id)) friezeRows.get(e.id).replaceWith((() => { const r = stepRow(e); r.setAttribute('role', 'listitem'); friezeRows.set(e.id, r); return r; })());
    else frieze(e);
    refreshSheet();
  }

  async function undo() {
    const res = await getCtl().undoLast();
    setMessage(res.ok ? t(`undoDone_${res.kind}`) : t(res.reason === 'nothing' ? 'undo_nothing' : `undo_${res.reason}`), !res.ok);
  }
  async function saveReport() {
    const entries = getCtl().journal();
    if (!entries.length) return setMessage(t('reportEmpty'), true);
    const labels = { title: (a) => t('reportTitle', a), generated: t('reportGenerated'), privacy: t('reportPrivacy'), at: t('reportAt'), failed: t('reportFailed'), undone: t('reportUndone'), before: t('reportBefore'), after: t('reportAfter'), capture: t('reportCapture') };
    const { name, files } = buildReport(entries, { agent: agent.name, words: describe, labels });
    // A blob of this extension: downloaded without leaving the machine (the lend's download guard knows it is ours).
    const url = URL.createObjectURL(new Blob([zip(files)], { type: 'application/zip' }));
    const a = el('a', { href: url, download: name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
    setMessage(t('reportDone'), false);
  }
  function setMessage(text, bad) {
    if (!sheet) return note(text);
    sheet.message.textContent = text;
    sheet.message.className = `notice${bad ? ' error' : ''}`;
    sheet.message.hidden = false;
  }

  function close() { sheet?.root.remove(); sheet = null; }
  function open() {
    if (sheet) return;
    const message = el('div', { class: 'notice', role: 'status', hidden: '' });
    message.hidden = true;
    const list = el('div', { class: 'steps' });
    const undoBtn = el('button', { type: 'button', class: 'btn primary small', id: 'journal-undo', onclick: undo }, icon('back'), t('journalUndo'));
    const stop = el('button', { type: 'button', class: 'btn small danger', id: 'journal-stop', onclick: async () => { await getCtl().stopAll(); refreshSheet(); } }, t('journalStopAll'));
    const report = el('button', { type: 'button', class: 'btn small', id: 'journal-report', onclick: saveReport }, t('journalReport'));
    const root = el('div', { class: 'sheet', role: 'dialog', 'aria-label': t('journalTitle') },
      el('div', { class: 'sheet-head' }, el('strong', {}, t('journalTitle')), el('button', { type: 'button', class: 'icon-btn', 'aria-label': t('journalClose'), onclick: close }, icon('close'))),
      el('div', { class: 'sheet-note' }, t('journalPrivacy')),
      el('div', { class: 'actions' }, undoBtn, stop, report),
      message, list);
    root.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    document.getElementById('app').append(root);
    sheet = { root, list, undo: undoBtn, stop, report, message };
    refreshSheet();
    undoBtn.focus();
  }

  return { button, onChange, close, hasSteps: () => !!getCtl()?.journal().length };
}
