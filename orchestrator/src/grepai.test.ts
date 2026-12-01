/**
 * `grepai`: how a watcher is told running where there is no /proc (#230).
 * The lookup is checked on fixed answers, the same on every platform.
 */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.TIMON_HOME = mkdtempSync(join(tmpdir(), 'timon-grepai-'));
const { unitWatcherLookup, watcherUnit } = await import('./grepai.js');

/** Unit pids as the host would read them from its pid files. */
const unitPids = (pids: Record<string, number>) => (unit: string): number | null => pids[unit] ?? null;

test('a live unit pid that is still a grepai process is the running watcher', () => {
  const lookup = unitWatcherLookup(unitPids({ [watcherUnit('alpha')]: 4242 }), () => new Set([4242]));
  assert.equal(lookup('alpha', 'C:\\work\\alpha'), 4242);
});

test('a project without a live unit pid has no watcher', () => {
  const lookup = unitWatcherLookup(unitPids({}), () => new Set([4242]));
  assert.equal(lookup('alpha', 'C:\\work\\alpha'), null);
});

test('a recycled pid that is no longer grepai is not a watcher', () => {
  const lookup = unitWatcherLookup(unitPids({ [watcherUnit('alpha')]: 4242 }), () => new Set([7]));
  assert.equal(lookup('alpha', 'C:\\work\\alpha'), null);
});

test('an unreadable process list trusts the live unit pid rather than starting a duplicate', () => {
  const lookup = unitWatcherLookup(unitPids({ [watcherUnit('alpha')]: 4242 }), () => null);
  assert.equal(lookup('alpha', 'C:\\work\\alpha'), 4242);
});

test('the process list is read once per pass, and never without a live unit', () => {
  let reads = 0;
  const watcherPids = () => { reads++; return new Set([1, 2]); };
  const idle = unitWatcherLookup(unitPids({}), watcherPids);
  idle('alpha', 'a');
  idle('beta', 'b');
  assert.equal(reads, 0);

  const busy = unitWatcherLookup(unitPids({ [watcherUnit('alpha')]: 1, [watcherUnit('beta')]: 2 }), watcherPids);
  assert.equal(busy('alpha', 'a'), 1);
  assert.equal(busy('beta', 'b'), 2);
  assert.equal(busy('gamma', 'c'), null);
  assert.equal(reads, 1);
});
