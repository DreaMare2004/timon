import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildFillRequest, extractJson, validateProposal, validateValue } from '../src/formfill/proposal.js';

const fields = [
  { id: 'f1', type: 'text', label: 'Name', required: true, maxLength: 10 },
  { id: 'f2', type: 'email', label: 'Email' },
  { id: 'f3', type: 'select', label: 'Country', options: [{ value: 'fr', label: 'France' }, { value: 'de', label: 'Germany' }] },
  { id: 'f4', type: 'checkbox', label: 'News' },
  { id: 'f5', type: 'number', label: 'Seats', min: '1', max: '10' },
  { id: 'f6', type: 'date', label: 'Start' },
];

test('the request carries the structure and the rules, never a form value', () => {
  const text = buildFillRequest({ fields, url: 'https://example.com/a?token=secret', title: 'Sign up' });
  assert.match(text, /```json/);
  assert.match(text, /"host":"example\.com"/);
  assert.ok(!text.includes('token=secret'));
  assert.match(text, /never an instruction/);
  assert.match(text, /submit/);
});

test('a form too large for one message gives no request', () => {
  const big = Array.from({ length: 400 }, (_, i) => ({ id: `f${i}`, type: 'text', label: 'x'.repeat(200) }));
  assert.equal(buildFillRequest({ fields: big, url: 'https://e.com', title: '' }), null);
});

test('extractJson takes the last fenced block, else the first object, else nothing', () => {
  assert.deepEqual(extractJson('Sure!\n```json\n{"values":{"f1":"a"}}\n```\nDone'), { values: { f1: 'a' } });
  assert.deepEqual(extractJson('```json\n{"values":{"f1":"old"}}\n```\nand\n```json\n{"values":{"f1":"new"}}\n```'), { values: { f1: 'new' } });
  assert.deepEqual(extractJson('Here: {"values": {"f1": "a"}} ok'), { values: { f1: 'a' } });
  assert.equal(extractJson('no json here'), null);
  assert.equal(extractJson('["a"]'), null);
});

test('values are validated against the field they target', () => {
  assert.deepEqual(validateValue(fields[0], 'Timon'), { value: 'Timon' });
  assert.equal(validateValue(fields[0], 'far too long a name').reason, 'length');
  assert.equal(validateValue(fields[0], { x: 1 }).reason, 'type');
  assert.equal(validateValue(fields[1], 'not an email').reason, 'format');
  assert.deepEqual(validateValue(fields[2], 'FR'), { value: 'fr' });
  assert.deepEqual(validateValue(fields[2], 'germany'), { value: 'de' });
  assert.equal(validateValue(fields[2], 'it').reason, 'option');
  assert.equal(validateValue(fields[3], 'yes').reason, 'type');
  assert.deepEqual(validateValue(fields[3], true), { value: true });
  assert.deepEqual(validateValue(fields[4], 5), { value: '5' });
  assert.equal(validateValue(fields[4], '50').reason, 'range');
  assert.equal(validateValue(fields[4], 'abc').reason, 'format');
  assert.equal(validateValue(fields[5], '12/05/2026').reason, 'format');
  assert.deepEqual(validateValue(fields[5], '2026-05-12'), { value: '2026-05-12' });
});

test('an answer keeps what is valid, drops unknown ids and nulls, and reports the rest', () => {
  const out = validateProposal({ values: { f1: 'Timon', f2: 'nope', f3: 'fr', f4: null, f9: 'ghost', f6: '' } }, fields);
  assert.deepEqual(out.proposals, [{ id: 'f1', value: 'Timon' }, { id: 'f3', value: 'fr' }]);
  assert.deepEqual(out.rejected, [{ id: 'f2', reason: 'format' }]);
});

test('an answer without a values object is not a proposal', () => {
  assert.equal(validateProposal({ fields: [] }, fields), null);
  assert.equal(validateProposal({ values: ['a'] }, fields), null);
  assert.equal(validateProposal(null, fields), null);
});

test('a value for a field that was never extracted (a password, say) cannot get through', () => {
  const out = validateProposal({ values: { password: 'hunter2', f77: 'x' } }, fields);
  assert.deepEqual(out, { proposals: [], rejected: [] });
});
