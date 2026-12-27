/** Waiting: for a delay, for a turn in one place, for a platform that says to slow down. */
import { isDriverError } from './driver.js';

/** Resolves after `ms`, or as soon as the signal aborts. Never rejects. */
export function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal?.aborted) { resolve(); return; }
    const done = () => { clearTimeout(timer); signal?.removeEventListener('abort', done); resolve(); };
    const timer = setTimeout(done, ms);
    signal?.addEventListener('abort', done, { once: true });
  });
}

/** Repeats what a platform refused for now, as long as the waits it asks for stay short: past that, Timon's own retry is better. */
export async function patiently<T>(work: () => Promise<T>, options: { maxWaitMs: number; signal?: AbortSignal }): Promise<T> {
  let left = options.maxWaitMs;
  for (;;) {
    try { return await work(); }
    catch (error) {
      if (!isDriverError(error, 'rate_limited')) throw error;
      const wait = Math.max(250, error.retryAfterMs ?? 1_000);
      if (wait > left) throw error;
      left -= wait;
      await sleep(wait, options.signal);
      if (options.signal?.aborted) throw error;
    }
  }
}

/** One message at a time in one place, and never two closer than `everyMs`: what every platform asks of a bot. */
export class Pace {
  readonly #last = new Map<string, Promise<void>>();
  constructor(private readonly everyMs: number) {}

  async run<T>(place: string, work: () => Promise<T>, signal?: AbortSignal): Promise<T> {
    const before = this.#last.get(place) ?? Promise.resolve();
    let release!: () => void;
    const mine = new Promise<void>((resolve) => { release = resolve; });
    this.#last.set(place, mine);
    await before;
    try { return await work(); }
    finally {
      void sleep(this.everyMs, signal).then(() => {
        release();
        if (this.#last.get(place) === mine) this.#last.delete(place);
      });
    }
  }
}
