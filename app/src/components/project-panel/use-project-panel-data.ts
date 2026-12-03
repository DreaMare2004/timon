'use client';

/**
 * What a project's panel reads besides the record its host holds: the
 * project's agents and the missions they run, its workspace, its activity,
 * the containers and git, the gestures the Git and Services tabs offer on
 * them (push, fetch, publish, the containers), and the problems its state
 * lines report (`project.signal`) with the commands its agents wait on.
 *
 * The same routes as the agents grid, read for one project while the panel is
 * open. Every gesture answers with the new state, which replaces the shown one
 * at once rather than waiting for the next read.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useActiveAgents } from '@/lib/active-agents';
import type { ActiveAgent } from '@/lib/agent-state';
import { AGENTS_CHANGED_EVENT } from '@/lib/agents-changed';
import { setGitRemote, useGit, type GitRemote } from '@/lib/git-store';
import { responseErrorText } from '@/lib/permission-refusal';
import { usePendingCommandRequests } from '@/lib/use-pending-command-requests';
import { useReportedProblems } from '@/components/project-signal/problems';
import { commandsProblem, projectProblems, type ProjectProblem } from '@/app/agents-grid/project-health';
import type { Agent, Project } from '@/app/agents-grid/types';
import { dockerStatus, runDockerAction, type Docker } from '@/lib/docker-status';

/** The panel is open on one project: a slow read is enough, a gesture answers at once. */
const POLL_MS = 15_000;

export type ProjectWorkspace = { slug: string; name: string; color: string | null };

export type ProjectPanelData = {
  /** The record as the projects list gives it (activity, status), `null` until read. */
  record: Project | null;
  /** Its agents, the orchestrator first. */
  agents: Agent[];
  /** The missions its agents run now. */
  missions: ActiveAgent[];
  workspace: ProjectWorkspace | null;
  /** Last activity in epoch ms, 0 when none is known. */
  lastActivity: number;
  docker: Docker | null;
  git: GitRemote | null;
  pendingCommands: number;
  /** What the project's lines report, and the commands waiting: the overview's "To do". */
  problems: ProjectProblem[];
  /** The gesture under way (`git:push`, `docker:start`…), or `null`. */
  busy: string | null;
  /** The last gesture's refusal, in the daemon's words. */
  error: string | null;
  dockerAct: (action: 'start' | 'stop' | 'restart') => Promise<boolean>;
  gitAct: (action: 'push' | 'fetch' | 'create-remote', body?: unknown) => Promise<boolean>;
};

const same = (a: string | null | undefined, b: string) => (a ?? '').toLowerCase() === b.toLowerCase();

/** The orchestrator first, then by name: the order of the card. */
function byRole(a: Agent, b: Agent): number {
  const lead = (x: Agent) => (x.role === 'orchestrator' || x.orchestrator === true ? 0 : 1);
  return lead(a) - lead(b) || a.name.localeCompare(b.name);
}

async function readJson<T>(url: string, signal: AbortSignal): Promise<T | null> {
  try {
    const r = await fetch(url, { cache: 'no-store', signal });
    return r.ok ? (await r.json()) as T : null;
  } catch {
    return null;
  }
}

export function useProjectPanelData(slug: string | null): ProjectPanelData {
  const [record, setRecord] = useState<Project | null>(null);
  const [allAgents, setAllAgents] = useState<Agent[]>([]);
  const [workspaces, setWorkspaces] = useState<ProjectWorkspace[]>([]);
  const [activity, setActivity] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const { data: git } = useGit('remote', slug);
  const docker = dockerStatus.use(slug);
  const reported = useReportedProblems(slug);
  const active = useActiveAgents();
  const pending = usePendingCommandRequests();

  useEffect(() => {
    if (!slug) return;
    const again = () => setRound((n) => n + 1);
    const timer = setInterval(again, POLL_MS);
    window.addEventListener(AGENTS_CHANGED_EVENT, again);
    return () => {
      clearInterval(timer);
      window.removeEventListener(AGENTS_CHANGED_EVENT, again);
    };
  }, [slug]);

  useEffect(() => {
    setRecord(null);
    setActivity(0);
    setError(null);
  }, [slug]);

  useEffect(() => {
    if (!slug) return;
    const controller = new AbortController();
    const { signal } = controller;
    void (async () => {
      const [projects, agents, ws, act] = await Promise.all([
        readJson<{ projects?: Project[] }>('/api/ui/projects', signal),
        readJson<{ agents?: Agent[] }>('/api/ui/agents', signal),
        readJson<{ workspaces?: ProjectWorkspace[] }>('/api/ui/workspaces', signal),
        readJson<{ activity?: Record<string, number> }>('/api/ui/projects/activity', signal),
      ]);
      if (signal.aborted) return;
      // A failed read keeps what is shown: an empty panel would read as a project emptied.
      if (projects) setRecord(projects.projects?.find((p) => same(p.slug, slug)) ?? null);
      if (agents) setAllAgents(agents.agents ?? []);
      if (ws) setWorkspaces(ws.workspaces ?? []);
      if (act?.activity) {
        const at = Object.entries(act.activity).find(([key]) => same(key, slug))?.[1];
        setActivity(typeof at === 'number' ? at : 0);
      }
    })();
    return () => controller.abort();
  }, [slug, round]);

  const act = useCallback(async (key: string, run: () => Promise<void>): Promise<boolean> => {
    setBusy(key);
    setError(null);
    try {
      await run();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(null);
    }
  }, []);

  const dockerAct = useCallback((action: 'start' | 'stop' | 'restart') => {
    if (!slug) return Promise.resolve(false);
    return act(`docker:${action}`, () => runDockerAction(slug, action));
  }, [slug, act]);

  const gitAct = useCallback((action: 'push' | 'fetch' | 'create-remote', body: unknown = {}) => {
    if (!slug) return Promise.resolve(false);
    return act(`git:${action}`, async () => {
      const r = await fetch(`/api/ui/git-remote/${encodeURIComponent(slug)}/${action}`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
      });
      const j = (await r.json().catch(() => ({}))) as Record<string, unknown>;
      if (!r.ok) throw new Error(responseErrorText(j, `HTTP ${r.status}`));
      if (j.git) setGitRemote(slug, j.git as GitRemote);
    });
  }, [slug, act]);

  return useMemo(() => {
    const agents = slug ? allAgents.filter((a) => same(a.project, slug)).sort(byRole) : [];
    const names = new Set(agents.map((a) => a.name));
    const missions = slug
      ? active.filter((a) => (names.has(a.name) || same(a.project, slug)) && a.state !== 'idle' && a.liveness !== 'ended')
      : [];
    const tag = record?.workspace?.trim() ?? '';
    const workspace = tag ? workspaces.find((w) => same(w.slug, tag) || same(w.name, tag)) ?? { slug: tag, name: tag, color: null } : null;
    const lastActivity = Math.max(activity, record?.last_activity ?? 0);
    const pendingCommands = slug ? pending.projects.find((p) => p.project !== null && same(p.project, slug))?.pending ?? 0 : 0;
    const gitState = git ?? null;
    const problems = projectProblems(reported, [commandsProblem(pendingCommands)]);
    return {
      record, agents, missions, workspace, lastActivity, docker, git: gitState, pendingCommands, problems,
      busy, error, dockerAct, gitAct,
    };
  }, [slug, allAgents, active, record, workspaces, activity, pending, git, docker, reported, busy, error, dockerAct, gitAct]);
}
