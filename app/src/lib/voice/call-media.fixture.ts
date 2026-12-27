/** A browser's audio, as far as a call uses it: what is captured, played and stopped can be read back. */
import type { TestContext } from 'node:test';

/** `ctx.realtime` of a package: `ring` is the word of the daemon that a call has something new. */
export function fakeRealtime() {
  const handlers = new Set<(payload: unknown) => void>();
  return {
    subscribe(topic: string, handler: (payload: unknown) => void) {
      if (topic !== 'changed') throw new Error(`unknown topic ${topic}`);
      handlers.add(handler);
      return () => { handlers.delete(handler); };
    },
    ring: (callId: string) => { for (const handler of [...handlers]) handler({ callId }); },
    heard: () => handlers.size,
  };
}
export type FakeRealtime = ReturnType<typeof fakeRealtime>;

export class FakeTrack extends EventTarget {
  readonly kind = 'audio';
  readonly label = 'Default';
  readonly muted = false;
  readyState: 'live' | 'ended' = 'live';
  #enabled = true;
  get enabled() { return this.#enabled; }
  set enabled(value: boolean) { this.#enabled = value; }
  /** What reaches whoever holds the stream. */
  get audible() { return this.#enabled && this.readyState === 'live'; }
  stop() { this.readyState = 'ended'; }
  unplug() { this.readyState = 'ended'; this.dispatchEvent(new Event('ended')); }
}

export class FakeStream {
  /** What the device opened, whatever the stream still holds. */
  readonly tracks: readonly FakeTrack[];
  readonly #held: Set<FakeTrack>;
  constructor(tracks: readonly FakeTrack[] = [new FakeTrack()]) { this.tracks = tracks; this.#held = new Set(tracks); }
  getTracks() { return [...this.#held]; }
  getAudioTracks() { return [...this.#held]; }
  addTrack(track: FakeTrack) { this.#held.add(track); }
  removeTrack(track: FakeTrack) { this.#held.delete(track); }
}

class FakeNode {
  connect() {}
  disconnect() {}
}

export class FakeSource extends FakeNode {
  buffer: { duration: number } | null = null;
  onended: (() => void) | null = null;
  startedAt: number | null = null;
  stopped = false;
  start(at: number) { this.startedAt = at; }
  stop() { this.stopped = true; }
  finish() { this.onended?.(); }
}

/** The window keeps one player from a call to the next, so from a test to the next. */
const elements: Array<{ paused: boolean; srcObject: unknown }> = [];

export function fakeMedia(t: TestContext) {
  const media = {
    streams: [] as FakeStream[],
    sources: [] as FakeSource[],
    contexts: [] as Array<{ state: string }>,
    worklets: [] as Array<{ port: { onmessage: ((message: { data: Float32Array }) => void) | null } }>,
    elements,
    cancelledVoices: 0,
    /** What `getUserMedia` answers. */
    ask: (): Promise<FakeStream> => Promise.resolve(new FakeStream()),
    locks: null as LockManager | null,
    install(key: string, value: unknown) {
      const saved = Object.getOwnPropertyDescriptor(globalThis, key);
      Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
      t.after(() => { if (saved) Object.defineProperty(globalThis, key, saved); else Reflect.deleteProperty(globalThis, key); });
    },
    /** One block off the audio thread, at 16 kHz. */
    speak(samples: Float32Array) { for (const worklet of media.worklets) worklet.port.onmessage?.({ data: samples }); },
  };
  class FakeContext {
    state = 'running';
    sampleRate = 16_000;
    currentTime = 0;
    destination = new FakeNode();
    audioWorklet = { addModule: async () => {} };
    constructor() { media.contexts.push(this); }
    async resume() {}
    async close() { this.state = 'closed'; }
    addEventListener() {}
    removeEventListener() {}
    createAnalyser() { return Object.assign(new FakeNode(), { context: this, fftSize: 0, smoothingTimeConstant: 0, getByteTimeDomainData: (into: Uint8Array) => { into.fill(192); } }); }
    createMediaStreamSource() { return new FakeNode(); }
    createGain() { return Object.assign(new FakeNode(), { gain: { value: 1 } }); }
    createBuffer(_channels: number, length: number, rate: number) { const data = new Float32Array(length); return { duration: length / rate, getChannelData: () => data }; }
    createBufferSource() { const source = new FakeSource(); media.sources.push(source); return source; }
  }
  class FakeWorkletNode extends FakeNode {
    port = { onmessage: null };
    constructor() { super(); media.worklets.push(this); }
  }
  class FakeAudio {
    autoplay = false; srcObject: unknown = null; paused = true; muted = false; volume = 1; readyState = 4; currentTime = 0;
    constructor() { media.elements.push(this); }
    async play() { this.paused = false; }
    pause() { this.paused = true; }
  }
  media.install('AudioContext', FakeContext);
  media.install('AudioWorkletNode', FakeWorkletNode);
  media.install('Audio', FakeAudio);
  media.install('speechSynthesis', { cancel: () => { media.cancelledVoices += 1; } });
  const devices = {
    getUserMedia: async () => { const stream = await media.ask(); media.streams.push(stream); return stream; },
    enumerateDevices: async () => [],
  };
  const navigatorOf = (base: object) => new Proxy(base, {
    get: (target, key) => (key === 'mediaDevices' ? devices : key === 'locks' ? media.locks ?? undefined : Reflect.get(target, key, target) as unknown),
    has: () => true,
  });
  return { media, navigatorOf };
}
