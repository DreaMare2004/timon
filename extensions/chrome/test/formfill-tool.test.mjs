import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { formTool } from '../src/formfill/tool.js';

// ---- a minimal DOM: just what formTool() touches ----------------------------
const txt = (value) => ({ nodeType: 3, nodeValue: value });
function label(...children) { return { nodeType: 1, tagName: 'LABEL', childNodes: children.map((c) => (typeof c === 'string' ? txt(c) : c)) }; }
function control(tag, attrs = {}, labelText) {
  const events = [];
  const node = {
    nodeType: 1, tagName: tag.toUpperCase(), type: attrs.type ?? (tag === 'input' ? 'text' : tag), name: attrs.name ?? '', id: attrs.id ?? '',
    value: attrs.value ?? '', checked: attrs.checked === true, disabled: attrs.disabled === true, readOnly: attrs.readOnly === true,
    required: attrs.required === true, maxLength: attrs.maxLength ?? -1, multiple: attrs.multiple === true,
    options: attrs.options ?? [], isConnected: true, style: {}, events, form: attrs.form ?? null,
    labels: labelText ? [label(labelText)] : [],
    visible: attrs.visible !== false,
    checkVisibility() { return this.visible; },
    getAttribute: (n) => (n in attrs ? String(attrs[n]) : null),
    dispatchEvent(e) { events.push(e.type); },
    closest: () => null,
  };
  return node;
}
const option = (value, text) => ({ value, textContent: text });
function install(controls) {
  globalThis.document = { title: 'Sign up', querySelectorAll: () => controls, getElementById: () => null };
  globalThis.location = { href: 'https://example.com/signup' };
  delete globalThis.__timonFormFill;
}
beforeEach(() => { delete globalThis.__timonFormFill; });

test('extract describes labels, types, options and required, and never sends a value', () => {
  const f = {};
  const name = control('input', { form: f, required: true, placeholder: 'Jane' }, 'Full name');
  const country = control('select', { form: f, options: [option('', 'Choose'), option('fr', 'France'), option('de', 'Germany')] }, 'Country');
  const news = control('input', { form: f, type: 'checkbox' }, 'Newsletter');
  const about = control('textarea', { form: f, maxLength: 300 }, 'About');
  install([name, country, news, about]);
  const out = formTool('extract');
  assert.deepEqual(out.fields.map((x) => [x.id, x.type, x.label, x.required]), [
    ['f1', 'text', 'Full name', true], ['f2', 'select', 'Country', false], ['f3', 'checkbox', 'Newsletter', false], ['f4', 'textarea', 'About', false],
  ]);
  assert.deepEqual(out.fields[1].options, [{ value: 'fr', label: 'France' }, { value: 'de', label: 'Germany' }]);
  assert.equal(out.fields[3].maxLength, 300);
  assert.equal(out.fields[0].placeholder, 'Jane');
  assert.ok(!JSON.stringify(out).includes('"value":"x'));
  assert.equal(out.url, 'https://example.com/signup');
});

test('password, card, one-time code, identity and bank fields are excluded, hidden and disabled ones ignored', () => {
  const f = {};
  const ok = control('input', { form: f }, 'Company');
  const ok2 = control('input', { form: f, type: 'email' }, 'Email');
  const pwd = control('input', { form: f, type: 'password', value: 'hunter2' }, 'Password');
  const cc = control('input', { form: f, autocomplete: 'cc-number' }, 'Number');
  const cvv = control('input', { form: f, name: 'cvv' }, 'Security');
  const otp = control('input', { form: f, autocomplete: 'one-time-code' }, 'Code');
  const ssn = control('input', { form: f, name: 'ssn' }, 'Social');
  const passport = control('input', { form: f }, 'Passport number');
  const iban = control('input', { form: f }, 'IBAN');
  const hidden = control('input', { form: f, type: 'hidden', value: 'csrf' });
  const off = control('input', { form: f, disabled: true }, 'Disabled');
  const ro = control('input', { form: f, readOnly: true }, 'Read only');
  const invisible = control('input', { form: f, visible: false }, 'Invisible');
  const submit = control('input', { form: f, type: 'submit', value: 'Send' });
  install([ok, ok2, pwd, cc, cvv, otp, ssn, passport, iban, hidden, off, ro, invisible, submit]);
  const out = formTool('extract');
  assert.deepEqual(out.fields.map((x) => x.label), ['Company', 'Email']);
  assert.deepEqual(out.excluded.map((x) => x.reason).sort(), ['identity', 'identity', 'password', 'payment', 'payment', 'payment', 'secret']);
  assert.ok(!JSON.stringify(out).includes('hunter2'));
  assert.ok(!JSON.stringify(out).includes('csrf'));
});

test('a field that already has a value is left alone and counted, its value is not sent', () => {
  const f = {};
  const a = control('input', { form: f, value: 'Already here' }, 'City');
  const b = control('input', { form: f }, 'Street');
  const c = control('input', { form: f }, 'Zip');
  install([a, b, c]);
  const out = formTool('extract');
  assert.equal(out.skipped, 1);
  assert.deepEqual(out.fields.map((x) => x.label), ['Street', 'Zip']);
  assert.ok(!JSON.stringify(out).includes('Already here'));
});

test('radios become one field with their options, and only the biggest form is read', () => {
  const f = {};
  const g = {};
  const r1 = control('input', { form: f, type: 'radio', name: 'plan', value: 'free' }, 'Free');
  const r2 = control('input', { form: f, type: 'radio', name: 'plan', value: 'pro' }, 'Pro');
  const t1 = control('input', { form: f }, 'Name');
  const search = control('input', { form: g, type: 'search' }, 'Search');
  install([search, r1, r2, t1]);
  const out = formTool('extract');
  assert.deepEqual(out.fields.map((x) => [x.type, x.label]), [['text', 'Name'], ['radio', 'plan']]);
  assert.deepEqual(out.fields[1].options, [{ value: 'free', label: 'Free' }, { value: 'pro', label: 'Pro' }]);
});

test('detect counts the fillable fields; nothing is stored on the elements', () => {
  const f = {};
  install([control('input', { form: f }, 'A'), control('input', { form: f }, 'B'), control('input', { form: f, type: 'password' }, 'P')]);
  assert.deepEqual(formTool('detect'), { count: 2 });
});

test('apply fills with highlight and events, restore puts the original values back', () => {
  const f = {};
  const name = control('input', { form: f }, 'Name');
  name.style.outline = '1px dotted red';
  const country = control('select', { form: f, options: [option('', ''), option('fr', 'France')] }, 'Country');
  const news = control('input', { form: f, type: 'checkbox' }, 'News');
  const r1 = control('input', { form: f, type: 'radio', name: 'plan', value: 'free' }, 'Free');
  const r2 = control('input', { form: f, type: 'radio', name: 'plan', value: 'pro' }, 'Pro');
  install([name, country, news, r1, r2]);
  const { fields } = formTool('extract');
  const id = (label) => fields.find((x) => x.label === label).id;
  const out = formTool('apply', [{ id: id('Name'), value: 'Timon' }, { id: id('Country'), value: 'fr' }, { id: id('News'), value: true }, { id: id('plan'), value: 'pro' }, { id: 'f99', value: 'x' }]);
  assert.deepEqual(out.missing, ['f99']);
  assert.equal(out.applied.length, 4);
  assert.equal(name.value, 'Timon');
  assert.equal(country.value, 'fr');
  assert.equal(news.checked, true);
  assert.equal(r2.checked, true);
  assert.equal(r1.checked, false);
  assert.match(name.style.outline, /solid/);
  assert.deepEqual(name.events, ['input', 'change']);
  // Nothing was submitted: no submit / click on anything.
  assert.ok(![name, country, news, r1, r2].some((e) => e.events.includes('submit') || e.events.includes('click')));

  const back = formTool('restore', [id('Name')]);
  assert.deepEqual(back.restored, [id('Name')]);
  assert.equal(name.value, '');
  assert.equal(name.style.outline, '1px dotted red');
  assert.equal(country.value, 'fr'); // only the asked field came back
  assert.deepEqual(formTool('restore', null).restored.sort(), [id('Country'), id('News'), id('plan')].sort());
  assert.equal(country.value, '');
  assert.equal(news.checked, false);
  assert.equal(r2.checked, false);
});

test('apply refuses a select value that is not an option, and a field that left the page', () => {
  const f = {};
  const country = control('select', { form: f, options: [option('', ''), option('fr', 'France')] }, 'Country');
  const name = control('input', { form: f }, 'Name');
  install([country, name]);
  const { fields } = formTool('extract');
  name.isConnected = false;
  const out = formTool('apply', [{ id: fields[0].id, value: 'zz' }, { id: fields[1].id, value: 'x' }]);
  assert.deepEqual(out.applied, []);
  assert.equal(out.missing.length, 2);
  assert.equal(country.value, '');
});

test('after a new extract the old ids no longer reach the page', () => {
  const f = {};
  const a = control('input', { form: f }, 'A');
  install([a, control('input', { form: f }, 'B')]);
  formTool('extract');
  formTool('apply', [{ id: 'f1', value: 'x' }]);
  formTool('extract');
  assert.deepEqual(formTool('restore', ['f1']).restored, []);
});
