import { test } from 'node:test';
import assert from 'node:assert/strict';
import { siteOf, matchSite, parseKeys, AGENT_PATTERN } from '../src/agents/lib.js';
import { createAccess, AccessError, APPROVAL_TIMEOUT_MS, ONCE_TTL_MS } from '../src/agents/access.js';
import { normalizeSite } from '../src/agents/settings.js';

test('a site is its host without www, and only web pages count', () => {
  assert.equal(siteOf('https://www.Example.com/a?b'), 'example.com');
  assert.equal(siteOf('about:blank'), null);
  assert.throws(() => siteOf('chrome://settings'), /Only http\(s\)/);
  assert.throws(() => siteOf('file:///etc/passwd'), /Only http\(s\)/);
  assert.throws(() => siteOf('nope'), /Invalid URL/);
});

test('a rule on a site covers its subdomains and nothing that only looks alike', () => {
  const list = { 'example.com': {} };
  assert.equal(matchSite('example.com', list), 'example.com');
  assert.equal(matchSite('mail.example.com', list), 'example.com');
  assert.equal(matchSite('notexample.com', list), null);
  assert.equal(matchSite('example.com.evil.test', list), null);
});

test('the person types a site any way they like, and gets a host or nothing', () => {
  assert.equal(normalizeSite(' https://www.Bank.com/login '), 'bank.com');
  assert.equal(normalizeSite('bank.com'), 'bank.com');
  assert.equal(normalizeSite('localhost'), 'localhost');
  assert.equal(normalizeSite('nodot'), null);
  assert.equal(normalizeSite(''), null);
});

test('keys: chords become CDP events, and unknown names are refused', () => {
  const [k] = parseKeys('cmd+a');
  assert.equal(k.modifiers, 4);
  assert.deepEqual(k.commands, ['selectAll']);
  assert.equal(k.text, undefined, 'a chord with cmd inserts no character');
  assert.equal(parseKeys('Enter Tab').length, 2);
  assert.throws(() => parseKeys('hyper+a'), /Unknown modifier/);
  assert.throws(() => parseKeys(''), /Missing key/);
});

test('agent names follow the daemon\'s pattern', () => {
  assert.ok(AGENT_PATTERN.test('timon-src.coder'));
  assert.ok(!AGENT_PATTERN.test('../x'));
  assert.ok(!AGENT_PATTERN.test('a'.repeat(65)));
});

function harness(settings = {}, answer = 'always') {
  const state = { blocked: {}, approved: {}, ask: false, ...settings };
  const asked = [];
  const stored = [];
  let clock = 1_000_000;
  const access = createAccess({
    load: async () => state,
    remember: async (list, site, entry) => { stored.push([list, site, entry.agent]); state[list][site] = entry; },
    ask: async (q) => { asked.push(q); return typeof answer === 'function' ? answer(q) : answer; },
    now: () => clock,
  });
  return { access, asked, stored, state, tick: (ms) => { clock += ms; } };
}

test('access: a blocked site is refused, subdomains included, without asking anyone', async () => {
  const h = harness({ blocked: { 'bank.com': {} }, ask: true });
  await assert.rejects(h.access.check('a', 'https://bank.com/'), (e) => e instanceof AccessError && /blocked bank\.com/.test(e.message));
  await assert.rejects(h.access.check('a', 'https://login.bank.com/x'), /blocked login\.bank\.com/);
  assert.equal(h.asked.length, 0);
});

test('access: without "ask first" every site that is not blocked is open, about:blank too', async () => {
  const h = harness();
  await h.access.check('a', 'https://anything.test/');
  await h.access.check('a', 'about:blank');
  assert.equal(h.asked.length, 0);
});

test('access: browser pages and files are never allowed', async () => {
  const h = harness();
  await assert.rejects(h.access.check('a', 'chrome://extensions'), /Only http\(s\)/);
  await assert.rejects(h.access.check('a', 'file:///x'), /Only http\(s\)/);
});

test('access: asking first, "allow this site" is remembered and covers subdomains', async () => {
  const h = harness({ ask: true }, 'always');
  await h.access.check('a', 'https://news.test/');
  await h.access.check('a', 'https://www.news.test/other');
  assert.equal(h.asked.length, 1);
  assert.deepEqual(h.stored, [['approved', 'news.test', 'a']]);
});

test('access: "only this time" holds for a visit, not forever, and not for another agent', async () => {
  const h = harness({ ask: true }, 'once');
  await h.access.check('a', 'https://news.test/');
  await h.access.check('a', 'https://news.test/two');
  assert.equal(h.asked.length, 1, 'one visit is many calls');
  await h.access.check('b', 'https://news.test/');
  assert.equal(h.asked.length, 2, 'another agent asks again');
  h.tick(ONCE_TTL_MS + 1);
  await h.access.check('a', 'https://news.test/');
  assert.equal(h.asked.length, 3, 'it expires');
  assert.deepEqual(h.stored, []);
});

test('access: refusing blocks the site for good; a closed window decides nothing for next time', async () => {
  const refuse = harness({ ask: true }, 'deny');
  await assert.rejects(refuse.access.check('a', 'https://x.test/'), /not granted/);
  assert.deepEqual(refuse.stored, [['blocked', 'x.test', 'a']]);
  const closed = harness({ ask: true }, 'closed');
  await assert.rejects(closed.access.check('a', 'https://x.test/'), /not granted/);
  assert.deepEqual(closed.stored, []);
});

test('access: two calls on a new site share one question', async () => {
  let release;
  const h = harness({ ask: true }, () => new Promise((r) => { release = r; }));
  const first = h.access.check('a', 'https://x.test/1');
  const second = h.access.check('a', 'https://x.test/2');
  await new Promise((r) => setImmediate(r));
  release('always');
  await Promise.all([first, second]);
  assert.equal(h.asked.length, 1);
});

test('access: no answer in time is a refusal that is not remembered, and it comes before the daemon\'s own deadline', async () => {
  assert.ok(APPROVAL_TIMEOUT_MS < 120_000 - 10_000, 'the agent must read the refusal, not a timeout');
  const timers = [];
  const state = { blocked: {}, approved: {}, ask: true };
  const stored = [];
  const access = createAccess({
    load: async () => state, remember: async (...a) => { stored.push(a); },
    ask: () => new Promise(() => {}), // nobody answers
    setTimer: (fn) => { timers.push(fn); return timers.length; }, clearTimer: () => {},
  });
  const waiting = access.check('a', 'https://x.test/');
  await new Promise((r) => setImmediate(r));
  timers[0]();
  await assert.rejects(waiting, /not granted/);
  assert.deepEqual(stored, []);
});
