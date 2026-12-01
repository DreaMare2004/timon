import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createJournal, planUndo, safeUrl, crc32, zip, buildReport, MAX_ENTRIES, MAX_THUMB_CHARS, MAX_THUMBS_CHARS, MAX_AGE_MS } from '../src/lend/journal.js';

const base = { tab: 1, action: 'click', ok: true, urlBefore: 'https://a.test/x?token=1', urlAfter: 'https://a.test/y#frag' };

test('an entry keeps the address without its query and fragment, and no typed text', () => {
  const j = createJournal();
  j.record({ ...base, action: 'type', target: { chars: 5, label: 'Search' }, undo: { kind: 'value', key: 'u1', value: 'old' } });
  const [e] = j.entries();
  assert.equal(e.urlBefore, 'https://a.test/x');
  assert.equal(e.urlAfter, 'https://a.test/y');
  assert.equal(JSON.stringify({ ...e, undo: undefined, rawBefore: undefined, rawAfter: undefined }).includes('token'), false);
  assert.equal(safeUrl('chrome://settings'), '');
  assert.equal(safeUrl('nonsense'), '');
});

test('captures are capped one by one, in total, and the oldest go first; entries are capped and expire', () => {
  let t = 1_000_000;
  const j = createJournal({ now: () => t });
  j.record({ ...base, thumb: 'x'.repeat(MAX_THUMB_CHARS + 1) });
  assert.equal(j.entries()[0].thumb, null);
  const each = MAX_THUMB_CHARS;
  const n = Math.ceil(MAX_THUMBS_CHARS / each) + 2;
  for (let i = 0; i < n; i += 1) j.record({ ...base, thumb: 'x'.repeat(each) });
  const total = j.entries().reduce((a, e) => a + (e.thumb?.length ?? 0), 0);
  assert.ok(total <= MAX_THUMBS_CHARS);
  assert.equal(j.entries().at(-1).thumb?.length, each, 'the newest capture stays');
  assert.equal(j.entries()[1].thumb, null, 'an old one was dropped');
  for (let i = 0; i < MAX_ENTRIES + 20; i += 1) j.record(base);
  assert.equal(j.entries().length, MAX_ENTRIES);
  t += MAX_AGE_MS + 1;
  j.purge();
  assert.equal(j.entries().length, 0);
});

test('clear empties the journal and tells the listener', () => {
  const seen = [];
  const j = createJournal({ onChange: (e) => seen.push(e) });
  j.record(base);
  j.clear();
  assert.equal(j.entries().length, 0);
  assert.equal(seen.at(-1), null);
});

test('reads, failures and undone steps are never what "undo" targets', () => {
  const j = createJournal();
  j.record({ ...base, action: 'navigate', undo: { kind: 'back' } });
  j.record({ ...base, action: 'snapshot' });
  j.record({ ...base, action: 'scroll' });
  j.record({ ...base, action: 'click', ok: false, error: 'stale_ref', undo: { kind: 'back' } });
  assert.equal(planUndo(j.entries()).entry.action, 'navigate');
  assert.equal(planUndo(j.entries()).undo.kind, 'back');
  j.markUndone(planUndo(j.entries()).entry.id);
  assert.equal(planUndo(j.entries()), null);
});

test('a step that cannot be undone is explained, not skipped', () => {
  const j = createJournal();
  j.record({ ...base, action: 'navigate', undo: { kind: 'back' } });
  j.record({ ...base, action: 'press', undo: { kind: 'none', reason: 'press' } });
  const plan = planUndo(j.entries());
  assert.equal(plan.blocked, 'press');
  assert.equal(plan.entry.action, 'press');
});

test('crc32 matches the standard check value', () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
});

// A tiny reader of the archive: the central directory, then each stored file with its checksum checked.
function unzip(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = bytes.length - 22;
  assert.equal(v.getUint32(end, true), 0x06054b50);
  const count = v.getUint16(end + 10, true);
  let at = v.getUint32(end + 16, true);
  const out = {};
  for (let i = 0; i < count; i += 1) {
    assert.equal(v.getUint32(at, true), 0x02014b50);
    const crc = v.getUint32(at + 16, true); const size = v.getUint32(at + 24, true);
    const nameLen = v.getUint16(at + 28, true); const local = v.getUint32(at + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLen));
    const dataAt = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
    const data = bytes.subarray(dataAt, dataAt + size);
    assert.equal(crc32(data), crc, name);
    out[name] = data;
    at += 46 + nameLen;
  }
  return out;
}

test('the report is a ZIP with report.md and one JPEG per capture; typed text is not in it', () => {
  const j = createJournal({ now: () => Date.UTC(2026, 10, 28, 10, 0, 0) });
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]).toString('base64');
  j.record({ ...base, action: 'navigate', thumb: jpeg, undo: { kind: 'back' } });
  j.record({ ...base, action: 'type', target: { chars: 6, label: 'Email' }, undo: { kind: 'value', key: 'u1', value: 'secret-old' } });
  const labels = { title: (a) => `What ${a} did`, generated: 'Generated', privacy: 'Local only.', at: 'Time', failed: 'Failed', undone: 'Undone', before: 'Before', after: 'After', capture: 'Capture' };
  const r = buildReport(j.entries(), { agent: 'my agent', words: (e) => `${e.action}`, labels });
  assert.match(r.name, /^timon-my_agent-\d{8}-\d{4}\.zip$/);
  const files = unzip(zip(r.files));
  assert.deepEqual(Object.keys(files).sort(), ['captures/step-01.jpg', 'report.md']);
  assert.deepEqual([...files['captures/step-01.jpg']], [0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
  const md = new TextDecoder().decode(files['report.md']);
  assert.match(md, /# What my agent did/);
  assert.match(md, /!\[Capture 1\]\(captures\/step-01\.jpg\)/);
  assert.equal(md.includes('secret-old'), false);
  assert.equal(md.includes('token=1'), false);
});
