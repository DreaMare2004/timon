// Not paired yet: the daemon address and the one-time code.
import { saveConnection } from '../config.js';
import { DEFAULT_BASE_URL, normalizeBaseUrl } from '../pairing.js';
import * as api from '../api.js';
import { t } from '../i18n.js';
import { el, show } from './dom.js';
import { go } from './router.js';
import { state } from './state.js';
import { brand, island, notice } from './frame.js';

export function renderSetup(error) {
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
        state.conn = { baseUrl, token };
        await saveConnection(state.conn);
        await chrome.runtime.sendMessage({ type: 'ensure-offscreen' }).catch(() => {});
        go('home');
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
  show(el('header', { class: 'topbar' }, brand()), island(form));
}
