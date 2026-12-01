// Voice in the thread: the microphone button (dictation into the composer), the listen button of each answer,
// the automatic reading, and the small panel where the person decides what runs. The logic is in ../voice/.
import * as api from '../api.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';
import { el } from './dom.js';
import { state } from './state.js';
import { createDictation, webSpeechEngineFactory } from '../voice/dictation.js';
import { createSpeechQueue } from '../voice/speech-queue.js';
import { loadPrefs, savePrefs, DEFAULT_PREFS } from '../voice/prefs.js';

// One queue for the whole panel: two answers never speak over each other, even across threads.
let prefs = { ...DEFAULT_PREFS };
let prefsLoaded = null;
let ttsKnown = null; // Promise<boolean>, asked once per connection
const listeners = new Set();
const changed = () => { for (const fn of listeners) fn(); };

const audioPlayer = {
  play(blob) {
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    let finish;
    const done = new Promise((resolve) => { finish = resolve; });
    const release = () => { URL.revokeObjectURL(url); finish(); };
    audio.addEventListener('ended', release);
    audio.addEventListener('error', release);
    audio.play().catch(release);
    return { done, stop: () => { audio.pause(); release(); } };
  },
};

let reportError = () => {};
const queue = createSpeechQueue({
  fetchAudio: (text, signal) => api.speak(state.conn, text, signal),
  player: audioPlayer,
  onChange: changed,
  onError: (err) => reportError(err),
});

export function loadVoicePrefs() {
  prefsLoaded ??= loadPrefs().then((p) => { prefs = p; return p; }).catch(() => prefs);
  return prefsLoaded;
}
export const currentPrefs = () => prefs;
async function update(patch) {
  prefs = await savePrefs({ ...prefs, ...patch });
  changed();
}

/** Whether this daemon can read aloud; the answer is kept for the life of the panel. */
export function ttsAvailable() {
  ttsKnown ??= api.voiceAvailable(state.conn).catch(() => false);
  return ttsKnown;
}

/** A thread opens: what the previous one drew is gone, so its listeners go; nothing keeps speaking over the new view. */
export function resetVoiceView() {
  listeners.clear();
  queue.stop();
  ttsKnown = null;
}
window.addEventListener('pagehide', () => queue.stop());

export const stopSpeaking = () => queue.stop();

/** What the thread does when reading fails: it shows a note. */
export function onSpeechError(fn) { reportError = fn; }

/** The listen / stop button under an answer. It is hidden until the daemon is known to have a voice. */
export function listenButton(id, text) {
  const btn = el('button', { type: 'button', class: 'icon-btn small listen', hidden: '' });
  btn.hidden = true;
  const paint = () => {
    const s = queue.stateOf(id);
    const active = s !== 'idle';
    btn.replaceChildren(icon(active ? 'stop' : 'speaker'));
    const label = t(active ? 'stopListening' : 'listen');
    btn.title = label;
    btn.setAttribute('aria-label', label);
    btn.dataset.state = s;
  };
  btn.addEventListener('click', () => { if (queue.stateOf(id) === 'idle') queue.play(id, text); else queue.stop(); });
  listeners.add(paint);
  paint();
  ttsAvailable().then((ok) => { btn.hidden = !ok; });
  return { node: btn, dispose: () => listeners.delete(paint) };
}

/** Reads a finished answer aloud when the person asked for that. */
export async function autoplay(id, text) {
  await loadVoicePrefs();
  if (prefs.autoplay && await ttsAvailable()) queue.enqueue(id, text);
}

/**
 * The microphone button. `input` is the composer's textarea: what is heard is written into it (interim words
 * included, replaced as they firm up), after what was already typed. `ask` shows the consent card the first time.
 */
export function createMic({ input, note, ask }) {
  const makeEngine = webSpeechEngineFactory();
  const btn = el('button', { type: 'button', class: 'btn tool mic', id: 'mic' }, icon('mic'));
  let base = '';
  const label = (s) => {
    const key = s === 'idle' ? 'micStart' : s === 'starting' ? 'micStarting' : 'micStop';
    btn.title = t(key);
    btn.setAttribute('aria-label', t(key));
    btn.setAttribute('aria-pressed', String(s === 'listening'));
    btn.dataset.state = s;
  };
  const dictation = createDictation({
    createEngine: makeEngine ?? (() => { throw new Error('no recognizer'); }),
    lang: chrome.i18n.getUILanguage(),
    onState: label,
    onTranscript: (text) => { input.value = base && text ? `${base} ${text}` : base || text; },
    onFailure: (kind) => {
      if (kind === 'denied') return openMicPermission(note);
      note(t(`micFailed_${kind}`));
    },
  });
  label('idle');
  const start = async () => {
    await loadVoicePrefs();
    if (!makeEngine) return note(t('micFailed_unsupported'));
    if (prefs.dictation !== 'on') {
      // Dictation goes through the browser's recognizer, which may use a remote service: the person says yes first.
      const accepted = await ask();
      if (!accepted) return;
    }
    base = input.value.trim();
    dictation.press();
  };
  // Pointer or keyboard, the same two moments: down starts (or stops a running dictation), up ends a held press.
  const down = () => { if (dictation.state === 'idle') start(); else dictation.press(); };
  btn.addEventListener('pointerdown', (e) => { if (e.button === 0) down(); });
  btn.addEventListener('pointerup', () => dictation.release());
  btn.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) down(); } });
  btn.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') dictation.release(); });
  return { node: btn, cancel: () => dictation.cancel() };
}

/** Opens the page that asks for the microphone, and says so. */
function openMicPermission(note) {
  note(t('micFailed_denied'));
  chrome.tabs.create({ url: chrome.runtime.getURL('src/mic.html') }).catch(() => {});
}

/** The consent card: what dictation uses, and the two choices. Resolves to true when the person accepts. */
export function consentCard(thread) {
  return new Promise((resolve) => {
    const finish = async (accepted) => {
      card.remove();
      await update({ dictation: accepted ? 'on' : 'off' });
      resolve(accepted);
    };
    const card = el('div', { class: 'notice consent', role: 'group', 'aria-label': t('dictationConsentTitle') },
      icon('mic'),
      el('div', {},
        el('strong', {}, t('dictationConsentTitle')),
        el('div', {}, t('dictationConsentBody')),
        el('div', { class: 'actions' },
          el('button', { type: 'button', class: 'btn primary small', onclick: () => finish(true) }, t('dictationUse')),
          el('button', { type: 'button', class: 'btn ghost small', onclick: () => finish(false) }, t('dictationRefuse')))));
    thread.append(card);
    thread.scrollTop = thread.scrollHeight;
  });
}

/** The panel with the two switches: dictation and automatic reading. */
export function voiceSettings() {
  const box = el('div', { class: 'voice-settings', hidden: '' });
  box.hidden = true;
  const row = (labelKey, hintKey, read, write) => {
    const input = el('input', { type: 'checkbox', role: 'switch' });
    input.addEventListener('change', () => write(input.checked));
    const sync = () => { input.checked = read(); };
    listeners.add(sync);
    sync();
    return el('label', { class: 'switch-row' }, input, el('span', {}, el('span', { class: 'switch-title' }, t(labelKey)), el('span', { class: 'switch-hint' }, t(hintKey))));
  };
  box.append(
    row('dictationSwitch', 'dictationHint', () => prefs.dictation === 'on', (on) => update({ dictation: on ? 'on' : 'off' })),
    row('autoplaySwitch', 'autoplayHint', () => prefs.autoplay, (on) => { update({ autoplay: on }); if (!on) stopSpeaking(); }),
  );
  loadVoicePrefs().then(changed);
  return box;
}
