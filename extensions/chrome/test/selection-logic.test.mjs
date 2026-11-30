// The rules of the selection bubble, loaded as the content script loads them: a classic script, no module.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'src/selection/logic.js'), 'utf8');
const context = vm.createContext({});
vm.runInContext(source, context);
const logic = vm.runInContext('TimonBubbleLogic', context);

const el = (tag, attrs = {}, extra = {}) => ({ tagName: tag.toUpperCase(), type: attrs.type, isContentEditable: extra.editable === true, getAttribute: (n) => attrs[n] ?? null });
const where = (chain, allow = false) => logic.whereSelected(chain.map((e) => logic.describe(e)), allow);

test('plain page content is read; a text field only when the person allowed it', () => {
  assert.equal(where([el('p'), el('div'), el('body')]), 'page');
  const field = [el('textarea'), el('form')];
  assert.equal(where(field, false), 'never', 'text fields are off by default');
  assert.equal(where(field, true), 'field');
  assert.equal(where([el('div', {}, { editable: true }), el('body')], true), 'field');
  assert.equal(where([el('input', { type: 'text' })], true), 'field');
  assert.equal(where([el('input', { type: 'search' })], true), 'field');
});

test('a password, a card, a code or a secret is never read, whatever the settings say', () => {
  for (const secret of [
    el('input', { type: 'password' }),
    el('input', { type: 'text', autocomplete: 'cc-number' }),
    el('input', { type: 'text', autocomplete: 'current-password' }),
    el('input', { type: 'text', autocomplete: 'one-time-code' }),
    el('input', { type: 'text', name: 'cvv' }),
    el('input', { type: 'text', id: 'card_number' }),
    el('input', { type: 'text', 'aria-label': 'IBAN' }),
    el('input', { type: 'text', placeholder: 'Your password' }),
    el('textarea', { name: 'api_secret' }),
  ]) {
    assert.equal(where([secret], true), 'never', JSON.stringify(secret.getAttribute('name') ?? secret.type));
    assert.equal(logic.isSensitive(logic.describe(secret)), true);
  }
  // A secret anywhere up the chain settles it (an editable area inside a password form).
  assert.equal(where([el('div', {}, { editable: true }), el('div', { name: 'otp' })], true), 'never');
});

test('fields that are not text are never read', () => {
  for (const type of ['checkbox', 'radio', 'file', 'number', 'date', 'hidden']) assert.equal(where([el('input', { type })], true), 'never', type);
  assert.equal(where([el('select')], true), 'never');
});

test('ordinary field names are not mistaken for secrets', () => {
  for (const name of ['username', 'email', 'search', 'comment', 'title', 'address']) assert.equal(logic.isSensitive(logic.describe(el('input', { type: 'text', name }))), false, name);
});

test('the selected text is trimmed, flattened, kept only when long enough, and cut at the ceiling', () => {
  assert.equal(logic.acceptText('  hello \n\n  world '), 'hello world');
  assert.equal(logic.acceptText('ab'), null);
  assert.equal(logic.acceptText(''), null);
  assert.equal(logic.acceptText(null), null);
  assert.equal(logic.acceptText('x'.repeat(logic.MAX_CHARS + 50)).length, logic.MAX_CHARS);
});

test('the button sits under the selection and stays inside the window', () => {
  const view = { width: 800, height: 600 };
  assert.deepEqual({ ...logic.place({ left: 100, right: 200, top: 100, bottom: 120 }, view, { width: 30, height: 30 }) }, { left: 185, top: 128 });
  const edge = logic.place({ left: 790, right: 800, top: 580, bottom: 598 }, view, { width: 30, height: 30 });
  assert.ok(edge.left + 30 <= 800 && edge.left >= 0);
  assert.ok(edge.top < 580, 'no room below: it goes above');
  const card = logic.placeCard({ left: 700, top: 500 }, view, { width: 340, height: 300 });
  assert.ok(card.left + 340 <= 800);
  assert.ok(card.top + 300 <= 600);
});

test('the card wears the scheme the person chose, Timon\'s while "like Timon", the system\'s while nothing is known', async () => {
  const { resolveScheme } = await import('../src/appearance.js');
  for (const appearance of [{ mode: 'light' }, { mode: 'dark', scheme: 'light' }, { mode: 'timon', scheme: 'dark' }, { mode: 'timon', scheme: 'light' }, { mode: 'timon' }, { mode: 'system', scheme: 'dark' }, undefined]) {
    for (const systemDark of [true, false]) assert.equal(logic.resolveScheme(appearance, systemDark), resolveScheme(appearance, systemDark), JSON.stringify(appearance));
  }
});
