/** The line of filters that overflows: what the wheel moves and hands back, and the least move that shows a chip. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { revealStep, wheelStep } from './row-scroll';

const wheel = (deltaY: number, extra: Partial<Parameters<typeof wheelStep>[0]> = {}): Parameters<typeof wheelStep>[0] => (
  { deltaX: 0, deltaY, deltaMode: 0, ctrlKey: false, shiftKey: false, ...extra }
);
const line = (scrollLeft: number, scrollWidth = 600): Parameters<typeof wheelStep>[1] => ({ scrollLeft, scrollWidth, clientWidth: 400 });

test('a vertical wheel moves the line, whatever it counts in', () => {
  assert.equal(wheelStep(wheel(100), line(0)), 100);
  assert.equal(wheelStep(wheel(-100), line(50)), -100);
  assert.equal(wheelStep(wheel(3, { deltaMode: 1 }), line(0)), 48);
  assert.equal(wheelStep(wheel(1, { deltaMode: 2 }), line(0)), 400);
});

test('the page takes the wheel back at both ends and when nothing overflows', () => {
  assert.equal(wheelStep(wheel(-100), line(0)), 0);
  assert.equal(wheelStep(wheel(100), line(200)), 0);
  assert.equal(wheelStep(wheel(100), line(0, 400)), 0);
});

test('a zoom and a horizontal gesture are the browser\'s', () => {
  assert.equal(wheelStep(wheel(100, { ctrlKey: true }), line(0)), 0);
  assert.equal(wheelStep(wheel(100, { shiftKey: true }), line(0)), 0);
  assert.equal(wheelStep(wheel(10, { deltaX: 40 }), line(0)), 0);
});

test('a chip shown whole does not move the line, a cut one moves it just enough', () => {
  const box = { left: 0, right: 400 };
  assert.equal(revealStep({ left: 150, right: 250 }, box), 0);
  assert.equal(revealStep({ left: 350, right: 450 }, box), 106);
  assert.equal(revealStep({ left: -20, right: 60 }, box), -76);
});
