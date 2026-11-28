// Home: recent conversations, then projects -> agents.
import * as api from '../api.js';
import { groupByWorkspace, filterGroups, relativeTime, isRunning, safeColor } from '../home.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';
import { el, show } from './dom.js';
import { go } from './router.js';
import { state, endLend, forget, rememberProjects } from './state.js';
import { avatar, header, island, notice, renderFailure } from './frame.js';
import { createSuggestions } from './suggest.js';
import { markIcon } from '../annotate/icons.js';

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
  if (!agents.length) return show(header(), island(el('div', { class: 'empty' }, icon('chat'), el('div', {}, t('noAgents')))));
  const search = el('input', { type: 'search', placeholder: t('searchAgents'), 'aria-label': t('searchAgents'), autocomplete: 'off' });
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
  const watches = el('button', { class: 'btn tool', type: 'button', onclick: () => go('watches') }, icon('eye'), t('watchesEntry'));
  const teach = el('button', { class: 'btn tool', type: 'button', onclick: () => go('teach') }, icon('sparkles'), t('teachEntry'));
  const kept = el('button', { class: 'btn tool kept-entry', type: 'button', onclick: () => go('kept') }, icon('bookmark'), t('keptTitle'));
  // A bug on a site, an idea in an article: one click to a Timon task.
  const newTask = el('button', { class: 'btn tool', type: 'button', id: 'new-task', onclick: () => go('task') }, icon('plus'), t('taskFromPage'));
  // Draw and pin comments on a page, then hand them to the project's coder.
  const annotate = el('button', { class: 'btn tool', type: 'button', id: 'annotate-page', onclick: () => go('annotate') }, markIcon('pin'), t('annotateEntry'));
  show(header(), island(el('div', { class: 'search' }, icon('search'), search), el('div', { class: 'home-actions' }, newTask, annotate), el('div', { class: 'scroll' }, createSuggestions({ agents, settings: true }), el('div', { class: 'home-nav' }, kept, watches, teach), recentBox, listBox)));
  try {
    const recent = await api.listConversations(state.conn, undefined, 10);
    recentBox.append(el('h2', { class: 'eyebrow' }, t('recent')));
    if (!recent.length) recentBox.append(notice(t('noConversations')));
    else recentBox.append(el('div', { class: 'list' }, ...recent.map((c) => {
      const agent = agents.find((a) => a.name === c.agent) ?? { name: c.agent ?? '?' };
      return el('button', { class: 'row', type: 'button', onclick: () => go('thread', agent, agents, c) }, avatar(agent), conversationLabel(c, agent.name));
    })));
  } catch (err) {
    if (err?.kind === 'unauthorized') return renderFailure(err, renderHome);
    recentBox.append(el('h2', { class: 'eyebrow' }, t('recent')), notice(err?.kind === 'unreachable' ? t('daemonUnreachable') : t('recentFailed'), 'error'));
  }
}
