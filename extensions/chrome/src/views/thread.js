// The conversation with one agent: history, the live reply, the composer, attach page and lend.
import { parseMention, parseMentions, isGroupMention, suggestMentions, completeMention } from '../mention.js';
import * as api from '../api.js';
import { failureReasons } from '../api.js';
import { captureActiveTab } from '../capture.js';
import { domainOf } from '../page.js';
import { isRunning } from '../home.js';
import { renderMarkdown } from '../markdown.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';
import { el, show } from './dom.js';
import { go } from './router.js';
import { state, endLend, remember, forget, onLeave, rememberProjects } from './state.js';
import { avatar, liveAvatar, header, island, notice, renderFailure, accessMessage } from './frame.js';
import { phaseState } from '../mascot/states.js';
import { conversationLabel, openAgent, renderHome } from './home.js';
import { createLendSection } from './lend.js';
import { autoplay, consentCard, createMic, listenButton, onSpeechError, resetVoiceView, stopSpeaking } from './voice.js';
import { rememberAgent } from '../ask/store.js';
import { createSuggestions } from './suggest.js';
import { createFillSection } from './fill.js';
import { createCompareSection, tableExports } from './compare.js';

const clock = (at) => new Intl.DateTimeFormat(chrome.i18n.getUILanguage(), { hour: '2-digit', minute: '2-digit' }).format(at);

// `opts.attach`: read the page into the composer as soon as the view is open (a suggested action asked for it).
export function renderThread(agent, agents, conversation, initialText = '', opts = {}) {
  state.abort?.abort();
  endLend();
  resetVoiceView();
  let conversationId = conversation?.id;
  if (conversationId) remember(agent.name, conversationId);
  const thread = el('div', { class: 'thread' });
  const input = el('textarea', { rows: '2', placeholder: t('composerPlaceholder') });
  const suggest = el('div', { class: 'suggest', hidden: '' });
  suggest.hidden = true;
  const sendBtn = el('button', { class: 'icon-btn send', type: 'submit', title: t('send'), 'aria-label': t('send') }, icon('send'));
  // The page the person chose to attach: read on click only, sent with the next message.
  let page = null;
  const chip = el('div', { class: 'chip', hidden: '' });
  chip.hidden = true;
  const attach = el('button', { type: 'button', class: 'btn tool', id: 'attach' }, icon('paperclip'), t('attachPage'));
  const showChip = () => {
    chip.hidden = !page;
    if (!page) return chip.replaceChildren();
    const label = el('span', { class: 'chip-label' }, el('strong', {}, page.title || domainOf(page.url)), el('span', {}, ` · ${domainOf(page.url)}${page.selection ? ` · ${t('selectionOnly')}` : ''}${page.truncated ? ` · ${t('pageTruncated')}` : ''}`));
    const remove = el('button', { type: 'button', class: 'icon-btn', title: t('removePage'), 'aria-label': t('removePage'), onclick: () => { page = null; showChip(); } }, icon('close'));
    chip.replaceChildren(icon('paperclip'), label, remove);
  };
  attach.addEventListener('click', async () => {
    attach.disabled = true;
    try {
      const out = await captureActiveTab();
      if (out.ok) { page = out.context; showChip(); } else note(accessMessage(out.reason));
    } catch {
      note(t('attachFailed_failed'));
    } finally {
      attach.disabled = false;
    }
  });
  // Several tabs read for a comparison: sent with the next message, instead of the single page.
  let compared = null;
  const note = (text) => { thread.append(notice(text, 'error')); scrollDown(); };
  // What the agent is doing, shown by its mascot and a line under its name: thinking, writing, working, acting in
  // the lent tab, waiting for the person (an approval card is open), done. `idle` shows nothing.
  const head = liveAvatar(agent, 'sm', { live: true });
  const statusLine = el('span', { class: 'status', role: 'status' });
  let phase = 'idle';
  let asking = false;
  let settle = 0;
  const showPhase = () => {
    const shown = asking ? 'waiting' : phase;
    head.setState(phaseState(shown));
    statusLine.textContent = shown === 'idle' ? '' : t(`phase_${shown}`, agent.name);
    statusLine.dataset.phase = shown;
  };
  const setPhase = (next) => {
    if (next === phase) return;
    phase = next;
    clearTimeout(settle);
    // The end of a turn shows for a moment, then the agent is at rest again.
    if (next === 'done' || next === 'error') settle = setTimeout(() => { phase = 'idle'; showPhase(); }, 2600);
    showPhase();
  };
  const mic = createMic({ input, note, ask: () => consentCard(thread) });
  onSpeechError(() => note(t('listenFailed')));
  const { chips: lent, button: lendBtn, bgButton, live, history: historyBtn, ctl } = createLendSection({ agent, thread, note, onAsk: (open) => { asking = open; showPhase(); } });
  if (conversationId) ctl.setMission(conversationId);
  const { button: compareBtn, panel: comparePanel } = createCompareSection({ note, send: (pages) => {
    compared = pages;
    // The person's own words, when they typed some, are the instruction; else the default comparison.
    if (!input.value.trim()) input.value = t('compareDefaultPrompt');
    form.requestSubmit();
  } });
  const empty = el('div', { class: 'empty' }, liveAvatar(agent, 'lg', { live: true }).node, el('div', { class: 'title' }, agent.name), el('div', {}, t('emptyThread', agent.name)));
  thread.append(empty);
  input.value = initialText;

  const scrollDown = () => { thread.scrollTop = thread.scrollHeight; };
  // One turn: the person's words on the right, the agent's on the left behind its head. `live` turns carry the time.
  const bubble = (who, text, withPage, at) => {
    empty.remove();
    const isUser = who === 'user';
    const msg = el('div', { class: `msg${isUser ? '' : ' md'}` });
    if (isUser) msg.append(text);
    else msg.append(...renderMarkdown(text));
    if (withPage) msg.append(el('div', { class: 'page-tag' }, icon('paperclip'), withPage));
    // The line under a bubble: its time, and for an answer the listen button.
    const meta = el('div', { class: 'meta' }, ...(at ? [el('span', { class: 'stamp' }, clock(at))] : []));
    const stack = el('div', { class: 'stack' }, msg, meta);
    const turn = el('div', { class: `turn ${isUser ? 'user' : 'agent'}` }, ...(isUser ? [] : [avatar(agent, 'sm')]), stack);
    thread.append(turn);
    scrollDown();
    return { turn, msg, stack, meta, listen: (answer) => { if (!isUser && answer) meta.append(listenButton(turn, answer).node); } };
  };
  // The generic error, then the daemon's reason under it (text nodes only, never HTML).
  const noteSendFailure = (err) => {
    const box = el('div', { class: 'notice error' }, icon('alert'));
    const body = el('div', {}, t('sendFailed'));
    for (const line of failureReasons(err, t)) body.append(el('div', { class: 'reason' }, line));
    box.append(body);
    thread.append(box);
    scrollDown();
  };

  input.addEventListener('input', () => {
    const matches = suggestMentions(input.value, agents, state.projects);
    // A first lone agent opens its own thread; after a mention, or for a project, the name completes the message instead.
    const alone = !/^\s*@[^\s@]+\s/.test(input.value);
    suggest.replaceChildren(...matches.map((m) => el('button', { type: 'button', onclick: () => {
      if (m.kind === 'agent' && alone) return openAgent(m.agent, agents);
      input.value = completeMention(input.value, m.name);
      input.focus();
      input.dispatchEvent(new Event('input'));
    } }, `@${m.name}`, ...(m.kind === 'project' ? [el('span', { class: 'mention-kind' }, ` ${t('mentionProject')}`)] : []))));
    suggest.hidden = !matches.length;
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); }
  });

  // The reply being written: three dots until the first words arrive, then the answer, drawn as it comes.
  const startReply = () => {
    const parts = bubble('agent', '', undefined);
    parts.msg.classList.add('streaming');
    const dots = el('span', { class: 'typing', role: 'status', 'aria-label': t('writing', agent.name) }, el('i'), el('i'), el('i'));
    parts.msg.append(dots);
    scrollDown();
    return { ...parts, dots };
  };

  // Draws the reply of the current turn, live, until the turn ends (a new message, or a reply already under way).
  async function follow(since, reply) {
    // The reply is the finished blocks plus the fragment being drawn.
    let done = '';
    let live = '';
    let text = '';
    const paint = () => {
      text = done && live ? `${done}\n\n${live}` : done || live;
      reply.msg.replaceChildren(...renderMarkdown(text));
      scrollDown();
    };
    state.abort = new AbortController();
    let failed = true;
    setPhase('thinking');
    try {
      await api.streamMission(state.conn, conversationId, {
        signal: state.abort.signal,
        since,
        onDelta: (d, mode) => { live = mode === 'replace' ? d : live + d; paint(); setPhase('writing'); },
        onPhase: setPhase,
        onCommand: (command) => ctl.onCommand(command),
        onText: (full) => { done = done ? `${done}\n\n${full}` : full; live = ''; paint(); },
      });
      failed = false;
    } catch (err) {
      if (err?.name === 'AbortError') { failed = null; return; }
      if (err?.kind === 'unauthorized') return renderFailure(err);
      if (err?.kind === 'gone') { conversationId = undefined; forget(); return note(t('conversationGone')); }
      note(err?.kind === 'unreachable' ? t('daemonUnreachable') : text ? t('replyFailed') : t('sendFailed'));
    } finally {
      if (failed !== null) setPhase(failed ? 'error' : text ? 'done' : 'idle');
      ctl.endTurn();
      reply.msg.classList.remove('streaming');
      if (!text) reply.turn.remove();
      else {
        if (!reply.meta.querySelector('.stamp')) reply.meta.prepend(el('span', { class: 'stamp' }, clock(Date.now())));
        reply.listen(text);
        if (!failed) autoplay(reply.turn, text);
        reply.stack.append(...tableExports(text));
      }
      sendBtn.disabled = false;
    }
    return failed === false ? text : '';
  }

  // A request that is not typed by the person (the form to fill): the thread shows `shown` as their message, and the
  // agent's complete answer comes back to the caller with `hide()`, which removes the raw reply once the caller shows
  // it better. { text: '' } when nothing was delivered or the answer failed.
  async function askAgent(text, shown) {
    sendBtn.disabled = true;
    bubble('user', shown, undefined, Date.now());
    const reply = startReply();
    const sentAt = Date.now();
    try {
      const sent = await api.sendMessage(state.conn, { agent: agent.name, text, conversation: conversationId });
      conversationId = sent.mission;
      rememberAgent(agent.name).catch(() => {}); // the last agent spoken to opens the selection bubble
      remember(agent.name, conversationId);
      ctl.setMission(conversationId);
    } catch (err) {
      ctl.endTurn();
      reply.turn.remove();
      sendBtn.disabled = false;
      if (err?.kind === 'unauthorized') renderFailure(err);
      else if (err?.kind === 'gone') { conversationId = undefined; forget(); note(t('conversationGone')); }
      else if (err?.kind === 'http') noteSendFailure(err);
      else note(err?.kind === 'unreachable' ? t('daemonUnreachable') : t('sendFailed'));
      return { text: '', hide() {} };
    }
    const answer = await follow(sentAt - 2000, reply);
    return { text: answer, hide: () => reply.turn.remove() };
  }
  const { button: fillBtn } = createFillSection({ agent, thread, note, ask: askAgent });

  // The everyday tools stay in the row (attach the page, dictate); the rest sit behind "More" so the composer stays calm.
  const moreMenu = el('div', { class: 'tools-menu', hidden: '' }, compareBtn, lendBtn, bgButton, historyBtn, fillBtn);
  moreMenu.hidden = true;
  const moreBtn = el('button', { type: 'button', class: 'btn tool', id: 'more-tools', 'aria-expanded': 'false', 'aria-haspopup': 'true', title: t('moreTools'), onclick: () => {
    moreMenu.hidden = !moreMenu.hidden;
    moreBtn.setAttribute('aria-expanded', String(!moreMenu.hidden));
  } }, icon('plus'), t('moreTools'));
  // A choice made in the menu closes it; the button still acts as before.
  moreMenu.addEventListener('click', (e) => { if (e.target.closest('button')) { moreMenu.hidden = true; moreBtn.setAttribute('aria-expanded', 'false'); } });
  const form = el('form', { class: 'composer', onsubmit: async (e) => {
    e.preventDefault();
    // Several @agents, or an @project, make a group: each agent answers in its own lane (views/group.js).
    let many = parseMentions(input.value, agents, state.projects);
    // A name that is no agent may be a project the panel has not listed yet (it was opened straight on this conversation).
    if (many.unknown.length && !state.projects.length) {
      try { rememberProjects(await api.listAgents(state.conn)); } catch { /* the unknown name is reported below */ }
      many = parseMentions(input.value, agents, state.projects);
    }
    if (many.unknown.length) return note(t('unknownAgent', many.unknown[0]));
    if (isGroupMention(many)) {
      if (!many.text) return;
      const attachedToGroup = compared ?? page;
      compared = null;
      page = null;
      return go('group', { targets: many, text: many.text, page: attachedToGroup, agents });
    }
    const parsed = parseMention(input.value, agents);
    if (parsed.unknown) return note(t('unknownAgent', parsed.unknown));
    if (parsed.agent && parsed.agent.name !== agent.name) {
      // Switching agent starts a fresh thread, carrying the typed text over.
      renderThread(parsed.agent, agents, undefined, parsed.text);
      return;
    }
    const text = parsed.text;
    if (!text) return;
    input.value = '';
    sendBtn.disabled = true;
    const attached = compared ?? page;
    const comparing = compared !== null;
    compared = null;
    if (!comparing) { page = null; showChip(); }
    bubble('user', text, comparing ? t('comparedTabs', String(attached.length)) : attached && (attached.title || domainOf(attached.url)), Date.now());
    const reply = startReply();
    const sentAt = Date.now();
    let sent;
    try {
      sent = await api.sendMessage(state.conn, { agent: agent.name, text, conversation: conversationId, pageContext: attached ?? undefined });
    } catch (err) {
      // Nothing was delivered: give back the text and the attached page, to retry.
      if (!input.value) input.value = text;
      if (attached && !comparing && !page) { page = attached; showChip(); }
      ctl.endTurn();
      reply.turn.remove();
      sendBtn.disabled = false;
      if (err?.kind === 'unauthorized') return renderFailure(err);
      if (err?.kind === 'gone') { conversationId = undefined; forget(); return note(t('conversationGone')); }
      if (err?.kind === 'http') return noteSendFailure(err);
      return note(err?.kind === 'unreachable' ? t('daemonUnreachable') : t('sendFailed'));
    }
    conversationId = sent.mission;
    rememberAgent(agent.name).catch(() => {}); // the last agent spoken to opens the selection bubble
    remember(agent.name, conversationId);
    ctl.setMission(conversationId);
    if (sent.pageTruncated) note(t('pageTruncated'));
    await follow(sentAt - 2000, reply);
  } }, suggest, el('div', { class: 'chips' }, chip), comparePanel, lent, live, input, el('div', { class: 'actions' }, el('div', { class: 'tools' }, attach, mic.node, moreBtn), sendBtn), moreMenu);

  const back = el('button', { class: 'icon-btn', type: 'button', title: t('back'), 'aria-label': t('back'), onclick: renderHome }, icon('back'));
  // The agent's earlier conversations, one click away; the latest one is what opening the agent already shows.
  const past = el('div', { class: 'list', hidden: '' });
  past.hidden = true;
  const pastLabel = el('span', {}, t('conversationsList'));
  const pastBtn = el('button', { type: 'button', class: 'btn ghost small', 'aria-expanded': 'false', onclick: async () => {
    past.hidden = !past.hidden;
    pastBtn.setAttribute('aria-expanded', String(!past.hidden));
    pastLabel.textContent = past.hidden ? t('conversationsList') : t('hideConversations');
    if (past.hidden) return;
    past.replaceChildren(el('div', { class: 'loading' }, t('loading')));
    try {
      const rows = await api.listConversations(state.conn, agent.name, 15);
      past.replaceChildren(...(rows.length ? rows.map((c) =>
        el('button', { class: `row${c.id === conversationId ? ' current' : ''}`, type: 'button', onclick: () => go('thread', agent, agents, c) }, conversationLabel(c)))
        : [notice(t('noPastConversations'))]));
    } catch (err) {
      if (err?.kind === 'unauthorized') return renderFailure(err);
      past.replaceChildren(notice(err?.kind === 'unreachable' ? t('daemonUnreachable') : t('recentFailed'), 'error'));
    }
  } }, icon('history'), pastLabel);
  const fresh = el('button', { type: 'button', class: 'btn ghost small', id: 'new-conversation', onclick: () => { forget(); go('thread', agent, agents); } }, icon('plus'), t('newConversation'));
  show(
    header(el('div', { class: 'who' }, back, head.node, el('div', { class: 'who-text' }, el('h1', { class: 'name' }, agent.name), statusLine))),
    island(el('div', { class: 'subbar' }, fresh, pastBtn), past, thread, createSuggestions({
      agents,
      // The same agent: the instruction goes into this composer; another one opens its own conversation.
      onRun: (s, picked) => {
        if (picked.name !== agent.name) return renderThread(picked, agents, undefined, s.prompt, { attach: s.attach });
        input.value = s.prompt;
        if (s.attach) attach.click();
        input.focus();
      },
    }), form),
  );
  onLeave(() => { mic.cancel(); stopSpeaking(); });
  input.focus();
  if (opts.attach) attach.click();
  // A replay of a taught journey: the active tab is lent at once, so the agent can start as soon as the person sends.
  if (opts.lend) lendBtn.click();
  if (conversationId) loadHistory().then(() => {
    // A reply still being written when the thread opens keeps drawing live.
    if (conversationId && isRunning(conversation)) { follow(Date.now(), startReply()); }
  });

  // An existing thread opens with what it already says.
  async function loadHistory() {
    try {
      const messages = await api.getHistory(state.conn, conversationId);
      for (const m of messages) {
        const parts = bubble(m.role === 'user' ? 'user' : 'agent', m.text, m.page_attached ? t('pageAttachedEarlier') : '');
        parts.listen(m.text);
        if (m.role !== 'user') parts.stack.append(...tableExports(m.text));
      }
    } catch (err) {
      if (err?.kind === 'unauthorized') return renderFailure(err);
      if (err?.kind === 'gone') { conversationId = undefined; forget(); return note(t('conversationGone')); }
      note(err?.kind === 'unreachable' ? t('daemonUnreachable') : t('historyFailed'));
    }
  }
}
