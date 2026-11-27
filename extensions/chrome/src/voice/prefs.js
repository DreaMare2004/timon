// What the person chose about voice, kept on this machine.
//   dictation: 'ask' (not decided: the first press explains and asks) | 'on' | 'off'
//   autoplay:  read each finished answer aloud without a click

export const VOICE_KEY = 'timon.voice';
export const DEFAULT_PREFS = { dictation: 'ask', autoplay: false };

/** A stored value reduced to what is allowed: anything else falls back to the default. */
export function normalizePrefs(stored) {
  return {
    dictation: ['ask', 'on', 'off'].includes(stored?.dictation) ? stored.dictation : DEFAULT_PREFS.dictation,
    autoplay: stored?.autoplay === true,
  };
}

export async function loadPrefs(storage = chrome.storage.local) {
  return normalizePrefs((await storage.get(VOICE_KEY))[VOICE_KEY]);
}

export async function savePrefs(prefs, storage = chrome.storage.local) {
  const clean = normalizePrefs(prefs);
  await storage.set({ [VOICE_KEY]: clean });
  return clean;
}
