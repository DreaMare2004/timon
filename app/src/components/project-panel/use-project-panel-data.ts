'use client';

/**
 * What a project's panel reads besides the record its host holds: the
 * project's agents and the missions they run, its workspace, its activity,
 * the code index, the containers and git, and the gestures the card offers on
 * them (index, containers, push, fetch, publish).
 *
 * The same routes as the agents grid, read for one project while the panel is
 * open. Every gesture answers with the new state, which replaces the shown one
 * at once rather than waiting for the next read.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useActiveAgents } from '@/lib/active-agents';
import type { ActiveAgent } from '@/lib/agent-state';
import { AGENTS_CHANGED_EVENT } from '@/lib/agents-changed';
import { apiErrorMessage } from '@/lib/api-error';
import { setGitRemote, useGit, type GitRemote } from '@/lib/git-store';
import { responseErrorText } from '@/lib/permission-refusal';
import { usePendingCommandRequests } from '@/lib/use-pending-command-requests';
import { projectProblems, type ProjectProblem } from '@/app/agents-grid/project-health';
import type { Agent, Project } from '@/app/agents-grid/types';
import type { Docker } from '@/lib/docker-status';
import type { Watcher } from '@/plugins-client/project-signals/grepai-readings';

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
  watcher: Watcher | null;
  docker: Docker | null;
  git: GitRemote | null;
  pendingCommands: number;
  problems: ProjectProblem[];
  /** The gesture under way (`git:push`, `docker:start`…), or `null`. */
  busy: string | null;
  /** The last gesture's refusal, in the daemon's words. */
  error: string | null;
  grepai: (action: 'start' | 'stop' | 'init') => Promise<boolean>;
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
  const [watcher, setWatcher] = useState<Watcher | null>(null);
  const [docker, setDocker] = useState<Docker | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const { data: git } = useGit('remote', slug);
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
    setWatcher(null);
    setDocker(null);
    setActivity(0);
    setError(null);
  }, [slug]);

  useEffect(() => {
    if (!slug) return;
    const controller = new AbortController();
    const { signal } = controller;
    void (async () => {
      const [projects, agents, ws, act, grepai, dockers] = await Promise.all([
        readJson<{ projects?: Project[] }>('/api/ui/projects', signal),
        readJson<{ agents?: Agent[] }>('/api/ui/agents', signal),
        readJson<{ workspaces?: ProjectWorkspace[] }>('/api/ui/workspaces', signal),
        readJson<{ activity?: Record<string, number> }>('/api/ui/projects/activity', signal),
        readJson<{ watchers?: Watcher[] }>('/api/ui/grepai', signal),
        readJson<{ services?: Docker[] }>('/api/ui/docker', signal),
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
      if (grepai) setWatcher(grepai.watchers?.find((w) => same(w.slug, slug)) ?? null);
      if (dockers) setDocker(dockers.services?.find((d) => same(d.slug, slug)) ?? null);
    })();
    return () => controller.abort();
  }, [slug, round]);

  const act = useCallback(async (key: string, url: string, body: unknown, apply: (j: Record<string, unknown>) => void): Promise<boolean> => {
    setBusy(key);
    setError(null);
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const j = (await r.json().catch(() => ({}))) as Record<string, unknown>;
      if (!r.ok) throw new Error(key.startsWith('git:') ? responseErrorText(j, `HTTP ${r.status}`) : apiErrorMessage(j, { status: r.status }));
      apply(j);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(null);
    }
  }, []);

  const grepai = useCallback((action: 'start' | 'stop' | 'init') => {
    if (!slug) return Promise.resolve(false);
    return act(`grepai:${action}`, `/api/ui/grepai/${encodeURIComponent(slug)}/${action}`, {}, (j) => {
      if (j.watcher) setWatcher(j.watcher as Watcher);
    });
  }, [slug, act]);

  const dockerAct = useCallback((action: 'start' | 'stop' | 'restart') => {
    if (!slug) return Promise.resolve(false);
    return act(`docker:${action}`, `/api/ui/docker/${encodeURIComponent(slug)}/${action}`, {}, (j) => {
      if (j.docker) setDocker(j.docker as Docker);
    });
  }, [slug, act]);

  const gitAct = useCallback((action: 'push' | 'fetch' | 'create-remote', body: unknown = {}) => {
    if (!slug) return Promise.resolve(false);
    return act(`git:${action}`, `/api/ui/git-remote/${encodeURIComponent(slug)}/${action}`, body, (j) => {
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
    const problems = projectProblems({ watcher, git: gitState, docker, pendingCommands, lastActivity, now: Date.now() });
    return {
      record, agents, missions, workspace, lastActivity, watcher, docker, git: gitState, pendingCommands, problems,
      busy, error, grepai, dockerAct, gitAct,
    };
  }, [slug, allAgents, active, record, workspaces, activity, pending, git, watcher, docker, busy, error, grepai, dockerAct, gitAct]);
}
