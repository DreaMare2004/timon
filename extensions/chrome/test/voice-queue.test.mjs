import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSpeechQueue } from '../src/voice/speech-queue.js';
import { speakableText, splitSpeech } from '../src/voice/speakable.js';
import { normalizePrefs, savePrefs, loadPrefs, VOICE_KEY } from '../src/voice/prefs.js';

const tick = () => new Promise((r) => setTimeout(r, 0));

// A player whose pieces end when the test says so.
function rig() {
  const fetched = [];
  const played = [];
  const ends = [];
  const changes = [];
  const errors = [];
  const queue = createSpeechQueue({
    fetchAudio: async (text) => { fetched.push(text); if (text.includes('boom')) throw new Error('down'); return text; },
    player: { play: (blob) => {
      played.push(blob);
      let finish;
      const done = new Promise((r) => { finish = r; });
      ends.push(finish);
      return { done, stop: () => finish() };
    } },
    onChange: () => changes.push(true),
    onError: (e, id) => errors.push([id, e.message]),
  });
  return { queue, fetched, played, ends, changes, errors };
}

test('speakableText keeps what is said: no code, links by their label, no markup', () => {
  const md = '# Title\n\nSome **bold** and `code` with [a link](https://x.test).\n\n```js\nconst a = 1;\n```\n\n- one\n- two\n\n> quote\n\n![img](u.png) see https://x.test/page';
  assert.equal(speakableText(md), 'Title\nSome bold and code with a link.\none\ntwo\nquote\nsee');
  assert.equal(speakableText(''), '');
  assert.equal(speakableText('```\nunfinished block'), '');
});

test('splitSpeech cuts on sentences, then on spaces, never above the limit', () => {
  assert.deepEqual(splitSpeech('One. Two. Three.', 100), ['One. Two. Three.']);
  assert.deepEqual(splitSpeech('One. Two. Three.', 9), ['One. Two.', 'Three.']);
  const long = 'word '.repeat(50).trim();
  const pieces = splitSpeech(long, 40);
  assert.ok(pieces.length > 1 && pieces.every((p) => p.length <= 40));
  assert.equal(pieces.join(' '), long);
  assert.deepEqual(splitSpeech('  \n '), []);
});

test('an answer plays piece by piece and the next piece is fetched while one plays', async () => {
  const { queue, fetched, played, ends } = rig();
  assert.equal(queue.play('a', 'Alpha. Beta.'), true);
  await tick();
  assert.equal(queue.stateOf('a'), 'playing');
  assert.equal(played.length, 1);
  ends[0]();
  await tick();
  assert.equal(queue.stateOf('a'), 'idle');
  assert.deepEqual(fetched, ['Alpha. Beta.']);
});

test('a long answer is read in several pieces, in order', async () => {
  const { queue, fetched, played, ends } = rig();
  const text = `${'a'.repeat(400)}. ${'b'.repeat(400)}.`;
  queue.play('x', text);
  await tick();
  assert.equal(fetched.length, 2, 'the second piece is prefetched during the first');
  assert.equal(played.length, 1);
  ends[0]();
  await tick();
  assert.equal(played.length, 2);
  assert.ok(played[1].startsWith('b'));
  ends[1]();
  await tick();
  assert.equal(queue.stateOf('x'), 'idle');
  assert.equal(queue.busy, false);
});

test('play replaces what is playing; enqueue waits its turn', async () => {
  const { queue, played, ends } = rig();
  queue.play('a', 'First.');
  await tick();
  queue.enqueue('b', 'Second.');
  assert.equal(queue.stateOf('b'), 'idle', 'queued, not yet current');
  ends[0]();
  await tick();
  assert.equal(queue.stateOf('b'), 'playing');
  queue.play('c', 'Third.');
  await tick();
  assert.equal(queue.stateOf('b'), 'idle');
  assert.equal(queue.stateOf('c'), 'playing');
  assert.deepEqual(played, ['First.', 'Second.', 'Third.']);
});

test('stop silences the current answer and empties the queue', async () => {
  const { queue, played } = rig();
  queue.play('a', 'First.');
  queue.enqueue('b', 'Second.');
  await tick();
  queue.stop();
  await tick();
  assert.equal(queue.busy, false);
  assert.equal(queue.stateOf('a'), 'idle');
  assert.deepEqual(played, ['First.']);
});

test('a failing fetch is reported once with the answer it belongs to, and the queue moves on', async () => {
  const { queue, errors, played, ends } = rig();
  queue.play('bad', 'boom.');
  queue.enqueue('ok', 'Fine.');
  await tick();
  await tick();
  assert.deepEqual(errors, [['bad', 'down']]);
  assert.equal(played.length, 1);
  ends[0]();
  await tick();
  assert.equal(queue.busy, false);
});

test('an answer with nothing to say is not queued', () => {
  const { queue } = rig();
  assert.equal(queue.play('a', '```\ncode only\n```'), false);
  assert.equal(queue.busy, false);
});

test('preferences fall back to the defaults on anything unexpected, and round-trip', async () => {
  assert.deepEqual(normalizePrefs(undefined), { dictation: 'ask', autoplay: false });
  assert.deepEqual(normalizePrefs({ dictation: 'maybe', autoplay: 'yes' }), { dictation: 'ask', autoplay: false });
  const store = {};
  const storage = { get: async (k) => ({ [k]: store[k] }), set: async (o) => Object.assign(store, o) };
  await savePrefs({ dictation: 'on', autoplay: true, extra: 1 }, storage);
  assert.deepEqual(store[VOICE_KEY], { dictation: 'on', autoplay: true });
  assert.deepEqual(await loadPrefs(storage), { dictation: 'on', autoplay: true });
});

test('every message the voice UI can show exists in both languages, and the microphone page is complete', async () => {
  const { readFileSync, existsSync } = await import('node:fs');
  const { join, dirname } = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const { dictationFailure } = await import('../src/voice/dictation.js');
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const page = readFileSync(join(root, 'src/mic.html'), 'utf8');
  const wanted = new Set([...page.matchAll(/data-i18n="(\w+)"/g)].map((m) => m[1]));
  for (const code of ['not-allowed', 'service-not-allowed', 'audio-capture', 'network', 'anything']) wanted.add(`micFailed_${dictationFailure(code)}`);
  wanted.add('micFailed_unsupported');
  for (const m of readFileSync(join(root, 'src/mic.js'), 'utf8').matchAll(/t\('(\w+)'/g)) wanted.add(m[1]);
  assert.ok(existsSync(join(root, 'src/mic.js')));
  for (const lang of ['en', 'fr']) {
    const messages = JSON.parse(readFileSync(join(root, `_locales/${lang}/messages.json`), 'utf8'));
    for (const key of wanted) assert.ok(messages[key]?.message, `${lang} lacks ${key}`);
  }
});
