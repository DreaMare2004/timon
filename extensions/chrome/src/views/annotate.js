// "Annotate": draw and pin numbered comments on the page in front of the person, then send them to the project's
// coder or as a code task. The layer in the page is annotate/page-tool.js; what is sent is composed in
// annotate/model.js. Nothing leaves the browser until the person presses a send button, and leaving the view (or
// closing the panel) removes the layer without a trace.
import * as api from '../api.js';
import { domainOf } from '../page.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';
import { appLink, LAST_PROJECT_KEY } from '../task-form.js';
import { markIcon } from '../annotate/icons.js';
import { canSend, composeMessage, composeTask, coderOf, defaultTitle, mappingKey, projectFor, uncommented, withMapping, MAX_ITEMS } from '../annotate/model.js';
import { startAnnotating, readMarks, setTool, setComment, removeMark, clearMarks, stopAnnotating, takePicture } from '../annotate/tab.js';
import { el, show } from './dom.js';
import { go } from './router.js';
import { state, endLend, forget, onLeave } from './state.js';
import { header, island, notice, renderFailure, accessMessage } from './frame.js';

/** What the service worker reads when the panel closes, to remove the layer of a panel that cannot do it itself. */
export const SESSION_KEY = 'timon.annotateSession';
/** Where the person's address -> project choices are kept (chrome.storage.local). */
export const MAPPINGS_KEY = 'timon.annotateProjects';

const TOOLS = [['browse', 'annotateToolBrowse'], ['pin', 'annotateToolPin'], ['box', 'annotateToolBox'], ['arrow', 'annotateToolArrow'], ['stroke', 'annotateToolStroke']];
const TOOL_ICON = { browse: 'browse', pin: 'pin', box: 'box', arrow: 'arrow', stroke: 'pen' };

const back = () => el('button', { class: 'icon-btn', type: 'button', title: t('back'), 'aria-label': t('back'), onclick: () => go('home') }, icon('back'));
const bar = () => header(el('div', { class: 'who' }, back(), el('h1', { class: 'name' }, t('annotateTitle'))));

export async function renderAnnotate() {
  state.abort?.abort();
  endLend();
  forget();
  show(bar(), island(el('div', { class: 'loading' }, t('loading'))));
  let projects;
  let groups;
  let mappings;
  let lastUsed;
  try {
    [projects, groups, mappings, lastUsed] = await Promise.all([
      api.listProjects(state.conn),
      api.listAgents(state.conn),
      chrome.storage.local.get(MAPPINGS_KEY).then((v) => v[MAPPINGS_KEY]).catch(() => undefined),
      chrome.storage.local.get(LAST_PROJECT_KEY).then((v) => v[LAST_PROJECT_KEY]).catch(() => undefined),
    ]);
  } catch (err) {
    return renderFailure(err, renderAnnotate);
  }
  if (!projects.length) return show(bar(), island(notice(t('taskNoProjects'))));
  const started = await startAnnotating(chrome, { tool: 'pin', labels: { placeholder: t('annotateCommentPlaceholder'), save: t('annotateSave') } });
  if (!started.ok) return show(bar(), island(notice(accessMessage(started.reason)), el('button', { class: 'btn', type: 'button', onclick: renderAnnotate }, t('retry'))));
  paint({ session: started.session, projects, groups, mappings, lastUsed });
}

function paint(ctx) {
  const { session, projects, groups } = ctx;
  let snapshot = { url: session.url, title: '', items: [] };
  let tool = 'pin';
  let ended = false;
  const stop = () => {
    if (ended) return;
    ended = true;
    chrome.runtime.onMessage.removeListener(onChanged);
    chrome.storage.session.remove(SESSION_KEY).catch(() => {});
    stopAnnotating(chrome, session);
  };
  chrome.storage.session.set({ [SESSION_KEY]: { tabId: session.tabId } }).catch(() => {});

  // ── toolbar ──
  const toolButtons = TOOLS.map(([name, label]) => {
    const b = el('button', { class: 'btn tool', type: 'button', title: t(label), 'aria-label': t(label), 'aria-pressed': String(name === tool), onclick: () => choose(name) }, markIcon(TOOL_ICON[name]));
    return [name, b];
  });
  const choose = (name) => {
    tool = name;
    for (const [n, b] of toolButtons) { b.setAttribute('aria-pressed', String(n === name)); b.classList.toggle('on', n === name); }
    setTool(chrome, session, name);
  };
  toolButtons.find(([n]) => n === tool)[1].classList.add('on');
  const clear = el('button', { class: 'btn tool', type: 'button', title: t('annotateClear'), 'aria-label': t('annotateClear'), onclick: async () => { await clearMarks(chrome, session); await refresh(); } }, markIcon('trash'));

  // ── the marks ──
  const list = el('div', { class: 'annot-list' });
  const warn = el('p', { class: 'hint' });
  const lost = notice(t('annotateLost'), 'error');
  lost.hidden = true;
  const restart = el('button', { class: 'btn', type: 'button', onclick: () => { stop(); renderAnnotate(); } }, t('annotateRestart'));
  restart.hidden = true;
  const paintList = () => {
    // A comment being typed here is not rebuilt under the person's fingers.
    if (list.contains(document.activeElement) && document.activeElement.tagName === 'TEXTAREA') return;
    list.replaceChildren(...(snapshot.items.length ? snapshot.items.map(row) : [el('p', { class: 'hint' }, t('annotateEmpty'))]));
    const bare = uncommented(snapshot);
    warn.textContent = bare ? t('annotateUncommented', String(bare)) : snapshot.items.length >= MAX_ITEMS ? t('annotateTooMany') : '';
    paintTarget();
    sendTask.disabled = !canSend(snapshot);
  };
  const row = (it) => {
    const area = el('textarea', { rows: '2', maxlength: '1000', placeholder: t('annotateCommentPlaceholder'), 'aria-label': t('annotatePoint', String(it.n)) });
    area.value = it.comment;
    let timer;
    area.addEventListener('input', () => { it.comment = area.value; clearTimeout(timer); timer = setTimeout(() => setComment(chrome, session, it.n, area.value), 250); });
    const del = el('button', { class: 'icon-btn', type: 'button', title: t('annotateDelete', String(it.n)), 'aria-label': t('annotateDelete', String(it.n)), onclick: async () => { await removeMark(chrome, session, it.n); await refresh(true); } }, markIcon('trash'));
    return el('div', { class: 'annot-row' }, el('span', { class: 'annot-n' }, String(it.n)), el('div', { class: 'annot-body' }, area, it.selector ? el('span', { class: 'hint annot-sel' }, it.selector) : ''), del);
  };
  async function refresh(force = false) {
    if (ended) return;
    const read = await readMarks(chrome, session);
    if (!read) { lost.hidden = restart.hidden = false; return; }
    lost.hidden = restart.hidden = true;
    snapshot = read;
    if (force) list.replaceChildren();
    paintList();
  }
  let pending = 0;
  function onChanged(message, sender) {
    if (sender.id !== chrome.runtime.id || message?.type !== 'annotate-changed') return;
    clearTimeout(pending);
    pending = setTimeout(refresh, 80);
  }
  chrome.runtime.onMessage.addListener(onChanged);

  // ── where it goes ──
  const suggestion = projectFor(session.url, projects, { mappings: ctx.mappings, lastUsed: ctx.lastUsed });
  const project = el('select', { id: 'annot-project' }, ...projects.map((p) => el('option', { value: p.slug }, p.name || p.slug)));
  if (suggestion) project.value = suggestion.slug;
  const hint = el('span', { class: 'hint' });
  const key = mappingKey(session.url);
  const remember = el('input', { type: 'checkbox', id: 'annot-remember' });
  const rememberRow = el('label', { class: 'check' }, remember, el('span', {}, t('annotateRemember', key)));
  const paintTarget = () => {
    const mapped = suggestion?.why === 'mapped' && suggestion.slug === project.value;
    hint.textContent = mapped ? t('annotateProjectMapped') : suggestion?.slug === project.value ? (suggestion.why === 'url' ? t('taskProjectFromPage') : t('taskProjectLast')) : '';
    rememberRow.hidden = mapped || !key;
    const coder = coderOf(groups, project.value);
    send.textContent = coder ? t('annotateSendTo', coder.name) : t('annotateNoCoder');
    send.disabled = !coder || !canSend(snapshot);
  };
  const text = el('textarea', { id: 'annot-text', rows: '2', 'aria-label': t('annotateInstruction') });
  text.value = t('annotateDefaultText');
  const message = notice('', 'error');
  message.hidden = true;
  const fail = (err) => {
    busy(false);
    if (err?.kind === 'unauthorized') return renderFailure(err);
    message.hidden = false;
    message.lastChild.textContent = err?.kind === 'unreachable' ? t('daemonUnreachable') : err?.status === 403 ? t('taskNotAllowed') : t(err?.code === 'board_absent' ? 'taskNoBoard' : 'taskFailed');
  };
  const busy = (on) => { send.disabled = sendTask.disabled = on || !canSend(snapshot); if (!on) paintTarget(); };
  // Reads the marks and the picture now: the page may have moved since the last refresh.
  const gather = async (allowJpeg) => {
    const read = await readMarks(chrome, session);
    if (!read) { lost.hidden = restart.hidden = false; return null; }
    snapshot = read;
    return { snapshot: read, picture: await takePicture(chrome, session, { allowJpeg }) };
  };
  const remembered = async () => {
    chrome.storage.local.set({ [LAST_PROJECT_KEY]: project.value }).catch(() => {});
    if (remember.checked && key) chrome.storage.local.set({ [MAPPINGS_KEY]: withMapping(ctx.mappings, session.url, project.value) }).catch(() => {});
  };

  const send = el('button', { class: 'btn primary', type: 'button', id: 'annot-send', onclick: async () => {
    const coder = coderOf(groups, project.value);
    if (!coder) return;
    busy(true);
    message.hidden = true;
    const got = await gather(true);
    if (!got) return busy(false);
    try {
      const sent = await api.sendMessage(state.conn, composeMessage({ agent: coder.name, text: text.value || t('annotateDefaultText'), snapshot: got.snapshot, image: got.picture }));
      remembered();
      done({ kind: 'message', coder, mission: sent.mission, picture: Boolean(got.picture) });
    } catch (err) { fail(err); }
  } }, t('annotateSendTo', '…'));
  const sendTask = el('button', { class: 'btn', type: 'button', id: 'annot-task', onclick: async () => {
    busy(true);
    message.hidden = true;
    const got = await gather(false);
    if (!got) return busy(false);
    const request = composeTask({ project: project.value, title: defaultTitle(got.snapshot, domainOf(got.snapshot.url)), note: text.value, snapshot: got.snapshot, screenshot: got.picture?.media_type === 'image/png' ? got.picture.data : null });
    try {
      const made = await api.createTask(state.conn, request);
      remembered();
      done({ kind: 'task', made, request, picture: Boolean(request.screenshot) && made.screenshot });
    } catch (err) { fail(err); }
  } }, t('annotateMakeTask'));

  function done(result) {
    stop();
    const link = result.kind === 'task'
      ? el('a', { class: 'btn', href: appLink(state.conn.baseUrl, result.made.appPath), target: '_blank', rel: 'noopener' }, t('taskOpen'))
      : el('button', { class: 'btn', type: 'button', onclick: () => go('thread', result.coder, groups.flatMap((g) => g.agents), { id: result.mission }) }, t('annotateOpenConversation'));
    show(bar(), island(el('div', { class: 'task-done' },
      el('div', { class: 'empty' }, markIcon('pin'), el('div', { class: 'title' }, result.kind === 'task' ? t('annotateTaskMade') : t('annotateSent', result.coder.name))),
      result.picture ? '' : notice(t('annotateNoPicture')),
      el('div', { class: 'actions' }, link, el('button', { class: 'btn ghost', type: 'button', onclick: renderAnnotate }, t('annotateAgain'))))));
  }

  project.addEventListener('change', paintTarget);
  const quit = el('button', { class: 'btn ghost', type: 'button', onclick: () => go('home') }, t('annotateQuit'));
  const form = el('div', { class: 'setup annot-form' },
    el('label', {}, t('annotateProject'), project, hint),
    rememberRow,
    el('label', {}, t('annotateInstruction'), text),
    message, send, sendTask, quit);
  show(bar(), island(
    el('div', { class: 'chip' }, icon('tab'), el('span', { class: 'chip-label' }, el('strong', {}, domainOf(session.url)), el('span', {}, ` · ${t('annotateHint')}`))),
    el('div', { class: 'annot-tools' }, ...toolButtons.map(([, b]) => b), clear),
    el('div', { class: 'scroll' }, lost, restart, list, warn, form)));
  // Hooks are added AFTER the view is shown (show() runs the previous view's hooks first).
  onLeave(stop);
  window.addEventListener('pagehide', stop, { once: true });
  paintTarget();
  paintList();
  refresh();
}
