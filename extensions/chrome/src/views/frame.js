// The frame of every view: header, island, notices, and the agent's head.
import { clearConnection } from '../config.js';
import * as api from '../api.js';
import { safeColor } from '../home.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';
import { el, show } from './dom.js';
import { go } from './router.js';
import { state, endLend, forget } from './state.js';

// The agent's head, as in the app: its picture, else its emoji, else its initial, on a disc of its colour.
export function avatar(agent, size = '') {
  const cls = `avatar${size ? ` ${size}` : ''}`;
  const color = safeColor(agent.color);
  const tint = (node) => { if (color) node.style.setProperty('--agent', color); return node; };
  if (agent.iconUrl && state.conn) {
    const img = tint(el('img', { class: cls, alt: '' }));
    // The icon is served behind the token: fetched with it, shown from a blob URL.
    api.fetchIcon(state.conn, agent.iconUrl).then((src) => { if (src) img.src = src; });
    return img;
  }
  return tint(el('span', { class: cls, 'aria-hidden': 'true' }, agent.emoji || agent.name.slice(0, 1).toUpperCase()));
}

export async function signOut() {
  state.abort?.abort();
  endLend();
  await chrome.runtime.sendMessage({ type: 'sign-out' }).catch(() => {});
  forget();
  await clearConnection();
  state.conn = null;
  go('pairing');
}

export const brand = () => el('div', { class: 'brand' }, el('img', { class: 'logo', src: '../icons/icon48.png', alt: '' }), el('span', { class: 'name' }, 'Timon'));

// The Timon mark on the chrome colour, then what the view puts there, then sign-out.
export function header(left) {
  const out = el('button', { class: 'icon-btn', type: 'button', title: t('disconnect'), 'aria-label': t('disconnect'), onclick: signOut }, icon('logout'));
  return el('header', { class: 'topbar' }, left ?? brand(), out);
}
export const island = (...nodes) => el('div', { class: 'island' }, ...nodes);
export const notice = (text, kind = '') => el('div', { class: `notice${kind ? ` ${kind}` : ''}` }, ...(kind === 'error' ? [icon('alert')] : []), el('div', {}, text));

export function renderFailure(err, retry) {
  if (err?.kind === 'unauthorized') {
    clearConnection().then(() => { state.conn = null; go('pairing', t('sessionExpired')); });
    return;
  }
  const text = err?.kind === 'unreachable' ? t('daemonUnreachable') : t('sendFailed');
  show(header(), island(notice(text, 'error'), el('button', { class: 'btn', type: 'button', onclick: retry }, t('retry'))));
}
