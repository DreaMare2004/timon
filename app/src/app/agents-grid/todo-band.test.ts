import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ProjectProblem } from './project-health';
import {
  BAND_ORDER, buildTodoBand, bulkActionOf, compareProjects, parseLayout, parseSortMode, runBulk,
  type BulkProgress, type Sortable,
} from './todo-band';

const p = (kind: ProjectProblem['kind'], count = 1, severity: ProjectProblem['severity'] = 'warn'): ProjectProblem => ({ kind, count, severity });

test('the band adds up every project and shows only the kinds someone has, in its own order', () => {
  const band = buildTodoBand([
    { slug: 'acme', problems: [p('docker-stopped', 2), p('git-push', 3)] },
    { slug: 'globex', problems: [p('git-push', 4), p('watcher-stopped', 1, 'alert')] },
    { slug: 'initech', problems: [] },
  ]);
  assert.deepEqual(band.map((b) => b.kind), ['watcher-stopped', 'git-push', 'docker-stopped']);
  const push = band.find((b) => b.kind === 'git-push');
  assert.deepEqual(push?.slugs, ['acme', 'globex']);
  assert.equal(push?.total, 7);
  assert.deepEqual(buildTodoBand([{ slug: 'quiet', problems: [] }]), []);
});

test('every kind of problem has a place in the band', () => {
  assert.equal(new Set(BAND_ORDER).size, 6);
});

test('a box never pushes: branches and unpublished projects only filter', () => {
  assert.equal(bulkActionOf('git-push'), null);
  assert.equal(bulkActionOf('git-unpublished'), null);
  assert.deepEqual(bulkActionOf('watcher-stopped'), { kind: 'run', step: { service: 'grepai', action: 'start' } });
  assert.deepEqual(bulkActionOf('never-indexed'), { kind: 'run', step: { service: 'grepai', action: 'init' } });
  assert.deepEqual(bulkActionOf('docker-stopped'), { kind: 'run', step: { service: 'docker', action: 'start' } });
  assert.equal(bulkActionOf('commands')?.kind, 'open');
});

test('a grouped action runs project by project, reports each step and keeps going past a failure', async () => {
  const order: string[] = [];
  const seen: BulkProgress[] = [];
  let inFlight = 0;
  const result = await runBulk(['a', 'b', 'c'], async (slug) => {
    inFlight += 1;
    assert.equal(inFlight, 1, 'one project at a time');
    order.push(slug);
    await Promise.resolve();
    inFlight -= 1;
    if (slug === 'b') throw new Error('watcher refused');
  }, (progress) => seen.push(progress));
  assert.deepEqual(order, ['a', 'b', 'c']);
  assert.deepEqual(result, { total: 3, done: 3, failures: [{ slug: 'b', error: 'watcher refused' }], running: false });
  assert.deepEqual(seen.map((s) => s.done), [0, 1, 2, 3, 3]);
  assert.equal(seen[0]?.running, true);
  assert.equal(seen.at(-1)?.running, false);
});

const item = (name: string, patch: Partial<Sortable> = {}): Sortable => ({
  name, rank: 0, at: 0, reading: { health: 'ok', problems: [] }, ...patch,
});

test('the three sorts: activity, urgency, name', () => {
  const quietRecent = item('Zeta', { at: 300 });
  const waiting = item('Beta', { rank: 3, at: 100 });
  const alert = item('Alpha', { at: 50, reading: { health: 'alert', problems: [p('watcher-stopped', 1, 'alert')] } });
  const warnTwice = item('Gamma', { at: 10, reading: { health: 'warn', problems: [p('git-push'), p('commands')] } });
  const warnOnce = item('Delta', { at: 200, reading: { health: 'warn', problems: [p('git-push')] } });
  const all = [quietRecent, waiting, alert, warnTwice, warnOnce];
  const sorted = (mode: Parameters<typeof compareProjects>[0]) => [...all].sort((a, b) => compareProjects(mode, a, b)).map((g) => g.name);
  assert.deepEqual(sorted('activity'), ['Beta', 'Zeta', 'Delta', 'Alpha', 'Gamma']);
  assert.deepEqual(sorted('urgency'), ['Alpha', 'Gamma', 'Delta', 'Beta', 'Zeta']);
  assert.deepEqual(sorted('name'), ['Alpha', 'Beta', 'Delta', 'Gamma', 'Zeta']);
});

test('a stored sort or layout that is not known falls back on the defaults', () => {
  assert.equal(parseSortMode('urgency'), 'urgency');
  assert.equal(parseSortMode('loudest'), 'activity');
  assert.equal(parseSortMode(null), 'activity');
  assert.equal(parseLayout('list'), 'list');
  assert.equal(parseLayout('grid'), 'cards');
});
