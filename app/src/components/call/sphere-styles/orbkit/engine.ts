/*! @license MIT. Copyright (c) 2026 zzzzshawn (OrbKit). See ./LICENSE.
    Adapted from orbs/core/orbkit-core.tsx: the GLSL prelude, the springs and
    the uniform upload. React, the wrappers and the synthesized speech are gone:
    the caller gives each image its state and its two volumes. */
import type { OrbState, OrbVariant } from './types';

/** One image: the look to glide toward, and how loud the person (`input`) and the agent (`output`) are. */
export type OrbFrame = { readonly state: OrbState; readonly input: number; readonly output: number };

export type OrbPainter = {
  /** In pixels of the backing store. */
  resize(width: number, height: number): void;
  /** `dt` in seconds. `snap` lands on the targets at once, for an image that stays. */
  draw(frame: OrbFrame, dt: number, snap?: boolean): void;
  /** Frees what was built on the context, not the context. */
  dispose(): void;
};

/**
 * Transition rate shared by params, colours and the flow-speed multiplier.
 * They must move together: if the rate multiplier eases faster than the look,
 * a state change spins the orb up before it has finished cross-fading, which
 * reads as a lurch.
 */
const PARAM_EASE = 4;

/** One step of a critically damped spring, implicit: stable at any frame time. */
export function springStep(x: number, v: number, target: number, dt: number, omega = PARAM_EASE): [number, number] {
  const f = 1 + 2 * dt * omega;
  const oo = omega * omega;
  const hoo = dt * oo;
  const hhoo = dt * hoo;
  const detInv = 1 / (f + hhoo);
  return [(f * x + dt * v + hhoo * target) * detInv, (v + hoo * (target - x)) * detInv];
}

export function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace('#', '').trim();
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  const n = parseInt(h, 16);
  if (h.length !== 6 || Number.isNaN(n)) return [1, 1, 1];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

/** Prelude of every orb fragment shader: uniforms, value noise, fbm and the centred UV. */
const HELPERS = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;   // slow ambient clock (half real-time)
uniform float uAnim;   // flow clock — its speed follows the output volume
uniform float uInput;  // input volume 0..1: user speech energy
uniform float uOutput; // output volume 0..1: agent speech energy

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(11.7, 7.3);
    a *= 0.5;
  }
  return v;
}
vec2 orbUV() { return (2.0 * gl_FragCoord.xy - uRes) / min(uRes.x, uRes.y); }

// GLSL ES 1.0 has no tanh(). Clamped against exp() overflow.
vec3 tanh3(vec3 x) {
  x = clamp(x, -10.0, 10.0);
  vec3 e = exp(2.0 * x);
  return (e - 1.0) / (e + 1.0);
}

`;

export function fragmentSource(variant: OrbVariant): string {
  const uniforms = [
    ...variant.params.map((p) => `uniform float uP_${p.key};`),
    ...variant.colors.map((c) => `uniform vec3 uC_${c.key};`),
  ].join('\n');
  return HELPERS + uniforms + variant.frag;
}

/** `null` when this device cannot give one: WebGL off, or too many already open. */
export function orbContext(canvas: HTMLCanvasElement): WebGLRenderingContext | null {
  return canvas.getContext('webgl', {
    alpha: true,
    // A single full-screen triangle has no edge to antialias.
    antialias: false,
    premultipliedAlpha: true,
    powerPreference: 'low-power',
  });
}

/** Gives the context back now: browsers cap the live ones, and the collector is slow. */
export function releaseContext(gl: WebGLRenderingContext): void {
  gl.getExtension('WEBGL_lose_context')?.loseContext();
}

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  console.error('[orb] shader compile error:', gl.getShaderInfoLog(shader));
  gl.deleteShader(shader);
  return null;
}

/** Builds the orb on a context. `null` when this GPU cannot compile it. */
export function createOrbPainter(gl: WebGLRenderingContext, variant: OrbVariant): OrbPainter | null {
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, fragmentSource(variant));
  const prog = vs && fs ? gl.createProgram() : null;
  const releaseShaders = () => {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
  };
  if (!vs || !fs || !prog) {
    releaseShaders();
    return null;
  }
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.error('[orb] program link error:', gl.getProgramInfoLog(prog));
    gl.deleteProgram(prog);
    releaseShaders();
    return null;
  }
  gl.useProgram(prog);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const at = (name: string) => gl.getUniformLocation(prog, name);
  const uRes = at('uRes');
  const uTime = at('uTime');
  const uAnim = at('uAnim');
  const uInput = at('uInput');
  const uOutput = at('uOutput');
  const params = variant.params.map((def) => ({
    def, location: at(`uP_${def.key}`), value: null as number | null, velocity: 0,
    // Random phases, so two orbs on one page never look synchronized.
    clock: Math.random() * 100,
  }));
  const colors = variant.colors.map((def) => ({
    def, location: at(`uC_${def.key}`), value: null as [number, number, number] | null, velocity: [0, 0, 0] as [number, number, number],
  }));

  let seconds = 0;
  let anim = Math.random() * 100;
  let volumes: { input: number; output: number } | null = null;
  let speed = 0.1;
  let speedVelocity = 0;

  return {
    resize(width, height) {
      gl.viewport(0, 0, width, height);
      gl.uniform2f(uRes, width, height);
    },
    draw({ state, input, output }, dt, snap = false) {
      seconds += dt;
      const still = snap || !volumes;
      const glide = 1 - Math.exp(-dt * 12);
      volumes = still ? { input, output } : {
        input: volumes!.input + (input - volumes!.input) * glide,
        output: volumes!.output + (output - volumes!.output) * glide,
      };
      // The flow quickens with the agent's voice, eased like the look itself.
      const targetSpeed = 0.1 + (1 - (volumes.output - 1) ** 2) * 0.9;
      [speed, speedVelocity] = still ? [targetSpeed, 0] : springStep(speed, speedVelocity, targetSpeed, dt);
      anim += dt * speed;

      gl.uniform1f(uTime, seconds * 0.5);
      gl.uniform1f(uAnim, anim);
      gl.uniform1f(uInput, volumes.input);
      gl.uniform1f(uOutput, volumes.output);

      for (const param of params) {
        const { def } = param;
        const target = variant.statePresets?.[state]?.[def.key] ?? def.default;
        if (snap || param.value === null) {
          param.value = target;
          param.velocity = 0;
        } else {
          [param.value, param.velocity] = springStep(param.value, param.velocity, target, dt);
        }
        if (def.integrate) param.clock += dt * speed * param.value;
        gl.uniform1f(param.location, def.integrate ? param.clock : param.value);
      }

      for (const color of colors) {
        const target = hexToRgb(variant.stateColors?.[state]?.[color.def.key] ?? color.def.default);
        if (snap || color.value === null) {
          color.value = target;
          color.velocity = [0, 0, 0];
        } else {
          for (const i of [0, 1, 2] as const) {
            [color.value[i], color.velocity[i]] = springStep(color.value[i], color.velocity[i], target[i], dt);
          }
        }
        gl.uniform3f(color.location, ...color.value);
      }

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteProgram(prog);
      releaseShaders();
      gl.deleteBuffer(buffer);
    },
  };
}
