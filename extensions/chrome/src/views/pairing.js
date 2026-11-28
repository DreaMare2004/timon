// Not paired yet: the daemon address and the one-time code.
import { saveConnection } from '../config.js';
import { DEFAULT_BASE_URL, normalizeBaseUrl } from '../pairing.js';
import { candidateOrigins, findTimon } from '../discovery.js';
import * as api from '../api.js';
import { t } from '../i18n.js';
import { el, show } from './dom.js';
import { go } from './router.js';
import { state } from './state.js';
import { brand, island, notice } from './frame.js';
import { loadSettings } from '../agents/settings.js';
import { requestAndWait } from '../auto-pair.js';

// Welcome screen of an extension installed on its own. It looks for Timon on this computer (the usual ports, and the address the
// person may have set), then pairs in one click: the daemon shows a card to someone already signed in (the Timon app, or the panel of
// a profile that is already paired) and this view only waits for the answer. Nothing is paired without that approval, and no code is
// typed unless the person opens "Advanced".
async function pairWithoutCode(baseUrl) {
  const abort = new AbortController();
  const waiting = el('div', { class: 'setup' },
    el('div', { class: 'hero' }, el('img', { src: '../icons/icon128.png', alt: '' }), el('h1', {}, t('setupTitle')), el('p', {}, t('pairWaiting'))),
    el('button', { class: 'btn ghost', type: 'button', onclick: () => { abort.abort(); renderSetup(); } }, t('pairCancel')));
  show(el('header', { class: 'topbar' }, brand()), island(waiting));
  try {
    const settings = await loadSettings();
    const outcome = await requestAndWait({ api, baseUrl, profileKey: settings.profileKey, label: settings.label, signal: abort.signal });
    if (abort.signal.aborted) return;
    if (outcome.status !== 'approved') return renderSetup(t(outcome.status === 'denied' ? 'pairDenied' : 'pairTimeout'));
    state.conn = { baseUrl, token: outcome.token };
    await saveConnection(state.conn);
    await chrome.runtime.sendMessage({ type: 'ensure-offscreen' }).catch(() => {});
    go('home');
  } catch (err) {
    if (!abort.signal.aborted) renderSetup(err.kind === 'unreachable' ? t('daemonUnreachable') : t('pairingFailed'));
  }
}

export function renderSetup(error) {
  const address = el('input', { id: 'addr', value: DEFAULT_BASE_URL, autocomplete: 'off' });
  const code = el('input', { id: 'code', autocomplete: 'off', inputmode: 'text' });
  const message = notice(error ?? '', 'error');
  message.hidden = !error;
  // What the welcome shows: searching, then either Timon's address with one button, or how to start Timon and a retry.
  const finding = el('div', { class: 'setup-find', id: 'setup-find', role: 'status' }, el('p', {}, t('welcomeSearching')));
  const look = async () => {
    finding.replaceChildren(el('p', {}, t('welcomeSearching')));
    const found = await findTimon(candidateOrigins(address.value, normalizeBaseUrl));
    if (!finding.isConnected) return;
    if (found) {
      finding.replaceChildren(
        el('p', {}, t('welcomeFound', new URL(found).host)),
        el('button', { class: 'btn primary', type: 'button', id: 'welcome-connect', onclick: () => pairWithoutCode(found) }, t('welcomeConnect')),
        el('p', { class: 'sg-intro' }, t('pairAutoHint')));
    } else {
      finding.replaceChildren(
        el('p', {}, t('welcomeNotFound')),
        el('button', { class: 'btn', type: 'button', id: 'welcome-retry', onclick: look }, t('welcomeRetry')));
    }
  };
  // Changing the address in "Advanced" looks again there first.
  address.addEventListener('change', look);
  const form = el(
    'form',
    { class: 'setup', onsubmit: async (e) => {
      e.preventDefault();
      const baseUrl = normalizeBaseUrl(address.value);
      if (!baseUrl || !code.value.trim()) return renderSetup(t('pairingFailed'));
      try {
        const token = await api.pair(baseUrl, code.value.trim());
        state.conn = { baseUrl, token };
        await saveConnection(state.conn);
        await chrome.runtime.sendMessage({ type: 'ensure-offscreen' }).catch(() => {});
        go('home');
      } catch (err) {
        renderSetup(err.kind === 'unreachable' ? t('daemonUnreachable') : t('pairingFailed'));
      }
    } },
    el('div', { class: 'hero' }, el('img', { src: '../icons/icon128.png', alt: '' }), el('h1', {}, t('welcomeTitle')), el('p', {}, t('welcomeIntro'))),
    message,
    finding,
    // Last resort, folded: the address and a one-time code from Timon › Settings › Chrome.
    el('details', { class: 'setup-advanced', id: 'setup-advanced' },
      el('summary', {}, t('welcomeAdvanced')),
      el('p', { class: 'sg-intro' }, t('setupIntro')),
      el('label', {}, t('daemonAddress'), address),
      el('label', {}, t('pairingCode'), code),
      el('button', { class: 'btn', type: 'submit' }, t('connect'))),
  );
  show(el('header', { class: 'topbar' }, brand()), island(form));
  look();
}
