/**
 * The jobs that settle during a call, told by the voice. The daemon keeps them
 * (`src/news.ts`); this waits for a silence, takes all of them at once and says
 * them in one sentence. It never speaks over the person nor over the voice, and
 * leaves an answer on its way the time to tell them itself.
 */
import { formatList } from '@timon/ui';
import { asksForQuiet } from './quiet.js';
import { t } from './strings.js';

/** `src/news.ts` `News`. */
export type News = {
  title: string | null;
  outcome: 'done' | 'blocked' | 'failed' | 'needs_decision' | 'needs_person';
  merged: boolean;
  summary: string | null;
};

/** Nobody spoke for this long: a silence, not a breath. */
const QUIET_MS = 1_500;
/** Jobs of one batch settle together: the last ones are waited for a moment, not for ever. */
const GATHER_MS = 2_000;
const GATHER_MAX_MS = 8_000;
/** An answer the agent is writing may tell the news. */
const ANSWER_MS = 20_000;
/** From the words given to an engine to its first sound. */
const START_MS = 3_000;
/** Titles said in one breath; the others are counted. */
const MAX_TITLES = 3;

export type NewsHost = {
  /** Nobody can be told anything now: someone speaks, or the call is not up. */
  busy(): boolean;
  /** The agent is writing an answer. */
  answering(): boolean;
  /** What waits at the daemon, taken once. */
  take(): Promise<readonly News[]>;
  /** What was just taken waits at the daemon again. `false`: it could not be told. */
  giveBack(): Promise<boolean>;
  mute(): void;
  say(text: string): void;
  /** The person asked for no more news. */
  muted(): void;
};

const KINDS = ['merged', 'done', 'needsPerson', 'needsDecision', 'blocked', 'failed'] as const;
type Kind = (typeof KINDS)[number];
const kindOf = ({ outcome, merged }: News): Kind => {
  if (outcome === 'done') return merged ? 'merged' : 'done';
  if (outcome === 'needs_person') return 'needsPerson';
  return outcome === 'needs_decision' ? 'needsDecision' : outcome;
};

/** "A, B and 2 other jobs". */
function jobs(news: readonly News[]): string {
  const titles = news.flatMap(({ title }) => title ?? []).slice(0, MAX_TITLES);
  const rest = news.length - titles.length;
  if (rest === 0) return formatList(titles);
  return formatList([...titles, t(titles.length > 0 ? 'news.others' : 'news.untitled', { count: rest })]);
}

/** One sentence for all of them, and what was done when there is only one. */
export function newsSentence(news: readonly News[]): string {
  const clauses = KINDS.flatMap((kind) => {
    const same = news.filter((one) => kindOf(one) === kind);
    return same.length > 0 ? [t(`news.${kind}`, { jobs: jobs(same), count: same.length })] : [];
  });
  const sentence = t('news.sentence', { news: formatList(clauses) });
  const summary = news.length === 1 ? news[0]!.summary : null;
  return `${sentence.charAt(0).toLocaleUpperCase()}${sentence.slice(1)}${summary ? ` ${summary}` : ''}`;
}

export function createCallNews(host: NewsHost, now: () => number = Date.now) {
  let first: number | null = null;
  let last = 0;
  let quietSince: number | null = null;
  let taking = false;
  let muted = false;
  /** Taken, neither said nor given back: this page is the only one left to tell it. */
  let ready: readonly News[] = [];
  /** The person's words since the last silence, by turn of the engine. */
  const words = new Map<string, string>();

  const mute = (): boolean => {
    if (muted) return false;
    muted = true;
    first = null;
    ready = [];
    host.mute();
    return true;
  };
  const say = () => {
    const news = ready;
    ready = [];
    quietSince = now() + START_MS;
    host.say(newsSentence(news));
  };
  const arrived = () => {
    if (muted) return;
    last = now();
    first ??= last;
  };
  const take = async () => {
    taking = true;
    first = null;
    const news = await host.take().catch(() => []);
    // Someone spoke meanwhile: only the daemon knows whether the answer to come tells it.
    const back = news.length > 0 && !muted && host.busy() && await host.giveBack().catch(() => false);
    taking = false;
    if (muted || news.length === 0) return;
    if (back) { arrived(); return; }
    ready = [...ready, ...news];
    if (!host.busy()) say();
  };

  return {
    /** The daemon has something new. */
    arrived,
    heard(turnId: string, text: string) { words.set(turnId, text); },
    /** The voice was given something else to say: it has not started yet. */
    speaking() { quietSince = now() + START_MS; },
    /** Whether a request to the agent is only that, and is done with. */
    settles(request: string): boolean {
      const { asked, only } = asksForQuiet(request);
      if (asked && mute() && !only) host.muted();
      words.clear();
      return only;
    },
    tick() {
      if (host.busy()) { quietSince = Math.max(quietSince ?? 0, now()); return; }
      const at = now();
      quietSince ??= at;
      if (at - quietSince < QUIET_MS) return;
      if (words.size > 0) {
        // One sentence may be cut in several turns by a breath.
        const { asked } = asksForQuiet([...words.values()].join(' '));
        words.clear();
        if (asked && mute()) host.muted();
      }
      if (muted) return;
      if (ready.length > 0) { say(); return; }
      if (first === null || taking) return;
      if (at - last < GATHER_MS && at - first < GATHER_MAX_MS) return;
      if (host.answering() && at - first < ANSWER_MS) return;
      void take();
    },
  };
}
