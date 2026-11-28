// "Suggested actions": from the address and title of the active tab (never its content), one to three things
// worth doing here, each already set with an agent, an instruction and "attach the page". The page is read only
// when the person clicks, by the thread that opens (capture.js).
import * as api from '../api.js';
import { domainOf, classifyTabUrl } from '../page.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';
import { suggestionsFor, effectiveRules, suggestible } from '../suggest-rules.js';
import { loadRules } from '../suggest-store.js';
import { el } from './dom.js';
import { go } from './router.js';
import { state } from './state.js';
import { liveAvatar } from './frame.js';

const CANDIDATES_SHOWN = 12;
// Sites whose suggestion the person hid, until the panel closes.
const hidden = new Set();

async function activeTab() {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  return tab?.url && classifyTabUrl(tab.url).ok && suggestible(tab.url, state.conn?.baseUrl) ? { url: tab.url, title: tab.title ?? '' } : null;
}

/** Calls `onChange` when the person switches tab or the active tab navigates; returns the function that stops it. */
function watchTab(onChange) {
  const changed = () => onChange();
  const updated = (_id, info) => { if (info.url || info.title || info.status === 'complete') onChange(); };
  chrome.tabs.onActivated.addListener(changed);
  chrome.tabs.onUpdated.addListener(updated);
  chrome.windows.onFocusChanged.addListener(changed);
  return () => {
    chrome.tabs.onActivated.removeListener(changed);
    chrome.tabs.onUpdated.removeListener(updated);
    chrome.windows.onFocusChanged.removeListener(changed);
  };
}

/** Starts the suggestion: opens the agent's fresh conversation with the instruction typed and the page ready to attach. */
export function openSuggestion(s, agent, agents) {
  return go('thread', agent, agents, undefined, s.prompt, { attach: s.attach });
}

/**
 * The block of suggestions, kept in step with the active tab for as long as it is on screen.
 * - `agents`: the flat list of agents, handed to the thread a suggestion opens;
 * - `onRun(suggestion, agent)`: what a click does (default: open that agent's thread);
 * - `settings`: the home's form, one compact line the person can hide (the rules are in Settings); else the
 *   composer's, up to three. Nothing is shown on Timon's own pages, the browser's or a blank one.
 */
export function createSuggestions({ agents, onRun, settings = false }) {
  const run = onRun ?? ((s, agent) => openSuggestion(s, agent, agents));
  const box = el('div', { class: `sg${settings ? '' : ' compact'}`, hidden: '' });
  box.hidden = true;
  let seen = false;
  let stop = () => {};
  let turn = 0;
  let groups = null;

  const paint = async () => {
    // The view is gone: stop listening to the browser.
    if (box.isConnected) seen = true;
    else if (seen) return stop();
    const mine = ++turn;
    let tab = null;
    let rules = { rules: [], disabled: new Set() };
    try {
      [tab, rules] = await Promise.all([activeTab(), loadRules()]);
      groups ??= await api.listAgents(state.conn);
    } catch {
      // Without the list of agents the suggestions still show, and the person picks nobody until it loads.
    }
    if (mine !== turn) return;
    const found = suggestionsFor(tab, { rules: effectiveRules(rules.rules), disabled: rules.disabled, groups: groups ?? [], text: t });
    // On the home, one line for the best suggestion; the person can hide it. In the composer, up to three.
    const shown = settings ? found.slice(0, 1).filter(() => !hidden.has(domainOf(tab.url))) : found;
    box.hidden = !shown.length;
    const nodes = [];
    for (const s of shown) nodes.push(suggestionNode(s, run, settings ? () => { hidden.add(domainOf(tab.url)); paint(); } : null));
    box.replaceChildren(...nodes);
  };
  stop = watchTab(paint);
  paint();
  return box;
}

function suggestionNode(s, run, hide) {
  const picker = el('div', { class: 'sg-pick', hidden: '' });
  picker.hidden = true;
  const who = s.agent ? s.agent.name : t('chooseAgent');
  const button = el('button', { class: 'sg-item', type: 'button', 'aria-expanded': s.agent ? undefined : 'false', onclick: () => {
    if (s.agent) return run(s, s.agent);
    picker.hidden = !picker.hidden;
    button.setAttribute('aria-expanded', String(!picker.hidden));
  } }, ...(hide ? [icon('sparkles')] : []), el('span', { class: 'sg-name' }, s.name), el('span', { class: 'sg-who' }, who));
  if (!s.agent) {
    picker.replaceChildren(...s.candidates.slice(0, CANDIDATES_SHOWN).map((c) =>
      el('button', { class: 'row', type: 'button', onclick: () => run(s, c.agent) }, liveAvatar(c.agent, 'sm').node, el('span', { class: 'label' }, c.agent.name), ...(c.project.name ? [el('span', { class: 'sg-project' }, c.project.name)] : []))));
  }
  const close = hide ? el('button', { class: 'icon-btn sg-hide', type: 'button', title: t('sgHide'), 'aria-label': t('sgHide'), onclick: hide }, icon('close')) : null;
  return el('div', { class: 'sg-row' }, close ? el('div', { class: 'sg-line' }, button, close) : button, picker);
}
