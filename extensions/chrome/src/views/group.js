// A message to several agents, or to a project: one lane per agent, each with its mascot and its live state, the
// answers drawn as they come, one lent tab held by one agent at a time, and the orchestrator's summary at the end.
// Every member is an ordinary conversation of its own (the daemon only links them), so nothing here is a new kind of thread.
import * as api from '../api.js';
import { failureReasons } from '../api.js';
import { captureActiveTab } from '../capture.js';
import { siteOf } from '../lend/policy.js';
import { domainOf } from '../page.js';
import { renderMarkdown } from '../markdown.js';
import { answersOf, holderOf, planHandOver, summaryDue, summaryPrompt } from '../group.js';
import { phaseState } from '../mascot/states.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';
import { el, show } from './dom.js';
import { state, endLend, forget, onLeave } from './state.js';
import { liveAvatar, header, island, notice, renderFailure, accessMessage } from './frame.js';
import { renderHome } from './home.js';
import { createLendSection } from './lend.js';
import { listenButton } from './voice.js';
import { tableExports } from './compare.js';

const clock = (at) => new Intl.DateTimeFormat(chrome.i18n.getUILanguage(), { hour: '2-digit', minute: '2-digit' }).format(at);

/**
 * `targets`: { agents: [agent], projects: [{ id, name }] } as typed in the composer; `agents` is every agent the person can reach
 * (to draw a member the daemon named); `page` is the page or the compared tabs attached to the message, if any.
 */
export async function renderGroup({ targets, text, page, agents }) {
  state.abort?.abort();
  endLend();
  forget();
  const thread = el('div', { class: 'thread group-thread' });
  const controllers = new Set();
  state.abort = { abort: () => { for (const c of controllers) c.abort(); } };
  const note = (message, kind = 'error') => { thread.append(notice(message, kind)); thread.scrollTop = thread.scrollHeight; };
  const scrollDown = () => { thread.scrollTop = thread.scrollHeight; };

  let groupId;
  const members = new Map(); // agent name -> { agent, mission, lead, project, lanes, finished, text, section }
  const order = () => [...members.values()];

  // ── The lent tab: one holder at a time ─────────────────────────────────
  const tabBar = el('div', { class: 'tab-bar' });
  const holds = (name) => (members.get(name)?.section?.ctl.ids().length ?? 0) > 0;
  const paintTab = () => {
    const names = order().filter((m) => m.mission).map((m) => m.agent.name);
    const holder = holderOf(names, holds);
    const label = el('span', { class: 'tab-state', 'data-held': holder ? 'true' : 'false' }, icon('tab'), holder ? t('tabHeldBy', holder) : t('tabFree'));
    const buttons = names.filter((n) => n !== holder).map((n) => el('button', { type: 'button', class: 'btn small', onclick: () => giveTab(n) }, holder ? t('tabGiveTo', n) : t('tabLendTo', n)));
    const release = holder ? [el('button', { type: 'button', class: 'btn ghost small', onclick: () => members.get(holder).section.ctl.stopAll() }, t('tabTakeBack'))] : [];
    tabBar.replaceChildren(label, el('div', { class: 'tab-actions' }, ...buttons, ...release));
    tabBar.hidden = names.length < 2 && !holder;
    for (const m of order()) for (const lane of m.lanes) lane.paintLock(m.agent.name === holder);
  };
  async function giveTab(name) {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true }).catch(() => []);
    if (!tab || !siteOf(tab.url ?? '')) return note(t('lendRefused'));
    const holder = holderOf(order().map((m) => m.agent.name), holds);
    const plan = planHandOver(holder, name);
    // The one that holds it lets go FIRST: the daemon refuses a second holder, and so does this panel.
    if (plan.revoke) await members.get(plan.revoke).section.ctl.stopAll();
    if (plan.lend) await members.get(plan.lend).section.ctl.lend(tab);
    paintTab();
  }

  // ── Lanes: one agent's turn ────────────────────────────────────────────
  // A lane is where one turn of one agent is drawn: its head moves with what it does, its status line says it.
  function makeLane(member, { summary = false } = {}) {
    const head = liveAvatar(member.agent, 'sm', { live: true });
    const status = el('span', { class: 'status', role: 'status' });
    const lock = el('span', { class: 'holds', hidden: '', title: t('tabHeldBy', member.agent.name) }, icon('tab'));
    lock.hidden = true;
    const roleLabel = summary ? t('groupSummaryLabel', member.agent.name) : member.lead ? (member.project ? t('groupLead', member.project) : t('groupOrchestrator')) : null;
    const name = el('div', { class: 'lane-name' }, el('strong', {}, member.agent.name), ...(roleLabel ? [el('span', { class: 'lane-role' }, roleLabel)] : []), lock);
    const msg = el('div', { class: 'msg md streaming' });
    const dots = el('span', { class: 'typing', role: 'status', 'aria-label': t('writing', member.agent.name) }, el('i'), el('i'), el('i'));
    msg.append(dots);
    const meta = el('div', { class: 'meta' });
    const turn = el('div', { class: `turn agent lane${summary ? ' summary' : ''}`, 'data-agent': member.agent.name }, head.node,
      el('div', { class: 'stack' }, el('div', { class: 'lane-head' }, name, status), msg, meta));
    const lane = { turn, msg, meta, head, status, phase: 'idle', asking: false, settle: 0, finished: false, text: '', summary };
    lane.show = () => {
      const shown = lane.asking ? 'waiting' : lane.phase;
      head.setState(phaseState(shown));
      status.textContent = shown === 'idle' ? '' : t(`phase_${shown}`, member.agent.name);
      status.dataset.phase = shown;
    };
    lane.setPhase = (next) => {
      if (next === lane.phase) return;
      lane.phase = next;
      clearTimeout(lane.settle);
      if (next === 'done' || next === 'error') lane.settle = setTimeout(() => { lane.phase = 'idle'; lane.show(); }, 2600);
      lane.show();
    };
    lane.paintLock = (on) => { lock.hidden = !on; };
    return lane;
  }

  // Draws one lane's reply live until its turn ends.
  async function follow(member, lane, since) {
    let done = '';
    let live = '';
    let text = '';
    const paint = () => {
      text = done && live ? `${done}\n\n${live}` : done || live;
      lane.msg.replaceChildren(...renderMarkdown(text));
      scrollDown();
    };
    const controller = new AbortController();
    controllers.add(controller);
    let failed = true;
    lane.setPhase('thinking');
    try {
      await api.streamMission(state.conn, member.mission, {
        signal: controller.signal, since,
        onDelta: (d, mode) => { live = mode === 'replace' ? d : live + d; paint(); lane.setPhase('writing'); },
        onPhase: lane.setPhase,
        onCommand: (command) => member.section.ctl.onCommand(command),
        onText: (full) => { done = done ? `${done}\n\n${full}` : full; live = ''; paint(); },
      });
      failed = false;
    } catch (err) {
      if (err?.name === 'AbortError') { failed = null; return; }
      if (err?.kind === 'unauthorized') return renderFailure(err);
      lane.msg.append(notice(err?.kind === 'unreachable' ? t('daemonUnreachable') : text ? t('replyFailed') : t('sendFailed'), 'error'));
    } finally {
      controllers.delete(controller);
      if (failed !== null) {
        lane.setPhase(failed ? 'error' : text ? 'done' : 'idle');
        lane.finished = true;
        lane.text = text;
        member.finished = member.lanes.every((l) => l.finished);
        member.text = member.lanes.map((l) => l.text).filter(Boolean).at(-1) ?? '';
        member.section.ctl.endTurn();
        lane.msg.classList.remove('streaming');
        lane.msg.querySelector('.typing')?.remove();
        if (!text) lane.msg.append(el('span', { class: 'quiet' }, '—'));
        else {
          lane.meta.append(el('span', { class: 'stamp' }, clock(Date.now())), listenButton(lane.turn, text).node);
          lane.turn.querySelector('.stack').append(...tableExports(text));
        }
        maybeSummarise();
      }
    }
  }

  // ── Summary: the orchestrator, when the others have answered ───────────
  let summaryAsked = false;
  async function maybeSummarise() {
    const list = order().map((m) => ({ agent: m.agent.name, lead: m.lead, finished: m.finished, text: m.text }));
    if (!summaryDue(list, summaryAsked)) return;
    summaryAsked = true;
    const lead = order().find((m) => m.lead);
    const lane = makeLane(lead, { summary: true });
    lead.lanes.push(lane);
    thread.append(lane.turn);
    scrollDown();
    const since = Date.now();
    try {
      await api.sendMessage(state.conn, { agent: lead.agent.name, text: summaryPrompt(answersOf(list), t), conversation: lead.mission });
    } catch (err) {
      lane.turn.remove();
      lead.lanes.pop();
      if (err?.kind === 'unauthorized') return renderFailure(err);
      return note(err?.kind === 'unreachable' ? t('daemonUnreachable') : t('sendFailed'));
    }
    lead.finished = false;
    await follow(lead, lane, since - 2000);
  }

  // ── Sending ────────────────────────────────────────────────────────────
  const userBubble = (words, withPage) => {
    const msg = el('div', { class: 'msg' }, words);
    if (withPage) msg.append(el('div', { class: 'page-tag' }, icon('paperclip'), withPage));
    thread.append(el('div', { class: 'turn user' }, el('div', { class: 'stack' }, msg, el('div', { class: 'meta' }, el('span', { class: 'stamp' }, clock(Date.now()))))));
    scrollDown();
  };
  const failureNote = (err) => {
    const box = el('div', { class: 'notice error' }, icon('alert'));
    const body = el('div', {}, err?.kind === 'unreachable' ? t('daemonUnreachable') : t('sendFailed'));
    for (const line of failureReasons(err, t)) body.append(el('div', { class: 'reason' }, line));
    box.append(body);
    thread.append(box);
    scrollDown();
  };

  async function send(words, attached, first) {
    const sentAt = Date.now();
    userBubble(words, attached && (Array.isArray(attached) ? t('comparedTabs', String(attached.length)) : attached.title || domainOf(attached.url)));
    const missions = {};
    for (const m of order()) if (m.mission) missions[m.agent.name] = m.mission;
    let sent;
    try {
      sent = await api.sendGroup(state.conn, {
        // The first message names what was typed; the next ones go to the agents already in the group.
        agents: first ? targets.agents.map((a) => a.name) : order().map((m) => m.agent.name),
        projects: first ? targets.projects.map((p) => p.id) : [],
        text: words, groupId, missions, pageContext: attached ?? undefined,
      });
    } catch (err) {
      if (err?.kind === 'unauthorized') return renderFailure(err);
      return failureNote(err);
    }
    groupId = sent.groupId;
    if (sent.pageTruncated) note(t('pageTruncated'));
    summaryAsked = false;
    for (const delivered of sent.members) {
      let member = members.get(delivered.agent);
      if (!member) {
        const known = agents.find((a) => a.name === delivered.agent) ?? { name: delivered.agent };
        member = { agent: known, mission: null, lead: delivered.lead, project: delivered.project ? (targets.projects.find((p) => p.id === delivered.project)?.name ?? delivered.project) : null, lanes: [], finished: false, text: '' };
        member.section = createLendSection({ agent: known, thread, note, onAsk: (open) => { for (const l of member.lanes) { l.asking = open; l.show(); } }, onChange: paintTab });
        members.set(delivered.agent, member);
      }
      if (delivered.error || !delivered.mission) {
        member.finished = true;
        note(`${t('groupNotDelivered', delivered.agent)} ${failureReasons({ code: delivered.error?.code, detail: delivered.error?.message }, t).join(' ')}`.trim());
        continue;
      }
      member.mission = delivered.mission;
      member.section.ctl.setMission(delivered.mission);
      member.finished = false;
      const lane = makeLane(member);
      member.lanes = [lane];
      thread.append(lane.turn);
      follow(member, lane, sentAt - 2000);
    }
    state.lendCtl = {
      end: () => Promise.all(order().map((m) => m.section.ctl.end())),
      forget: () => { for (const m of order()) m.section.ctl.forget?.(); },
    };
    paintTab();
    scrollDown();
  }

  // ── The view ───────────────────────────────────────────────────────────
  const input = el('textarea', { rows: '2', placeholder: t('groupPlaceholder') });
  let attachedPage = null;
  const chip = el('div', { class: 'chip', hidden: '' });
  chip.hidden = true;
  const paintChip = () => {
    chip.hidden = !attachedPage;
    if (!attachedPage) return chip.replaceChildren();
    chip.replaceChildren(icon('paperclip'), el('span', { class: 'chip-label' }, el('strong', {}, attachedPage.title || domainOf(attachedPage.url))),
      el('button', { type: 'button', class: 'icon-btn', title: t('removePage'), 'aria-label': t('removePage'), onclick: () => { attachedPage = null; paintChip(); } }, icon('close')));
  };
  const attach = el('button', { type: 'button', class: 'btn tool', onclick: async () => {
    attach.disabled = true;
    try {
      const out = await captureActiveTab();
      if (out.ok) { attachedPage = out.context; paintChip(); } else note(accessMessage(out.reason));
    } catch { note(t('attachFailed_failed')); } finally { attach.disabled = false; }
  } }, icon('paperclip'), t('attachPage'));
  const sendBtn = el('button', { class: 'icon-btn send', type: 'submit', title: t('send'), 'aria-label': t('send') }, icon('send'));
  const form = el('form', { class: 'composer', onsubmit: async (e) => {
    e.preventDefault();
    const words = input.value.trim();
    if (!words || !members.size) return;
    const attached = attachedPage;
    input.value = '';
    attachedPage = null;
    paintChip();
    sendBtn.disabled = true;
    await send(words, attached, false);
    sendBtn.disabled = false;
  } }, chip, input, el('div', { class: 'actions' }, el('div', { class: 'tools' }, attach), sendBtn));
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });

  const names = [...targets.agents.map((a) => a.name), ...targets.projects.map((p) => p.name)];
  const back = el('button', { class: 'icon-btn', type: 'button', title: t('back'), 'aria-label': t('back'), onclick: renderHome }, icon('back'));
  show(
    header(el('div', { class: 'who' }, back, el('div', { class: 'who-text' }, el('h1', { class: 'name' }, t('groupTitle')), el('span', { class: 'status' }, names.join(' · '))))),
    island(thread, tabBar, form));
  tabBar.hidden = true;
  onLeave(() => { for (const c of controllers) c.abort(); });
  input.focus();
  thread.append(notice(t('groupSending')));
  const sending = thread.lastChild;
  await send(text, page, true);
  sending.remove();
}
