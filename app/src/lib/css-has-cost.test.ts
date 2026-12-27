import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';

/**
 * A rule with `:has()` whose target could be any element (`> :not(…)`, `*`) has
 * the browser restyle the whole page each time what `:has()` watches may have
 * changed: at every letter typed in the chat, 80 ms on a long conversation.
 * Name the target instead, with a class or an attribute of its own.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), '..');

/** The selector without what each `:has(…)` holds: that part is what is watched, not the target. */
function withoutHas(selector: string): string {
  let out = '';
  for (let i = 0; i < selector.length;) {
    if (!selector.startsWith(':has(', i)) { out += selector[i]; i += 1; continue; }
    let depth = 0;
    i += ':has'.length;
    do { if (selector[i] === '(') depth += 1; else if (selector[i] === ')') depth -= 1; i += 1; } while (depth > 0 && i < selector.length);
  }
  return out;
}

/** Whether a rule watches with `:has()` and holds a part that names no class, attribute or tag. */
function anyElementAfterHas(selector: string): boolean {
  return selector.includes(':has(') && /[\s>+~,]\s*(?:\*|:not\()/.test(withoutHas(selector));
}

test('the check tells a named target from one that could be any element', () => {
  assert.ok(anyElementAfterHas("[data-a]:not(:has(:hover)) :is([data-b], [data-c] > :not([data-d]))"));
  assert.ok(anyElementAfterHas('.a:has(.b) *'));
  assert.ok(!anyElementAfterHas("[data-a]:not(:has(:hover):not(:has([data-d]:hover))) [data-b]"));
  assert.ok(!anyElementAfterHas('.a > :not(.b)'), 'without `:has()` nothing is watched');
});

test('no global rule with `:has()` targets any element', () => {
  const offenders: string[] = [];
  postcss.parse(readFileSync(join(SRC, 'styles', 'globals.css'), 'utf8')).walkRules((rule) => {
    if (anyElementAfterHas(rule.selector)) offenders.push(`${rule.source?.start?.line}: ${rule.selector}`);
  });
  assert.deepEqual(offenders, []);
});
