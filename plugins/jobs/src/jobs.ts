import type { PluginApproval, PluginContext, PluginQuestion, PluginTask } from '@timon-ai/sdk';
import { collect, key, type Ref, type Work } from './work.js';

type Action = {
  source: string;
  title: string;
  kind: 'decision' | 'person' | 'step' | 'publish' | 'question' | 'series_plan';
  id?: string;
};
type Outcome = { source: string; title: string; outcome: string; reason: string | null; at: number };

function summarize({ root, parts, series, handovers, children }: Work, questions: PluginQuestion[], approvals: PluginApproval[]) {
  const actions: Action[] = [];
  const blockers: Outcome[] = [];
  const projects = new Set<string>();
  const progress = { done: 0, total: 0 };
  let lastOutcome: Outcome | null = null;
  let working = false;
  let stopped = false;
  for (const part of parts) {
    if (part.project) projects.add(part.project);
    const source = key(part);
    const title = part.title || part.agent;
    let outcome = part.outcome;
    if (part.kind === 'task') {
      progress.total++;
      if (part.status === 'DONE') progress.done++;
      if (part.status === 'PENDING' || part.status === 'IN_PROGRESS') working = true;
      const pending = approvals.filter(a => a.taskId === part.id);
      for (const a of pending) actions.push({ source, title, kind: a.kind, id: a.id });
      if (!pending.length && part.waitsFor.some(w => w.kind === 'person')) {
        actions.push({ source, title, kind: 'person' });
      }
    } else {
      const cards = questions.filter(q => q.missionId === part.id);
      for (const q of cards) {
        actions.push({ source, kind: q.kind, id: q.id, title: q.plan?.title || q.questions.map(i => i.question).join(' ') || title });
      }
      // The end of an old pilot or task runner says nothing about the work
      // its replacement took over. The task itself carries the runner's state.
      if (part.taskId || handovers.has(part.id)) continue;
      const active = part.working || part.waitsFor.length > 0;
      if (active) working = true;
      if (outcome === 'needs_decision' && !cards.length) actions.push({ source, title, kind: 'decision' });
      // Idle cleanup terminates even successful delegations. A restart can
      // also mark the pilot failed after all its work has already finished.
      if (!outcome && !active && !cards.length) {
        const delegated = children.has(part.id);
        if (part.status === 'failed') {
          if (delegated || parts.length === 1) outcome = 'no_conclusion';
        } else if (delegated || part.status === 'completed') {
          outcome = 'done';
        }
      }
    }
    if (outcome) {
      // The SDK exposes no declaration time for a mission still open.
      const at = part.kind === 'task' ? part.statusChangedAt ?? part.createdAt : part.endedAt ?? part.startedAt;
      const result = { source, title, outcome, reason: part.blockedReason, at };
      if (!lastOutcome || at >= lastOutcome.at) lastOutcome = result;
      if (outcome === 'blocked') blockers.push(result);
      if (outcome === 'no_conclusion') stopped = true;
    }
  }
  const state = actions.length ? 'waiting' : blockers.length ? 'blocked' : working ? 'working'
    : stopped || !lastOutcome ? 'no_conclusion' : 'done';
  return {
    id: key(root), title: root.title || parts.find(p => p.title)?.title || root.agent,
    series, projects: [...projects].sort(), state, progress, lastOutcome, actions, blockers,
  };
}

function changedAt(task: PluginTask) {
  // API 40 returns this field on board rows but only types it on lineage.
  return 'status_changed_at' in task && typeof task.status_changed_at === 'number'
    ? task.status_changed_at : task.created_at;
}

export async function readJobs(ctx: PluginContext, ref?: Ref, includeParts = false) {
  const questions = await ctx.questions.list({ limit: 500 });
  const approvals = await ctx.approvals.list();
  if (ref) {
    const work = await collect(ctx, ref);
    return work && { ...summarize(work, questions, approvals), ...(includeParts && { parts: work.parts }) };
  }

  // The SDK lists recent missions and priority-ordered tasks without cursors.
  // Limit discovery only. Each selected job includes every page of its work.
  const seeds: Ref[] = [];
  for (const card of questions) seeds.push({ kind: 'mission', id: card.missionId });
  for (const approval of approvals) seeds.push({ kind: 'task', id: approval.taskId });
  const tasks = async (status: PluginTask['status']) => {
    const recent = status === 'BLOCKED' || status === 'DONE';
    const rows = await ctx.kanban.list({ status, mirror: false, limit: recent ? undefined : 25 });
    if (recent) rows.sort((a, b) => changedAt(b) - changedAt(a));
    for (const task of rows.slice(0, 25)) {
      seeds.push({ kind: 'task', id: task.id });
    }
  };
  await tasks('IN_PROGRESS');
  await tasks('BLOCKED');
  await tasks('PENDING');
  for (const row of await ctx.missions.list({ limit: 50 })) {
    if (row && typeof row === 'object' && 'id' in row && typeof row.id === 'string') {
      seeds.push({ kind: 'mission', id: row.id });
    }
  }
  await tasks('DONE');

  const jobs = [];
  const seen = new Set<string>();
  for (const seed of seeds) {
    if (seen.has(key(seed))) continue;
    const work = await collect(ctx, seed);
    if (!work) continue;
    for (const part of work.parts) seen.add(key(part));
    jobs.push(summarize(work, questions, approvals));
    if (jobs.length === 20) break;
  }
  return { jobs };
}
