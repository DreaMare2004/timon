import { SPHERE_FFT_SIZE } from '../voice-sphere-motion';

/** What the voice sphere listens to. Fed, never routed to the speakers. */
export function sphereEar(context: AudioContext): AnalyserNode {
  const node = context.createAnalyser();
  node.fftSize = SPHERE_FFT_SIZE;
  // The sphere smooths by elapsed time; this one would add a delay that
  // depends on how often the analyser is read.
  node.smoothingTimeConstant = 0;
  return node;
}

/** Reads how loud a sound is, 0 to 1. Measured, never routed to the speakers. */
export type Meter = { read(): number; stop(): void; readonly node: AnalyserNode };

const SAMPLES = 512;

export function meter(context: AudioContext, stream?: MediaStream): Meter {
  const node = context.createAnalyser();
  node.fftSize = SAMPLES;
  node.smoothingTimeConstant = 0;
  const source = stream ? context.createMediaStreamSource(stream) : null;
  source?.connect(node);
  const samples = new Uint8Array(SAMPLES);
  return {
    node,
    read() {
      // A suspended context measures a silence that is not there: say nothing of it.
      if (context.state !== 'running') return 0;
      node.getByteTimeDomainData(samples);
      let sum = 0;
      for (const sample of samples) sum += ((sample - 128) / 128) ** 2;
      return Math.min(1, Math.sqrt(sum / SAMPLES));
    },
    stop() { source?.disconnect(); node.disconnect(); },
  };
}
