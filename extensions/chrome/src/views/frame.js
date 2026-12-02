// The frame of every view: header, island, notices, and the agent's head.
import { clearConnection } from '../config.js';
import { isRemoteBase, originPermission } from '../pairing.js';
import * as api from '../api.js';
import { safeColor } from '../home.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';
import { badgeText } from '../control.js';
import { el, show } from './dom.js';
import { go } from './router.js';
import { state, endLend, forget, trackMascot } from './state.js';
import { createMascot } from '../mascot/draw.js';
import { mascotLookOf } from '../mascot/look.js';
import { DEFAULT_LOOK } from '../mascot/geometry.js';

// The agent's head, as in the app: its mascot (skull, fur, eyes, tool of its `look`), else its picture, its emoji,
// its initial, on a disc of its colour. `live` makes the mascot move with what the agent does (setState).
const SIZES = { '': 36, sm: 28, lg: 72 };
export function liveAvatar(agent, size = '', { live = false, state = null } = {}) {
  const cls = `avatar${size ? ` ${size}` : ''}`;
  const look = mascotLookOf(agent);
  if (look) {
    const m = createMascot({ look, size: SIZES[size] ?? 36, live, state, label: null });
    if (live) trackMascot(m);
    return { node: el('span', { class: `${cls} mascot-head`, 'aria-hidden': 'true' }, m.node), setState: (s) => m.setState(s) };
  }
  const node = plainAvatar(agent, cls);
  // No mascot to move: a soft ring says the agent is busy.
  return { node, setState: (s) => { node.toggleAttribute('data-busy', s !== null && s !== 'idle' && s !== 'sleeping'); } };
}
export const avatar = (agent, size = '') => liveAvatar(agent, size).node;

function plainAvatar(agent, cls) {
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
  // The permission was asked for this one connection: leaving it takes it back.
  if (state.conn && isRemoteBase(state.conn.baseUrl)) await chrome.permissions.remove(originPermission(state.conn.baseUrl)).catch(() => {});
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
  const settings = el('button', { class: 'icon-btn', type: 'button', title: t('settingsOpen'), 'aria-label': t('settingsOpen'), onclick: () => go('settings') }, icon('settings'));
  const tools = el('div', { class: 'topbar-tools' }, ...(state.conn ? [controlButton()] : []), settings, out);
  return el('header', { class: 'topbar' }, left ?? brand(), tools);
}
// The control room's button: its badge counts the cards waiting for an answer, and follows them (`setPending`).
const badges = new Set();
function controlButton() {
  const badge = el('span', { class: 'badge' });
  badges.add(badge);
  paintBadge(badge);
  return el('button', { class: 'icon-btn control-btn', type: 'button', title: t('controlRoom'), 'aria-label': t('controlRoom'), onclick: () => go('control') }, icon('gauge'), badge);
}
const paintBadge = (badge) => { badge.textContent = badgeText(state.pending); badge.hidden = state.pending <= 0; };
export function setPending(count) {
  state.pending = count;
  for (const badge of badges) badge.isConnected ? paintBadge(badge) : badges.delete(badge);
}
/** An empty state with Timon's mascot instead of text alone: `title` (optional), then the sentence that says what to do. */
export function mascotEmpty(text, { title, state = 'sleeping' } = {}) {
  const m = trackMascot(createMascot({ look: DEFAULT_LOOK, size: 72, live: true, state, label: null }));
  return el('div', { class: 'empty illustrated' }, el('span', { class: 'avatar lg mascot-head', 'aria-hidden': 'true' }, m.node), ...(title ? [el('div', { class: 'title' }, title)] : []), el('div', {}, text));
}
export const island = (...nodes) => el('div', { class: 'island' }, ...nodes);
export const notice = (text, kind = '') => el('div', { class: `notice${kind ? ` ${kind}` : ''}` }, ...(kind === 'error' ? [icon('alert')] : []), el('div', {}, text));

/**
 * The text of a refused page access: the message, then a link to the setting that ends the per-site questions
 * ("Allow on all sites"). Other reasons stay plain text. A Node, which notice() and the views' `note` accept.
 */
export function accessMessage(reason) {
  const text = t(`attachFailed_${reason}`);
  return reason === 'denied' ? withAllSitesLink(text) : text;
}

export const withAllSitesLink = (text) => el('span', {}, `${text} `, el('a', { href: '#', class: 'all-sites-link', onclick: (e) => { e.preventDefault(); go('settings'); } }, t('allSitesLink')));

export function renderFailure(err, retry) {
  if (err?.kind === 'unauthorized') {
    clearConnection().then(() => { state.conn = null; go('pairing', t('sessionExpired')); });
    return;
  }
  const text = err?.kind === 'unreachable' ? t('daemonUnreachable') : t('sendFailed');
  show(header(), island(notice(text, 'error'), el('button', { class: 'btn', type: 'button', onclick: retry }, t('retry'))));
}
