// "Show Timon once": the person does a journey in their tab, the panel writes down the steps, they fix them here,
// and the journey becomes a skill of the agent they choose (and, if they want, a routine that reminds them to replay it).
import * as api from '../api.js';
import { failureReasons } from '../api.js';
import { clearPending, rememberAgent } from '../ask/store.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';
import { siteOf } from '../lend/policy.js';
import { startRecording } from '../teach/recorder.js';
import { addEvent, addWait, removeStep, renameStep, renameVariable, setVariable, summarize, toBody } from '../teach/steps.js';
import { el, show } from './dom.js';
import { go } from './router.js';
import { state, endLend, forget, onLeave } from './state.js';
import { header, island, notice, renderFailure, withAllSitesLink } from './frame.js';
import { ensureOrigins } from '../all-sites.js';

const backButton = (to) => el('button', { class: 'icon-btn', type: 'button', title: t('back'), 'aria-label': t('back'), onclick: to }, icon('back'));
const title = (text, to) => el('div', { class: 'who' }, backButton(to), el('div', { class: 'who-text' }, el('h1', { class: 'name' }, text)));
const field = (label, control) => el('label', {}, label, control);

/** The first message of a replay, in the person's words: it names the skill so the agent reads it. */
export const replayPrompt = (skill, name, url) => t('teachReplayPrompt', skill, name, url);

export async function renderTeach() {
  state.abort?.abort();
  endLend();
  forget();
  const top = () => header(title(t('teachTitle'), () => go('home')));
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true }).catch(() => []);
  const site = tab ? siteOf(tab.url ?? '') : null;
  const body = el('div', { class: 'scroll teach' });
  let steps = [];
  let recorder = null;
  let agents = [];
  show(top(), island(body));
  // Leaving the view ends the recording: nothing keeps listening to a tab once the person is elsewhere.
  onLeave(() => { recorder?.stop().catch(() => {}); recorder = null; });

  const paintIntro = () => {
    const start = el('button', { type: 'button', class: 'btn primary' }, icon('eye'), t('teachStart'));
    start.addEventListener('click', begin);
    body.replaceChildren(
      el('div', { class: 'section' }, el('div', {}, t('teachIntro')), el('div', { class: 'teach-hint' }, t('teachPrivacy'))),
      ...(site ? [el('div', { class: 'teach-on' }, el('span', { class: 'tag' }, new URL(site).host)), start] : [notice(t('teachNeedsPage'))]));
  };

  // Chrome asks for a site's permission only inside the click that wants it: nothing awaited before this.
  async function begin() {
    const granted = await ensureOrigins([`${site}/*`]);
    if (!granted) return body.prepend(notice(withAllSitesLink(t('teachNoPermission')), 'error'));
    try {
      recorder = await startRecording({
        tabId: tab.id,
        onEvent: (event) => { steps = addEvent(steps, event); paintLive(); },
        onEnd: () => { recorder = null; paintReview(); },
      });
    } catch {
      return body.prepend(notice(t('teachNoPermission'), 'error'));
    }
    paintLive();
  }

  const stepList = (editable) => {
    const rows = steps.map((s, i) => {
      const line = summarize(s, t);
      if (!editable) return el('li', { class: 'teach-step' }, el('span', { class: 'teach-n' }, String(i + 1)), el('span', { class: 'teach-line' }, s.label || line));
      const name = el('input', { type: 'text', maxlength: '200', value: s.label || line, 'aria-label': t('teachStepName') });
      name.addEventListener('change', () => { steps = renameStep(steps, s.id, name.value === line ? '' : name.value); });
      const del = el('button', { type: 'button', class: 'icon-btn', title: t('teachDeleteStep'), 'aria-label': t('teachDeleteStep'), onclick: () => { steps = removeStep(steps, s.id); paintReview(); } }, icon('close'));
      const extra = [];
      if (s.kind === 'type') {
        const toggle = el('input', { type: 'checkbox' });
        toggle.checked = !!s.variable;
        toggle.disabled = !!s.sensitive;
        toggle.addEventListener('change', () => { steps = setVariable(steps, s.id, toggle.checked); paintReview(); });
        extra.push(el('label', { class: 'choice' }, toggle, el('span', {}, s.sensitive ? t('teachPrivateField') : t('teachAskValue'))));
        if (s.variable) {
          const variable = el('input', { type: 'text', maxlength: '40', value: s.variable, 'aria-label': t('teachVariableName') });
          variable.addEventListener('change', () => { steps = renameVariable(steps, s.id, variable.value); variable.value = steps.find((x) => x.id === s.id)?.variable ?? s.variable; });
          extra.push(variable);
        }
      }
      return el('li', { class: 'teach-step edit' }, el('span', { class: 'teach-n' }, String(i + 1)), el('div', { class: 'teach-edit' }, name, ...extra), del);
    });
    return el('ol', { class: 'teach-steps' }, ...rows);
  };

  function paintLive() {
    const stop = el('button', { type: 'button', class: 'btn primary', onclick: async () => { await recorder?.stop(); recorder = null; paintReview(); } }, icon('stop'), t('teachStop'));
    body.replaceChildren(
      el('div', { class: 'teach-rec', role: 'status' }, el('span', { class: 'rec-dot', 'aria-hidden': 'true' }), t('teachRecording', new URL(site).host)),
      steps.length ? stepList(false) : el('div', { class: 'empty' }, icon('eye'), el('div', {}, t('teachWaitingForSteps'))),
      el('div', { class: 'actions' }, stop));
  }

  async function paintReview() {
    if (!agents.length) {
      try { agents = (await api.listAgents(state.conn)).flatMap((p) => p.agents ?? []); } catch (err) { return renderFailure(err, paintReview); }
    }
    if (!steps.length) return body.replaceChildren(notice(t('teachNoSteps')), el('div', { class: 'actions' }, el('button', { type: 'button', class: 'btn', onclick: paintIntro }, t('teachAgain'))));
    const name = el('input', { type: 'text', maxlength: '120', value: tab?.title?.slice(0, 120) || new URL(site).host, 'aria-label': t('teachName') });
    const agent = el('select', {}, ...agents.map((a) => el('option', { value: a.name }, a.name)));
    const wantRoutine = el('input', { type: 'checkbox' });
    const every = el('select', {}, ...['day', 'weekday', 'week'].map((v) => el('option', { value: v }, t(`teachEvery_${v}`))));
    const at = el('input', { type: 'time', value: '09:00', 'aria-label': t('teachAt') });
    const when = el('div', { class: 'sub', hidden: '' }, every, at, el('div', { class: 'teach-hint' }, t('teachRoutineNote')));
    wantRoutine.addEventListener('change', () => { when.hidden = !wantRoutine.checked; });
    const problem = el('div', { class: 'notice error', hidden: '' });
    const save = el('button', { type: 'button', class: 'btn primary' }, t('teachSave'));
    const fail = (text, err) => {
      problem.replaceChildren(icon('alert'), el('div', {}, text, ...failureReasons(err, t).map((l) => el('div', { class: 'reason' }, l))));
      problem.hidden = false;
      save.disabled = false;
    };
    save.addEventListener('click', async () => {
      problem.hidden = true;
      if (!name.value.trim()) return fail(t('teachNameFirst'));
      save.disabled = true;
      const routine = wantRoutine.checked ? { every: every.value, at: at.value || '09:00', tz: Intl.DateTimeFormat().resolvedOptions().timeZone } : undefined;
      try {
        const journey = name.value.trim();
        const made = await api.createTaughtSkill(state.conn, toBody({ name: journey, startUrl: tab.url, agent: agent.value, steps, routine }));
        await rememberAgent(agent.value);
        paintDone(made, agents.find((a) => a.name === agent.value), journey);
      } catch (err) {
        if (err?.kind === 'unauthorized') return renderFailure(err, paintReview);
        if (err?.kind === 'unreachable') return fail(t('daemonUnreachable'));
        fail(t(err?.code === 'permission_denied' ? 'teachErr_permission' : err?.code === 'secret_in_steps' ? 'teachErr_secret' : err?.code === 'triggers_absent' ? 'teachErr_noTriggers' : 'teachErr_generic'), err);
      }
    });
    const wait = el('button', { type: 'button', class: 'btn tool', onclick: () => { steps = addWait(steps); paintReview(); } }, icon('plus'), t('teachAddWait'));
    body.replaceChildren(
      el('div', { class: 'section' }, el('h2', { class: 'eyebrow' }, t('teachSteps', String(steps.length))), stepList(true), wait),
      field(t('teachName'), name),
      field(t('teachAgent'), agent),
      el('div', { class: 'section' }, el('label', { class: 'choice' }, wantRoutine, el('span', {}, t('teachMakeRoutine'))), when),
      problem,
      el('div', { class: 'actions' }, el('button', { type: 'button', class: 'btn ghost', onclick: paintIntro }, t('teachDiscard')), save));
  }

  function paintDone(made, agent, journey) {
    const replay = el('button', { type: 'button', class: 'btn primary', onclick: () => go('thread', agent, agents, undefined, replayPrompt(made.id, journey, tab.url), { lend: true }) }, t('teachReplayNow'));
    body.replaceChildren(
      notice(t('teachSaved', made.agent), ''),
      ...(made.routine ? [el('div', { class: 'teach-hint' }, t('teachRoutineSaved'))] : []),
      el('div', { class: 'actions' }, el('button', { type: 'button', class: 'btn ghost', onclick: () => go('home') }, t('teachDone')), replay));
  }
  paintIntro();
}

/** A routine fired: the tab is open at the journey's start, and the person is asked to lend it before anything happens. */
export async function renderReplay(pending, agents) {
  state.abort?.abort();
  endLend();
  const agent = agents.find((a) => a.name === pending.agent);
  const host = (() => { try { return new URL(pending.url).host; } catch { return ''; } })();
  const lend = el('button', { type: 'button', class: 'btn primary', onclick: async () => {
    await clearPending();
    go('thread', agent, agents, undefined, replayPrompt(pending.skill, pending.title, pending.url), { lend: true });
  } }, icon('tab'), t('teachLendAndReplay'));
  const dismiss = async () => { await clearPending(); go('home'); };
  const later = el('button', { type: 'button', class: 'btn ghost', onclick: dismiss }, t('teachNotNow'));
  show(header(title(t('teachReplayTitle'), dismiss)), island(el('div', { class: 'scroll teach' },
    agent ? el('div', { class: 'section' }, el('div', {}, t('teachReplayAsk', agent.name, pending.title, host)), el('div', { class: 'teach-hint' }, t('teachReplayHint'))) : notice(t('teachAgentGone'), 'error'),
    el('div', { class: 'actions' }, later, ...(agent ? [lend] : [])))));
}
