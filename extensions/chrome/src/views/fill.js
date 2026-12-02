// "Fill with Timon": the agent proposes values for the form of the active tab, they are put in the page highlighted,
// and a card lists each one to edit or ignore. Nothing is submitted: the person sends the form themselves.
import { detectForm, extractForm, applyValues, restoreValues } from '../formfill/tab.js';
import { buildFillRequest, extractJson, validateProposal, validateValue } from '../formfill/proposal.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';
import { el } from './dom.js';
import { accessMessage } from './frame.js';

// The control that shows (and edits) the proposed value of one field. `onValue(value)` gets what the person chose.
function control(field, value, onValue) {
  let node;
  if (field.type === 'checkbox') {
    node = el('input', { type: 'checkbox', 'aria-label': field.label });
    node.checked = value === true;
    node.addEventListener('change', () => onValue(node.checked));
  } else if (field.type === 'select' || field.type === 'radio') {
    node = el('select', { 'aria-label': field.label }, ...field.options.map((o) => el('option', { value: o.value }, o.label || o.value)));
    node.value = value;
    node.addEventListener('change', () => onValue(node.value));
  } else {
    node = el(field.type === 'textarea' ? 'textarea' : 'input', field.type === 'textarea' ? { rows: '3', 'aria-label': field.label } : { type: 'text', 'aria-label': field.label });
    node.value = String(value);
    node.addEventListener('change', () => onValue(node.value));
  }
  return node;
}

/**
 * The button of a thread and what follows it. `ask(text, shown)` sends the request in the conversation and resolves
 * with { text, hide } (the agent's complete answer, '' when it failed; hide removes the raw reply); `note(text)` posts an error in the thread. The button stays
 * hidden unless the active tab has a form (or the panel cannot tell yet: the access is then asked on the click).
 */
export function createFillSection({ agent, thread, note, ask }) {
  const button = el('button', { type: 'button', class: 'btn tool', id: 'fill', hidden: '' }, icon('form'), t('fillForm'));
  button.hidden = true;
  let busy = false;

  const refresh = async () => {
    if (!button.isConnected && button.dataset.shown) return stopWatching();
    const verdict = await detectForm();
    button.hidden = verdict === 'no';
    button.dataset.shown = '1';
  };
  const onActivated = () => { refresh(); };
  // A tab fires onUpdated for every title and icon change: only a finished load can bring a form.
  const onUpdated = (_id, info) => { if (info?.status === 'complete') refresh(); };
  const stopWatching = () => {
    chrome.tabs.onActivated.removeListener(onActivated);
    chrome.tabs.onUpdated.removeListener(onUpdated);
  };
  chrome.tabs.onActivated.addListener(onActivated);
  chrome.tabs.onUpdated.addListener(onUpdated);
  refresh();

  button.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    button.disabled = true;
    try {
      const read = await extractForm();
      if (!read.ok) return note(read.reason === 'noForm' ? t('fillNoForm') : accessMessage(read.reason));
      const text = buildFillRequest(read.form);
      if (!text) return note(t('fillTooBig'));
      const answer = await ask(text, t('fillAsked', String(read.form.fields.length)));
      if (!answer.text) return;
      const checked = validateProposal(extractJson(answer.text), read.form.fields);
      if (!checked || (!checked.proposals.length && !checked.rejected.length)) return note(t('fillNoProposal'));
      // The proposal has its own card: the raw answer would only repeat it.
      answer.hide();
      await review(read, checked);
    } catch {
      note(t('fillFailed'));
    } finally {
      busy = false;
      button.disabled = false;
    }
  });

  async function review(read, { proposals, rejected }) {
    const target = { tabId: read.tabId, origin: read.origin };
    const fields = new Map(read.form.fields.map((f) => [f.id, f]));
    const card = el('div', { class: 'fill-review', role: 'group', 'aria-label': t('fillReviewTitle') });
    const rows = el('div', { class: 'fill-rows' });
    const status = el('div', { class: 'fill-status', role: 'status' });
    const undoAll = el('button', { type: 'button', class: 'btn small' }, icon('undo'), t('fillUndoAll'));
    const state = new Map(); // id -> { value, active }

    const refreshStatus = () => {
      const active = [...state.values()].filter((s) => s.active).length;
      status.textContent = active ? t('fillStatus', String(active)) : t('fillNothingLeft');
      undoAll.disabled = active === 0;
    };
    const put = async (id) => {
      const s = state.get(id);
      const out = s.active ? await applyValues(chrome, target, [{ id, value: s.value }]) : await restoreValues(chrome, target, [id]);
      if (!out) { s.row.classList.add('stale'); s.msg.textContent = t('fillPageChanged'); return false; }
      if (out.missing?.length) { s.row.classList.add('stale'); s.msg.textContent = t('fillFieldGone'); return false; }
      s.row.classList.remove('stale');
      s.msg.textContent = '';
      return true;
    };

    for (const { id, value } of proposals) {
      const field = fields.get(id);
      const msg = el('div', { class: 'fill-msg', role: 'alert' });
      const toggle = el('button', { type: 'button', class: 'btn ghost small' }, t('fillIgnore'));
      const input = control(field, value, async (next) => {
        const verdict = validateValue(field, next);
        if (!('value' in verdict)) { msg.textContent = t(`fillInvalid_${verdict.reason}`); return; }
        entry.value = verdict.value;
        entry.active = true;
        toggle.textContent = t('fillIgnore');
        row.classList.remove('ignored');
        await put(id);
        refreshStatus();
      });
      const row = el('div', { class: 'fill-row' }, el('div', { class: 'fill-label' }, field.label || id, ...(field.required ? [el('span', { class: 'fill-req', title: t('fillRequired') }, '*')] : [])), input, el('div', { class: 'fill-actions' }, toggle), msg);
      const entry = { value, active: true, row, msg };
      state.set(id, entry);
      toggle.addEventListener('click', async () => {
        entry.active = !entry.active;
        row.classList.toggle('ignored', !entry.active);
        toggle.textContent = t(entry.active ? 'fillIgnore' : 'fillUse');
        await put(id);
        refreshStatus();
      });
      rows.append(row);
    }
    for (const { id, reason } of rejected) {
      const field = fields.get(id);
      rows.append(el('div', { class: 'fill-row rejected' }, el('div', { class: 'fill-label' }, field?.label || id), el('div', { class: 'fill-msg' }, t(`fillInvalid_${reason}`))));
    }

    undoAll.addEventListener('click', async () => {
      const out = await restoreValues(chrome, target, null);
      for (const s of state.values()) { s.active = false; s.row.classList.add('ignored'); }
      rows.querySelectorAll('button,input,select,textarea').forEach((b) => { b.disabled = true; });
      status.textContent = out ? t('fillRestored') : t('fillPageChanged');
      undoAll.disabled = true;
    });

    const initial = await applyValues(chrome, target, proposals);
    if (!initial) return note(t('fillPageChanged'));
    for (const id of initial.missing ?? []) {
      const s = state.get(id);
      if (s) { s.active = false; s.row.classList.add('stale'); s.msg.textContent = t('fillFieldGone'); }
    }
    const leftOut = read.form.excluded?.length ?? 0;
    card.append(
      el('div', { class: 'fill-head' }, icon('form'), el('div', {}, el('strong', {}, t('fillReviewTitle')), el('div', { class: 'fill-hint' }, t('fillNotSubmitted', agent.name)))),
      rows,
      ...(leftOut ? [el('div', { class: 'fill-hint' }, t('fillLeftOut', String(leftOut)))] : []),
      status,
      el('div', { class: 'actions' }, undoAll),
    );
    refreshStatus();
    thread.append(card);
    // The card opens at its top: the person reads the proposal from its first field.
    card.scrollIntoView({ block: 'start' });
  }

  return { button };
}
