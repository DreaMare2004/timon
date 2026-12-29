import { t } from '../i18n';
import { newVoicePlayer, openCallDevice, type CallNavigator, type PlaybackReport, type StatsReport } from './call-device';
import type { VoiceOutput } from './contract';
import { CallOpenError } from './errors';
import { meter, sphereEar, type Meter } from './meter';

/**
 * The sound of a call. Every engine plays through it, so Timon can cut the
 * voice without asking the engine. The system's own voices are the exception:
 * a browser gives no stream of them, they are cancelled by name.
 */
export type CallOutput = {
  readonly face: VoiceOutput;
  /** Shared with the microphone: one context for the call, started in its click. */
  readonly context: AudioContext;
  /** The microphone is open: the screen stays on, and the route is known. */
  listening(track: MediaStreamTrack): void;
  /** What the sphere draws the voice from, whatever brings its sound. */
  readonly ear: AnalyserNode;
  /** The engine wrote something the voice says: silence would then be a fault. */
  spoke(): void;
  /** 0 to 1. */
  level(): number;
  /** Plays again, from a gesture. */
  hear(): void;
  close(): void;
};

/** How often the player is checked: a phone may pause it without an event. */
const LOOK_MS = 1_000;
/** Lead of a first block, so that the next one lands before it ends. */
const LEAD_S = 0.03;

let player: HTMLAudioElement | null = null;

function silenceSystemVoice(): void {
  try { globalThis.speechSynthesis?.cancel(); } catch { /* no such voice here */ }
}

/**
 * To call inside the click, before the first `await`: a phone only lets a
 * player and a context run that a gesture has started.
 */
export function openCallOutput(opts: {
  onSilent(silent: boolean): void;
  hangUp(): void;
  /** What went wrong while playing, and a summary at the end. */
  onReport?(report: PlaybackReport): void;
}): CallOutput {
  if (typeof AudioContext === 'undefined') throw new CallOpenError('unsupported', 'no audio API in this window');
  const context = new AudioContext();
  void context.resume().catch(() => {});
  const element = player ??= newVoicePlayer();
  let refused = false;
  let silent = false;
  let closed = false;
  const queued = new Set<AudioBufferSourceNode>();
  let endsAt = 0;
  let waiting: Array<() => void> = [];
  type Remote = { stream: MediaStream; meter: Meter; stats: (() => Promise<StatsReport>) | null };
  let remote: Remote | null = null;
  /** The engine sends blocks of sound; it plays a link without saying what it received. */
  let piped = false;
  let blind = false;
  const pcm = meter(context);
  const ear = sphereEar(context);
  pcm.node.connect(ear);

  const tell = () => {
    const next = !closed && (refused || (queued.size > 0 && context.state !== 'running'));
    if (next === silent) return;
    silent = next;
    opts.onSilent(next);
  };
  const device = openCallDevice({
    element,
    navigator: navigator as unknown as CallNavigator,
    onBlocked: (blocked) => { refused = blocked; tell(); },
    send: (report) => { if (!blind) opts.onReport?.(report); },
    visible: () => document.visibilityState !== 'hidden',
    system: { title: t('call.mediaTitle'), hangUp: opts.hangUp },
  });
  const settle = () => {
    if (queued.size > 0) return;
    endsAt = 0;
    for (const resolve of waiting.splice(0)) resolve();
  };
  const flush = () => {
    for (const source of queued) {
      source.onended = null;
      try { source.stop(); } catch { /* never started */ }
      source.disconnect();
    }
    queued.clear();
    silenceSystemVoice();
    settle();
    tell();
  };
  const detach = () => {
    remote?.meter.stop();
    remote = null;
    element.srcObject = null;
  };
  const onVisibility = () => {
    if (document.visibilityState === 'hidden') { device.hide(); return; }
    device.back();
    void context.resume().catch(() => {});
  };
  document.addEventListener('visibilitychange', onVisibility);
  const look = (): void => {
    if (!remote) return;
    const { stream, stats } = remote;
    // A stream of another making may name no track.
    const muted = () => stream.getAudioTracks()[0]?.muted ?? false;
    if (!stats) { device.look(null, muted()); return; }
    void (async () => stats())().catch(() => null).then((report) => { if (remote?.stream === stream) device.look(report, muted()); });
  };
  const timer = setInterval(() => { look(); tell(); }, LOOK_MS);

  return {
    context,
    face: Object.freeze({
      attach(stream: MediaStream, stats?: () => Promise<RTCStatsReport>) {
        if (closed) return () => {};
        detach();
        const attached: Remote = { stream, meter: meter(context, stream), stats: typeof stats === 'function' ? stats : null };
        attached.meter.node.connect(ear);
        remote = attached;
        blind = attached.stats === null;
        device.attach(stream);
        return () => { if (remote === attached) detach(); };
      },
      play(samples: Float32Array, sampleRate: number) {
        if (closed || samples.length === 0) return;
        piped = true;
        const buffer = context.createBuffer(1, samples.length, sampleRate);
        buffer.getChannelData(0).set(samples);
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.connect(context.destination);
        source.connect(pcm.node);
        source.onended = () => { queued.delete(source); settle(); };
        endsAt = Math.max(endsAt, context.currentTime + LEAD_S);
        source.start(endsAt);
        endsAt += buffer.duration;
        queued.add(source);
        tell();
      },
      flush,
      drained: () => (queued.size === 0 ? Promise.resolve() : new Promise<void>((resolve) => { waiting.push(resolve); })),
    }),
    ear,
    listening: (track) => device.listening(track.label, track),
    // Of blocks of sound, or of a link that says nothing of itself, the player knows nothing: no fault to find.
    spoke() { if (!piped && !blind) device.voiceSpoke(); },
    level: () => (closed ? 0 : Math.max(pcm.read(), remote?.meter.read() ?? 0)),
    hear() {
      device.resume();
      void context.resume().then(tell, () => {});
    },
    close() {
      if (closed) return;
      closed = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      // The sound before anything told outside: no listener may keep the voice going.
      device.close(() => {
        element.pause();
        flush();
        detach();
      });
      pcm.stop();
      ear.disconnect();
      void context.close().catch(() => {});
    },
  };
}
