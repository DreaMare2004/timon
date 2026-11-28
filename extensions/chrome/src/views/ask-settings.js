// Settings of the ask feature: the selection bubble, site by site. Why per site: the extension declares no content
// script, so each site is a choice the person makes (and Chrome confirms) for that one origin.
import { bubbleOrigin, enableSite, disableSite } from '../ask/sites.js';
import { loadBubbleSettings, loadBubbleSites, saveBubbleSettings } from '../ask/store.js';
import { ENABLED_KEY } from '../newtab/model.js';
import { NEWTAB_PAGE } from '../newtab/takeover.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';
import { el, show } from './dom.js';
import { go } from './router.js';
import { header, island, notice } from './frame.js';

const toggle = (label, checked, onchange, hint) => {
  const box = el('input', { type: 'checkbox', role: 'switch' });
  box.checked = checked;
  box.addEventListener('change', () => onchange(box));
  return el('label', { class: 'setting' }, box, el('span', { class: 'setting-text' }, el('span', { class: 'setting-label' }, label), ...(hint ? [el('span', { class: 'setting-hint' }, hint)] : [])));
};

export async function renderAskSettings() {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true }).catch(() => []);
  const origin = bubbleOrigin(tab?.url);
  const sites = await loadBubbleSites();
  const settings = await loadBubbleSettings();
  const status = el('div', { class: 'section' });
  const redraw = () => renderAskSettings();

  const here = origin
    ? toggle(t('settingsBubbleSite', new URL(origin).hostname), sites.includes(origin), async (box) => {
      if (!box.checked) { await disableSite(origin); return redraw(); }
      const out = await enableSite(origin);
      if (!out.ok) { box.checked = false; status.replaceChildren(notice(t('settingsPermissionDenied'), 'error')); return; }
      redraw();
    }, t('settingsBubbleHelp'))
    : notice(t('settingsNoSiteHere'));
  const inputs = toggle(t('settingsInputs'), settings.inputs, async (box) => { await saveBubbleSettings({ inputs: box.checked }); }, t('settingsInputsHelp'));
  const list = sites.length
    ? el('div', { class: 'list' }, ...sites.map((o) => el('div', { class: 'row site-row' }, el('span', { class: 'label' }, new URL(o).hostname),
      el('button', { class: 'icon-btn', type: 'button', title: t('settingsRemoveSite', new URL(o).hostname), 'aria-label': t('settingsRemoveSite', new URL(o).hostname), onclick: async () => { await disableSite(o); redraw(); } }, icon('close')))))
    : notice(t('settingsNoSites'));

  // Timon in place of Chrome's new tab page: off until the person switches it on (newtab/takeover.js).
  const newtabOn = (await chrome.storage.local.get(ENABLED_KEY))[ENABLED_KEY] === true;
  const newtab = el('div', { class: 'section' }, el('h2', { class: 'eyebrow' }, t('ntSettingsTitle')),
    toggle(t('ntSettingsToggle'), newtabOn, (box) => { chrome.storage.local.set({ [ENABLED_KEY]: box.checked }).catch(() => { box.checked = !box.checked; }); }, t('ntSettingsHelp')),
    el('button', { class: 'btn small', type: 'button', onclick: () => chrome.tabs.create({ url: chrome.runtime.getURL(NEWTAB_PAGE) }) }, t('ntSettingsOpen')));

  const back = el('button', { class: 'icon-btn', type: 'button', title: t('back'), 'aria-label': t('back'), onclick: () => go('home') }, icon('back'));
  show(
    header(el('div', { class: 'who' }, back, el('h1', { class: 'name' }, t('settingsTitle')))),
    island(el('div', { class: 'scroll' }, newtab,
      el('div', { class: 'section' }, el('h2', { class: 'eyebrow' }, t('settingsBubbleTitle')), here, status),
      el('div', { class: 'section' }, inputs),
      el('div', { class: 'section' }, el('h2', { class: 'eyebrow' }, t('settingsSitesTitle')), list))),
  );
}
