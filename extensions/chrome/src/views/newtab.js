// The Timon tab: a dashboard for the person's agents. `createNewTab` builds the page once (the Ask field keeps what is
// typed in it) and `update` repaints the sections from a model (newtab/model.js). Nodes and text only, never markup.
// Everything that touches the browser or the daemon comes in through `ctx`, so a test drives it with fakes.
import { relativeTime, safeColor } from '../home.js';
import { formatElapsed } from '../control.js';
import { icon } from '../icons.js';
import { greetingKey, askAgents } from '../newtab/model.js';
import { el } from './dom.js';

const KINDS = { conversation: 'kindConversation', task: 'kindTask', delegated: 'kindDelegated', routine: 'kindRoutine' };

/**
 * ctx: { t, locale, now(), hour(), avatarOf(agent, size, state) -> node, releaseAvatars(),
 *        onAsk(agentName, text) -> Promise<{ mission }>, onOpenConversation(agent, id), onOpenControl(), onOpenApp(project) }
 */
export function createNewTab(ctx) {
  const { t } = ctx;
  const greeting = el('h1', { class: 'nt-greeting' });
  const summary = el('p', { class: 'nt-summary' });
  const banner = el('div', { class: 'nt-banner', role: 'status' });
  const waitingBox = el('section', { class: 'nt-card nt-waiting', hidden: '' });
  const workingBox = el('section', { class: 'nt-card nt-working' });
  const tasksBox = el('section', { class: 'nt-card' });
  const recentBox = el('section', { class: 'nt-card' });
  const projectsBox = el('section', { class: 'nt-card nt-wide' });

  // ---- the Ask field ----
  const who = el('select', { class: 'nt-who', 'aria-label': t('ntAskAgent') });
  const input = el('input', { type: 'text', class: 'nt-input', placeholder: t('ntAskPlaceholder'), 'aria-label': t('ntAskPlaceholder'), autocomplete: 'off', maxlength: '4000' });
  const send = el('button', { type: 'submit', class: 'btn primary nt-send' }, icon('send'), t('ntAskSend'));
  const status = el('div', { class: 'nt-status', role: 'status' });
  let sending = false;
  const form = el('form', { class: 'nt-ask' }, el('div', { class: 'nt-ask-row' }, who, input, send), status);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text || !who.value || sending) return;
    sending = true;
    send.disabled = true;
    status.replaceChildren();
    try {
      const { mission } = await ctx.onAsk(who.value, text);
      input.value = '';
      const agent = currentAgents.find((a) => a.name === who.value) ?? { name: who.value };
      status.replaceChildren(el('span', {}, t('ntAskSent', who.value)), el('button', { type: 'button', class: 'btn small', onclick: () => ctx.onOpenConversation(agent, mission) }, t('ntAskOpen')));
    } catch (err) {
      status.replaceChildren(el('span', { class: 'nt-error' }, err?.kind === 'unreachable' ? t('daemonUnreachable') : err?.detail || t('ntAskFailed')));
    } finally {
      sending = false;
      send.disabled = false;
    }
  });
  let currentAgents = [];

  const heading = (text, count) => el('h2', { class: 'eyebrow' }, text, ...(count ? [el('span', { class: 'count' }, String(count))] : []));
  const empty = (text) => el('p', { class: 'nt-empty' }, text);
  const dot = (color) => {
    const node = el('span', { class: 'dot', 'aria-hidden': 'true' });
    const safe = safeColor(color);
    if (safe) node.style.setProperty('background', safe);
    return node;
  };

  function update(model, { offline = false } = {}) {
    ctx.releaseAvatars();
    const now = ctx.now();
    greeting.textContent = t(greetingKey(ctx.hour()));
    const parts = [];
    if (model.working.length) parts.push(t('ntSummaryWorking', String(model.working.length)));
    if (model.waitingCount) parts.push(t('ntSummaryWaiting', String(model.waitingCount)));
    summary.textContent = parts.length ? parts.join(' · ') : t('ntSummaryIdle');
    banner.replaceChildren(...(offline ? [el('span', {}, t('ntOffline'))] : []));

    // The agents that work now: their mascots move, and a waiting one looks up.
    workingBox.replaceChildren(heading(t('ntWorking'), model.working.length), model.working.length
      ? el('div', { class: 'nt-agents' }, ...model.working.map((w) => {
        const live = w.waiting ? 'waiting' : 'working';
        const body = [ctx.avatarOf(w.agent, 'lg', live), el('span', { class: 'nt-agent-name' }, w.agent.name), el('span', { class: 'nt-agent-title' }, w.title),
          el('span', { class: 'conv-meta' }, t(KINDS[w.kind] ?? 'kindConversation'), ...(w.since ? [' · ', formatElapsed(w.since, now)] : []), ...(w.waiting ? [el('span', { class: 'live' }, t('controlWaitingShort'))] : []))];
        return el('button', { type: 'button', class: 'nt-agent', onclick: () => ctx.onOpenConversation(w.agent, undefined) }, ...body);
      }))
      : empty(t('ntNobodyWorking')));

    waitingBox.hidden = model.cards.length === 0;
    waitingBox.replaceChildren(...(model.cards.length ? [heading(t('controlWaiting'), model.waitingCount),
      el('div', { class: 'list' }, ...model.cards.map((c) => el('button', { type: 'button', class: 'row', onclick: ctx.onOpenControl },
        ctx.avatarOf(c.agent, 'sm', 'waiting'),
        el('span', { class: 'conv' }, el('span', { class: 'conv-title' }, c.text || t(c.kind === 'question' ? 'cardAsks' : 'cardCommand')), el('span', { class: 'conv-meta' }, c.agent.name))))),
      el('button', { type: 'button', class: 'btn small nt-more', onclick: ctx.onOpenControl }, t('ntAnswerInPanel'))] : []));

    tasksBox.replaceChildren(heading(t('controlKanban'), model.tasks.length), model.tasks.length
      ? el('div', { class: 'list' }, ...model.tasks.map((k) => el('div', { class: `row static task${k.blocked ? ' blocked' : ''}` },
        el('span', { class: 'conv' }, el('span', { class: 'conv-title' }, k.title),
          el('span', { class: 'conv-meta' }, [k.agent, k.project].filter(Boolean).join(' · '), ' · ', k.blocked ? t('taskBlocked') : t('taskInProgress')),
          ...(k.reason ? [el('span', { class: 'conv-meta reason' }, k.reason)] : [])))))
      : empty(t('controlNoTasks')));

    recentBox.replaceChildren(heading(t('recent')), model.recent.length
      ? el('div', { class: 'list' }, ...model.recent.map((c) => el('button', { type: 'button', class: 'row', onclick: () => ctx.onOpenConversation(c.agent, c.id) },
        ctx.avatarOf(c.agent, 'sm', c.running ? 'working' : null),
        el('span', { class: 'conv' }, el('span', { class: 'conv-title' }, c.title || t('untitledConversation')),
          el('span', { class: 'conv-meta' }, c.agent.name, ...(c.at ? [' · ', relativeTime(c.at, now, ctx.locale)] : []), ...(c.running ? [el('span', { class: 'live' }, t('inProgress'))] : []))))))
      : empty(t('noConversations')));

    projectsBox.replaceChildren(heading(t('ntProjects')), model.projects.length
      ? el('div', { class: 'nt-projects' }, ...model.projects.map((p) => el('button', { type: 'button', class: 'nt-project', onclick: () => ctx.onOpenApp(p) },
        dot(p.color), el('span', { class: 'nt-project-name' }, p.name), el('span', { class: 'conv-meta' }, t('ntProjectAgents', String(p.agents)), ...(p.busy ? [el('span', { class: 'live' }, t('ntProjectBusy', String(p.busy)))] : []))))
      )
      : empty(t('ntNoProjects')));

    // The Ask field keeps its text and its choice across refreshes.
    const asked = who.value;
    currentAgents = askAgents(model);
    who.replaceChildren(...currentAgents.map((a) => el('option', { value: a.name }, a.name)));
    if (currentAgents.some((a) => a.name === asked)) who.value = asked;
    input.disabled = send.disabled = !currentAgents.length;
  }

  const node = el('div', { class: 'nt' },
    el('header', { class: 'nt-head' }, el('img', { class: 'logo', src: '../icons/icon48.png', alt: '' }), el('div', {}, greeting, summary)),
    banner, form, waitingBox, el('div', { class: 'nt-grid' }, workingBox, tasksBox, recentBox, projectsBox));
  return { node, update, focusAsk: () => input.focus(), showBanner: (text, kind = '') => banner.replaceChildren(...(text ? [el('span', { class: kind }, text)] : [])) };
}
