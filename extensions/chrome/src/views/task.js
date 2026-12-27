// "Create a task": a bug seen on a site, an idea in an article, turned into a Timon task (or an idea of the
// project's notebook) in one click. The page is read on that click only (capture.js), like "Attach this page".
import * as api from '../api.js';
import { captureTaskPage, captureScreenshot } from '../capture.js';
import { domainOf } from '../page.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';
import { TASK_KINDS, LAST_PROJECT_KEY, PENDING_KEY, defaultTitle, suggestProject, buildTaskRequest, appLink } from '../task-form.js';
import { el, show } from './dom.js';
import { go } from './router.js';
import { state, endLend, forget } from './state.js';
import { header, island, notice, renderFailure, accessMessage } from './frame.js';

const FOLLOW_EVERY_MS = 4000;
const FOLLOW_FOR_MS = 120_000;
const KIND_LABEL = { research: 'taskTypeResearch', code: 'taskTypeCode', chore: 'taskTypeChore' };
const STATUS_LABEL = { PENDING: 'taskStatusPending', IN_PROGRESS: 'taskStatusRunning', DONE: 'taskStatusDone', BLOCKED: 'taskStatusBlocked' };

const back = () => el('button', { class: 'icon-btn', type: 'button', title: t('back'), 'aria-label': t('back'), onclick: () => go('home') }, icon('back'));
const bar = () => header(el('div', { class: 'who' }, back(), el('h1', { class: 'name' }, t('taskTitle'))));

// What the context menu left for the panel (and clears it: it is read once).
async function takePending() {
  const found = (await chrome.storage.session.get(PENDING_KEY).catch(() => ({})))[PENDING_KEY];
  if (found) chrome.storage.session.remove(PENDING_KEY).catch(() => {});
  return found ?? null;
}

/**
 * The form. `fromMenu` (the context menu's page, selection and picture) is used as it is; otherwise the page the
 * person is on is read now.
 */
export async function renderTask(fromMenu) {
  state.abort?.abort();
  endLend();
  forget();
  show(bar(), island(el('div', { class: 'loading' }, t('loading'))));
  const pending = fromMenu ?? await takePending();
  let projects;
  let lastUsed;
  let read;
  try {
    [projects, lastUsed, read] = await Promise.all([
      api.listProjects(state.conn),
      chrome.storage.local.get(LAST_PROJECT_KEY).then((v) => v[LAST_PROJECT_KEY]).catch(() => undefined),
      pending ? Promise.resolve({ ok: true, page: pending.page, screenshot: pending.screenshot ?? null }) : readHere(),
    ]);
  } catch (err) {
    return renderFailure(err, () => renderTask(pending));
  }
  paintForm(projects, lastUsed, read);
}

async function readHere() {
  const out = await captureTaskPage().catch(() => ({ ok: false, reason: 'failed' }));
  if (!out.ok) return out;
  // The picture is a bonus: refused or impossible, the form still opens.
  return { ...out, screenshot: await captureScreenshot(chrome, out.windowId) };
}

function paintForm(projects, lastUsed, read) {
  if (!projects.length) return show(bar(), island(notice(t('taskNoProjects'))));
  const page = read.ok ? read.page : null;
  const suggestion = page ? suggestProject(page.url, projects, lastUsed) : suggestProject('', projects, lastUsed);

  const title = el('input', { id: 'task-title', maxlength: '200', autocomplete: 'off', value: page ? defaultTitle({ selection: page.selection, title: page.title }) : '' });
  const note = el('textarea', { id: 'task-note', rows: '3', placeholder: t('taskNotePlaceholder') });
  const project = el('select', { id: 'task-project' }, ...projects.map((p) => el('option', { value: p.slug }, p.name || p.slug)));
  if (suggestion) project.value = suggestion.slug;
  const hint = el('span', { class: 'hint' }, suggestion?.why === 'url' ? t('taskProjectFromPage') : suggestion?.why === 'last' ? t('taskProjectLast') : '');
  const kind = el('select', { id: 'task-type' }, ...TASK_KINDS.map((k) => el('option', { value: k }, t(KIND_LABEL[k]))));
  const idea = el('input', { type: 'checkbox', id: 'task-idea' });
  const shot = read.ok && read.screenshot ? el('input', { type: 'checkbox', id: 'task-shot', checked: '' }) : null;
  const preview = shot ? el('img', { class: 'shot', alt: t('taskScreenshot'), src: `data:image/png;base64,${read.screenshot}` }) : null;
  const message = notice('', 'error');
  message.hidden = true;
  const submit = el('button', { class: 'btn primary', type: 'submit' }, t('taskCreate'));
  // An idea is only kept in the notebook: the type no longer matters.
  idea.addEventListener('change', () => { kind.disabled = idea.checked; submit.textContent = idea.checked ? t('taskKeepIdea') : t('taskCreate'); });

  const source = page
    ? el('div', { class: 'chip' }, icon('tab'), el('span', { class: 'chip-label' }, el('strong', {}, page.title || domainOf(page.url)), el('span', {}, ` · ${domainOf(page.url)}${page.selection ? ` · ${t('selectionOnly')}` : ''}`)))
    : notice(accessMessage(read.reason ?? 'failed'));

  const form = el('form', { class: 'setup task-form', onsubmit: async (e) => {
    e.preventDefault();
    const request = buildTaskRequest({
      project: project.value, title: title.value, note: note.value, type: kind.value, ideaOnly: idea.checked,
      page: page ?? undefined, screenshot: shot?.checked ? read.screenshot : undefined,
    });
    if (!request) { message.hidden = false; message.lastChild.textContent = t('taskNeedsTitle'); title.focus(); return; }
    submit.disabled = true;
    message.hidden = true;
    try {
      const made = await api.createTask(state.conn, request);
      chrome.storage.local.set({ [LAST_PROJECT_KEY]: request.project }).catch(() => {});
      paintDone(made, request, projects);
    } catch (err) {
      submit.disabled = false;
      if (err?.kind === 'unauthorized') return renderFailure(err);
      message.hidden = false;
      message.lastChild.textContent = err?.kind === 'unreachable' ? t('daemonUnreachable') : err?.status === 403 ? t('taskNotAllowed') : t(err?.code === 'board_absent' ? 'taskNoBoard' : 'taskFailed');
    }
  } },
  source,
  el('label', {}, t('taskTitleLabel'), title),
  el('label', {}, t('taskNoteLabel'), note),
  el('label', {}, t('taskProjectLabel'), project, hint),
  el('label', {}, t('taskTypeLabel'), kind),
  el('label', { class: 'check' }, idea, el('span', {}, t('taskIdeaOnly'))),
  ...(shot ? [el('label', { class: 'check' }, shot, el('span', {}, t('taskAttachScreenshot'))), preview] : []),
  message, submit);
  show(bar(), island(form));
  title.focus();
}

// The result: what was made, its status (followed for a while), and the way into Timon.
function paintDone(made, request, projects) {
  const projectName = projects.find((p) => p.slug === request.project)?.name || request.project;
  const status = el('span', { class: 'status', role: 'status' }, made.kind === 'idea' ? t('taskIdeaKept') : statusText(made.status));
  const link = el('a', { class: 'btn', href: appLink(state.conn.baseUrl, made.appPath), target: '_blank', rel: 'noopener' }, t('taskOpen'));
  const again = el('button', { class: 'btn ghost', type: 'button', onclick: () => renderTask() }, t('taskAnother'));
  show(bar(), island(el('div', { class: 'task-done' },
    el('div', { class: 'empty' }, icon('plus'), el('div', { class: 'title' }, made.kind === 'idea' ? t('taskIdeaSaved') : t('taskCreated')), el('div', {}, request.title)),
    el('p', { class: 'hint' }, projectName, ' · ', status),
    made.kind === 'task' && request.screenshot && !made.screenshot ? notice(t('taskScreenshotRefused')) : '',
    el('div', { class: 'actions' }, link, again))));
  if (made.kind === 'task') follow(made.id, status);
}

const statusText = (s) => (Object.hasOwn(STATUS_LABEL, s) ? t(STATUS_LABEL[s]) : String(s).toLowerCase());

// The status moves while the person watches: asked again for a couple of minutes, never after the view is left.
function follow(id, node) {
  const ctl = new AbortController();
  state.abort = ctl;
  const until = Date.now() + FOLLOW_FOR_MS;
  const tick = async () => {
    if (ctl.signal.aborted || Date.now() > until) return;
    try {
      const task = await api.getTask(state.conn, id);
      if (ctl.signal.aborted) return;
      if (task) node.textContent = statusText(task.status);
      if (task?.status === 'DONE' || task?.status === 'BLOCKED') return;
    } catch { /* the next tick tries again */ }
    setTimeout(tick, FOLLOW_EVERY_MS);
  };
  setTimeout(tick, FOLLOW_EVERY_MS);
}
