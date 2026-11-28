// Settings: "Autonomous agents". The agents Timon starts by itself (routines, Kanban tasks, other agents) browse in Chrome
// in windows of their own, in the background of your day. It is OFF until you switch it on here, and everything that
// limits them is decided here, in this Chrome: the daemon only reads how things stand.
import { t } from '../i18n.js';
import { el } from './dom.js';
import { notice } from './frame.js';
import { KEYS, loadSettings, normalizeSite, saveSetting, LABEL_MAX, ACCOUNT_MAX } from '../agents/settings.js';

const check = (id, label, checked, onchange, hint) => {
  const input = el('input', { type: 'checkbox', id });
  input.checked = checked;
  input.addEventListener('change', () => onchange(input.checked));
  return el('label', { class: 'sg-check', for: id }, input, el('span', {}, label, ...(hint ? [el('small', {}, ` ${hint}`)] : [])));
};

// A list of sites with a button to remove each; `entries` is { site: { agent, at } }.
function siteList(key, entries, repaint) {
  const sites = Object.keys(entries).sort();
  if (!sites.length) return [notice(t('agentsNoSites'))];
  return sites.map((site) => el('div', { class: 'sg-rule' },
    el('div', { class: 'sg-rule-text' }, el('strong', {}, site), el('span', {}, [entries[site]?.agent, entries[site]?.at && new Date(entries[site].at).toLocaleString()].filter(Boolean).join(' · '))),
    el('div', { class: 'sg-rule-actions' },
      el('button', { class: 'btn ghost small', type: 'button', 'aria-label': t('agentsRemoveSite', site), onclick: async () => {
        const store = (await chrome.storage.local.get(key))[key] ?? {};
        delete store[site];
        await chrome.storage.local.set({ [key]: store });
        repaint();
      } }, t('agentsRemove')))));
}

export async function agentsSection() {
  const root = el('div', { class: 'section-group', id: 'agents-settings' });

  async function paint() {
    const s = await loadSettings();
    const status = el('div', { class: 'sg-status', role: 'status' });
    const nodes = [
      el('h2', { class: 'eyebrow' }, t('agentsTitle')),
      el('p', { class: 'sg-intro' }, t('agentsIntro')),
      // The warning is not fine print: it is what the switch below means.
      notice(t('agentsWarning'), 'error'),
      check('agents-enabled', t('agentsEnable'), s.enabled, async (on) => { await saveSetting(KEYS.enabled, on); paint(); }),
      check('agents-shared', t('agentsShared'), s.shared, async (on) => { await saveSetting(KEYS.shared, on); paint(); }, t('agentsSharedHint')),
    ];
    if (!s.enabled) {
      root.replaceChildren(...nodes, el('p', { class: 'sg-intro' }, t('agentsOffHint')));
      return;
    }

    const field = (label, control, hint) => el('label', { class: 'sg-field' }, el('span', {}, label), control, ...(hint ? [el('small', {}, hint)] : []));
    const label = el('input', { type: 'text', maxlength: String(LABEL_MAX), autocomplete: 'off', id: 'agents-label' });
    label.value = s.label;
    label.addEventListener('change', async () => { await saveSetting(KEYS.label, label.value.trim()); status.replaceChildren(notice(t('agentsSaved'))); });
    const account = el('input', { type: 'text', maxlength: String(ACCOUNT_MAX), autocomplete: 'off', id: 'agents-account', placeholder: 'name@example.com' });
    account.value = s.account ?? '';
    account.addEventListener('change', async () => { await saveSetting(KEYS.account, account.value.trim()); status.replaceChildren(notice(t('agentsSaved'))); });

    const block = el('form', { class: 'sg-form', id: 'agents-block' });
    const site = el('input', { type: 'text', autocomplete: 'off', spellcheck: 'false', id: 'agents-block-site', placeholder: 'example.com', 'aria-label': t('agentsBlockSite') });
    block.append(field(t('agentsBlockSite'), site, t('agentsBlockHint')), el('div', { class: 'sg-rule-actions' }, el('button', { class: 'btn small', type: 'submit' }, t('agentsBlock'))));
    block.addEventListener('submit', async (e) => {
      e.preventDefault();
      const host = normalizeSite(site.value);
      if (!host) { status.replaceChildren(notice(t('agentsBlockInvalid'), 'error')); return; }
      const store = (await chrome.storage.local.get(KEYS.blocked))[KEYS.blocked] ?? {};
      store[host] = { agent: 'user', at: new Date().toISOString() };
      await chrome.storage.local.set({ [KEYS.blocked]: store });
      paint();
    });

    root.replaceChildren(
      ...nodes,
      status,
      check('agents-paused', t('agentsPause'), s.paused, async (on) => { await saveSetting(KEYS.paused, on); paint(); }, t('agentsPauseHint')),
      field(t('agentsProfileName'), label, t('agentsProfileHint')),
      field(t('agentsAccount'), account, t('agentsAccountHint')),
      check('agents-ask', t('agentsAsk'), s.ask, async (on) => { await saveSetting(KEYS.ask, on); paint(); }, t('agentsAskHint')),
      check('agents-js', t('agentsJavascript'), s.javascript, async (on) => { await saveSetting(KEYS.javascript, on); paint(); }, t('agentsJavascriptHint')),
      el('div', { class: 'section' }, el('h2', { class: 'eyebrow' }, t('agentsBlocked')), block, ...siteList(KEYS.blocked, s.blocked, paint)),
      ...(s.ask || Object.keys(s.approved).length ? [el('div', { class: 'section' }, el('h2', { class: 'eyebrow' }, t('agentsApproved')), ...siteList(KEYS.approved, s.approved, paint))] : []),
      el('p', { class: 'sg-intro' }, t('agentsDebugBar')),
    );
  }

  await paint();
  return root;
}
