import assert from 'node:assert/strict';
import test, { before } from 'node:test';
import { JSDOM } from 'jsdom';
import { packagePart } from '@/lib/package-client-test-dom';

type Part = typeof import('../../../plugins/browser-embedded/src/display.js');
let part: Part;
before(async () => { part = await packagePart<Part>('browser-embedded', ['display.ts']); });

test('portrait phone shows the entire desktop width with equal black bands', () => {
  const fit = part.fitDesktopViewport(390, 756);
  assert.equal(part.DESKTOP_RES.width * fit.scale, 390);
  assert.equal(fit.left, 0);
  assert.ok(fit.top > 250);
  assert.equal(fit.top * 2 + part.DESKTOP_RES.height * fit.scale, 756);
});

test('short landscape view keeps the aspect ratio and the whole desktop in bounds', () => {
  const fit = part.fitDesktopViewport(844, 300);
  assert.equal(part.DESKTOP_RES.height * fit.scale, 300);
  assert.equal(fit.top, 0);
  assert.ok(fit.left > 0);
  assert.equal(fit.left * 2 + part.DESKTOP_RES.width * fit.scale, 844);
});

test('switching modes and reconnecting reuse the frame, without resizing another session', () => {
  const dom = new JSDOM('<div><iframe></iframe><iframe></iframe></div>', { url: 'http://localhost/chat' });
  try {
    const [frame, other] = Array.from(dom.window.document.querySelectorAll('iframe'));
    assert.ok(frame && other && frame.parentElement);
    frame.parentElement.getBoundingClientRect = () => ({ width: 390, height: 756 }) as DOMRect;
    const messages: unknown[] = [];
    frame.contentWindow!.postMessage = (message: unknown) => { messages.push(message); };
    other.contentWindow!.postMessage = () => { assert.fail('changed another session'); };
    const originalWindow = frame.contentWindow;
    part.applyBrowserFrameDisplay(frame, 'desktop');
    assert.equal(frame.style.width, '1366px');
    assert.equal(frame.style.height, '768px');
    assert.notEqual(frame.style.transform, 'none');
    assert.deepEqual(messages, [
      { type: 'setScaleLocally', value: true },
      { type: 'setManualResolution', width: 1366, height: 768 },
    ]);
    part.applyBrowserFrameDisplay(frame, 'desktop');
    assert.equal(messages.length, 2, 'panel resizing should not resend the fixed desktop resolution');
    part.applyBrowserFrameDisplay(frame, 'desktop', true);
    assert.equal(messages.length, 4, 'a reloaded document needs its stored mode reapplied');
    part.applyBrowserFrameDisplay(frame, 'auto');
    assert.equal(frame.style.width, '100%');
    assert.equal(frame.style.height, '100%');
    assert.equal(frame.style.transform, 'none');
    assert.deepEqual(messages.at(-1), { type: 'resetResolutionToWindow' });
    assert.equal(frame.contentWindow, originalWindow, 'mode changes must preserve the session document');
    assert.equal(other.getAttribute('style'), null);
  } finally { dom.window.close(); }
});
