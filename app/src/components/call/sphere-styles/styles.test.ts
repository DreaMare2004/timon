import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CallActivity } from '@/lib/voice/contract';
import { fakeWebgl } from './fake-webgl.test-helper';
import { orbFrame, stillLight } from './orb-frame';
import { createOrbPainter, fragmentSource, hexToRgb, springStep } from './orbkit/engine';
import { shdr11Orb } from './orbkit/shdr-11';
import { shdr12Orb } from './orbkit/shdr-12';
import { shdr14Orb } from './orbkit/shdr-14';
import { shdr16Orb } from './orbkit/shdr-16';
import { shdr17Orb } from './orbkit/shdr-17';
import { shdr23Orb } from './orbkit/shdr-23';
import { shdr24Orb } from './orbkit/shdr-24';
import { shdr27Orb } from './orbkit/shdr-27';
import { shdr29Orb } from './orbkit/shdr-29';
import { shdr30Orb } from './orbkit/shdr-30';
import { shdr33Orb } from './orbkit/shdr-33';

const orbs = [shdr11Orb, shdr12Orb, shdr14Orb, shdr16Orb, shdr17Orb, shdr23Orb, shdr24Orb, shdr27Orb, shdr29Orb, shdr30Orb, shdr33Orb];
const every: CallActivity[] = ['listening', 'hearing', 'working', 'speaking'];

test('each moment of a call is a look of the orb, fed by whoever is heard', () => {
  const frame = (activity: CallActivity) => orbFrame({ activity, person: 0.8, voice: 0.6 }, 1);
  assert.deepEqual(every.map((activity) => frame(activity).state), ['idle', 'idle', 'thinking', 'speaking']);
  assert.equal(frame('listening').input, 0);
  assert.equal(frame('hearing').input, 0.8);
  assert.equal(frame('speaking').input, 0);
  assert.ok(frame('speaking').output > frame('listening').output);
  for (let seconds = 0; seconds < 60; seconds += 0.5) {
    const { input, output } = orbFrame({ activity: 'working', person: 1, voice: 1 }, seconds);
    assert.ok(input > 0 && input < 1 && output > 0 && output < 1);
  }
});

test('with reduced motion only whoever is heard lights the orb', () => {
  assert.equal(stillLight({ activity: 'hearing', person: 0, voice: 1 }), stillLight({ activity: 'listening', person: 1, voice: 1 }));
  assert.equal(stillLight({ activity: 'speaking', person: 0, voice: 1 }), 1);
});

test('every orb declares what its shader and its states use', () => {
  for (const variant of orbs) {
    const source = fragmentSource(variant);
    const params = new Set(variant.params.map((p) => p.key));
    const colors = new Set(variant.colors.map((c) => c.key));
    for (const [, key] of source.matchAll(/\buP_(\w+)/g)) assert.ok(params.has(key!), `${variant.key} uP_${key}`);
    for (const [, key] of source.matchAll(/\buC_(\w+)/g)) assert.ok(colors.has(key!), `${variant.key} uC_${key}`);
    for (const preset of Object.values(variant.statePresets ?? {})) for (const key of Object.keys(preset!)) assert.ok(params.has(key), `${variant.key} ${key}`);
    for (const preset of Object.values(variant.stateColors ?? {})) for (const key of Object.keys(preset!)) assert.ok(colors.has(key), `${variant.key} ${key}`);
  }
});

test('every orb is uploaded as finite numbers through a whole call, at any frame time', () => {
  for (const variant of orbs) {
    const { context, log } = fakeWebgl();
    const painter = createOrbPainter(context(), variant)!;
    painter.resize(200, 200);
    for (const activity of every) {
      for (const dt of [1 / 60, 1 / 30, 1, 0]) {
        painter.draw(orbFrame({ activity, person: 1, voice: 1 }, 3), dt);
        for (const [name, values] of log.uniforms) assert.ok(values.every(Number.isFinite), `${variant.key} ${name}`);
      }
    }
    assert.equal(log.drawn, every.length * 4);
  }
});

test('a look glides to the next one, and lands at once when asked', () => {
  const { context, log } = fakeWebgl();
  const painter = createOrbPainter(context(), shdr11Orb)!;
  const chroma = () => log.uniforms.get('uP_chromaSpread')![0]!;
  const idle = shdr11Orb.statePresets!.idle!.chromaSpread!;
  const thinking = shdr11Orb.statePresets!.thinking!.chromaSpread!;
  painter.draw({ state: 'idle', input: 0, output: 0.3 }, 1 / 60);
  painter.draw({ state: 'thinking', input: 0, output: 0.3 }, 1 / 60);
  assert.ok(chroma() > idle && chroma() < thinking);
  painter.draw({ state: 'thinking', input: 0, output: 0.3 }, 1 / 60, true);
  assert.equal(chroma(), thinking);
});

test('a spring settles on its target and a colour is read', () => {
  let [x, v] = [0, 0];
  for (let i = 0; i < 240; i += 1) [x, v] = springStep(x, v, 1, 1 / 60);
  assert.ok(Math.abs(x - 1) < 0.01);
  assert.deepEqual(hexToRgb('#ff0080'), [1, 0, 128 / 255]);
  assert.deepEqual(hexToRgb('#f00'), [1, 0, 0]);
  assert.deepEqual(hexToRgb('nope'), [1, 1, 1]);
});
