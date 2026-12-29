/**
 * The jobs that settle during a call, for its voice to tell: what waits to be
 * said, what was, and what the agent said of it meanwhile. No agent is woken for
 * it. The page takes them at a silence, only it hears one: what it took counts
 * as announced.
 */
import { spokenMarkdown, type EventRow } from './answer.js';
import {
  addsNothing, asSentence, isBare, isEmpty, readReport, repeatsSummary, sentencesOf, type Heard, type Sentence, type Statement, type Told,
} from './report.js';

/** `job_settled` as the public API gives it (`PluginJobSettledEvent`), what a call reads of it. */
export type JobSettled = Readonly<{
  missionId: string;
  job: Readonly<{ kind: 'task' | 'mission'; id: string }>;
  title: string | null;
  outcome: 'done' | 'blocked' | 'failed' | 'needs_decision' | 'needs_person';
  merged: boolean;
  summary: string | null;
  at: number;
}>;

/** One job as it is said. `title`: null when it has none that can be read aloud. */
export type News = { title: string | null; outcome: JobSettled['outcome']; merged: boolean; summary: string | null };

const MAX_TITLE_CHARS = 120;
const MAX_SUMMARY_CHARS = 240;
/** A call left alone does not pile them up. */
const MAX_WAITING = 50;
/** The return an agent reads can be written just before the job is announced. */
const SEEN_SLACK_MS = 5_000;
/** Titles the page says for each outcome (`client/news.ts`); it only counts the others. */
const MAX_TITLES = 3;

const TOLD: Readonly<Record<JobSettled['outcome'], Told>> = {
  done: 'done', blocked: 'stopped', failed: 'stopped', needs_decision: 'waiting', needs_person: 'waiting',
};

/** What nobody wants read aloud. Titles and summaries are an agent's: they name its branches, files and commits. */
const TECHNICAL = [
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi,
  /\b(?=[0-9a-f]*\d)(?=[0-9a-f]*[a-f])[0-9a-f]{7,40}\b/gi,
  /\bhttps?:\/\/\S+/gi,
  // A path starts at a root or ends on an extension: "Win/Mac/Linux" does neither.
  /(?:[~.]{0,2}\/)?(?:[\w@.-]+\/)+[\w@-]+\.[a-z]\w{0,5}\b/gi,
  /(?<![\w)])[~.]{0,2}\/[\w@.-]+(?:\/[\w@.-]*)*/gi,
  /\b(?:feat|fix|chore|docs|refactor|release|nightly|hotfix)\/[\w./-]+/gi,
  /\b(?!(?:node|next|nuxt|vue|three|express)\.js\b)[\w-]+\.(?:[cm]?[jt]sx?|json|md|css|html|py|rs|go|sh|ya?ml|toml|sql|swift|kt|java|rb|php)\b/gi,
  /\b[A-Z]{2,}-\d{3,}\b/g,
  /(?:\b(?:TODO|PR|issue|task)\s*)?#\d+\b/gi,
];

function isTechnical(text: string): boolean {
  return TECHNICAL.some((pattern) => { pattern.lastIndex = 0; return pattern.test(text); });
}

function cut(text: string, max: number): string {
  if (text.length <= max) return text;
  const head = text.slice(0, max);
  const space = head.lastIndexOf(' ');
  return `${(space > max / 2 ? head.slice(0, space) : head).replace(/[\s,;:–-]+$/, '')}…`;
}

export function spokenTitle(title: string | null): string | null {
  // Named after the conversation that delegated it: it says nothing of the job.
  if (!title || /\s–\s#\d+$/.test(title)) return null;
  let text = spokenMarkdown(title).replace(/^[a-z]+(?:\([^)]*\))?!?:\s+/, '');
  for (const pattern of TECHNICAL) text = text.replace(pattern, ' ');
  text = text.replace(/\(\s*\)|\[\s*\]/g, ' ').replace(/\s+([,.;:!?])/g, '$1').replace(/\s+/g, ' ')
    .replace(/^[\s,.;:–—-]+|[\s,.;:–—-]+$/g, '');
  return /[\p{L}\p{N}]{2}/u.test(text) ? cut(text, MAX_TITLE_CHARS) : null;
}

/** The first sentence a person can hear; the rest is in the chat. */
export function spokenSummary(summary: string | null): string | null {
  if (!summary) return null;
  const text = sentencesOf(spokenMarkdown(summary)).find((sentence) => !isTechnical(sentence));
  return text ? cut(text, MAX_SUMMARY_CHARS) : null;
}

/** The rows where the agent had `job` before its eyes, once it had settled. */
function about(rows: readonly EventRow[], job: JobSettled): EventRow[] {
  return rows.filter((row) => row.timestamp >= job.at - SEEN_SLACK_MS && row.payload.includes(job.job.id));
}

/** Does `row` open a turn? A tool result is a `user` row too. */
function opens(row: EventRow): boolean {
  return row.type === 'user' && !row.payload.includes('"tool_result"');
}

export type CallNews = ReturnType<typeof createNews>;

export function createNews() {
  let waiting: JobSettled[] = [];
  /** What the page took last, until it is known to be said or given back. */
  let taken: JobSettled[] = [];
  /** Every job that settled during the call, said or not. */
  const settled = new Map<string, JobSettled>();
  /** What the person heard of the last outcome of a job, from the voice or from the agent. */
  const announced = new Map<string, Heard & { told: Told }>();
  let muted = false;
  /** Said before what the agent adds on a job already announced, in the page's language. */
  let leadIn = '';

  const announce = (job: JobSettled, summary: string | null): void => {
    announced.set(job.job.id, { told: TOLD[job.outcome], title: spokenTitle(job.title), summary, merged: job.merged });
  };
  const titles = (): Map<string, string> => new Map([...settled.values()].flatMap((job): Array<[string, string]> => {
    const title = spokenTitle(job.title);
    return title ? [[job.job.id, title]] : [];
  }));
  /** The jobs whose return opened a turn of `rows`. */
  const returned = (rows: readonly EventRow[]): JobSettled[] => [...settled.values()].filter((job) => about(rows, job).some(opens));

  /** Whether the person has heard all that `statement` says. `returns`: what "it is finished" is about. */
  const repeats = (statement: Statement, returns: readonly JobSettled[]): boolean => {
    if (isEmpty(statement)) return true;
    if ([...announced.values()].some((one) => repeatsSummary(statement.text, one))) return true;
    const { told } = statement;
    if (!told) return false;
    const ids = isBare(statement) ? returns.map(({ job }) => job.id) : statement.jobs;
    const heard = ids.flatMap((id) => announced.get(id) ?? []);
    return ids.length > 0 && heard.length === ids.length && heard.every((one) => one.told === told)
      && addsNothing(statement.text, told, heard);
  };

  /**
   * What is new in a sentence. It is only cut between statements that stand on
   * their own, a job and its outcome: any other would lose its subject.
   */
  const newIn = ({ text, statements }: Sentence, returns: readonly JobSettled[]): string => {
    const left = statements.filter((statement) => !repeats(statement, returns));
    if (left.length === 0) return '';
    if (left.length === statements.length || !statements.every((one) => one.told && one.jobs.length > 0)) return text;
    return left.map(asSentence).join(' ');
  };

  return {
    /** Whether there is something new to say. */
    hear(job: JobSettled): boolean {
      settled.set(job.job.id, job);
      // Whatever was said of it is out of date.
      announced.delete(job.job.id);
      if (muted) return false;
      // Its last word is the only one worth saying.
      waiting = [...waiting.filter((one) => one.job.id !== job.job.id), job].slice(-MAX_WAITING);
      return true;
    },
    /** What to say now: told once, whoever asks again. */
    take(again: string): News[] {
      leadIn = again;
      taken = waiting;
      waiting = [];
      const said = new Map<string, number>();
      return taken.map((job) => {
        const { outcome, merged } = job;
        const news = { title: spokenTitle(job.title), outcome, merged, summary: spokenSummary(job.summary) };
        const kind = `${outcome} ${merged}`;
        const before = said.get(kind) ?? 0;
        if (news.title) said.set(kind, before + 1);
        // One the page only counts is not known yet: a return that names it is news.
        if (before < MAX_TITLES) announce(job, taken.length === 1 ? news.summary : null);
        return news;
      });
    },
    /**
     * Someone spoke before the page could say what it took: it waits again, and
     * the answer to come may tell it. A job that settled again since has newer news.
     */
    giveBack(): void {
      const back = taken.filter((job) => settled.get(job.job.id) === job);
      taken = [];
      for (const { job } of back) announced.delete(job.id);
      waiting = [...back, ...waiting].slice(-MAX_WAITING);
    },
    mute(): void {
      muted = true;
      waiting = [];
      taken = [];
    },
    /** The call moved to another conversation: what the first one did is no longer its news. */
    clear(): void {
      waiting = [];
      taken = [];
      settled.clear();
      announced.clear();
    },
    /**
     * The agent is about to say `lines`, written over `rows`: a job they name
     * with its outcome is not told a second time. The others still are, however
     * long the answer.
     */
    answered(lines: readonly string[], rows: readonly EventRow[]): void {
      const known = titles();
      const statements = lines.flatMap((line) => readReport(line, known)).flatMap((sentence) => sentence.statements);
      // "It is finished" speaks of the return just read, when there is only one.
      const returns = returned(rows);
      const opener = rows.filter(opens).at(-1);
      const only = returns.length === 1 && opener && about([opener], returns[0]!).length > 0 ? returns[0]!.job.id : null;
      waiting = waiting.filter((job) => {
        const { id } = job.job;
        const told = about(rows, job).length > 0 && statements.some((one) =>
          one.told === TOLD[job.outcome] && (one.jobs.includes(id) || (only === id && isBare(one))));
        if (told) announce(job, null);
        return !told;
      });
    },
    /**
     * What is left to say of a text nobody asked for, when returns opened its
     * turn: nothing once the person wants no news, otherwise what they have not
     * heard, presented as more on these jobs when all were announced.
     */
    remainder(lines: readonly string[], rows: readonly EventRow[]): string[] {
      const returns = returned(rows);
      if (returns.length === 0) return [...lines];
      if (muted) return [];
      const known = titles();
      const left = lines
        .map((line) => readReport(line, known).map((sentence) => newIn(sentence, returns)).filter(Boolean).join(' '))
        .filter(Boolean);
      const more = left.length > 0 && leadIn !== '' && returns.every(({ job }) => announced.has(job.id));
      return more ? [leadIn, ...left] : left;
    },
  };
}
