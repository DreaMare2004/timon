import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CallActivity } from '@/lib/voice/contract';
import { barHeight } from './bars';
import { RESTING_BEAT, stepBeat, stillLight, type Beat } from './beat';
import { DOTS, dotRadius } from './dots';
import { liquidPath } from './liquid';

function play(activity: CallActivity, ms: number, level = 1, fps = 60): Beat[] {
  let beat = RESTING_BEAT;
  return Array.from({ length: Math.round((ms * fps) / 1000) }, () => (beat = stepBeat(beat, { activity, person: level, voice: level }, 1000 / fps)));
}
const every: CallActivity[] = ['listening', 'hearing', 'working', 'speaking'];

test('the figure goes out for the voice and in for the person, alike at any frame rate', () => {
  assert.ok(play('speaking', 1000).at(-1)!.drift > 0);
  assert.ok(play('hearing', 1000).at(-1)!.drift < 0);
  const [slow, fast] = [30, 120].map((fps) => play('speaking', 2000, 0.8, fps).at(-1)!);
  assert.ok(Math.abs(slow!.drift - fast!.drift) < 0.1);
  assert.ok(Math.abs(slow!.swell - fast!.swell) < 0.01);
});

test('whoever is not the one heard moves nothing', () => {
  const beat = stepBeat(RESTING_BEAT, { activity: 'speaking', person: 1, voice: 0 }, 50);
  assert.equal(beat.level, 0);
  assert.equal(stillLight({ activity: 'hearing', person: 0, voice: 1 }), stillLight({ activity: 'listening', person: 1, voice: 1 }));
});

test('no figure leaves the square it is given, however loud', () => {
  for (const activity of every) {
    for (const beat of play(activity, 6000)) {
      for (let bar = 0; bar < 5; bar += 1) assert.ok(barHeight(bar, beat) > 0 && barHeight(bar, beat) < 72, `${activity} bar`);
      for (const dot of DOTS) assert.ok(dotRadius(dot, beat) > 0 && dotRadius(dot, beat) < 4.2, `${activity} dot`);
      for (let layer = 0; layer < 3; layer += 1) {
        // The points of the curve, not its handles.
        for (const [, x, y] of liquidPath(layer, beat).matchAll(/(-?[\d.]+) (-?[\d.]+)(?=C|Z)/g)) {
          assert.ok(Math.hypot(Number(x), Number(y)) < 48.1, `${activity} liquid`);
        }
      }
    }
  }
});

test('a style shows sound: louder is another figure', () => {
  const [quiet, loud] = [0, 1].map((level) => play('speaking', 1000, level).at(-1)!);
  assert.ok(barHeight(2, loud!) > 2 * barHeight(2, quiet!));
  const field = (beat: Beat) => DOTS.reduce((sum, dot) => sum + dotRadius(dot, beat), 0);
  assert.ok(field(loud!) > 1.3 * field(quiet!));
  assert.notEqual(liquidPath(2, loud!), liquidPath(2, quiet!));
});
