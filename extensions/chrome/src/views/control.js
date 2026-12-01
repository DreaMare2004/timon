// The control room: what runs, what is blocked, what Timon said, and the cards that wait for an answer
// (a question an agent asked, a tool permission, a command to decide), answered from here.
import * as api from '../api.js';
import { buildAnswers, formComplete, formatElapsed, groupTasks } from '../control.js';
import { relativeTime } from '../home.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';
import { el, show } from './dom.js';
import { go } from './router.js';
import { state, endLend, forget, CARDS_KEY } from './state.js';
import { header, island, liveAvatar, notice, renderFailure } from './frame.js';
import { renderHome } from './home.js';
import { createSessions, SESSIONS_KEY } from '../agents/sessions.js';
import { KEYS as AGENT_KEYS, loadSettings } from '../agents/settings.js';

const REFRESH_MS = 15_000;
const KINDS = { conversation: 'kindConversation', task: 'kindTask', delegated: 'kindDelegated', routine: 'kindRoutine' };

const answerFailure = (err) => (err?.code === 'card_gone' ? t('cardGone') : err?.kind === 'unreachable' ? t('daemonUnreachable') : err?.detail || t('cardFailed'));

// One question of a form: its options as toggles, and a text field (the only field of an open question).
function questionBlock(q, picks, texts, changed) {
  const box = el('fieldset', { class: 'ask-q' }, el('legend', {}, q.header ? `${q.header} · ${q.question}` : q.question));
  if (q.options.length) {
    const buttons = q.options.map((o) => {
      const b = el('button', { type: 'button', class: 'opt', 'aria-pressed': 'false' }, el('span', { class: 'opt-label' }, o.label), ...(o.description ? [el('span', { class: 'opt-desc' }, o.description)] : []));
      b.addEventListener('click', () => {
        const now = Array.isArray(picks[q.question]) ? picks[q.question] : picks[q.question] ? [picks[q.question]] : [];
        const next = q.multi ? (now.includes(o.label) ? now.filter((l) => l !== o.label) : [...now, o.label]) : (now.includes(o.label) ? [] : [o.label]);
        picks[q.question] = next;
        for (const x of buttons) x.setAttribute('aria-pressed', String(next.includes(x.firstChild.textContent)));
        changed();
      });
      return b;
    });
    box.append(el('div', { class: 'opts' }, ...buttons));
  }
  const text = el('input', { type: 'text', class: 'ask-text', placeholder: q.placeholder || (q.options.length ? t('cardOtherAnswer') : t('cardYourAnswer')), 'aria-label': q.question, autocomplete: 'off' });
  text.addEventListener('input', () => { texts[q.question] = text.value; changed(); });
  box.append(text);
  return box;
}

// The card of one waiting question, permission or command, with its buttons.
function cardView(card, agentOf, done) {
  const agent = agentOf(card.agent);
  const head = el('div', { class: 'card-head' }, liveAvatar(agent, 'sm', { live: true, state: 'waiting' }).node,
    el('div', { class: 'card-who' }, el('strong', {}, card.agent), el('span', {}, card.kind === 'question' || card.kind === 'plan' ? t('cardAsks') : card.kind === 'command' ? t('cardCommand') : t('cardPermission', card.tool_name ?? ''))));
  const failure = el('div', { class: 'card-error', role: 'alert', hidden: '' });
  failure.hidden = true;
  const buttons = [];
  const send = async (body, button) => {
    for (const b of buttons) b.disabled = true;
    failure.hidden = true;
    try {
      await api.answerCard(state.conn, card.id, body);
      done();
    } catch (err) {
      if (err?.kind === 'unauthorized') return renderFailure(err);
      for (const b of buttons) b.disabled = false;
      failure.textContent = answerFailure(err);
      failure.hidden = false;
      // A card that is gone is no longer waiting: the list is read again.
      if (err?.code === 'card_gone') done();
      button?.focus();
    }
  };
  const root = el('article', { class: 'card ask' }, head);
  if (card.kind === 'question') {
    const questions = card.questions ?? [];
    const picks = {};
    const texts = {};
    if (card.message) root.append(el('p', { class: 'card-message' }, card.message));
    const submit = el('button', { type: 'button', class: 'btn primary small', disabled: '' }, t('cardSend'));
    const sync = () => { submit.disabled = !formComplete(questions, picks, texts); };
    for (const q of questions) root.append(questionBlock(q, picks, texts, sync));
    submit.addEventListener('click', () => send({ decision: 'allow', answers: buildAnswers(questions, picks, texts) }, submit));
    const dismiss = el('button', { type: 'button', class: 'btn ghost small' }, t('cardDismiss'));
    dismiss.addEventListener('click', () => send({ decision: 'deny' }, dismiss));
    buttons.push(submit, dismiss);
    root.append(failure, el('div', { class: 'card-actions' }, submit, dismiss));
  } else if (card.kind === 'plan') {
    root.append(notice(t('cardPlanApp')));
  } else {
    if (card.detail) root.append(el('p', { class: 'card-detail' }, card.detail));
    if (card.note) root.append(el('p', { class: 'card-message' }, card.note));
    const offered = card.choices ?? ['allow', 'deny'];
    const actions = el('div', { class: 'card-actions' });
    if (offered.includes('allow')) {
      const allow = el('button', { type: 'button', class: 'btn primary small' }, t('cardAllow'));
      allow.addEventListener('click', () => send({ decision: 'allow' }, allow));
      buttons.push(allow);
      actions.append(allow);
    }
    const deny = el('button', { type: 'button', class: 'btn ghost small' }, card.kind === 'command' ? t('cardDismiss') : t('cardDeny'));
    deny.addEventListener('click', () => send({ decision: 'deny' }, deny));
    buttons.push(deny);
    actions.append(deny);
    root.append(failure, actions);
  }
  return root;
}

export async function renderControl() {
  state.abort?.abort();
  endLend();
  forget();
  const ctl = (state.abort = new AbortController());
  const back = el('button', { class: 'icon-btn', type: 'button', title: t('back'), 'aria-label': t('back'), onclick: renderHome }, icon('back'));
  const left = el('div', { class: 'brand' }, back, el('span', { class: 'name' }, t('controlRoom')));
  const cardsBox = el('div', { class: 'section' });
  const agentsBox = el('div', { class: 'section' });
  const missionsBox = el('div', { class: 'section' });
  const tasksBox = el('div', { class: 'section' });
  const newsBox = el('div', { class: 'section' });
  show(header(left), island(el('div', { class: 'scroll control' }, cardsBox, agentsBox, missionsBox, tasksBox, newsBox)));

  let agents = [];
  try {
    agents = (await api.listAgents(state.conn)).flatMap((p) => p.agents ?? []);
  } catch (err) {
    if (err?.kind === 'unauthorized') return renderFailure(err, renderControl);
  }
  const agentOf = (name) => agents.find((a) => a.name === name) ?? { name };

  // Cards are redrawn only when the set of waiting ones changes: a refresh must not wipe an answer being typed.
  let shownCards = '';
  async function refresh() {
    let control;
    let cards;
    try {
      [control, cards] = await Promise.all([api.getControl(state.conn), api.getPending(state.conn)]);
    } catch (err) {
      if (ctl.signal.aborted) return;
      if (err?.kind === 'unauthorized') return renderFailure(err, renderControl);
      missionsBox.replaceChildren(notice(err?.kind === 'unreachable' ? t('daemonUnreachable') : t('controlFailed'), 'error'));
      return;
    }
    if (ctl.signal.aborted) return;
    const key = cards.map((c) => c.id).join(',');
    if (key !== shownCards) {
      shownCards = key;
      cardsBox.replaceChildren(...(cards.length ? [el('h2', { class: 'eyebrow' }, t('controlWaiting'), el('span', { class: 'count' }, String(cards.length))), ...cards.map((c) => cardView(c, agentOf, refresh))] : []));
    }
    paintMissions(control.missions);
    paintAgents();
    paintTasks(control.tasks);
    paintNews(control.notifications);
  }

  function paintMissions(missions) {
    const now = Date.now();
    const rows = missions.map((m) => {
      const agent = agentOf(m.agent);
      const head = liveAvatar(agent, 'sm', { live: true, state: m.waiting ? 'waiting' : 'working' });
      const label = el('span', { class: 'conv' }, el('span', { class: 'conv-title' }, m.title || m.agent),
        el('span', { class: 'conv-meta' }, m.agent, ' · ', t(KINDS[m.kind] ?? 'kindConversation'), ' · ', formatElapsed(m.started_at, now), ...(m.waiting ? [el('span', { class: 'live' }, t('controlWaitingShort'))] : [])));
      // Only a conversation of the person opens in the panel: a task's mission is the Kanban's business.
      return m.kind === 'conversation'
        ? el('button', { class: 'row', type: 'button', onclick: () => go('thread', agent, agents, { id: m.id }) }, head.node, label)
        : el('div', { class: 'row static' }, head.node, label);
    });
    missionsBox.replaceChildren(el('h2', { class: 'eyebrow' }, t('controlMissions')), ...(rows.length ? [el('div', { class: 'list' }, ...rows)] : [notice(t('controlNoMissions'))]));
  }

  // The autonomous agents working in this Chrome right now: who, on which site, in which window, with a stop.
  // Read from this browser's own state, not from the daemon: it is what is really open here.
  const sessions = createSessions();
  async function paintAgents() {
    const [settings, rows] = await Promise.all([loadSettings(), sessions.describe()]);
    if (ctl.signal.aborted) return;
    if (!settings.enabled && !rows.length) { agentsBox.replaceChildren(); return; }
    const stopAll = el('button', { class: 'btn ghost small', type: 'button', onclick: async () => { await chrome.runtime.sendMessage({ type: 'agents-stop' }).catch(() => {}); paintAgents(); } }, t('agentsStopAll'));
    const items = rows.map((r) => {
      const head = liveAvatar(agentOf(r.agent), 'sm', { live: true, state: settings.paused ? 'waiting' : 'working' });
      const stop = el('button', { class: 'btn ghost small', type: 'button', 'aria-label': t('agentsStopOne', r.agent), onclick: async () => { await chrome.runtime.sendMessage({ type: 'agents-stop', agent: r.agent }).catch(() => {}); paintAgents(); } }, t('agentsStop'));
      return el('div', { class: 'row static' }, head.node,
        el('span', { class: 'conv' }, el('span', { class: 'conv-title' }, r.agent),
          el('span', { class: 'conv-meta' }, [r.site ?? t('agentsNoSite'), t(r.tabs === 1 ? 'agentsTabOne' : 'agentsTabsMany', String(r.tabs)), formatElapsed(r.since, Date.now())].join(' · ')),
          ...(r.title ? [el('span', { class: 'conv-meta conv-page' }, r.title)] : [])),
        stop);
    });
    agentsBox.replaceChildren(
      el('h2', { class: 'eyebrow' }, t('agentsRunning'), el('span', { class: 'count' }, String(rows.length))),
      ...(settings.paused ? [notice(t('agentsPausedNote'))] : []),
      ...(rows.length ? [el('div', { class: 'list' }, ...items), stopAll] : [notice(t('agentsNoneRunning'))]),
    );
  }

  function paintTasks(tasks) {
    const groups = groupTasks(tasks);
    const nodes = [el('h2', { class: 'eyebrow' }, t('controlKanban'))];
    if (!groups.length) nodes.push(notice(t('controlNoTasks')));
    for (const g of groups) {
      nodes.push(el('h3', { class: 'subhead' }, g.project ?? t('noProject')));
      nodes.push(el('div', { class: 'list' }, ...g.tasks.map((task) => el('div', { class: `row static task${task.status === 'BLOCKED' ? ' blocked' : ''}` },
        el('span', { class: 'conv' }, el('span', { class: 'conv-title' }, task.title),
          el('span', { class: 'conv-meta' }, task.agent, ' · ', task.status === 'BLOCKED' ? t('taskBlocked') : t('taskInProgress')),
          ...(task.blocked_reason ? [el('span', { class: 'conv-meta reason' }, task.blocked_reason)] : []))))));
    }
    tasksBox.replaceChildren(...nodes);
  }

  function paintNews(items) {
    const locale = chrome.i18n.getUILanguage();
    const now = Date.now();
    newsBox.replaceChildren(el('h2', { class: 'eyebrow' }, t('controlNotifications')), ...(items.length
      ? [el('div', { class: 'list' }, ...items.map((n) => el('div', { class: `row static news${n.type === 'alert' ? ' alert' : ''}` },
        el('span', { class: 'conv' }, el('span', { class: 'conv-title' }, n.title), ...(n.body ? [el('span', { class: 'conv-meta reason' }, n.body)] : []),
          el('span', { class: 'conv-meta' }, n.type === 'alert' ? t('notifAlert') : t('notifReport'), ' · ', relativeTime(n.created_at, now, locale))))))]
      : [notice(t('controlNoNews'))]));
  }

  await refresh();
  // New cards arrive through the service worker's count; the rest is read again from time to time.
  const timer = setInterval(refresh, REFRESH_MS);
  const onStorage = (changes, area) => {
    if (area === 'session' && changes[CARDS_KEY]) refresh();
    if ((area === 'session' && changes[SESSIONS_KEY]) || (area === 'local' && Object.values(AGENT_KEYS).some((k) => changes[k]))) paintAgents();
  };
  chrome.storage.onChanged.addListener(onStorage);
  // An agent's row shows its page's title: it follows the page when the page retitles itself.
  const onTab = (_id, info) => { if (info.title !== undefined) paintAgents(); };
  chrome.tabs.onUpdated.addListener(onTab);
  ctl.signal.addEventListener('abort', () => { clearInterval(timer); chrome.storage.onChanged.removeListener(onStorage); chrome.tabs.onUpdated.removeListener(onTab); });
}
