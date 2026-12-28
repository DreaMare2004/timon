import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CallActivity } from './contract';
import { createSphereLevels, type SphereEars } from './sphere';

/** An ear that hears a sound of a constant swing. */
function ear(swing: () => number): AnalyserNode {
  return { fftSize: 64, getFloatTimeDomainData: (into: Float32Array) => { into.fill(swing()); } } as unknown as AnalyserNode;
}

function play(options: { fps?: number; ms?: number; activity?: CallActivity; ears?: SphereEars | null; reduced?: boolean }) {
  let now = 0;
  const levels = createSphereLevels({
    ears: () => options.ears ?? null, activity: () => options.activity ?? 'listening', reduced: () => options.reduced ?? false, now: () => now,
  });
  const step = 1000 / (options.fps ?? 60);
  const trace = [levels()];
  for (; now < (options.ms ?? 500); ) { now += step; trace.push(levels()); }
  return trace;
}

test('the levels follow whoever is heard, stay between 0 and 1 and do not depend on the frame rate', () => {
  const ears = { person: ear(() => 0.2), voice: ear(() => 0) };
  const ends = [30, 60, 120].map((fps) => play({ fps, ears }).at(-1)!);
  for (const { person, voice } of ends) {
    assert.ok(person > 0.6 && person <= 1, `person ${person}`);
    assert.equal(voice, 0);
    assert.ok(Math.abs(person - ends[0]!.person) < 0.03);
  }
});

test('a soft voice uses the range too, and a quiet room does not', () => {
  const level = (swing: number) => play({ ms: 1500, ears: { person: ear(() => swing), voice: ear(() => 0) } }).at(-1)!.person;
  assert.ok(level(0.05) > 0.5);
  assert.ok(level(0.002) < 0.05);
});

test('with nothing to measure, only whoever is meant to talk moves', () => {
  const most = (activity: CallActivity, side: 'person' | 'voice') => Math.max(...play({ ms: 3000, activity }).map((levels) => levels[side]));
  assert.ok(most('speaking', 'voice') > 0.3);
  assert.equal(most('speaking', 'person'), 0);
  assert.ok(most('hearing', 'person') > 0.3);
  assert.equal(most('listening', 'person') + most('working', 'voice'), 0);
});

test('reduced motion rises slowly', () => {
  const ears = { person: ear(() => 0.2), voice: ear(() => 0) };
  assert.ok(play({ ms: 60, ears, reduced: true }).at(-1)!.person < play({ ms: 60, ears }).at(-1)!.person / 2);
});

test('two readings of one image are the same answer', () => {
  const levels = createSphereLevels({ ears: () => null, activity: () => 'speaking', reduced: () => false, now: () => 5 });
  assert.equal(levels(), levels());
});
