// Home: search and the page actions' "+", the suggestion line, the greeting, recent conversations, then poles -> projects -> agents.
import * as api from '../api.js';
import { groupByWorkspace, filterGroups, relativeTime, isRunning, safeColor } from '../home.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';
import { el, settle, show } from './dom.js';
import { go } from './router.js';
import { state, endLend, forget, rememberProjects } from './state.js';
import { avatar, header, island, liveAvatar, mascotEmpty, notice, renderFailure } from './frame.js';
import { greetingKey } from '../newtab/model.js';
import { createPageActions } from './page-actions.js';
import { createSuggestions } from './suggest.js';

// Above this many agents, projects start folded so the home stays readable.
const FOLD_ABOVE = 12;

const dot = (color) => {
  const node = el('span', { class: 'dot', 'aria-hidden': 'true' });
  const safe = safeColor(color);
  if (safe) node.style.setProperty('background', safe);
  return node;
};

// One conversation: its title, then how long ago and whether it is still answering.
export function conversationLabel(c, fallback) {
  const when = relativeTime(c.ended_at ?? c.started_at, Date.now(), chrome.i18n.getUILanguage());
  const meta = el('span', { class: 'conv-meta' }, ...(when ? [when] : []), ...(isRunning(c) ? [el('span', { class: 'live' }, t('inProgress'))] : []));
  return el('span', { class: 'conv' }, el('span', { class: 'conv-title' }, c.title || c.preview || fallback || t('untitledConversation')), meta);
}

// A click on an agent reopens its latest conversation; with none, a new one opens.
export async function openAgent(agent, agents) {
  try {
    const [latest] = await api.listConversations(state.conn, agent.name, 1);
    go('thread', agent, agents, latest);
  } catch (err) {
    if (err?.kind === 'unauthorized') return renderFailure(err);
    go('thread', agent, agents);
  }
}

export async function renderHome() {
  state.abort?.abort();
  endLend();
  forget();
  show(header(), island(el('div', { class: 'loading' }, t('loading'))));
  let projects;
  try {
    projects = await api.listAgents(state.conn);
  } catch (err) {
    return renderFailure(err, renderHome);
  }
  rememberProjects(projects);
  const agents = projects.flatMap((p) => p.agents ?? []);
  if (!agents.length) return show(header(), island(mascotEmpty(t('noAgents'), { state: 'idle' })));
  const search = el('input', { type: 'search', placeholder: t('searchAgents'), 'aria-label': t('searchAgents'), autocomplete: 'off' });
  const heroBox = el('div', { class: 'hero-line' });
  const recentBox = el('div', { class: 'section' });
  const listBox = el('div', { class: 'section' });
  const paintList = () => {
    const query = search.value.trim();
    const poles = groupByWorkspace(filterGroups(projects, query));
    const named = poles.some((p) => p.workspace);
    const nodes = [];
    for (const pole of poles) {
      // Projects of no pole get a heading only when there are poles to tell them apart from.
      if (pole.workspace) nodes.push(el('h2', { class: 'eyebrow' }, dot(pole.workspace.color), pole.workspace.name));
      else if (named) nodes.push(el('h2', { class: 'eyebrow' }, t('noPole')));
      for (const project of pole.projects) {
        const rows = el('div', { class: 'list' }, ...project.agents.map((a) =>
          el('button', { class: 'row', type: 'button', onclick: () => openAgent(a, agents) }, avatar(a), el('span', { class: 'label' }, a.name))));
        if (!project.name) { nodes.push(rows); continue; }
        const folded = !query && agents.length > FOLD_ABOVE;
        const box = el('details', { class: 'project' }, el('summary', {}, icon('chevron'), project.name, el('span', { class: 'count' }, String(project.agents.length))), rows);
        box.open = !folded;
        nodes.push(box);
      }
    }
    listBox.replaceChildren(...nodes);
  };
  search.addEventListener('input', paintList);
  paintList();
  // Kept pages and watches are places to go to, not things to do: a quiet, folded section at the bottom.
  const kept = el('button', { class: 'btn tool kept-entry', type: 'button', onclick: () => go('kept') }, icon('bookmark'), t('keptTitle'));
  const watches = el('button', { class: 'btn tool', type: 'button', onclick: () => go('watches') }, icon('eye'), t('watchesEntry'));
  const library = el('details', { class: 'project library' }, el('summary', {}, icon('chevron'), t('libraryTitle')), el('div', { class: 'home-nav' }, kept, watches));
  const top = el('div', { class: 'search-row' }, el('div', { class: 'search' }, icon('search'), search), createPageActions());
  show(header(), island(top, el('div', { class: 'scroll' }, createSuggestions({ agents, settings: true }), heroBox, recentBox, listBox, library)));
  const main = agents.find((a) => a.role === 'main') ?? agents[0];
  try {
    const recent = await api.listConversations(state.conn, undefined, 10);
    paintHero(heroBox, recent.length ? agents.find((a) => a.name === recent[0].agent) ?? main : main, recent.length > 0);
    recentBox.append(el('h2', { class: 'eyebrow' }, t('recent')));
    if (!recent.length) recentBox.append(mascotEmpty(t('noConversationsHelp'), { title: t('noConversationsTitle') }));
    else {
      recentBox.append(el('div', { class: 'list' }, ...recent.map((c, i) => {
        const agent = agents.find((a) => a.name === c.agent) ?? { name: c.agent ?? '?' };
        // The first few heads are alive: busy ones work, the others breathe.
        const head = liveAvatar(agent, '', { live: i < 5, state: isRunning(c) ? 'working' : 'idle' });
        const row = el('button', { class: `row conv-row${isRunning(c) ? ' running' : ''}`, type: 'button', onclick: () => go('thread', agent, agents, c) }, head.node, conversationLabel(c, agent.name));
        settle(row, { delay: 40 * i, distance: 5 });
        return row;
      })));
    }
  } catch (err) {
    if (err?.kind === 'unauthorized') return renderFailure(err, renderHome);
    paintHero(heroBox, main, false);
    recentBox.append(el('h2', { class: 'eyebrow' }, t('recent')), notice(err?.kind === 'unreachable' ? t('daemonUnreachable') : t('recentFailed'), 'error'));
  }
}

// The greeting: the head of the latest agent (Timon's own when there is none) salutes once when the panel opens.
function paintHero(box, agent, resume) {
  const head = liveAvatar(agent, 'lg', { live: true, state: state.greeted ? 'idle' : 'done' });
  if (!state.greeted) {
    state.greeted = true;
    // A brief wave, then back to rest.
    setTimeout(() => head.setState('idle'), 2400);
  }
  const hour = new Date().getHours();
  box.replaceChildren(head.node, el('div', { class: 'hero-text' }, el('div', { class: 'hero-title' }, t(greetingKey(hour))), el('div', { class: 'hero-sub' }, resume ? t('homeHeroLast', agent.name) : t('homeHeroNew'))));
  settle(box, { distance: 4 });
}
