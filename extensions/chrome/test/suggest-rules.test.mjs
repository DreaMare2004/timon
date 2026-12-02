import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeUrl, matchesPattern, matchRules, pickAgent, suggestionsFor, sanitizeRule, parseImport, exportRules, DEFAULT_RULES, repoOf, projectMatchesRepo } from '../src/suggest-rules.js';
import { loadRules, saveRules } from '../src/suggest-store.js';

const idsFor = (url, disabled) => matchRules(url, DEFAULT_RULES, disabled).map((r) => r.id);

test('addresses are normalised: web pages only, no www, query, fragment or trailing slash', () => {
  assert.equal(normalizeUrl('https://www.GitHub.com/a/b/pull/3/?x=1#y'), 'github.com/a/b/pull/3');
  assert.equal(normalizeUrl('https://example.com/'), 'example.com');
  assert.equal(normalizeUrl('chrome://extensions'), null);
  assert.equal(normalizeUrl('nonsense'), null);
});

test('glob: * stays in a segment, ** crosses them, a bare host covers the site', () => {
  assert.ok(matchesPattern('github.com/*/*/pull/*', 'github.com/o/r/pull/12'));
  assert.ok(!matchesPattern('github.com/*/*/pull/*', 'github.com/o/r/pull/12/files'));
  assert.ok(matchesPattern('github.com/*/*/pull/**', 'github.com/o/r/pull/12/files'));
  assert.ok(matchesPattern('example.com', 'example.com/a/b'));
  assert.ok(matchesPattern('example.com', 'example.com'));
  assert.ok(matchesPattern('*.example.com/**', 'blog.example.com/x'));
  assert.ok(!matchesPattern('example.com', 'notexample.com'));
  assert.ok(matchesPattern('HTTPS://www.Example.com/docs/', 'example.com/docs'));
  // Regex characters in a pattern are literal.
  assert.ok(!matchesPattern('a.com/x+y', 'a.com/xxy'));
  assert.ok(!matchesPattern('', 'a.com'));
});

test('default rules recognise the usual sites', () => {
  assert.deepEqual(idsFor('https://github.com/ai-timon/timon/pull/201'), ['github-pr', 'summary']);
  assert.deepEqual(idsFor('https://github.com/ai-timon/timon/pull/201/files'), ['github-pr', 'summary']);
  assert.deepEqual(idsFor('https://github.com/ai-timon/timon/issues/202'), ['github-issue', 'summary']);
  assert.deepEqual(idsFor('https://github.com/ai-timon/timon/issues'), ['summary']);
  assert.deepEqual(idsFor('https://x.com/someone/status/123'), ['x-post', 'summary']);
  assert.deepEqual(idsFor('https://twitter.com/someone/status/123'), ['x-post', 'summary']);
  assert.deepEqual(idsFor('https://mail.google.com/mail/u/0/#inbox/abc'), ['mail', 'summary']);
  assert.deepEqual(idsFor('https://outlook.office.com/mail/inbox/id/1'), ['mail', 'summary']);
  assert.deepEqual(idsFor('https://blog.example.org/post'), ['summary']);
  assert.deepEqual(idsFor('chrome://settings'), []);
  assert.deepEqual(idsFor('https://github.com/a/b/pull/1', new Set(['summary'])), ['github-pr']);
});

const groups = [
  { id: 'timon-src', name: 'Timon', agents: [{ name: 'rev', role: 'reviewer' }, { name: 'dev', role: 'coder' }] },
  { id: 'blog', name: 'Blog', agents: [{ name: 'rev2', role: 'reviewer' }, { name: 'writer', role: 'writer' }] },
];
const pr = DEFAULT_RULES.find((r) => r.id === 'github-pr');

test('agent choice: by role, narrowed by the project of the GitHub repository, else the person picks', () => {
  const ambiguous = pickAgent(pr, groups, 'https://github.com/o/unknown/pull/1');
  assert.equal(ambiguous.agent, null);
  assert.deepEqual(ambiguous.candidates.map((c) => c.agent.name), ['rev', 'rev2']);
  assert.equal(ambiguous.fallback, false);
  const byRepo = pickAgent(pr, groups, 'https://github.com/ai-timon/blog/pull/1');
  assert.equal(byRepo.agent.name, 'rev2');
  const single = pickAgent({ role: 'coder' }, groups, 'https://x.com');
  assert.equal(single.agent.name, 'dev');
});

test('agent choice: a named agent wins; an unknown role offers everyone', () => {
  assert.equal(pickAgent({ agent: 'writer' }, groups, 'https://a.com').agent.name, 'writer');
  const none = pickAgent({ role: 'translator' }, groups, 'https://a.com');
  assert.equal(none.agent, null);
  assert.equal(none.candidates.length, 4);
  assert.equal(none.fallback, true);
  const noRole = pickAgent({}, groups, 'https://a.com');
  assert.equal(noRole.candidates.length, 4);
  assert.equal(noRole.fallback, false);
  assert.equal(pickAgent({ agent: 'gone' }, [], 'https://a.com').agent, null);
});

test('repository and project matching', () => {
  assert.deepEqual(repoOf('https://github.com/Ai-Timon/Timon/pull/3'), { owner: 'ai-timon', name: 'timon' });
  assert.equal(repoOf('https://gitlab.com/a/b'), null);
  assert.equal(repoOf('https://github.com/a'), null);
  const repo = { owner: 'ai-timon', name: 'timon' };
  assert.ok(projectMatchesRepo({ id: 'x', name: 'Timon' }, repo));
  assert.ok(projectMatchesRepo({ id: 'ai-timon-timon', name: 'Other' }, repo));
  assert.ok(!projectMatchesRepo({ id: 'x', name: 'Blog' }, repo));
  assert.ok(!projectMatchesRepo({ id: 'x', name: 'Timon' }, null));
});

test('suggestions: at most three, own rules first, text from keys for default rules', () => {
  const own = [{ id: 'mine', name: 'Mine', pattern: 'github.com/**', prompt: 'Do it', attach: false, agent: 'dev' }];
  const out = suggestionsFor({ url: 'https://github.com/ai-timon/timon/pull/9', title: 't' }, {
    rules: [...own, ...DEFAULT_RULES], disabled: new Set(), groups, text: (k) => `<${k}>`,
  });
  assert.deepEqual(out.map((s) => s.name), ['Mine', '<ruleGithubPr>', '<ruleSummary>']);
  assert.equal(out[0].attach, false);
  assert.equal(out[0].agent.name, 'dev');
  assert.equal(out[1].prompt, '<ruleGithubPrPrompt>');
  assert.equal(out[1].agent.name, 'rev');
  assert.equal(suggestionsFor({ url: 'https://github.com/a/b/pull/9' }, { rules: [...own, ...DEFAULT_RULES], disabled: new Set(), groups, text: (k) => k, max: 1 }).length, 1);
  assert.deepEqual(suggestionsFor({}, { rules: DEFAULT_RULES, disabled: new Set(), groups, text: (k) => k }), []);
});

test('a rule from untrusted input is bounded and needs a pattern and an instruction', () => {
  assert.equal(sanitizeRule({ pattern: 'a.com' }), null);
  assert.equal(sanitizeRule(null), null);
  const r = sanitizeRule({ id: 'ok id!', pattern: ' a.com/*  b.com ', prompt: 'x'.repeat(5000), name: '', agent: 'dev', role: 'coder', attach: false });
  assert.equal(r.id, 'okid');
  assert.equal(r.pattern, 'a.com/* b.com');
  assert.equal(r.prompt.length, 600);
  assert.equal(r.name, 'a.com/* b.com');
  assert.equal(r.agent, 'dev');
  assert.equal(r.role, undefined);
  assert.equal(r.attach, false);
});

test('export then import round-trips; bad files are refused', () => {
  const rules = [sanitizeRule({ id: 'a', pattern: 'a.com', prompt: 'p', role: 'coder' })];
  assert.deepEqual(parseImport(exportRules(rules)), rules);
  assert.deepEqual(parseImport(JSON.stringify(rules)), rules);
  assert.throws(() => parseImport('not json'), { message: 'invalid' });
  assert.throws(() => parseImport('{"rules":3}'), { message: 'invalid' });
  assert.throws(() => parseImport('[{"pattern":"a"}]'), { message: 'empty' });
  const dup = parseImport(JSON.stringify([{ id: 'a', pattern: 'a.com', prompt: 'p' }, { id: 'a', pattern: 'b.com', prompt: 'q' }]));
  assert.notEqual(dup[0].id, dup[1].id);
  assert.equal(parseImport(JSON.stringify(Array.from({ length: 80 }, (_, i) => ({ id: `i${i}`, pattern: 'a.com', prompt: 'p' })))).length, 30);
});

function fakeSync() {
  const data = {};
  return { data, storage: { sync: {
    get: async (keys) => Object.fromEntries([].concat(keys).filter((k) => k in data).map((k) => [k, data[k]])),
    set: async (items) => Object.assign(data, items),
    remove: async (keys) => { for (const k of [].concat(keys)) delete data[k]; },
  } } };
}

test('rules are stored one item each in chrome.storage.sync and removed with the rule', async () => {
  const c = fakeSync();
  assert.deepEqual(await loadRules(c), { rules: [], disabled: new Set() });
  const a = sanitizeRule({ id: 'a', pattern: 'a.com', prompt: 'p' });
  const b = sanitizeRule({ id: 'b', pattern: 'b.com', prompt: 'q' });
  await saveRules({ rules: [a, b], disabled: new Set(['summary']) }, c);
  assert.deepEqual(await loadRules(c), { rules: [a, b], disabled: new Set(['summary']) });
  await saveRules({ rules: [b], disabled: new Set() }, c);
  assert.deepEqual(Object.keys(c.data).sort(), ['timon.suggest', 'timon.suggest.r.b']);
  c.data['timon.suggest.r.b'] = { pattern: '', prompt: '' };
  assert.deepEqual((await loadRules(c)).rules, []);
});

test('every default rule has its label and instruction in both languages', async () => {
  const { readFileSync } = await import('node:fs');
  for (const lang of ['en', 'fr']) {
    const messages = JSON.parse(readFileSync(new URL(`../_locales/${lang}/messages.json`, import.meta.url), 'utf8'));
    for (const r of DEFAULT_RULES) for (const key of [r.nameKey, r.promptKey]) assert.ok(messages[key]?.message, `${lang}: ${key}`);
  }
});
