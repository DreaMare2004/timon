// The reading queue: one answer is spoken at a time, piece by piece. The next piece is fetched while the
// current one plays. The audio and the daemon call are injected, so the logic runs without a browser.
//
//   fetchAudio(text, signal) -> Promise<Blob>
//   player.play(blob)        -> { done: Promise<void>, stop() }   (done resolves at the end or after stop())
//
// State of an answer: 'idle' | 'loading' (waiting for its first audio) | 'playing'.

import { speakableText, splitSpeech } from './speakable.js';

export function createSpeechQueue({ fetchAudio, player, onChange = () => {}, onError = () => {} }) {
  const items = [];
  let current = null; // { id, pieces, state, abort, playing }
  let running = false;

  const stateOf = (id) => (current?.id === id ? current.state : 'idle');
  const emit = () => onChange();

  async function runItem(item) {
    const prefetch = (i) => (i < item.pieces.length ? fetchAudio(item.pieces[i], item.abort.signal) : null);
    let next = prefetch(0);
    // A rejected prefetch not yet awaited must not be reported as unhandled.
    next?.catch(() => {});
    for (let i = 0; i < item.pieces.length; i++) {
      const audio = await next;
      if (item.abort.signal.aborted) return;
      next = prefetch(i + 1);
      next?.catch(() => {});
      item.state = 'playing';
      emit();
      item.playing = player.play(audio);
      await item.playing.done;
      item.playing = null;
      if (item.abort.signal.aborted) return;
    }
  }

  async function drain() {
    if (running) return;
    running = true;
    while (items.length) {
      const item = items.shift();
      current = { ...item, state: 'loading', abort: new AbortController(), playing: null };
      emit();
      try {
        await runItem(current);
      } catch (err) {
        if (!current.abort.signal.aborted) onError(err, item.id);
      }
      current = null;
      emit();
    }
    running = false;
  }

  function stop() {
    items.length = 0;
    if (current) {
      current.abort.abort();
      current.playing?.stop();
    }
  }

  function add(id, markdown) {
    const pieces = splitSpeech(speakableText(markdown));
    if (!pieces.length) return false;
    items.push({ id, pieces });
    drain();
    return true;
  }

  return {
    stateOf,
    /** Speaks this answer now, in place of whatever is playing. */
    play(id, markdown) {
      stop();
      return add(id, markdown);
    },
    /** Speaks this answer after the ones already queued (automatic reading). */
    enqueue: add,
    /** Stops what plays and empties the queue. */
    stop,
    get busy() { return current !== null || items.length > 0; },
  };
}
