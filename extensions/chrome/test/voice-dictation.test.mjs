import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDictation, dictationFailure, webSpeechEngineFactory, HOLD_MS } from '../src/voice/dictation.js';

// A recognizer the test drives by hand.
function setup() {
  const log = { states: [], texts: [], failures: [] };
  let handlers;
  const calls = [];
  let clock = 1000;
  const dictation = createDictation({
    lang: 'fr',
    now: () => clock,
    createEngine: (h) => {
      handlers = h;
      return { start: (o) => calls.push(['start', o.lang]), stop: () => calls.push(['stop']), abort: () => calls.push(['abort']) };
    },
    onState: (s) => log.states.push(s),
    onTranscript: (text, final) => log.texts.push([text, final]),
    onFailure: (kind, started) => log.failures.push([kind, started]),
  });
  return { dictation, log, calls, fire: () => handlers, tick: (ms) => { clock += ms; } };
}

test('a tap switches the microphone on, the next tap off', () => {
  const { dictation, log, calls, fire, tick } = setup();
  dictation.press();
  assert.equal(dictation.state, 'starting');
  fire().onStart();
  assert.equal(dictation.state, 'listening');
  tick(80);
  dictation.release(); // short tap: stays on
  assert.equal(dictation.state, 'listening');
  tick(3000);
  dictation.press();
  tick(60);
  dictation.release();
  assert.deepEqual(calls, [['start', 'fr'], ['stop']]);
  fire().onEnd();
  assert.deepEqual(log.states, ['starting', 'listening', 'idle']);
});

test('a held press records while held and stops on release', () => {
  const { dictation, calls, fire, tick } = setup();
  dictation.press();
  fire().onStart();
  tick(HOLD_MS + 50);
  dictation.release();
  assert.deepEqual(calls, [['start', 'fr'], ['stop']]);
  fire().onEnd();
  assert.equal(dictation.state, 'idle');
});

test('the transcript is passed on as it grows, interim then final', () => {
  const { dictation, log, fire } = setup();
  dictation.press();
  fire().onStart();
  fire().onResult('bonjour', false);
  fire().onResult('bonjour tout le monde', true);
  assert.deepEqual(log.texts, [['bonjour', false], ['bonjour tout le monde', true]]);
  assert.equal(dictation.heard, 'bonjour tout le monde');
});

test('errors are told by kind; silence ends quietly', () => {
  const { dictation, log, fire } = setup();
  dictation.press();
  fire().onError('not-allowed');
  fire().onEnd();
  assert.deepEqual(log.failures, [['denied', false]]);
  assert.equal(dictation.state, 'idle');
  dictation.press();
  fire().onStart();
  fire().onError('no-speech');
  fire().onEnd();
  assert.equal(log.failures.length, 1, 'no-speech is not an error');
  assert.deepEqual(['audio-capture', 'network', 'weird', 'aborted'].map(dictationFailure), ['noMic', 'network', 'failed', 'silent']);
});

test('an engine that throws on start leaves the button idle and reports it', () => {
  const log = [];
  const dictation = createDictation({
    lang: 'en', createEngine: () => ({ start() { throw new Error('busy'); }, stop() {}, abort() {} }),
    onFailure: (k) => log.push(k),
  });
  dictation.press();
  assert.equal(dictation.state, 'idle');
  assert.deepEqual(log, ['failed']);
});

test('cancel aborts the recognizer and returns to idle', () => {
  const { dictation, calls, fire } = setup();
  dictation.press();
  fire().onStart();
  dictation.cancel();
  assert.equal(dictation.state, 'idle');
  assert.deepEqual(calls.at(-1), ['abort']);
});

test('the Web Speech engine joins the results and reports a missing recognizer', () => {
  assert.equal(webSpeechEngineFactory({}), null);
  let rec;
  class Fake { constructor() { rec = this; } start() { this.started = true; } stop() {} abort() {} }
  const make = webSpeechEngineFactory({ webkitSpeechRecognition: Fake });
  const seen = [];
  const engine = make({ onStart() {}, onResult: (t, f) => seen.push([t, f]), onEnd() {}, onError() {} });
  engine.start({ lang: 'fr' });
  assert.equal(rec.lang, 'fr');
  assert.equal(rec.continuous, true);
  rec.onresult({ results: [Object.assign([{ transcript: 'salut ' }], { isFinal: true }), Object.assign([{ transcript: 'les amis' }], { isFinal: false })] });
  assert.deepEqual(seen, [['salut les amis', false]]);
});
