// "Compare tabs": pick several open tabs, read them on the click, send them to the agent with a comparison
// instruction, and offer the table of the answer as Markdown or CSV. Nothing is read before the click.
import { listComparableTabs, captureTabs, extractTables, tableToCsv, tableToMarkdown } from '../compare.js';
import { PAGES_MAX, domainOf } from '../page.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';
import { el } from './dom.js';

/** Hands a text to the browser as a file (a Blob behind a temporary link): no permission, no network. */
function download(name, mime, content) {
  const url = URL.createObjectURL(new Blob([content], { type: `${mime};charset=utf-8` }));
  const link = el('a', { href: url, download: name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Under an answer: one row of export buttons per table it contains (none when it has no table). */
export function tableExports(text) {
  const tables = extractTables(text);
  return tables.map((table, i) => {
    const label = tables.length > 1 ? el('span', { class: 'export-label' }, t('exportTable', String(i + 1))) : null;
    const suffix = tables.length > 1 ? `-${i + 1}` : '';
    const md = el('button', { type: 'button', class: 'btn ghost small', onclick: () => download(`comparison${suffix}.md`, 'text/markdown', tableToMarkdown(table)) }, t('exportMarkdown'));
    const csv = el('button', { type: 'button', class: 'btn ghost small', onclick: () => download(`comparison${suffix}.csv`, 'text/csv', tableToCsv(table)) }, t('exportCsv'));
    return el('div', { class: 'exports' }, ...(label ? [label] : []), md, csv);
  });
}

/**
 * The picker. `send(pages)` is called with the page_context array once the tabs are read; `note(text)` shows an
 * error line in the thread. Returns { button, panel }: the thread puts them in its composer.
 */
export function createCompareSection({ note, send }) {
  const panel = el('div', { class: 'compare', hidden: '' });
  panel.hidden = true;
  const button = el('button', { type: 'button', class: 'btn tool', id: 'compare', 'aria-expanded': 'false' }, icon('tab'), t('compareTabs'));
  const close = () => { panel.hidden = true; button.setAttribute('aria-expanded', 'false'); panel.replaceChildren(); };

  async function open() {
    panel.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    let found;
    try {
      found = await listComparableTabs();
    } catch {
      close();
      return note(t('attachFailed_failed'));
    }
    if (found.tabs.length < 2) {
      panel.replaceChildren(el('div', { class: 'compare-note' }, t('compareNoTabs')), el('div', { class: 'compare-actions' }, el('button', { type: 'button', class: 'btn ghost small', onclick: close }, t('compareCancel'))));
      return;
    }
    const boxes = found.tabs.map((tab) => {
      const box = el('input', { type: 'checkbox', value: String(tab.id) });
      box.checked = found.selected.includes(tab.id);
      return { tab, box };
    });
    const message = el('div', { class: 'compare-note', role: 'status' });
    const checked = () => boxes.filter((b) => b.box.checked);
    // The cap is the daemon's: past it, the other boxes wait until one is unticked.
    const refresh = () => { const full = checked().length >= PAGES_MAX; for (const b of boxes) b.box.disabled = full && !b.box.checked; };
    for (const b of boxes) b.box.addEventListener('change', refresh);
    refresh();
    const go = el('button', { type: 'button', class: 'btn primary small' }, t('compareGo'));
    const cancel = el('button', { type: 'button', class: 'btn ghost small', onclick: close }, t('compareCancel'));
    go.addEventListener('click', async () => {
      const chosen = checked().map((b) => b.tab);
      if (chosen.length < 2) { message.textContent = t('compareNeedTwo'); return; }
      go.disabled = true;
      cancel.disabled = true;
      message.textContent = t('compareReading');
      let out;
      try {
        out = await captureTabs(chosen);
      } catch {
        close();
        return note(t('attachFailed_failed'));
      }
      close();
      if (out.skipped.length) note(t('compareSkipped', out.skipped.map((s) => s.tab.title || domainOf(s.tab.url)).join(', ')));
      if (out.pages.length < 2) return note(t('compareTooFew'));
      send(out.pages);
    });
    panel.replaceChildren(
      el('div', { class: 'compare-title' }, t('comparePickerTitle')),
      el('div', { class: 'compare-note' }, t('compareHint')),
      el('div', { class: 'compare-list' }, ...boxes.map(({ tab, box }) =>
        el('label', { class: 'compare-row' }, box, el('span', { class: 'compare-text' }, el('strong', {}, tab.title || domainOf(tab.url)), el('span', {}, domainOf(tab.url)))))),
      message,
      el('div', { class: 'compare-actions' }, cancel, go),
    );
  }

  button.addEventListener('click', () => (panel.hidden ? open() : close()));
  return { button, panel };
}
