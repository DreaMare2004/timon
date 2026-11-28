/**
 * What the removed container browser engine left behind (GH #127). Docker is
 * faked: the point is which containers are removed, in which order, and
 * which network is ever reported.
 */
import './test-home.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LEGACY_BROWSER_NETWORK, legacyBrowserContainers, legacyBrowserNotes, leftoverLegacyNetwork,
  removeLegacyBrowserContainers, type DockerExec, type DockerRun,
} from './legacy-browser-cleanup.js';

const ok = (out = ''): DockerRun => ({ ok: true, out, err: '' });
const ko = (err: string): DockerRun => ({ ok: false, out: '', err });

type Fake = { browsers?: string[]; proxies?: string[]; network?: DockerRun; rm?: (name: string) => DockerRun };

function fakeDocker(f: Fake): { exec: DockerExec; calls: string[][] } {
  const calls: string[][] = [];
  const exec: DockerExec = (args) => {
    calls.push(args);
    if (args[0] === 'ps') {
      const filter = args[args.indexOf('--filter') + 1];
      if (filter === 'label=timon.browser.proxy=1') return ok((f.proxies ?? []).join('\n'));
      if (filter === 'label=timon.browser=1') return ok((f.browsers ?? []).join('\n'));
      return ok();
    }
    if (args[0] === 'rm') return f.rm ? f.rm(args[2]!) : ok(args[2]);
    if (args[0] === 'network') return f.network ?? ko('Error: No such network: traefik_network');
    return ko(`unexpected: ${args.join(' ')}`);
  };
  return { exec, calls };
}

test('containers: relays are removed before the browser whose network stack they share', () => {
  const { exec, calls } = fakeDocker({
    browsers: ['timon-browser-alpha'],
    proxies: ['timon-cdp-alpha', 'timon-web-alpha'],
  });
  assert.deepEqual(removeLegacyBrowserContainers(exec), ['timon-cdp-alpha', 'timon-web-alpha', 'timon-browser-alpha']);
  assert.deepEqual(calls.filter((c) => c[0] === 'rm').map((c) => c.join(' ')), [
    'rm -f timon-cdp-alpha', 'rm -f timon-web-alpha', 'rm -f timon-browser-alpha',
  ]);
});

test('containers: only what carries the old engine labels is listed, never by name alone', () => {
  const { exec, calls } = fakeDocker({ browsers: ['timon-browser-alpha'] });
  legacyBrowserContainers(exec);
  for (const c of calls) assert.ok(c.includes('--filter') && c[c.indexOf('--filter') + 1]!.startsWith('label='));
});

test('containers: nothing left, nothing removed', () => {
  const { exec, calls } = fakeDocker({});
  assert.deepEqual(removeLegacyBrowserContainers(exec), []);
  assert.equal(calls.some((c) => c[0] === 'rm'), false);
});

test('containers: a failed removal is skipped, the others still go', () => {
  const { exec } = fakeDocker({
    browsers: ['timon-browser-alpha', 'timon-browser-beta'],
    rm: (name) => (name === 'timon-browser-alpha' ? ko('permission denied') : ok(name)),
  });
  assert.deepEqual(removeLegacyBrowserContainers(exec), ['timon-browser-beta']);
});

test('containers: docker unreachable → nothing listed, no throw', () => {
  assert.deepEqual(legacyBrowserContainers(() => ko('Cannot connect to the Docker daemon')), []);
});

test('network: an unused network with no Compose label is reported', () => {
  const { exec } = fakeDocker({ network: ok(JSON.stringify({ Labels: {}, Containers: {} })) });
  assert.equal(leftoverLegacyNetwork(exec), LEGACY_BROWSER_NETWORK);
});

test('network: a network with containers attached (a running Traefik stack) is never reported', () => {
  const { exec } = fakeDocker({ network: ok(JSON.stringify({ Labels: {}, Containers: { abc: { Name: 'traefik' } } })) });
  assert.equal(leftoverLegacyNetwork(exec), null);
});

test('network: a network a Compose project declares is never reported, even unused', () => {
  const { exec } = fakeDocker({
    network: ok(JSON.stringify({ Labels: { 'com.docker.compose.network': 'traefik_network' }, Containers: {} })),
  });
  assert.equal(leftoverLegacyNetwork(exec), null);
});

test('network: missing network or unreadable answer → nothing reported', () => {
  assert.equal(leftoverLegacyNetwork(fakeDocker({}).exec), null);
  assert.equal(leftoverLegacyNetwork(fakeDocker({ network: ok('not json') }).exec), null);
});

test('doctor: each leftover comes with the command that removes it', () => {
  const { exec } = fakeDocker({
    browsers: ['timon-browser-alpha'],
    proxies: ['timon-cdp-alpha'],
    network: ok(JSON.stringify({ Labels: null, Containers: null })),
  });
  const notes = legacyBrowserNotes(exec);
  assert.equal(notes.length, 2);
  assert.match(notes[0]!, /docker rm -f timon-cdp-alpha timon-browser-alpha$/);
  assert.match(notes[1]!, /docker network rm traefik_network/);
});

test('doctor: a clean host has nothing to say', () => {
  assert.deepEqual(legacyBrowserNotes(fakeDocker({}).exec), []);
});
