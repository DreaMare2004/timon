import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const src = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');
const css = readFileSync(join(src, 'sidepanel.css'), 'utf8');
const theme = readFileSync(join(src, 'theme.css'), 'utf8');

test('the panel draws no separator line and uses no monospace outside the code of an answer', () => {
  // AGENTS.md rule 7: space, grouping and surface contrast, never a rule between two areas.
  assert.doesNotMatch(css, /border(-top|-bottom|-left|-right|-inline|-block)?\s*:\s*[1-9]/);
  assert.doesNotMatch(css, /\b(hr|divide)\b/);
  const mono = css.split('\n').filter((l) => /monospace|var\(--font-mono\)/.test(l));
  assert.ok(mono.every((l) => /^\.md (code|pre code)\b/.test(l)), `monospace outside code: ${mono.join(' | ')}`);
});

test('colours come from the Timon tokens: no hard-coded colour in the panel sheet', () => {
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b/i);
  for (const token of ['--background', '--card', '--chrome', '--primary', '--muted', '--foreground', '--border']) assert.ok(theme.includes(`${token}:`), token);
  // dark first, light under the system preference
  assert.match(theme, /prefers-color-scheme: light/);
});

test('nothing in the panel writes markup: text nodes only', () => {
  for (const f of readdirSync(src, { recursive: true }).filter((n) => n.endsWith('.js'))) {
    assert.doesNotMatch(readFileSync(join(src, f), 'utf8'), /\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML|document\.write/, f);
  }
});
