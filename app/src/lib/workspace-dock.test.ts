/**
 * Where the workspace selector sits at the bottom of the Agents canvas: in
 * the middle when it fits, never over the view selector, the page's buttons
 * or a widget rail.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { DOCK_GAP, DOCK_MAX_WIDTH, DOCK_MIN_WIDTH, dockPlacement, dockWithAside, type DockSurroundings } from './workspace-dock';

const page = (over: Partial<DockSurroundings>): DockSurroundings => ({
  width: 1440, navEnd: 56, views: { right: 380, rise: 52 }, actionsStart: 1376, railEnd: null, railStart: null, ...over,
});

function clear(around: DockSurroundings) {
  const box = dockPlacement(around);
  const right = box.left + box.width;
  if (!box.raised && around.views) assert.ok(box.left >= around.views.right + DOCK_GAP, 'clear of the view selector');
  if (around.actionsStart !== null) assert.ok(right <= around.actionsStart - DOCK_GAP, 'clear of the page buttons');
  if (around.railEnd !== null) assert.ok(box.left >= around.railEnd + DOCK_GAP, 'clear of the left rail');
  if (around.railStart !== null) assert.ok(right <= around.railStart - DOCK_GAP, 'clear of the right rail');
  assert.ok(box.left >= around.navEnd, 'clear of the menu');
  return box;
}

test('on a wide page the selector is centred on the canvas, beside the bottom row', () => {
  const box = clear(page({}));
  assert.equal(box.raised, false);
  assert.equal(box.width, DOCK_MAX_WIDTH);
  assert.equal(box.left + box.width / 2, (56 + 1440) / 2);
  assert.equal(box.bottom, 16);
});

test('the widget rails bound it on both sides', () => {
  const box = clear(page({ railEnd: 352, railStart: 1144 }));
  assert.equal(box.raised, false);
  assert.equal(box.left + box.width / 2, 748);
  // Between two rails the row above holds no more cards: it stays down, however narrow.
  const tight = clear(page({ width: 1024, railEnd: 352, railStart: 728, actionsStart: 960 }));
  assert.equal(tight.raised, false);
  assert.equal(tight.width, 728 - DOCK_GAP - (380 + DOCK_GAP));
});

test('off centre when only one side has room', () => {
  const box = clear(page({ width: 1100, views: { right: 560, rise: 52 }, actionsStart: 1036 }));
  assert.equal(box.raised, false);
  assert.ok(box.width >= DOCK_MIN_WIDTH);
  assert.ok(box.left + box.width / 2 > (56 + 1100) / 2, 'pushed right of the centre by the view selector');
});

test('without room for five cards beside the row it rises above it, still clear of the buttons', () => {
  const tablet = clear(page({ width: 820, views: { right: 352, rise: 52 }, actionsStart: 756 }));
  assert.equal(tablet.raised, true);
  assert.equal(tablet.bottom, 52 + DOCK_GAP);
  assert.equal(tablet.width, DOCK_MAX_WIDTH, 'above the row the whole fan fits');
  const phone = clear(page({ width: 390, navEnd: 0, views: { right: 226, rise: 52 }, actionsStart: 326 }));
  assert.equal(phone.raised, true);
  assert.equal(phone.bottom, 52 + DOCK_GAP);
  assert.equal(phone.width, 326 - 2 * DOCK_GAP);
  assert.equal(phone.left, DOCK_GAP);
});

test('a page with no view selector and no button gives it the whole row', () => {
  const box = clear(page({ width: 600, views: null, actionsStart: null }));
  assert.equal(box.raised, false);
  assert.equal(box.left + box.width / 2, (56 + 600) / 2);
});

test('a box too narrow for the selector is still returned, never negative', () => {
  const box = dockPlacement(page({ width: 200, navEnd: 0, views: { right: 150, rise: 52 }, actionsStart: 140 }));
  assert.equal(box.raised, true);
  assert.ok(box.width >= 0);
});

/** The arrangement buttons: three icon buttons in their pill. */
const BAR = 116;

function besideClear(around: DockSurroundings) {
  const box = dockWithAside(around, dockPlacement(around), BAR);
  const end = Math.min(around.width, around.actionsStart ?? around.width, around.railStart ?? around.width);
  if (box.aside) {
    assert.ok(box.aside.left >= box.left + box.width + DOCK_GAP, 'right of the selector');
    assert.ok(box.aside.left + BAR <= end - DOCK_GAP, 'clear of the page buttons and the right rail');
    assert.equal(box.aside.bottom, box.bottom, 'level with the selector\'s foot');
  }
  return box;
}

test('the arrangement buttons stand right of the selector when the row leaves room, the selector unmoved', () => {
  const around = page({});
  const box = besideClear(around);
  assert.deepEqual({ left: box.left, width: box.width }, { left: dockPlacement(around).left, width: DOCK_MAX_WIDTH });
  assert.equal(box.aside?.left, box.left + box.width + DOCK_GAP);
});

test('short of room, the selector narrows for them, never below five cards', () => {
  const around = page({ railEnd: 352, railStart: 1144 });
  const before = dockPlacement(around);
  const box = besideClear(around);
  assert.ok(box.aside, 'still beside');
  assert.equal(box.left, before.left);
  assert.ok(box.width < before.width && box.width >= DOCK_MIN_WIDTH);
  assert.equal(box.aside.left + BAR, 1144 - DOCK_GAP, 'against the right rail');
});

test('on a narrow page they go above the selector, which keeps all its width', () => {
  for (const around of [page({ width: 900, actionsStart: 836 }), page({ width: 390, navEnd: 0, views: { right: 160, rise: 52 }, actionsStart: 330 })]) {
    const dock = dockPlacement(around);
    const box = besideClear(around);
    assert.equal(box.aside, null);
    assert.deepEqual({ left: box.left, width: box.width, bottom: box.bottom }, { left: dock.left, width: dock.width, bottom: dock.bottom });
  }
  assert.equal(dockWithAside(page({}), dockPlacement(page({})), 0).aside, null, 'nothing to place, nothing moves');
});
