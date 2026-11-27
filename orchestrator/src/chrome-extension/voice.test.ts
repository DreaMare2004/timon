/** The piper relay: what it sends, and how its failures are told apart. No network: `fetch` is a stand-in. */
import '../test-home.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { piperSynthesizer, SynthesisError, DEFAULT_VOICE, DEFAULT_SPEAKER } = await import('./voice.js');

test('posts the text with the default voice and returns the audio bytes', async () => {
  let seen: { url: string; body: unknown } | null = null;
  const fake = (async (url: string, init: RequestInit) => {
    seen = { url, body: JSON.parse(String(init.body)) };
    return new Response(new Uint8Array([1, 2, 3]), { status: 200 });
  }) as unknown as typeof fetch;
  const wav = await piperSynthesizer('http://127.0.0.1:5000/', fake)('hello');
  assert.deepEqual([...wav], [1, 2, 3]);
  assert.deepEqual(seen, { url: 'http://127.0.0.1:5000/synthesize', body: { text: 'hello', voice: DEFAULT_VOICE, speaker: DEFAULT_SPEAKER } });
});

test('an unreachable service is "unavailable", an error answer is "failed"', async () => {
  const refused = (async () => { throw new TypeError('fetch failed'); }) as unknown as typeof fetch;
  await assert.rejects(piperSynthesizer('http://x', refused)('hi'), (e: unknown) => e instanceof SynthesisError && e.code === 'unavailable');
  const broken = (async () => new Response('no', { status: 500 })) as unknown as typeof fetch;
  await assert.rejects(piperSynthesizer('http://x', broken)('hi'), (e: unknown) => e instanceof SynthesisError && e.code === 'failed');
});
