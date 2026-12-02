/**
 * What a project asks of a person, read from the signals its card and its
 * panel already have: the containers, git, the commands its agents wait on,
 * the code index. Pure, so the card, the "To do" band and the project's panel
 * sort the same problems in the same order.
 *
 * A project asleep (no activity for `SLEEP_AFTER_MS`) does not need its index
 * kept warm: a stopped watcher or an index never built is not a problem there.
 */

import type { GitRemote } from '@/lib/git-store';
import { GREPAI_STALE_AFTER_MS, type Docker, type Watcher } from './types';

/** Beyond this without activity, a project is asleep. */
export const SLEEP_AFTER_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Every kind of problem, by priority: the first one is the project's main
 * action. Containers stopped come first (a service down), the index last.
 */
export const PROBLEM_ORDER = [
  'docker-stopped',
  'git-push',
  'commands',
  'git-unpublished',
  'watcher-stopped',
  'never-indexed',
] as const;

export type ProblemKind = typeof PROBLEM_ORDER[number];

export type ProjectProblem = {
  kind: ProblemKind;
  /** `alert` waits for a gesture now; `warn` can wait a little. */
  severity: 'warn' | 'alert';
  /** Commits to push, commands waiting, containers down: what the line counts. */
  count: number;
};

export type ProjectHealth = 'ok' | 'warn' | 'alert';

export type ProjectSignals = {
  watcher: Watcher | null;
  git: GitRemote | null;
  docker: Docker | null;
  /** Commands its agents asked the user to decide, still waiting. */
  pendingCommands: number;
  /** Last activity, in epoch ms; 0 or null when none is known. */
  lastActivity: number | null;
  now: number;
};

/** Asleep: an activity is known and it is older than `SLEEP_AFTER_MS`. */
export function isAsleep(lastActivity: number | null, now: number): boolean {
  return !!lastActivity && now - lastActivity > SLEEP_AFTER_MS;
}

export function projectProblems(signals: ProjectSignals): ProjectProblem[] {
  const { watcher, git, docker, pendingCommands } = signals;
  const asleep = isAsleep(signals.lastActivity, signals.now);
  const problems: ProjectProblem[] = [];

  if (docker && (docker.state === 'stopped' || docker.state === 'partial')) {
    const down = docker.containers.filter((c) => c.state !== 'running').length;
    problems.push({ kind: 'docker-stopped', severity: 'warn', count: down || docker.containers.length });
  }
  // The card offers a push on every state that has a remote: `ahead`, and a branch never pushed.
  if (git && (git.state === 'ahead' || git.state === 'no-upstream' || git.state === 'synced') && (git.ahead ?? 0) > 0) {
    problems.push({ kind: 'git-push', severity: 'warn', count: git.ahead ?? 0 });
  }
  if (pendingCommands > 0) {
    problems.push({ kind: 'commands', severity: 'warn', count: pendingCommands });
  }
  // Nothing to publish before the first commit: an empty repository is not a gap.
  if (git && git.state === 'no-remote' && git.has_commits) {
    problems.push({ kind: 'git-unpublished', severity: 'alert', count: 1 });
  }
  if (!asleep && watcher?.state === 'stopped') {
    problems.push({ kind: 'watcher-stopped', severity: 'alert', count: 1 });
  }
  if (!asleep && watcher?.state === 'not-indexed') {
    problems.push({ kind: 'never-indexed', severity: 'warn', count: 1 });
  }

  return problems.sort((a, b) => PROBLEM_ORDER.indexOf(a.kind) - PROBLEM_ORDER.indexOf(b.kind));
}

/** The colour of the project's health dot: the worst of its problems. */
export function projectHealth(problems: readonly ProjectProblem[]): ProjectHealth {
  if (problems.some((p) => p.severity === 'alert')) return 'alert';
  return problems.length ? 'warn' : 'ok';
}

/** A project's state as its card reads it at a glance. */
export type ProjectReading = {
  problems: ProjectProblem[];
  /** The dot: `idle` on a project asleep with nothing to do. */
  health: ProjectHealth | 'idle';
  /** The first problem: the card's one main action. */
  primary: ProjectProblem | null;
  asleep: boolean;
  signals: SignalTones;
};

/**
 * The colour of one status pastille. `neutral` says nothing is expected there
 * (no folder, not a repository, a project asleep); `null` hides the pastille.
 */
export type SignalTone = 'ok' | 'neutral' | 'warn' | 'alert';

export type SignalTones = {
  index: SignalTone;
  git: SignalTone;
  /** `null` when the project has no containers: no Docker is not a gap. */
  docker: SignalTone | null;
};

/** One pastille per signal; a problem the project raises gives its pastille the problem's colour. */
export function signalTones(signals: ProjectSignals): SignalTones {
  const { watcher, git, docker } = signals;
  const asleep = isAsleep(signals.lastActivity, signals.now);
  return { index: indexTone(watcher, asleep), git: gitTone(git), docker: dockerTone(docker) };
}

function indexTone(watcher: Watcher | null, asleep: boolean): SignalTone {
  if (!watcher || watcher.state === 'no-cwd') return watcher?.cwd_error ? 'warn' : 'neutral';
  if (watcher.state === 'running') {
    return watcher.index_age_ms !== null && watcher.index_age_ms > GREPAI_STALE_AFTER_MS ? 'warn' : 'ok';
  }
  // Asleep, an index left cold is the expected state: nothing to colour.
  if (asleep) return 'neutral';
  return watcher.state === 'stopped' ? 'alert' : 'warn';
}

function gitTone(git: GitRemote | null): SignalTone {
  if (!git || git.state === 'not-a-repo') return 'neutral';
  if (git.state === 'no-cwd') return git.cwd_error ? 'warn' : 'neutral';
  if (git.state === 'no-remote') return git.has_commits ? 'alert' : 'neutral';
  return (git.ahead ?? 0) > 0 ? 'warn' : 'ok';
}

function dockerTone(docker: Docker | null): SignalTone | null {
  if (!docker || docker.state === 'none' || docker.state === 'no-cwd') return null;
  if (docker.state === 'no-docker') return 'neutral';
  return docker.state === 'running' ? 'ok' : 'warn';
}

/** Problems, main action, dot and pastilles in one reading: the card, the band and the panel agree. */
export function readProject(signals: ProjectSignals): ProjectReading {
  const problems = projectProblems(signals);
  const asleep = isAsleep(signals.lastActivity, signals.now);
  const health = projectHealth(problems);
  return {
    problems,
    health: asleep && health === 'ok' ? 'idle' : health,
    primary: problems[0] ?? null,
    asleep,
    signals: signalTones(signals),
  };
}
