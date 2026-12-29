/** What the usage statistics package reports of the person using the app: the opening, the pages, that an error happened. */
import assert from 'node:assert/strict';
import test from 'node:test';
import type { UsageEvent } from './usage-events';
import { PAGE_POLL_MS, startUsageReporting, type ReporterHost } from '../../../plugins/telemetry/src/reporter.js';

function fakeHost(path: string) {
  const sent: UsageEvent[] = [];
  let tick: (() => void) | null = null;
  let popstate: (() => void) | null = null;
  const host: ReporterHost & { location: { pathname: string } } = {
    location: { pathname: path },
    setInterval: (fn, ms) => { assert.equal(ms, PAGE_POLL_MS); tick = fn; return 1; },
    clearInterval: () => { tick = null; },
    addEventListener: (_type, fn) => { popstate = fn; },
    removeEventListener: () => { popstate = null; },
  };
  const report = (event: UsageEvent) => { sent.push(event); };
  return { host, sent, report, tick: () => tick?.(), popstate: () => popstate?.(), stopped: () => tick === null && popstate === null };
}

test('the opening, then each page once, until stopped', () => {
  const h = fakeHost('/agents/acme');
  const stop = startUsageReporting(h.host, 'web', h.report);
  h.tick();
  h.host.location.pathname = '/projects/x';
  h.tick();
  h.tick();
  h.host.location.pathname = '/agents/acme';
  h.popstate();
  stop();
  assert.ok(h.stopped());
  assert.deepEqual(h.sent, [
    { name: 'app_opened', surface: 'web', setupCompleted: true },
    { name: 'page_viewed', surface: 'web', path: '/agents/acme' },
    { name: 'page_viewed', surface: 'web', path: '/projects/x' },
    { name: 'page_viewed', surface: 'web', path: '/agents/acme' },
  ]);
});

test('setup is not a completed setup, and the surface is the one given', () => {
  const h = fakeHost('/setup/agent');
  startUsageReporting(h.host, 'desktop', h.report)();
  assert.deepEqual(h.sent[0], { name: 'app_opened', surface: 'desktop', setupCompleted: false });
});

test('a signed-out page reports nothing', () => {
  for (const path of ['/login', '/verify-email']) {
    const h = fakeHost(path);
    startUsageReporting(h.host, 'web', h.report)();
    assert.deepEqual(h.sent, [], path);
  }
});

test('the load time rides on the opening; UI errors are counted per section, without their text, at most once a minute', () => {
  const h = fakeHost('/agents/acme');
  let fire: (() => void) | null = null;
  let clock = 0;
  h.host.loadMs = () => 2_412.6;
  h.host.now = () => clock;
  h.host.onError = (fn) => { fire = fn; return () => { fire = null; }; };
  const stop = startUsageReporting(h.host, 'web', h.report);
  fire!();
  fire!();
  clock += 61_000;
  fire!();
  h.host.location.pathname = '/settings';
  fire!();
  stop();
  assert.equal(fire, null, 'stopping removes the error listeners');
  assert.deepEqual(h.sent[0], { name: 'app_opened', surface: 'web', setupCompleted: true, loadMs: 2413 });
  assert.deepEqual(h.sent.flatMap((e) => (e.name === 'ui_error' ? [e.path] : [])), ['/agents/acme', '/agents/acme', '/settings']);
});
