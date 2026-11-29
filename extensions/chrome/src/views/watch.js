// Watching pages: the list of what is watched, and the form that starts a watch from the page the person is on.
// The checks themselves run at Timon (public pages) or in the background of this Chrome (src/watch/runner.js).
import * as api from '../api.js';
import { relativeTime } from '../home.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';
import { siteOf } from '../lend/policy.js';
import { parsePrice } from '../watch/price.js';
import { watchPageScript } from '../watch/page-script.js';
import { el, show } from './dom.js';
import { go } from './router.js';
import { state, endLend, forget } from './state.js';
import { header, island, mascotEmpty, notice, renderFailure, withAllSitesLink } from './frame.js';
import { ensureOrigins } from '../all-sites.js';

const INTERVALS = [15, 30, 60, 180, 360, 720, 1440];
const KNOWN_ERRORS = new Set(['blocked_destination', 'login_required', 'http_error', 'not_html', 'too_large', 'fetch_failed', 'element_not_found', 'selector_unsupported']);
/** The conditions that make sense for each kind of target. */
const CONDITIONS = { page: ['change', 'contains', 'not_contains'], element: ['change', 'below', 'contains', 'not_contains'], price: ['change', 'below'] };

const reasonLabel = (code) => t(KNOWN_ERRORS.has(code) ? `watchErr_${code}` : 'watchErr_generic');
const backButton = (to) => el('button', { class: 'icon-btn', type: 'button', title: t('back'), 'aria-label': t('back'), onclick: to }, icon('back'));
const title = (text, to) => el('div', { class: 'who' }, backButton(to), el('div', { class: 'who-text' }, el('h1', { class: 'name' }, text)));

/** What a watch says in one line: the condition, then how often. */
export const summaryOf = (w) => `${t(`watchCond_${w.condition}`, w.value ?? '')} · ${t(`interval_${w.interval_min}`)}`;

function watchCard(w, refresh) {
  const language = chrome.i18n.getUILanguage();
  const last = w.last_error
    ? el('div', { class: 'watch-last bad' }, reasonLabel(w.last_error))
    : el('div', { class: 'watch-last' }, w.last_check_at ? `${w.last_excerpt ?? ''} · ${relativeTime(w.last_check_at, Date.now(), language)}` : t('watchNotRead'));
  const act = (fn) => async () => {
    try { await fn(); } catch (err) { if (err?.kind === 'unauthorized') return renderFailure(err, refresh); }
    refresh();
  };
  const del = el('button', { type: 'button', class: 'btn ghost small' }, t('watchDelete'));
  let armed = false;
  del.addEventListener('click', () => {
    // A second click confirms: a watch is not worth a dialog, but is not worth losing by a stray click either.
    if (!armed) { armed = true; del.textContent = t('watchConfirmDelete'); del.classList.add('danger'); return; }
    act(() => api.deleteWatch(state.conn, w.id))();
  });
  const where = w.mode === 'browser' ? [el('span', { class: 'tag' }, t('watchBrowserBadge'))] : [];
  return el('div', { class: `watch${w.alert?.pending ? ' fired' : ''}${w.paused ? ' paused' : ''}` },
    el('div', { class: 'watch-title' }, el('strong', {}, w.name), ...(w.paused ? [el('span', { class: 'tag' }, t('watchPaused'))] : []), ...where),
    el('div', { class: 'watch-meta' }, summaryOf(w)),
    last,
    el('div', { class: 'watch-actions' },
      ...(w.mode === 'daemon' ? [el('button', { type: 'button', class: 'btn small', onclick: act(() => api.checkWatch(state.conn, w.id)) }, t('watchCheckNow'))] : []),
      el('button', { type: 'button', class: 'btn small', onclick: act(() => api.setWatchPaused(state.conn, w.id, !w.paused)) }, w.paused ? t('watchResume') : t('watchPause')),
      del));
}

export async function renderWatches() {
  state.abort?.abort();
  endLend();
  forget();
  const top = () => header(title(t('watchesTitle'), () => go('home')));
  show(top(), island(el('div', { class: 'loading' }, t('loading'))));
  let watches;
  try {
    watches = await api.listWatches(state.conn);
  } catch (err) {
    return renderFailure(err, renderWatches);
  }
  const add = el('button', { type: 'button', class: 'btn primary', onclick: renderWatchForm }, icon('plus'), t('watchThisPage'));
  const body = watches.length
    ? el('div', { class: 'list' }, ...watches.map((w) => watchCard(w, renderWatches)))
    : mascotEmpty(t('watchNone'));
  show(top(), island(el('div', { class: 'scroll' }, body), el('div', { class: 'watch-bar' }, add)));
}

// ── The form ──────────────────────────────────────────────────────────────

const field = (label, control) => el('label', {}, label, control);
const choice = (name, value, label, checked, disabled = false) => {
  const input = el('input', { type: 'radio', name, value });
  input.checked = checked;
  input.disabled = disabled;
  return { input, node: el('label', { class: `choice${disabled ? ' off' : ''}` }, input, el('span', {}, label)) };
};
const select = (options, selected) => {
  const node = el('select', {}, ...options.map(([value, label]) => el('option', { value }, label)));
  node.value = String(selected);
  return node;
};

async function readTab(tabId, args) {
  const [injected] = await chrome.scripting.executeScript({ target: { tabId }, func: watchPageScript, args });
  return injected?.result ?? null;
}

export async function renderWatchForm() {
  state.abort?.abort();
  const top = () => header(title(t('watchThisPage'), renderWatches));
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true }).catch(() => []);
  const site = tab ? siteOf(tab.url ?? '') : null;
  if (!tab || !site) return show(top(), island(notice(t('watchNeedsPage'))));
  let agents = [];
  try { agents = (await api.listAgents(state.conn)).flatMap((p) => p.agents ?? []); } catch (err) { if (err?.kind === 'unauthorized') return renderFailure(err, renderWatchForm); }
  let seen = { title: tab.title ?? '', prices: [] };
  try { seen = { ...seen, ...(await readTab(tab.id, ['detect'])) }; } catch { /* a page we cannot script: whole page or element by hand */ }

  let target = 'page';
  let picked = null;
  let price = seen.prices[0] ?? null;
  const name = el('input', { type: 'text', maxlength: '120', value: (seen.title || new URL(site).host).slice(0, 120), 'aria-label': t('watchName') });
  const what = [
    choice('what', 'page', t('watchWhole'), true),
    choice('what', 'element', t('watchElement'), false),
    choice('what', 'price', t('watchPrice'), false, !seen.prices.length),
  ];
  const pointBtn = el('button', { type: 'button', class: 'btn tool' }, t('watchPoint'));
  const pointed = el('div', { class: 'watch-picked' });
  const elementBox = el('div', { class: 'sub', hidden: '' }, pointBtn, pointed);
  const priceBox = el('div', { class: 'sub', hidden: '' }, ...seen.prices.map((p, i) => {
    const c = choice('which', String(i), p.text, i === 0);
    c.input.addEventListener('change', () => { price = p; });
    return c.node;
  }));
  const condition = select([], 'change');
  const value = el('input', { type: 'text', autocomplete: 'off', 'aria-label': t('watchValue') });
  const interval = select(INTERVALS.map((m) => [String(m), t(`interval_${m}`)]), 60);
  const agent = select([['', t('watchNotifyOnly')], ...agents.map((a) => [a.name, a.name])], '');
  const how = [choice('how', 'daemon', t('watchHowDaemon'), true), choice('how', 'browser', t('watchHowBrowser'), false)];
  const problem = el('div', { class: 'notice error', hidden: '' });
  const submit = el('button', { type: 'button', class: 'btn primary' }, t('watchStart'));

  const chosen = (group) => group.find((c) => c.input.checked)?.input.value;
  const fail = (text) => { problem.replaceChildren(icon('alert'), el('div', {}, text)); problem.hidden = false; submit.disabled = false; };
  const repaint = () => {
    target = chosen(what);
    elementBox.hidden = target !== 'element';
    priceBox.hidden = target !== 'price';
    const wanted = CONDITIONS[target];
    const current = wanted.includes(condition.value) ? condition.value : 'change';
    condition.replaceChildren(...wanted.map((c) => el('option', { value: c }, t(`condOption_${c}`))));
    condition.value = current;
    value.hidden = condition.value === 'change';
    value.placeholder = t(condition.value === 'below' ? 'watchLimitPlaceholder' : 'watchTextPlaceholder');
    value.inputMode = condition.value === 'below' ? 'decimal' : 'text';
  };
  for (const c of what) c.input.addEventListener('change', repaint);
  condition.addEventListener('change', repaint);
  repaint();

  // Pointing: the page waits for a click; this button then ends it. The person may also press Esc on the page.
  let pointing = false;
  pointBtn.addEventListener('click', async () => {
    if (pointing) { await readTab(tab.id, ['cancelPick']).catch(() => {}); return; }
    pointing = true;
    pointBtn.textContent = t('watchPointing');
    try {
      const answer = await readTab(tab.id, ['pick']);
      if (answer) { picked = answer; pointed.textContent = t('watchPicked', answer.text || answer.selector); }
    } catch { fail(t('watchNeedsPage')); }
    pointing = false;
    pointBtn.textContent = t('watchPoint');
  });

  submit.addEventListener('click', async () => {
    problem.hidden = true;
    const selector = target === 'element' ? picked?.selector : target === 'price' ? price?.selector : undefined;
    if (target !== 'page' && !selector) return fail(t(target === 'element' ? 'watchPickFirst' : 'watchNoPrice'));
    const needsValue = condition.value !== 'change';
    const text = value.value.trim();
    if (needsValue && !text) return fail(t('watchValueFirst'));
    if (condition.value === 'below' && parsePrice(text) === null) return fail(t('watchValueNumber'));
    const body = {
      name: name.value.trim() || new URL(site).host, url: tab.url, mode: chosen(how), target, condition: condition.value,
      interval_min: Number(interval.value), ...(selector ? { selector } : {}), ...(needsValue ? { value: condition.value === 'below' ? String(parsePrice(text)) : text } : {}),
      ...(agent.value ? { agent: agent.value } : {}),
    };
    submit.disabled = true;
    try {
      if (body.mode === 'browser') {
        // Chrome asks for a site's permission only inside the click that wants it: nothing awaited before this.
        const granted = await ensureOrigins([`${site}/*`]);
        if (!granted) return fail(withAllSitesLink(t('watchNoPermission')));
        const reading = await readTab(tab.id, ['read', { target, selector: selector ?? null }]);
        if (!reading?.found) return fail(reasonLabel('element_not_found'));
        body.reading = { text: reading.text };
      }
      await api.createWatch(state.conn, body);
      renderWatches();
    } catch (err) {
      if (err?.kind === 'unauthorized') return renderFailure(err, renderWatchForm);
      if (err?.kind === 'unreachable') return fail(t('daemonUnreachable'));
      if (err?.code === 'watch_unreadable') {
        // Timon cannot read it from here: offer the person's own Chrome, which has their session.
        how[1].input.checked = true;
        return fail(`${reasonLabel(err.reason)} ${t('watchTryBrowser')}`);
      }
      fail(err?.code === 'watches_limit' ? t('watchLimit') : t('watchErr_generic'));
    }
  });

  show(top(), island(el('div', { class: 'scroll watch-form' },
    field(t('watchName'), name),
    el('div', { class: 'section' }, el('h2', { class: 'eyebrow' }, t('watchWhat')), ...what.map((c) => c.node), elementBox, priceBox),
    el('div', { class: 'section' }, el('h2', { class: 'eyebrow' }, t('watchWhen')), condition, value),
    field(t('watchEvery'), interval),
    field(t('watchTell'), agent),
    el('div', { class: 'section' }, el('h2', { class: 'eyebrow' }, t('watchHow')), ...how.map((c) => c.node)),
    problem), el('div', { class: 'watch-bar' }, submit)));
}
