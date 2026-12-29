'use client';

/**
 * The main agent's welcome conversation, as a hook: where it resumes, how it
 * starts, how it ends (docs/ONBOARDING-AGENT-CHAT.md). It runs on the TIMs
 * page (`components/onboarding/main-agent-welcome.tsx`), right after the onboarding,
 * and on `/setup/agent`, the repair screen, which draws its own forms (the AIs,
 * the name) in front of it.
 *
 * It opens on a question Timon asks itself (`first-answer.ts`): the agent starts
 * with the answer, which the daemon keeps. An answer already there, on a reload
 * or in a second tab, is never asked for again; one no AI could take waits, and
 * leaves by itself once the AI it needs is ready.
 *
 * The conversation needs a named agent: an install that reaches the page
 * without one (the gate, an onboarding left half-way) goes back to the agent
 * step. Ending it does not leave the page: the conversation stays where it is,
 * and the capabilities read afresh release the app — the gate stops holding the
 * reader on the page, and the guided tour starts when it was picked.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchCapabilities } from '@/lib/capabilities';
import { armAutoTour } from '@/lib/guided-tour';
import { getLocale, t } from '@/lib/i18n';
import { carryEarlyDraft, draftKey } from '@/lib/composer-draft';
import { formatMsgTime } from '@/lib/message-time';
import { fetchProviderClis, readyForSetupChat, type ProviderCli } from '@/lib/provider-clis';
import { machineScopedStorage } from '@/lib/machines/machine-storage';
import { AI_STEP_FROM_WELCOME } from './onboarding-flow';
import { forgetResume, markWelcomeLimited, markWelcomeSkipped, readResume, RESUME_KEY, setupEntry, welcomeLimited, type MainAgentStatus } from './setup-entry';
import { requestSkip } from './setup-skip';
import {
  readLimit, SILENT_AFTER_MS, setupTrouble, type SetupChatSignal, type SetupMissionState, type SetupTrouble,
} from './setup-trouble';
import { MAIN_AGENT_STATUS_PATH, type Fetcher } from './agent-create';
import { clisWithVersions } from './ai-setup';
import { answerSent, keepSending, readSending, type FirstAnswer, type FirstQuestionFacts } from './first-answer';

export const SETUP_CHAT_PATH = '/api/ui/setup/main-agent/chat';
/** How often the step reads the daemon while the conversation runs. */
export const POLL_MS = 2500;
/** Time the agent's last words stay on screen before the app is released (the tour, the gate). */
export const LEAVE_DELAY_MS = 2500;

export type ChatStepEntry =
  | { kind: 'done' }
  | { kind: 'chat'; agent: string; missionId: string }
  | { kind: 'startChat'; agent: string }
  | { kind: 'unnamed' };

/** Pure: `/setup/agent`'s decision, where its two forms (AIs, name) mean the agent step is not behind us. */
export function chatStepEntry(status: MainAgentStatus, resume: { agent: string; missionId: string } | null): ChatStepEntry {
  const entry = setupEntry(status, resume, true);
  return entry.kind === 'name' || entry.kind === 'providers' ? { kind: 'unnamed' } : entry;
}

const FAILURE_REASONS = ['signed_out', 'limit', 'model', 'unreachable', 'missing', 'unknown', 'freeRules'] as const;

/** Which AI did not answer the start, and why as far as the daemon can tell. */
export type SetupChatFailure = {
  resetsAt?: number;
  ai: string;
  reason: (typeof FAILURE_REASONS)[number];
  /** Its card's name among the provider cards, when it has one. */
  cli?: string;
};

/** The refused start's own words; `null` from a daemon that says nothing of the AI. */
export function startFailure(body: unknown): SetupChatFailure | null {
  const failure = (body as { failure?: { ai?: unknown; reason?: unknown; cli?: unknown } | null } | null)?.failure;
  const { ai, reason, cli } = failure ?? {};
  if (typeof ai !== 'string' || !ai) return null;
  const resetsAt = reason === 'limit' && readLimit(failure)?.resetsAt;
  return {
    ai, reason: FAILURE_REASONS.find((known) => known === reason) ?? 'unknown',
    ...(typeof cli === 'string' ? { cli } : {}), ...(resetsAt ? { resetsAt } : {}),
  };
}

export function startFailureMessage(failure: SetupChatFailure): string {
  return failure.resetsAt
    ? t('setupChat.escape.limit.reachedUntil', { name: failure.ai, time: formatMsgTime(failure.resetsAt) })
    : t(`setupChat.failed.${failure.reason}`, { name: failure.ai });
}

/** An AI to install or sign in to is repaired on the spot; trying again is enough for the others. */
export function repairedByCards(failure: SetupChatFailure | undefined): boolean {
  return !failure || failure.reason === 'signed_out' || failure.reason === 'missing';
}

/**
 * Back to the AI step, alone: the agent keeps its name, look and directives, and
 * the step's "Continue" returns to the welcome, which starts on the AI picked there.
 * This tab forgets the conversation first, else the welcome would resume it whatever is picked: the
 * daemon knows whether the AI changed, and hands it back when it did not.
 */
export function chooseAnotherAi(go: (href: string) => void = (href) => window.location.assign(href)): void {
  forgetResume();
  go(AI_STEP_FROM_WELCOME);
}

const missionStatusPath = (missionId: string): string => `/api/ui/missions/${encodeURIComponent(missionId)}?view=status`;

/**
 * The conversation this tab kept, unless the daemon has never heard of it: an
 * instance reset under an open tab gives its new agent the same name, and the
 * tab would resume a welcome that is gone. Any other answer keeps it.
 */
async function knownResume(fetcher: Fetcher): Promise<ReturnType<typeof readResume>> {
  const resume = readResume();
  if (!resume) return null;
  const res = await fetcher(missionStatusPath(resume.missionId), { cache: 'no-store' }).catch(() => null);
  if (res?.status !== 404) return resume;
  forgetResume();
  return null;
}

/**
 * The browser's own `fetch` throws "Illegal invocation" when called as the method of a ref: a page
 * painted before `AuthRedirect` wrapped it never reached the daemon, and showed the wrong screen.
 */
const browserFetch: Fetcher = (input, init) => fetch(input, init);

export type ChatStepStage =
  | { kind: 'loading' }
  /** Timon's own question is on screen, no model runs. */
  | { kind: 'question'; agent: string }
  /** The agent starts on the answer. */
  | { kind: 'starting'; agent: string }
  /** `opened`: started from this page, whose own drawing of the answer stays until the thread is painted. */
  | { kind: 'chat'; agent: string; missionId: string; opened?: true }
  | { kind: 'unavailable'; agent: string; failure?: SetupChatFailure }
  | { kind: 'unnamed' };

/** The welcome is over: capabilities read afresh tell the gate and the tour offer, without leaving the page. */
function releaseApp(): void {
  void fetchCapabilities(true).catch(() => null);
}

/** Why the hook hands the reader back to the app: the step was already over, the agent ended it, the reader skipped it. */
export type SetupLeave = 'done' | 'finished' | 'skipped';

export type SetupChat = {
  stage: ChatStepStage;
  /** The daemon's last word on the step: the team recruited, the tour chosen. */
  status: MainAgentStatus | null;
  /** What the first question is made of, and the answer once given; `null` until the daemon answered. */
  first: FirstQuestionFacts | null;
  /** The conversation is painted: what the page drew in its place can go. */
  threadShown: boolean;
  /** `null` while the conversation runs; set once the agent ended the welcome. */
  leaving: { tour: boolean } | null;
  trouble: SetupTrouble;
  busy: boolean;
  skipError: boolean;
  /** The reader skipped the welcome: the daemon answered the step and stopped the conversation. */
  skipped: boolean;
  onThreadShown: () => void;
  onAgentSpoke: () => void;
  onSetupTrouble: (signal: SetupChatSignal) => void;
  /** The person's answer to the first question: the agent starts on it. */
  answer: (answer: FirstAnswer) => Promise<void>;
  /** Where the welcome stands, read afresh: the agent was just named. */
  enter: () => Promise<void>;
  /** A conversation that stopped starts over, from the same answer. */
  restart: () => Promise<void>;
  /** After a usage limit: the same conversation goes on, on the same AI. */
  retry: () => Promise<void>;
  skip: () => Promise<void>;
};

const NO_FACTS: FirstQuestionFacts = { preset: 'custom', firstName: null, answer: null };

/** The AI that failed can start now; any of them when the daemon could not name it. */
function repaired(failure: SetupChatFailure | undefined, clis: readonly ProviderCli[]): boolean {
  const failed = clis.filter((cli) => cli.name === failure?.cli);
  return readyForSetupChat(failed.length > 0 ? failed : clis);
}

export function useSetupChat(opts: {
  fetcher?: Fetcher;
  leave?: (why: SetupLeave) => void;
  /**
   * Where a daemon that does not answer the status leaves the reader: the
   * start's own error (the welcome), or the name form (`/setup/agent`, where
   * the form has a way forward of its own).
   */
  statusFailure?: 'unavailable' | 'unnamed';
  /**
   * The conversation is on screen. Until it is, nothing is read and nothing
   * starts: a page mounted in a hidden tab spends no mission. Defaults to
   * `true` (`/setup/agent` is the conversation's own screen).
   */
  shown?: boolean;
} = {}): SetupChat {
  const fetcher = opts.fetcher ?? browserFetch;
  const leaveRef = useRef<(why: SetupLeave) => void>(opts.leave ?? releaseApp);
  const statusFailure = useRef(opts.statusFailure ?? 'unavailable');
  const shown = opts.shown ?? true;
  const [stage, setStage] = useState<ChatStepStage>({ kind: 'loading' });
  const [status, setStatus] = useState<MainAgentStatus | null>(null);
  const [first, setFirst] = useState<FirstQuestionFacts | null>(null);
  const [threadShown, setThreadShown] = useState(false);
  const [spoke, setSpoke] = useState(false);
  const [leaving, setLeaving] = useState<{ tour: boolean } | null>(null);
  const [chatSignal, setChatSignal] = useState<SetupChatSignal | null>(null);
  const [mission, setMission] = useState<SetupMissionState | null>(null);
  const [pollFailures, setPollFailures] = useState(0);
  const [waitedLong, setWaitedLong] = useState(false);
  const [busy, setBusy] = useState(false);
  const [skipError, setSkipError] = useState(false);
  const [skipped, setSkipped] = useState(false);
  // Set once the welcome is over: a start still in flight must not repaint it.
  const leavingRef = useRef(false);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const stageRef = useRef(stage);
  stageRef.current = stage;

  const onThreadShown = useCallback(() => setThreadShown(true), []);
  const onAgentSpoke = useCallback(() => setSpoke(true), []);
  const onSetupTrouble = useCallback((signal: SetupChatSignal) => {
    // A dead mission outranks a refused tool: only it offers to start over.
    setChatSignal((prev) => (prev === 'ended' || prev === 'spawn_failed' ? prev : signal));
  }, []);

  const open = useCallback(async (agentHint: string, how: { retry?: true; restart?: true } = {}): Promise<void> => {
    setStage({ kind: 'starting', agent: agentHint });
    // A restart is a new conversation: nothing of the previous one's trouble carries over.
    setThreadShown(false);
    setSpoke(false);
    setChatSignal(null);
    setMission(null);
    setPollFailures(0);
    setWaitedLong(false);
    // Sent again until the daemon says it has it: a launch that fails keeps it there.
    const sending = readSending();
    try {
      const res = await fetcherRef.current(SETUP_CHAT_PATH, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ locale: getLocale(), ...how, ...(sending ? { answer: sending } : {}) }),
      });
      const body = await res.json().catch(() => ({})) as { mission_id?: unknown; agent?: unknown; error?: unknown };
      if (res.ok || body.error === 'chat_unavailable') answerSent();
      if (leavingRef.current) return;
      // Nothing to start on, or an answer it cannot take: the question again, what was typed still in its card.
      if (body.error === 'answer_needed' || (sending && body.error === 'invalid_request')) {
        answerSent();
        setFirst((now) => ({ ...(now ?? NO_FACTS), answer: null }));
        setStage({ kind: 'question', agent: agentHint });
        return;
      }
      if (!res.ok || typeof body.mission_id !== 'string' || typeof body.agent !== 'string') {
        const failure = startFailure(body);
        // The endpoint withholds driver errors. A confirmed incompatible CLI
        // explains why the session cannot start. Keep more specific errors.
        if (failure?.reason === 'unknown' && failure.cli) {
          const cli = (await clisWithVersions().catch(() => [])).find((entry) => entry.name === failure.cli);
          if (leavingRef.current) return;
          // Runs without a sign-in, so on free models: the rules Timon imposes there are what this version does not load.
          if (cli?.unsupportedVersion && cli.signInNeeded === false) failure.reason = 'freeRules';
        }
        setStage({ kind: 'unavailable', agent: agentHint, ...(failure ? { failure } : {}) });
        return;
      }
      try { machineScopedStorage(sessionStorage).setItem(RESUME_KEY, JSON.stringify({ agent: body.agent, missionId: body.mission_id })); } catch { /* private mode */ }
      // What was typed below while it started goes on in its message box.
      carryEarlyDraft(draftKey(body.agent), draftKey(body.agent, body.mission_id));
      setStage({ kind: 'chat', agent: body.agent, missionId: body.mission_id, opened: true });
    } catch {
      if (!leavingRef.current) setStage({ kind: 'unavailable', agent: agentHint });
    }
  }, []);
  const answer = useCallback(async (given: FirstAnswer): Promise<void> => {
    const current = stageRef.current;
    if (current.kind !== 'question') return;
    keepSending(given);
    setFirst((now) => ({ ...(now ?? NO_FACTS), answer: given }));
    await open(current.agent);
  }, [open]);
  const enterRef = useRef<() => Promise<void>>(async () => {});
  const retry = useCallback(async (): Promise<void> => {
    const current = stageRef.current;
    // The daemon did not even say where the welcome stands: that is what is read again.
    if (current.kind === 'unavailable' && !current.agent) { setStage({ kind: 'loading' }); await enterRef.current(); return; }
    if (current.kind === 'chat' || current.kind === 'unavailable') await open(current.agent, { retry: true });
  }, [open]);
  const restart = useCallback(async (): Promise<void> => {
    const current = stageRef.current;
    if (current.kind === 'chat') await open(current.agent, { restart: true });
  }, [open]);

  const finish = useCallback((next: MainAgentStatus) => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    const tour = next.tour !== false;
    if (tour) armAutoTour();
    setLeaving({ tour });
    setTimeout(() => leaveRef.current('finished'), LEAVE_DELAY_MS);
  }, []);

  // Where are we: a conversation already open (a reload), a named agent whose question waits or whose answer does, or no agent yet.
  const enter = useCallback(async (): Promise<void> => {
    try {
      const res = await fetcherRef.current(MAIN_AGENT_STATUS_PATH, { cache: 'no-store' });
      if (!res.ok) throw new Error(String(res.status));
      const current = await res.json() as MainAgentStatus;
      const entry = chatStepEntry(current, await knownResume(fetcherRef.current));
      setStatus(current);
      if (entry.kind === 'done') { leavingRef.current = true; leaveRef.current('done'); return; }
      const facts = current.first ?? NO_FACTS;
      const given = facts.answer ?? readSending();
      setFirst({ ...facts, answer: given });
      if (entry.kind !== 'startChat') { setStage(entry); return; }
      if (given) void open(entry.agent);
      else setStage({ kind: 'question', agent: entry.agent });
    } catch {
      // The daemon did not answer: the start says it the way a refused start does, unless the caller has a form for it.
      setStage(statusFailure.current === 'unnamed' ? { kind: 'unnamed' } : { kind: 'unavailable', agent: '' });
    }
  }, [open]);
  enterRef.current = enter;
  // Once per mount, and only once on screen: an answer that waits starts a mission.
  const entered = useRef(false);
  useEffect(() => {
    if (!shown || entered.current) return;
    entered.current = true;
    void enter();
  }, [shown, enter]);
  /** The conversation on screen vanished from the daemon, which was reset under this tab: entered afresh, once. */
  const reentered = useRef(false);

  // The conversation's mission: one that ended (a reload included) will never call `setup_finish`.
  const missionId = stage.kind === 'chat' ? stage.missionId : null;
  useEffect(() => {
    if (!missionId) return;
    // Two polls can overlap. A late 404 must not erase the next conversation's resume key.
    let live = true;
    const readMission = (): void => {
      void fetcherRef.current(missionStatusPath(missionId), { cache: 'no-store' })
        .then(async (r) => {
          if (!live) return;
          if (r.status === 404) {
            forgetResume();
            if (!reentered.current && !leavingRef.current) { reentered.current = true; setStage({ kind: 'loading' }); void enter(); return; }
            setMission({ status: 'missing' });
            setPollFailures(0);
            return;
          }
          if (!r.ok) throw new Error(String(r.status));
          const m = await r.json() as { status?: unknown; liveness?: unknown; usage_limit?: unknown };
          if (!live) return;
          const limit = readLimit(m.usage_limit);
          if (limit) markWelcomeLimited(missionId);
          setMission({
            status: typeof m.status === 'string' ? m.status : null,
            liveness: typeof m.liveness === 'string' ? m.liveness : null,
            limit,
          });
          setPollFailures(0);
        })
        .catch(() => { if (live) setPollFailures((n) => n + 1); });
    };
    readMission();
    const missionTimer = setInterval(readMission, POLL_MS);
    const silentTimer = setTimeout(() => setWaitedLong(true), SILENT_AFTER_MS);
    return () => { live = false; clearInterval(missionTimer); clearTimeout(silentTimer); };
  }, [missionId, enter]);

  // The agent ends the step by itself; meanwhile the daemon's status brings the team it recruits.
  // Before that, it tells a question left on screen that another tab answered it.
  const watched = stage.kind === 'chat' || stage.kind === 'question' ? stage.kind : null;
  useEffect(() => {
    if (!watched) return;
    let live = true;
    const timer = setInterval(() => {
      void fetcherRef.current(MAIN_AGENT_STATUS_PATH, { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() as Promise<MainAgentStatus> : null))
        .then((next) => {
          if (!next || !live) return;
          setStatus(next);
          if (next.status === 'complete') { clearInterval(timer); finish(next); return; }
          const current = stageRef.current;
          if (current.kind === 'question' && next.first?.answer) { setFirst(next.first); void open(current.agent); }
        })
        .catch(() => { /* next tick */ });
    }, POLL_MS);
    return () => { live = false; clearInterval(timer); };
  }, [watched, finish, open]);

  // The answer waits for an AI to be installed or signed in: it leaves when that is done, here or in a terminal.
  const waiting = stage.kind === 'unavailable' && first?.answer && repairedByCards(stage.failure) ? stage : null;
  useEffect(() => {
    if (!waiting) return;
    let live = true;
    // Ready from the start, it is not what was missing: the person's own "Try again" is.
    let wasMissing = false;
    const read = (): void => {
      void fetchProviderClis().then(({ backends }) => {
        if (!live) return;
        if (!repaired(waiting.failure, backends)) wasMissing = true;
        else if (wasMissing) { live = false; void open(waiting.agent, { retry: true }); }
      }).catch(() => { /* next tick */ });
    };
    read();
    const timer = setInterval(read, POLL_MS);
    return () => { live = false; clearInterval(timer); };
  }, [waiting, open]);

  const skip = useCallback(async (): Promise<void> => {
    if (leavingRef.current) return;
    setBusy(true);
    setSkipError(false);
    if (await requestSkip()) {
      leavingRef.current = true;
      // Walked out of: a later visit of the TIMs page does not reopen it.
      const current = stageRef.current;
      if (current.kind === 'chat') markWelcomeSkipped(current.missionId);
      setSkipped(true);
      leaveRef.current('skipped');
      return;
    }
    setSkipError(true);
    setBusy(false);
  }, []);

  const trouble = stage.kind === 'chat'
    ? setupTrouble({
      signal: chatSignal, mission, pollFailures, spoke, elapsedMs: waitedLong ? SILENT_AFTER_MS : 0, metLimit: welcomeLimited(stage.missionId),
    })
    : { level: 'quiet' as const };

  return {
    stage, status, first, threadShown, leaving, trouble, busy, skipError, skipped,
    onThreadShown, onAgentSpoke, onSetupTrouble, answer, enter, restart, retry, skip,
  };
}
