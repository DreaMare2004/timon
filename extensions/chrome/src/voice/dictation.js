// Dictation: the state of the microphone button and what it turns into text. The recognizer (the browser's
// Web Speech API) is injected, so the states are testable without a microphone.
//
//   engine.start({ lang }) / engine.stop() / engine.abort()
//   the engine calls back: onResult(text, isFinal), onEnd(), onError(code)
//
// States: 'idle' -> 'starting' (permission or recognizer warming up) -> 'listening' -> 'idle'.
// A press that is held records while held; a short tap switches it on and the next tap switches it off.

export const HOLD_MS = 450;

/** Maps the recognizer's error code to what the person can do about it. */
export function dictationFailure(code) {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'denied';
    case 'no-speech':
    case 'aborted':
      return 'silent';
    case 'audio-capture':
      return 'noMic';
    case 'network':
      return 'network';
    default:
      return 'failed';
  }
}

export function createDictation({ createEngine, lang, now = Date.now, onState = () => {}, onTranscript = () => {}, onFailure = () => {} }) {
  let state = 'idle';
  let engine = null;
  let pressedAt = 0;
  let wasListening = false;
  let heard = '';

  const set = (next) => { if (next !== state) { state = next; onState(next); } };

  function begin() {
    set('starting');
    heard = '';
    let started = false;
    engine = createEngine({
      onStart: () => { started = true; set('listening'); },
      onResult: (text, isFinal) => { heard = text; onTranscript(text, isFinal); },
      onEnd: () => { engine = null; set('idle'); },
      onError: (code) => {
        const kind = dictationFailure(code);
        // Silence ends the session quietly; every other error is told.
        if (kind !== 'silent') onFailure(kind, started);
      },
    });
    try {
      engine.start({ lang });
    } catch {
      engine = null;
      set('idle');
      onFailure('failed', false);
    }
  }

  function end() {
    if (!engine) return set('idle');
    engine.stop();
  }

  return {
    get state() { return state; },
    get heard() { return heard; },
    /** The button went down. */
    press() {
      pressedAt = now();
      wasListening = state !== 'idle';
      if (state === 'idle') begin();
    },
    /** The button came up: a held press stops here; a tap leaves it on, or switches it off when it already was. */
    release() {
      const held = now() - pressedAt >= HOLD_MS;
      if (wasListening) end();
      else if (held) end();
      wasListening = false;
    },
    /** The view is leaving or the person turned dictation off. */
    cancel() {
      engine?.abort();
      engine = null;
      set('idle');
    },
  };
}

/** The browser's recognizer as an engine, or null when this browser has none. */
export function webSpeechEngineFactory(globalObject = globalThis) {
  const Recognition = globalObject.SpeechRecognition ?? globalObject.webkitSpeechRecognition;
  if (!Recognition) return null;
  return (handlers) => {
    const rec = new Recognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.onstart = () => handlers.onStart();
    rec.onresult = (event) => {
      let text = '';
      let isFinal = true;
      for (let i = 0; i < event.results.length; i++) {
        text += event.results[i][0].transcript;
        if (!event.results[i].isFinal) isFinal = false;
      }
      handlers.onResult(text.trim(), isFinal);
    };
    rec.onerror = (event) => handlers.onError(event.error);
    rec.onend = () => handlers.onEnd();
    return {
      start: ({ lang }) => { rec.lang = lang; rec.start(); },
      stop: () => rec.stop(),
      abort: () => rec.abort(),
    };
  };
}
