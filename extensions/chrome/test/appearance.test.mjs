import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveScheme, sanitizeAppearance, MODES, DEFAULT_MODE } from '../src/appearance.js';
import { suggestible } from '../src/suggest-rules.js';
import { PAGE_ACTIONS } from '../src/views/page-actions.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

test('the default look is Timon\'s: its scheme once known, the system\'s before', () => {
  assert.equal(DEFAULT_MODE, 'timon');
  assert.equal(resolveScheme({ mode: 'timon', scheme: 'light' }, true), 'light');
  assert.equal(resolveScheme({ mode: 'timon', scheme: 'dark' }, false), 'dark');
  assert.equal(resolveScheme({ mode: 'timon' }, true), 'dark');
  assert.equal(resolveScheme({}, false), 'light');
});

test('a fixed or system choice ignores what Timon reports', () => {
  assert.equal(resolveScheme({ mode: 'light', scheme: 'dark' }, true), 'light');
  assert.equal(resolveScheme({ mode: 'dark', scheme: 'light' }, false), 'dark');
  assert.equal(resolveScheme({ mode: 'system', scheme: 'dark' }, false), 'light');
  assert.equal(resolveScheme({ mode: 'system', scheme: 'light' }, true), 'dark');
});

test('what is stored is checked: an unknown mode or scheme is dropped', () => {
  assert.deepEqual(sanitizeAppearance({ mode: 'neon', scheme: 'purple' }), { mode: 'timon' });
  assert.deepEqual(sanitizeAppearance({ mode: 'dark', scheme: 'light' }), { mode: 'dark', scheme: 'light' });
  assert.deepEqual(sanitizeAppearance(undefined), { mode: 'timon' });
  assert.deepEqual(MODES, ['timon', 'light', 'dark', 'system']);
});

test('a suggestion is never made on Timon itself, the browser or a blank page', () => {
  const app = 'http://127.0.0.1:3456';
  assert.equal(suggestible('http://127.0.0.1:3456/agents', app), false);
  assert.equal(suggestible('http://localhost:3456/', app), false, 'same daemon by another loopback name');
  assert.equal(suggestible('chrome://settings', app), false);
  assert.equal(suggestible('about:blank', app), false);
  assert.equal(suggestible('', app), false);
  assert.equal(suggestible('https://github.com/a/b/pull/1', app), true);
  assert.equal(suggestible('http://127.0.0.1:8080/', app), true, 'another local server is an ordinary page');
  assert.equal(suggestible('https://example.com/', undefined), true);
});

test('every action of the home "+" opens a registered view', () => {
  const panel = readFileSync(join(root, 'src/sidepanel.js'), 'utf8');
  const registered = new Set([...panel.matchAll(/register\('([^']+)'/g)].map((m) => m[1]));
  assert.ok(PAGE_ACTIONS.length >= 5);
  for (const a of PAGE_ACTIONS) assert.ok(registered.has(a.view), a.view);
  const locale = JSON.parse(readFileSync(join(root, '_locales/en/messages.json'), 'utf8'));
  for (const a of PAGE_ACTIONS) assert.ok(locale[a.label], a.label);
});

test('the panel and the tab both dress themselves from the stored look', () => {
  for (const f of ['src/sidepanel.js', 'src/newtab.js']) assert.match(readFileSync(join(root, f), 'utf8'), /startAppearance/, f);
  const theme = readFileSync(join(root, 'src/theme.css'), 'utf8');
  assert.match(theme, /:root\[data-theme='light'\]/);
  assert.match(theme, /:root:not\(\[data-theme\]\)/);
});
