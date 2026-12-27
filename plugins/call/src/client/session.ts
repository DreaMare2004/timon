/**
 * One call, outside React and outside any page: it goes on while the person
 * reads something else. The microphone, the sound and the strip that says so
 * are the core's (`callHost`); the engine only listens and speaks; this file
 * holds what is said, what is asked and what is answered.
 */
import { getLocale } from '@timon/ui';
import {
  callEngines, callHost, CallOpenError, changeQuestionForm, chatHref, chooseAccount, chosenAccount, closeQuestionForm, currentAccount,
  navLabelOf, onQuestionForm, openProposedPage, openQuestionForm, questionForm, requestNavigation, settleQuestionForm,
  type CallCommands, type CallControlEvent, type CallInterlocutor, type CallLease, type CallView,
  type VoiceEngineEvent, type VoiceEngineSession, type VoiceErrorCode, type VoiceUtterance,
} from '@timon/system';
import { firstReopening, planAccounts, whenText, type Attempt } from './accounts.js';
import {
  awaitAnswer, closeIdle, emptyTranscript, endRelay, flushAll, journalAnchored, startRelay, takeDelegation, TURN_GAP_MS, type Step, type VoiceTurn,
} from './bridge.js';
import {
  closeCall, expectAnswer, giveBackNews, muteNews, openCall, readCards, readHistory, settlePage, takeNews, tellConversation, tellHidden, tellPlayback,
  watchCall, type CallEnd, type CallEvent, type History, type Realtime,
} from './daemon.js';
import type { ChosenEngine } from './engine.js';
import { createDialogue } from './form-dialogue.js';
import { fold } from './form-words.js';
import { createHearing } from './hearing.js';
import { createCallNews } from './news.js';
import { createPages } from './pages.js';
import { createRequests } from './requests.js';
import { heardWords, t } from './strings.js';
import { createThread, type Thread } from './thread.js';
import { bubbleTurns, liveTurns, NO_TURNS, turnsChange, type LiveTurns } from './turns.js';

/** How often silent turns are checked for closing. */
const IDLE_TICK_MS = 300;
/** The call does not wait longer for what was said before it. */
const HISTORY_MS = 3_000;
/** Left to the engine to say itself why the call is over, before the daemon's word is taken. */
const REASON_MS = 1_500;

/** How a voice behaves in Timon, for an engine that takes instructions. It speaks as the agent: the person talks to one of them, not two. */
const briefFor = (agent: string): string => [
  `You are ${agent}, the agent this person works with, and this is your voice. Speak as ${agent}, in the first person.`,
  `Asked who you are, say that you are ${agent}. Never introduce yourself by the name of a voice service, a model or a company. You are an AI: never claim to be a person. Asked which service carries your voice, say that the voice settings of Timon name it.`,
  'You listen and you speak. The work is done in writing, in the same conversation: pass on every request as the person said it, and never claim to have done something yourself. Only the written answer says what was done.',
  'Until the written answer reaches you, say only that the request is taken. When it does, say it faithfully and briefly: the person has it in writing.',
  'You cannot look anything up or come back later on your own: what there is to say is brought to you. Never promise it.',
  'When you are given a question to read, read it as written, then pass on what the person answers word for word, however short. Never answer it for them.',
  'You can ask for a page of Timon, such as the board, the settings or a conversation: pass that on like any request, and it opens on their screen without a click.',
  'Answer yourself only small talk, or a question about what was just said.',
  'You may also be given the news of a job that has just finished, stopped or waits for the person: say it in one short sentence, once.',
  'Asked what is finished or where the work stands, pass the question on: you do not know it by yourself. Asked to stop telling such news, just agree: it is taken care of.',
].join('\n');

/** Put before what is read from a form, for an engine that words things its own way. */
const READ_FORM = '(From the form on the user’s screen. Say it as written, in the user’s language, then hand over whatever they answer, word for word, however short.)';
const READ_PAGE = '(From Timon. Ask it as written, in the user’s language, then hand over whatever they answer, word for word, however short.)';
const READ_ALOUD ='(From Timon. Say it as written, in the user’s language.)';

/** Silence after which words that answer the form are taken, when the engine passed nothing on. */
const ANSWER_MS = 2_500;
/** The same for a free answer, which may go on after a pause. */
const FREE_ANSWER_MS = 2_000;
/** An engine that passes on late what was already taken. */
const LATE_REQUEST_MS = 10_000;
const CARDS_RETRY_MS = 1_500;

const MAX_NAME = 80;

const newTurnId = (): string => `v_${crypto.randomUUID().replace(/-/g, '')}`;

type Opener = (account: string | null, listener: (event: VoiceEngineEvent) => void) => Promise<VoiceEngineSession>;

export type SessionHost = {
  /** The state of the call, or the conversation it is with. */
  viewChanged(): void;
  turnsChanged(): void;
  event(event: CallControlEvent): void;
  /** The microphone is shut, everything is stopped. */
  over(): void;
  /** Opening or sending failed. The person may be away from the conversation. */
  failed(message: string): void;
  /** The call goes on, otherwise than the person expects. */
  told(message: string): void;
  restart(who: CallInterlocutor): void;
};

export type Session = {
  readonly thread: Thread;
  state(): 'connecting' | 'live' | 'reconnecting' | null;
  /** The turns the thread shows, those of a request that waits and those not written yet included. */
  turns(): readonly VoiceTurn[];
  /** To call in the click: takes the sound device before its first `await`. */
  open(): Promise<void>;
  /** Gives the call up while it opens. Once a microphone is held, the core hangs up. */
  cancel(): void;
  learn(who: CallInterlocutor): void;
};

export function createSession(engine: ChosenEngine, start: CallInterlocutor, host: SessionHost, realtime: Realtime): Session {
  const { pluginId, engineId, label } = engine;
  let state: 'connecting' | 'live' | 'reconnecting' | null = 'connecting';
  let transcript = emptyTranscript();
  let hear = createHearing(newTurnId);
  let onScreen: LiveTurns = NO_TURNS;
  let bubble: CallView['turns'] = [];
  let frame: number | null = null;
  let lease: CallLease | null = null;
  let session: VoiceEngineSession | null = null;
  let callId: string | null = null;
  let startedAt: number | null = null;
  /** The name of the account the call runs on, when the person has several. */
  let account: string | null = null;
  let problem: CallView['problem'] = null;
  let requestProblem: { id: string; problem: CallView['problem'] } | null = null;
  let notices = 0;
  /** What an engine says of who is talking. Without it, the words say it. */
  let person: boolean | null = null;
  let voice: boolean | null = null;
  let heardAt = 0;
  const seen = new Set<string>();
  /** Asked, and not answered yet: what is said for one the agent wrote nothing to. */
  const pending = new Map<string, string>();
  /** To say once the engine is ready. */
  let early: VoiceUtterance[] = [];
  const watching = new AbortController();
  const timers = new Set<ReturnType<typeof setTimeout>>();

  const over = () => state === null;
  const thread = createThread(start, label, () => { host.turnsChanged(); });

  // ── What is on screen ─────────────────────────────────────────────────────
  const activity = (): CallView['activity'] => {
    if (person ?? Date.now() - heardAt <= TURN_GAP_MS) return 'hearing';
    if (voice ?? onScreen.speaking) return 'speaking';
    return pending.size > 0 ? 'working' : 'listening';
  };
  let painted: CallView | null = null;
  const paint = () => {
    const { agent, label: name, missionId, draftKey } = thread.who();
    bubble = bubbleTurns(bubble, transcript);
    const next: CallView = {
      phase: state ?? 'ended', activity: activity(), muted: false, startedAt,
      interlocutor: { agent, label: name, missionId }, engine: { id: engineId, label, account },
      turns: bubble, pendingRequests: pending.size, problem: problem ?? requestProblem?.problem ?? null,
    };
    // `turns` keeps its identity while no word changed.
    const same = painted && painted.phase === next.phase && painted.activity === next.activity && painted.startedAt === startedAt
      && painted.interlocutor.missionId === missionId && painted.interlocutor.label === name && painted.turns === next.turns
      && painted.engine.account === account
      && painted.pendingRequests === next.pendingRequests && painted.problem === next.problem;
    if (same || !lease) return;
    painted = next;
    lease.publish(next, commands, draftKey);
  };
  const show = (next: LiveTurns) => {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    const change = turnsChange(onScreen.visible, next.visible);
    onScreen = next;
    if (change !== 'none') host.turnsChanged();
    paint();
  };
  /** Shows at once the words waiting for their frame. */
  const flushScreen = () => { if (frame !== null) show(liveTurns(transcript)); };
  /**
   * A new state of what is said: settled turns out, screen refreshed. A turn that
   * starts or ends shows at once, after the last words of the previous state;
   * more words in the same turns show with the next picture, however many
   * fragments bring them.
   */
  const apply = (step: Step) => {
    const next = liveTurns(step.state);
    const change = turnsChange(onScreen.visible, next.visible);
    if (change === 'turns') flushScreen();
    transcript = step.state;
    if (step.journal.length > 0) thread.write(step.journal);
    if (change === 'turns' || next.speaking !== onScreen.speaking) show(next);
    else frame ??= requestAnimationFrame(() => show(liveTurns(transcript)));
  };

  // ── What is asked, and answered ───────────────────────────────────────────
  /** Never waited for: an engine may answer at the end of the reading, or not at all. */
  const say = (utterance: VoiceUtterance) => {
    if (over()) return;
    if (!session) { early.push(utterance); return; }
    news.speaking();
    void session.say(utterance).catch(() => { console.warn('[call] the engine could not say what it was given'); });
  };
  /** Set while words are handed to a form or a page: whether it had something to say to them. */
  let replied: boolean | null = null;
  /** For what the thread does not hold: said, it shows as the voice's own words. */
  const notice = (text: string) => {
    if (replied === null) apply(endRelay(transcript));
    else replied = true;
    say({ id: `notice-${notices += 1}`, kind: 'notice', text });
  };
  const noLongerAwaited = (id: string): boolean => {
    const waited = pending.delete(id);
    transcript = awaitAnswer(transcript, pending.size > 0);
    return waited;
  };
  /** What the voice said over a request, on screen before it was known to be one. */
  const withdraw = (said: readonly VoiceTurn[]) => {
    if (said.length > 0) host.event({ type: 'delegated', ids: said.map((turn) => turn.id) });
  };
  const news = createCallNews({
    // After a question, what the person says next is an answer to it.
    busy: () => state !== 'live' || !session || dialogue.active() || pages.active() || ['hearing', 'speaking'].includes(activity()),
    answering: () => pending.size > 0,
    take: async () => (callId ? takeNews(callId, t('news.again')) : []),
    giveBack: async () => (callId ? giveBackNews(callId) : false),
    mute: () => { if (callId) muteNews(callId); },
    say(text) {
      apply(endRelay(transcript));
      say({ id: `news-${notices += 1}`, kind: 'note', text });
    },
    muted: () => host.told(t('news.muted')),
  });
  const requests = createRequests(thread, {
    delegated: (ids) => host.event({ type: 'delegated', ids }),
    changed: () => host.turnsChanged(),
    sent(asked, missionId, sentAt) {
      const fallback = pending.get(asked.id);
      if (callId && !over() && fallback !== undefined) {
        const registration = { requestId: asked.id, missionId, text: asked.text, fallback };
        const waiting = () => !over() && pending.has(asked.id);
        void expectAnswer(callId, registration, sentAt, waiting).catch(() => null).then((kind) => {
          // A reply may have beaten both acknowledgements back to this page.
          // A form the agent opened before the daemon knew this call follows it.
          void readForms();
          if (kind === 'answer' || over() || !noLongerAwaited(asked.id)) return;
          if (kind === 'note') { paint(); return; }
          const message = t('answerUnconfirmed');
          requestProblem = { id: asked.id, problem: { code: 'network', message } };
          paint();
          host.failed(message);
          notice(message);
        });
      }
      host.viewChanged();
      host.event({ type: 'sent', missionId, draftKey: thread.who().draftKey });
      if (over()) return;
      apply(journalAnchored(transcript));
      if (dialogue.held()) notice(t('heldByCard'));
      paint();
    },
    delayed() {
      if (!over()) notice(t(dialogue.held() ? 'heldByCard' : 'busy'));
    },
    failed(asked, why) {
      noLongerAwaited(asked.id);
      // Some engines provide the words only with the request.
      thread.write(asked.consumed.length ? asked.consumed : [{
        id: newTurnId(), speaker: 'user', text: asked.text, lastAt: Date.now(), startMs: null, endMs: null,
      }]);
      host.turnsChanged();
      host.failed(why);
      if (over()) return;
      apply(journalAnchored(transcript));
      notice(why);
      paint();
    },
  });
  const ask = (id: string, announced: string | null) => {
    if (seen.has(id)) return;
    seen.add(id);
    heardTurn += 1;
    if (alreadyTaken(announced) || answer(announced)) return;
    const { state: next, request, context, consumed, over: said } = takeDelegation(transcript, announced ?? '');
    const settled = !!request && news.settles(request);
    let given = '';
    if (request && !settled) {
      pages.leave();
      // Something else than an answer: the daemon sets the form aside for it.
      given = dialogue.leave();
      requestProblem = null;
      pending.set(id, t('noWrittenAnswer'));
    }
    // Out of the words being said before their bubbles go: they would come back.
    apply({ state: pending.has(id) ? awaitAnswer(next, true) : next, journal: [] });
    flushScreen();
    withdraw(said);
    if (!request) {
      notice(t('didNotCatch'));
      return;
    }
    if (!settled && requests.add({ id, text: [request, given].filter(Boolean).join('\n\n'), context, consumed })) return;
    noLongerAwaited(id);
    thread.write(consumed);
    apply(journalAnchored(transcript));
    host.turnsChanged();
    notice(t(settled ? 'news.muted' : 'tooMany'));
    paint();
  };
  // ── The form the agent waits on ───────────────────────────────────────────
  const readAloud = (text: string, before: string) => {
    notice(lease?.engine.capabilities.verbatim === false ? `${before} ${text}` : text);
  };
  const words = heardWords([getLocale(), ...(navigator.languages ?? [])]);
  const pages = createPages({
    words, t,
    open: openProposedPage,
    nameOf: (path) => (path === '/settings' ? t('page.settings') : navLabelOf(path)),
    settle: settlePage,
    say: (text, answerable) => readAloud(text, answerable ? READ_PAGE : READ_ALOUD),
    after: (ms, run) => after(ms, run),
    over,
  });
  const dialogue = createDialogue({
    forms: {
      open: openQuestionForm, get: questionForm, change: changeQuestionForm, settle: settleQuestionForm, close: closeQuestionForm, onChange: onQuestionForm,
    },
    words,
    t,
    say: (text, answerable) => readAloud(text, answerable ? READ_FORM : READ_ALOUD),
    after: (ms, run) => after(ms, run),
  });
  let cardsRead = 0;
  const readForms = async (again = true): Promise<void> => {
    const { missionId } = thread.who();
    if (!missionId || !session || over()) return;
    const turn = cardsRead += 1;
    const cards = await readCards(missionId);
    if (over() || turn !== cardsRead) return;
    if (cards) dialogue.update(cards);
    else if (again) after(CARDS_RETRY_MS, () => { void readForms(false); });
  };
  /** The last answer taken from the words heard, before any request for it. */
  let taken: { text: string; at: number } | null = null;
  const alreadyTaken = (announced: string | null): boolean => {
    const before = taken;
    taken = null;
    if (!before || Date.now() - before.at > LATE_REQUEST_MS) return false;
    const { request, consumed } = takeDelegation(transcript, announced ?? '');
    return consumed.length === 0 && fold(before.text).includes(fold(request));
  };
  /** Gives a question of a page, or a form, what was said to it. `false`: it was no answer, or nothing was asked. */
  const answer = (announced: string | null): boolean => {
    if (!pages.active() && !dialogue.waits()) return false;
    const { state: next, request, consumed, over: said } = takeDelegation(transcript, announced ?? '');
    // A page is asked for last: a bare "yes" is for it. Anything else still goes by the forms, those kept for the screen included.
    const asking = [announced, request].some((text) => !!text && pages.certain(text) === 'yes') ? pages : dialogue;
    // Words said before the question may still be held: the engine's own cut is the answer when it is a clear one.
    const reply = announced && asking.certain(announced) === 'yes' ? announced : request;
    if (!reply) return false;
    replied = false;
    const heard = asking.hear(reply);
    const answers = replied as boolean;
    replied = null;
    if (!heard) return false;
    // The agent gets the decision, not these words: they stay a spoken turn, and its context.
    apply({
      state: { ...next, recent: transcript.recent },
      journal: consumed.length > 0 ? consumed : [{ id: newTurnId(), speaker: 'user', text: reply, lastAt: Date.now(), startMs: null, endMs: null }],
    });
    withdraw(said);
    apply(journalAnchored(transcript));
    // Once these words are settled: what it says next is its reply to them.
    if (answers) apply(endRelay(transcript));
    host.turnsChanged();
    paint();
    return true;
  };
  /** An engine may keep an answer to itself, a lone "yes" above all: the words heard are enough. */
  let heardTurn = 0;
  const listenForAnswer = () => {
    const turn = heardTurn += 1;
    const waits = () => dialogue.active() || pages.active();
    if (!waits()) return;
    const listen = (free: boolean) => {
      if (turn !== heardTurn || over() || !waits()) return;
      if (person) { after(ANSWER_MS, () => listen(free)); return; }
      const { request } = takeDelegation(transcript);
      const sure = !request ? 'no' : pages.certain(request) === 'yes' ? 'yes' : dialogue.certain(request);
      if (sure === 'later' && !free) { after(FREE_ANSWER_MS, () => listen(true)); return; }
      if (sure !== 'no' && answer(null)) taken = { text: request, at: Date.now() };
    };
    after(ANSWER_MS, () => listen(false));
  };
  const answered = (utterance: VoiceUtterance, said: boolean) => {
    const written = utterance.text !== pending.get(utterance.id);
    noLongerAwaited(utterance.id);
    if (requestProblem?.id === utterance.id) requestProblem = null;
    // What the voice says next is the agent's text read aloud: the thread has it already. That there is none is written nowhere.
    apply(written ? startRelay(transcript) : endRelay(transcript));
    news.speaking();
    if (!said) say(utterance);
    paint();
  };

  // ── What the engine tells ─────────────────────────────────────────────────
  const registered = () => callEngines('voice').find((one) => one.pluginId === pluginId && one.engineId === engineId);
  /** The engine knows more than its code: what is missing, in the person's words, or when a limit ends. */
  const detail = async (code: VoiceErrorCode): Promise<string | null> => {
    if (code === 'needs-setup') return (await registered()?.availability())?.reason ?? null;
    if (code !== 'quota') return null;
    const at = firstReopening(await registered()?.accounts() ?? null);
    return at === null ? null : t('quotaUntil', { when: whenText(at) });
  };
  const fail = (code: VoiceErrorCode, message = t(`problem.${code}`)) => {
    const said = { code, message };
    problem = said;
    paint();
    void detail(code).then((more) => {
      if (!more || problem !== said) return;
      problem = { code, message: more };
      paint();
    });
  };
  const onEvent = (event: VoiceEngineEvent) => {
    if (over()) return;
    switch (event.type) {
      case 'heard':
        heardAt = Date.now();
        news.heard(event.turnId, event.text);
        apply(hear(transcript, event));
        listenForAnswer();
        return;
      case 'spoken':
        apply(hear(transcript, event));
        return;
      case 'request':
        ask(event.requestId, event.text);
        return;
      case 'person-speaking': person = event.active; paint(); return;
      case 'voice-speaking': voice = event.active; paint(); return;
      case 'interrupted': voice = voice === null ? null : false; paint(); return;
      case 'reconnecting': setState('reconnecting'); return;
      case 'connected':
        problem = null;
        setState('live');
        return;
      case 'error':
        console.warn(`[call] ${engineId}: ${event.message}`);
        fail(event.code);
        if (event.fatal) after(REASON_MS, () => lease?.release());
        return;
      case 'ended':
        // The engine is done, the call is not: only this ends it, and frees the microphone.
        console.warn(`[call] ${engineId}: ended (${event.reason})`);
        if (event.reason === 'limit') fail('unavailable', t('endedLimit'));
        else if (!problem) fail('network', t(event.reason === 'service' ? 'endedService' : 'dropped'));
        lease?.release();
    }
  };
  const setState = (next: 'live' | 'reconnecting') => {
    if (over() || state === next) return;
    state = next;
    if (next === 'live') startedAt ??= Date.now();
    paint();
    host.viewChanged();
  };
  const after = (ms: number, run: () => void) => {
    const timer = setTimeout(() => { timers.delete(timer); run(); }, ms);
    timers.add(timer);
  };
  const onDaemon = (event: CallEvent) => {
    if (event.type === 'news') { news.arrived(); return; }
    if (event.type === 'page') { pages.arrived(event, dialogue.active()); return; }
    if (event.type !== 'cards') { answered(event.utterance, event.said); return; }
    // From here a "yes" could be meant for that card: the page's stays in the thread.
    pages.leave();
    if (event.screen) readAloud(t('form.onScreen'), READ_ALOUD);
    void readForms();
  };
  const daemonEnded = (reason: CallEnd) => {
    if (reason === 'hung-up') { lease?.release(); return; }
    // The engine may know better: it gets the time to say it.
    after(reason === 'stopped' ? REASON_MS : 0, () => {
      if (!problem) fail('network', t(reason === 'replaced' ? 'replaced' : 'dropped'));
      lease?.release();
    });
  };

  // ── Its life ──────────────────────────────────────────────────────────────
  const onVisibility = () => {
    const hidden = document.visibilityState === 'hidden';
    if (callId) tellHidden(callId, hidden);
    session?.setHidden?.(hidden);
  };
  const tick = () => {
    const now = Date.now();
    const step = closeIdle(transcript, now);
    // The voice's turn stays open through its pauses: it must still stop
    // "speaking" when the sound does.
    if (step.state !== transcript) apply(step);
    else if (liveTurns(transcript, now).speaking !== onScreen.speaking) show(liveTurns(transcript, now));
    else paint();
    news.tick();
  };
  const finish = () => {
    if (over()) return;
    flushScreen();
    if (callId) closeCall(callId);
    dialogue.dispose();
    watching.abort();
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
    document.removeEventListener('visibilitychange', onVisibility);
    // Whatever was said and not yet settled still belongs to the conversation.
    const rest = flushAll(transcript);
    bubble = bubbleTurns(bubble, transcript);
    transcript = rest.state;
    onScreen = NO_TURNS;
    state = null;
    early = [];
    try { session?.stop(); } catch { console.warn('[call] the engine did not stop cleanly'); }
    session = null;
    thread.write(rest.journal);
    host.turnsChanged();
    paint();
    host.over();
  };

  const commands: CallCommands = {
    // The core hangs up and mutes itself.
    hangUp() {}, setMuted() {},
    interrupt() { session?.interrupt(); },
    restart() { host.restart(thread.who()); },
    openConversation() {
      const { agent, missionId } = thread.who();
      requestNavigation(chatHref(agent, missionId));
    },
  };

  /** The session listened to: one given up for another account is not heard any more. */
  let listened = 0;
  /** An account of this call only waits for its limit to end. */
  let limited = false;

  /**
   * Opens the engine on the first account that takes the call, each tried once
   * in the whole call. A refused account is no failure while another is left:
   * the next one takes over, during the call too. `null`: none took it, and why
   * is on screen.
   */
  async function connect(attempts: readonly Attempt[], open: Opener): Promise<VoiceEngineSession | null> {
    for (const [index, attempt] of attempts.entries()) {
      const rest = attempts.slice(index + 1);
      const mine = listened += 1;
      let starting = true;
      let refused = false;
      account = attempt.label;
      paint();
      try {
        const ready = await open(attempt.id, (event) => {
          if (mine !== listened || refused) return;
          const refusal = event.type === 'error' && event.fatal && (event.code === 'quota' || event.code === 'account');
          if (refusal && event.code === 'quota') limited = true;
          if (!refusal || rest.length === 0) { onEvent(event); return; }
          refused = true;
          console.warn(`[call] ${engineId}: ${event.message}, another account is tried`);
          if (!starting) void moveOn(event.code, rest);
        });
        starting = false;
        if (!refused) return ready;
        ready.stop();
        if (over()) return null;
      } catch {
        if (over()) return null;
        if (refused) continue;
        // What the person can count on is the end of that limit.
        if (limited && problem?.code === 'account') fail('quota');
        else if (!problem) fail('crashed');
        return null;
      }
    }
    return null;
  }

  /** What the call does not wait for longer than its history. */
  const within = <T>(read: Promise<T>, fallback: T): Promise<T> =>
    Promise.race([read, new Promise<T>((resolve) => { after(HISTORY_MS, () => resolve(fallback)); })]);
  const saidBefore = (missionId: string | null): Promise<History> =>
    (missionId ? within(readHistory(missionId), []) : Promise.resolve([]));
  const accountsOf = (held: CallLease) => Promise.resolve(held.engine.accounts?.() ?? null).catch(() => null);

  function opener(held: CallLease, onCall: string, history: History): Opener {
    const { label, backend, model } = thread.who();
    const agent = label.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
    return (id, listener) => held.engine.start({
      callId: onCall, account: id, language: getLocale(), microphone: held.microphone, output: held.output, brief: briefFor(agent),
      context: { history, facts: { agent, ...(backend ? { backend } : {}), ...(model ? { model } : {}) } },
      signal: held.signal, onEvent: listener,
    });
  }

  /** `from`: the account the person believes the call runs on. */
  function goLive(ready: VoiceEngineSession, from: string | null): void {
    session = ready;
    if (account && from && account !== from) host.told(t('accountSwitched', { from, to: account }));
    setState('live');
    for (const utterance of early.splice(0)) say(utterance);
    // Already open when the person called.
    void readForms();
  }

  /** The service refused the account in the middle of the call: the same call goes on with another one. */
  async function moveOn(code: VoiceErrorCode, rest: readonly Attempt[]): Promise<void> {
    const held = lease;
    const onCall = callId;
    if (over() || !held || !onCall) return;
    const from = account;
    listened += 1;
    try { session?.stop(); } catch { console.warn('[call] the engine did not stop cleanly'); }
    session = null;
    problem = null;
    person = null;
    voice = null;
    setState('reconnecting');
    // The next session counts its audio time from zero, and starts from what is written.
    const said = flushAll(transcript);
    apply({ state: awaitAnswer(said.state, pending.size > 0), journal: said.journal });
    const [listed, history] = await Promise.all([within(accountsOf(held), null), saidBefore(thread.who().missionId)]);
    if (over()) return;
    // One known to be exhausted would only cut the call again.
    const able = listed ? rest.filter(({ id }) => listed.some((one) => one.id === id && one.usable)) : rest;
    hear = createHearing(newTurnId);
    const ready = await connect(able, opener(held, onCall, history));
    if (over()) { ready?.stop(); return; }
    if (!ready) {
      if (!problem) fail(limited ? 'quota' : code);
      held.release();
      return;
    }
    goLive(ready, from);
  }

  async function run(held: CallLease): Promise<void> {
    lease = held;
    held.onEnd((reason) => {
      if (reason === 'microphone-lost') fail('unavailable', t('microphoneLost'));
      finish();
    });
    held.onPlayback(tellPlayback);
    paint();
    const { missionId } = thread.who();
    const history = saidBefore(missionId);
    const user = currentAccount();
    // Read at each call: an account may have reached its limit, or been withdrawn, since the last one.
    const planned = accountsOf(held).then((listed) => planAccounts(listed, user ? chosenAccount(user, engine) : null));
    const opened = await openCall(engine, missionId);
    if (over()) { if (opened) closeCall(opened); return; }
    if (!opened) { fail('unavailable', t('notOpened')); held.release(); return; }
    callId = opened;
    void watchCall(realtime, opened, { event: onDaemon, ended: daemonEnded }, watching.signal);
    document.addEventListener('visibilitychange', onVisibility);
    // Locked while the call was opening.
    if (document.visibilityState === 'hidden') tellHidden(opened, true);
    // Given its mission meanwhile.
    const now = thread.who().missionId;
    if (now && now !== missionId) tellConversation(opened, now);
    const said = await history;
    if (over()) return;
    hear = createHearing(newTurnId);
    const plan = await planned;
    if (over()) return;
    if (plan.gone && user) {
      chooseAccount(user, engine, null);
      host.told(t('accountGone', { account: plan.gone.label }));
    }
    const ready = await connect(plan.attempts, opener(held, opened, said));
    if (over()) { ready?.stop(); return; }
    if (!ready) { held.release(); return; }
    const idle = setInterval(tick, IDLE_TICK_MS);
    held.signal.addEventListener('abort', () => clearInterval(idle), { once: true });
    goLive(ready, plan.expected.label);
  }

  return {
    thread,
    state: () => state,
    turns: () => [...thread.waiting(), ...requests.waiting(), ...onScreen.visible],
    async open() {
      let held: CallLease | null = null;
      try {
        held = await callHost.open({ engine: { pluginId, engineId } });
      } catch (error) {
        if (over()) return;
        const code = error instanceof CallOpenError ? error.code : 'unavailable';
        const reason = code === 'needs-setup'
          ? (await registered()?.availability())?.reason
          : undefined;
        host.failed(reason ?? t(`problem.${code}`));
      }
      if (!held || over()) {
        held?.release();
        finish();
        return;
      }
      await run(held);
    },
    cancel: finish,
    learn(who) {
      const given = thread.learn(who);
      const { missionId } = thread.who();
      if (given && callId && missionId) {
        tellConversation(callId, missionId);
        void readForms();
      }
      if (over()) return;
      if (given) host.viewChanged();
      paint();
    },
  };
}
