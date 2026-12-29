import { captureErrorCode, tapPcm } from '../dictation/audio-capture';
import { systemMicrophone } from '../dictation/microphone';
import type { VoiceMicrophone } from './contract';
import { CallOpenError } from './errors';
import { meter, sphereEar, type Meter } from './meter';

/**
 * The microphone of a call: opened, muted and stopped by Timon. An engine is
 * handed `face` and nothing else: it may stop, silence or take out the tracks
 * of that stream, the guard strip still tells the truth about them. A clone is
 * out of reach: it is another track, which neither the mute nor the end of the
 * call touches.
 */
export type CallMicrophone = {
  readonly face: VoiceMicrophone;
  readonly track: MediaStreamTrack;
  /** For the engine that starts now: undoes what the one before did to the stream. The mute stays. */
  renew(): void;
  setMuted(muted: boolean): void;
  /** 0 to 1. */
  level(): number;
  /** What the sphere draws the person from. Silent while muted. */
  readonly ear: AnalyserNode;
  stop(): void;
};

type HeldTrack = { setMuted(muted: boolean): void; renew(): void; stop(): void };

/**
 * An engine may silence the track it holds. Only Timon may open one the person
 * muted, or stop one: a browser says nothing of a track stopped by script, and
 * the call would go on with a dead microphone shown as open.
 */
function holdTrack(track: MediaStreamTrack): HeldTrack {
  const nativeStop = track.stop;
  Object.defineProperty(track, 'stop', { configurable: false, writable: false, value: () => {} });
  let muted = false;
  let wanted = track.enabled;
  let native: PropertyDescriptor | undefined;
  for (let at: object | null = track; at && !native; at = Object.getPrototypeOf(at) as object | null) {
    native = Object.getOwnPropertyDescriptor(at, 'enabled');
  }
  const apply = () => {
    const enabled = wanted && !muted;
    if (native?.set) native.set.call(track, enabled);
    else track.enabled = enabled;
  };
  if (native?.get && native.set) {
    const read = native.get;
    Object.defineProperty(track, 'enabled', {
      configurable: false,
      get: () => read.call(track) as boolean,
      set: (value: unknown) => { wanted = value === true; apply(); },
    });
  }
  return {
    setMuted(next) { muted = next; apply(); },
    renew() { wanted = true; apply(); },
    stop() { nativeStop.call(track); },
  };
}

/** `context` is the call's: made in the click, so a phone lets it run. */
export async function openCallMicrophone(context: AudioContext, onLost: () => void): Promise<CallMicrophone> {
  if (!navigator.mediaDevices?.getUserMedia) throw new CallOpenError('unsupported', 'no microphone API in this window');
  // macOS asks for the app, not for the page: a browser answers `unknown`.
  const system = await systemMicrophone(true);
  if (system === 'denied' || system === 'restricted') throw new CallOpenError('denied', 'the system refuses the microphone');
  let stream: MediaStream;
  try {
    // Without echo cancellation the voice, out of the speakers, would be heard as the person.
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  } catch (error) {
    throw new CallOpenError(captureErrorCode(error) === 'not-allowed' ? 'denied' : 'unavailable', 'the microphone did not open');
  }
  const tracks = stream.getAudioTracks();
  const track = tracks[0];
  let stopped = false;
  let muted = false;
  const held = tracks.map(holdTrack);
  /** The stream with its tracks: an engine may have taken one out. Adding one it holds does nothing. */
  const whole = () => {
    for (const each of tracks) stream.addTrack(each);
    return stream;
  };
  const listeners = new Set<(pcm: Float32Array) => void>();
  let tap: Promise<{ stop(): unknown }> | null = null;
  let level: Meter | null = null;

  const stop = () => {
    if (stopped) return;
    stopped = true;
    for (const each of tracks) each.removeEventListener('ended', lost);
    // Those opened here, not those the stream holds by now.
    for (const each of held) each.stop();
    listeners.clear();
    level?.stop();
    void tap?.then((tapped) => { tapped.stop(); }, () => {});
  };
  function lost(): void {
    if (stopped) return;
    stop();
    onLost();
  }

  if (!track || tracks.some((each) => each.readyState === 'ended')) {
    stop();
    throw new CallOpenError('unavailable', 'the microphone went away');
  }
  for (const each of tracks) each.addEventListener('ended', lost);
  level = meter(context, stream);
  const ear = sphereEar(context);
  level.node.connect(ear);

  const deliver = (chunk: Float32Array) => {
    if (stopped) return;
    // Heard just before the mute, on its way since: it is silence too.
    if (muted) chunk.fill(0);
    for (const listener of [...listeners]) {
      try { listener(listeners.size > 1 ? chunk.slice() : chunk); } catch (error) { console.warn('[voice] an engine failed on a block of sound', error); }
    }
  };

  return {
    track,
    ear,
    face: Object.freeze({
      stream,
      onPcm(listener: (pcm: Float32Array) => void) {
        if (stopped) return () => {};
        listeners.add(listener);
        tap ??= tapPcm(context, whole(), deliver);
        // Nothing to hear with: the call must not look like it listens.
        tap.catch((error: unknown) => { console.warn('[voice] the microphone could not be read', error); lost(); });
        return () => { listeners.delete(listener); };
      },
    }),
    renew() {
      if (stopped) return;
      whole();
      for (const each of held) each.renew();
    },
    setMuted(next) {
      muted = next;
      for (const each of held) each.setMuted(next);
    },
    level: () => (stopped || muted ? 0 : level?.read() ?? 0),
    stop,
  };
}
