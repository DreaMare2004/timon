import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { toProjectProblem, type ProjectProblem, type ProjectSignalProblem } from '@/components/project-signal/problems';
import type { ProjectReading } from '@/lib/project-health';
import { packagePart } from '@/lib/package-client-test-dom';

/** What `todo-band.ts` gives, said here: the app does not compile a file of a package built on `@timon/ui`. */
type BandBox = { key: string; slugs: string[]; total: number; problem: ProjectProblem };
type BulkProgress = { total: number; done: number; failures: { slug: string; error: string }[]; running: boolean };
type Sortable = { name: string; rank: number; at: number; reading: Pick<ProjectReading, 'health' | 'problems'> };
type Band = {
  bandColumns(boxes: number): number;
  boxText(box: BandBox): string;
  buildTodoBand(entries: readonly { slug: string; problems: readonly ProjectProblem[] }[]): BandBox[];
  bulkActionOf(box: BandBox, projects: number): { kind: string; label: string; href?: string } | null;
  compareProjects(mode: 'activity' | 'urgency' | 'name', a: Sortable, b: Sortable): number;
  parseLayout(raw: string | null): string;
  parseSignals(raw: string | null): string;
  parseSortMode(raw: string | null): string;
  runBulk(slugs: readonly string[], step: (slug: string) => Promise<void>, onProgress: (progress: BulkProgress) => void): Promise<BulkProgress>;
};
let bandColumns: Band['bandColumns'], boxText: Band['boxText'], buildTodoBand: Band['buildTodoBand'], bulkActionOf: Band['bulkActionOf'], compareProjects: Band['compareProjects'];
let parseLayout: Band['parseLayout'], parseSignals: Band['parseSignals'], parseSortMode: Band['parseSortMode'], runBulk: Band['runBulk'];
before(async () => {
  ({ bandColumns, boxText, buildTodoBand, bulkActionOf, compareProjects, parseLayout, parseSignals, parseSortMode, runBulk } =
    await packagePart<Band>('agents-projects', ['todo-band.ts']));
});

function problem(source: string, kind: string, patch: Partial<ProjectSignalProblem> = {}): ProjectProblem {
  const p = toProjectProblem(source, { kind, tone: 'attention', label: kind, ...patch });
  assert.ok(p);
  return p;
}

const run = () => Promise.resolve();
const stopped = (count = 1) => problem('@timon/docker-supervision', 'stopped', {
  order: 10, count, bulk: { label: (n) => `Start all (${n})`, run },
  groupLabel: (projects) => `${projects} projects with containers stopped`,
});
const push = (count = 1) => problem('@timon/git', 'push', { order: 20, count, action: { label: 'Push', run } });
const watcher = () => problem('acme-index', 'watcher-stopped', { tone: 'broken', order: 50, bulk: { label: () => 'Restart all', run } });
const commands = () => problem('timon', 'commands', { order: 30, bulk: { label: () => 'Open the queue', href: '/notifications' } });
const ci = () => problem('acme-ci', 'red', { tone: 'broken' });

test('the band adds up every project and shows only the problems someone has, broken first then by priority', () => {
  const band = buildTodoBand([
    { slug: 'acme', problems: [stopped(2), push(3)] },
    { slug: 'globex', problems: [push(4), watcher(), ci()] },
    { slug: 'initech', problems: [] },
  ]);
  assert.deepEqual(band.map((b) => b.key), ['acme-index:watcher-stopped', 'acme-ci:red', '@timon/docker-supervision:stopped', '@timon/git:push']);
  const pushes = band.find((b) => b.key === '@timon/git:push');
  assert.deepEqual(pushes?.slugs, ['acme', 'globex']);
  assert.equal(pushes?.total, 7);
  assert.deepEqual(buildTodoBand([{ slug: 'quiet', problems: [] }]), []);
});

test('a box says what its problem calls the group, else the problem itself', () => {
  const [docker, red] = buildTodoBand([{ slug: 'a', problems: [stopped()] }, { slug: 'b', problems: [stopped(), ci()] }])
    .sort((x, y) => x.key.localeCompare(y.key));
  assert.equal(docker && boxText(docker), '2 projects with containers stopped');
  assert.equal(red && boxText(red), 'red');
});

test('a box runs the gesture its problem offers for all, opens a page, or only filters', () => {
  const boxes = new Map(buildTodoBand([{ slug: 'a', problems: [stopped(), push(), watcher(), commands(), ci()] }]).map((b) => [b.key, b]));
  const of = (key: string, projects = 3) => { const box = boxes.get(key); assert.ok(box); return bulkActionOf(box, projects); };
  assert.equal(of('@timon/git:push'), null, 'a push is confirmed on each project');
  assert.equal(of('acme-ci:red'), null);
  assert.deepEqual(of('@timon/docker-supervision:stopped'), { kind: 'run', label: 'Start all (3)' });
  assert.deepEqual(of('acme-index:watcher-stopped'), { kind: 'run', label: 'Restart all' });
  assert.deepEqual(of('timon:commands'), { kind: 'open', href: '/notifications', label: 'Open the queue' });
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
  const alert = item('Alpha', { at: 50, reading: { health: 'alert', problems: [watcher()] } });
  const warnTwice = item('Gamma', { at: 10, reading: { health: 'warn', problems: [push(), commands()] } });
  const warnOnce = item('Delta', { at: 200, reading: { health: 'warn', problems: [push()] } });
  const all = [quietRecent, waiting, alert, warnTwice, warnOnce];
  const sorted = (mode: Parameters<Band['compareProjects']>[0]) => [...all].sort((a, b) => compareProjects(mode, a, b)).map((g) => g.name);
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
  assert.equal(parseSignals('shown'), 'shown');
  assert.equal(parseSignals('hidden'), 'hidden');
  assert.equal(parseSignals('off'), 'hidden');
  assert.equal(parseSignals(null), 'hidden');
});

test('the band spreads one equal column per box over the width, and wraps beyond six', () => {
  assert.equal(bandColumns(1), 1);
  assert.equal(bandColumns(4), 4);
  assert.equal(bandColumns(6), 6);
  assert.equal(bandColumns(9), 6);
  assert.equal(bandColumns(0), 1);
});
