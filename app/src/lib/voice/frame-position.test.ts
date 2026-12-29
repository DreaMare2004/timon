/** The call stays whole on screen, where it was put, at the size it was given, whatever the window becomes. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  centreOf, controlsPoint, keepInside, openingSizes, openingSpot, sphereAround, sphereSize, SPHERE_MAX, SPHERE_MIN, toPlace, toPoint, windowSize,
  type Bounds, type Box,
} from './frame-position';

const wide: Bounds = { left: 0, top: 0, width: 1200, height: 800 };
const phone: Bounds = { left: 0, top: 0, width: 375, height: 667 };
const STRIP = 36;

const square = (left: number, top: number, width: number): Box => ({ left, top, width, height: width });
const overlap = (a: Box, b: Box) => a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height;

const isInside = (box: Box, bounds: Bounds) => box.left >= bounds.left - 0.01 && box.top >= bounds.top - 0.01
  && box.left + box.width <= bounds.left + bounds.width + 0.01 && box.top + box.height <= bounds.top + bounds.height + 0.01;

test('a sphere against an edge stays on it when the window shrinks, and stays whole', () => {
  const size = square(0, 0, 200);
  const place = toPlace({ left: 1200 - 8 - 200, top: 300 }, wide, size, { x: 0, y: 0 });
  assert.equal(place.x, 1);
  for (const bounds of [{ ...wide, width: 700, height: 400 }, { left: 40, top: 48, width: 660, height: 300 }]) {
    const width = sphereSize(200, bounds);
    const at = toPoint(place, bounds, square(0, 0, width));
    assert.equal(at.left + width, bounds.left + bounds.width - 8);
    assert.ok(isInside({ ...at, width, height: width }, bounds));
  }
});

test('the sphere starts large, and is kept between a least and a most that leaves room for its controls', () => {
  assert.equal(sphereSize(null, wide), 192);
  assert.ok(sphereSize(null, phone) > 120 && sphereSize(null, phone) < 150);
  assert.equal(sphereSize(5, wide), SPHERE_MIN);
  assert.equal(sphereSize(5000, { ...wide, width: 3000, height: 2000 }), SPHERE_MAX);
  assert.equal(sphereSize(5000, phone), 375 - 16);
  // The keyboard of a phone leaves next to nothing: the least still wins.
  assert.equal(sphereSize(300, { ...phone, height: 120 }), SPHERE_MIN);
});

test('it grows around its centre, and is pushed back when it would leave the window', () => {
  const grown = sphereAround({ left: 600, top: 400 }, 300, wide);
  assert.deepEqual(grown, square(450, 250, 300));
  assert.deepEqual(centreOf(grown), { left: 600, top: 400 });
  assert.deepEqual(sphereAround({ left: 1150, top: 750 }, 300, wide), square(1200 - 8 - 300, 800 - 8 - 300, 300));
});

test('wherever the sphere is and however large, one line of controls is whole on screen and never over it', () => {
  for (const bounds of [wide, phone, { left: 60, top: 40, width: 700, height: 330 }]) {
    const controls = { width: 230, height: 46 };
    for (const asked of [SPHERE_MIN, 200, SPHERE_MAX]) for (const x of [0, 0.3, 1]) for (const y of [0, 0.5, 1]) {
      const width = sphereSize(asked, bounds);
      const sphere = { ...toPoint({ x, y }, bounds, square(0, 0, width)), width, height: width };
      const at = { ...controlsPoint(sphere, controls, bounds), ...controls };
      assert.ok(isInside(at, bounds), JSON.stringify({ bounds, sphere, at }));
      assert.ok(!overlap(at, sphere), JSON.stringify({ bounds, sphere, at }));
    }
  }
  // Under it as long as there is room, so that they do not jump about.
  const { left, top } = controlsPoint(square(500, 300, 200), { width: 240, height: 40 }, wide);
  assert.deepEqual([left, Math.round(top)], [480, 508]);
});

test('the window of a bubble that keeps one is never larger than the screen', () => {
  assert.deepEqual(windowSize(wide, STRIP), { width: 320, height: 256 });
  assert.deepEqual(windowSize({ ...phone, width: 300, height: 180 }, STRIP), { width: 284, height: 164 });
  // The bar is what must remain.
  assert.equal(windowSize({ ...phone, height: 30 }, STRIP).height, STRIP);
});

test('dragged out it comes back; let go near an edge it stays there; without room the old share is kept', () => {
  const size = square(0, 0, 200);
  assert.deepEqual(keepInside({ left: -500, top: 5000 }, wide, size), { left: 8, top: 800 - 8 - 200 });
  assert.deepEqual(keepInside({ left: 20, top: 300 }, wide, size), { left: 20, top: 300 });
  assert.equal(toPlace({ left: 8, top: 8 }, { ...wide, width: 216 }, size, { x: 0.7, y: 0 }).x, 0.7);
});

test('a call opens off what must stay clear: in the corner beside a chat, else from the top, smaller when that is what it takes', () => {
  const opens = (bounds: Bounds, clear: Box[]) => {
    const { place, size } = openingSpot(bounds, openingSizes(bounds), clear);
    return { ...toPoint(place, bounds, size), ...size };
  };
  const bar = (bounds: Bounds, height: number): Box => ({ left: 0, top: 0, width: bounds.width, height });
  assert.deepEqual(opens(wide, []), square(1200 - 8 - 192, 800 - 8 - 192, 192));
  // A column of 700 px in the middle leaves the corner free.
  assert.deepEqual(opens(wide, [bar(wide, 68), { left: 250, top: 660, width: 700, height: 130 }]), square(1000, 600, 192));

  const composer = { left: 8, top: 540, width: 359, height: 119 };
  const beside = opens(phone, [bar(phone, 56), composer]);
  assert.ok(beside.top >= 60 && beside.top < 100, 'at the top: what is new in a chat comes at its foot');
  assert.equal(beside.left + beside.width, 375 - 8);

  for (const top of [240, 170, 150]) {
    const card = { left: 8, top, width: 359, height: 530 - top };
    const at = opens(phone, [bar(phone, 56), card, composer]);
    assert.ok(isInside(at, phone) && at.width >= SPHERE_MIN);
    for (const part of [bar(phone, 56), card, composer]) assert.ok(!overlap(at, part), JSON.stringify({ top, at }));
  }
  // A card that takes the whole chat: as little over it as can be, and the composer stays free.
  const full = opens(phone, [bar(phone, 56), { left: 8, top: 60, width: 359, height: 470 }, composer]);
  assert.ok(isInside(full, phone) && !overlap(full, composer));
});
