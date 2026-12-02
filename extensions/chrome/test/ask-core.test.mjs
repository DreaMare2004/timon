import { test } from 'node:test';
import assert from 'node:assert/strict';
import { questionFor, pendingFromMenu, pageContextOf, pushRecent, offerAgents, defaultAgent, cropPlan, QUICK_ACTIONS } from '../src/ask/core.js';

const translate = (key) => `<${key}>`;

test('a quick instruction is the translated sentence, with the person\'s own words after it', () => {
  assert.equal(questionFor('explain', '', translate), '<quick_explain>');
  assert.equal(questionFor('summarize', '  in two lines ', translate), '<quick_summarize>\n\nin two lines');
  assert.equal(questionFor('free', '  Is this true? ', translate), 'Is this true?');
  assert.equal(questionFor('free', '   ', translate), '', 'a free question left empty sends nothing');
  assert.equal(questionFor('rm -rf', 'x', translate), '', 'an unknown action sends nothing');
  assert.deepEqual(QUICK_ACTIONS, ['explain', 'summarize', 'translate', 'reply']);
});

test('the menu click names a selection first, then an image, then a link, and only on an http(s) page', () => {
  const tab = { url: 'https://example.com/a', title: 'Example' };
  const info = { pageUrl: tab.url, selectionText: ' some text ', srcUrl: 'https://e.com/i.png', linkUrl: 'https://e.com/l' };
  assert.deepEqual({ kind: pendingFromMenu(info, tab).kind, text: pendingFromMenu(info, tab).text }, { kind: 'selection', text: 'some text' });
  assert.equal(pendingFromMenu({ ...info, selectionText: '' }, tab).kind, 'image');
  assert.equal(pendingFromMenu({ ...info, selectionText: '', srcUrl: undefined }, tab).kind, 'link');
  assert.equal(pendingFromMenu({ pageUrl: tab.url }, tab), null, 'nothing was pointed at');
  // A data: or javascript: address is not something to hand an agent as a link.
  assert.equal(pendingFromMenu({ pageUrl: tab.url, linkUrl: 'javascript:alert(1)' }, tab), null);
  assert.equal(pendingFromMenu({ pageUrl: tab.url, srcUrl: 'data:image/png;base64,AAAA' }, tab), null);
  for (const pageUrl of ['chrome://settings', 'file:///etc/passwd', 'https://chromewebstore.google.com/x']) {
    assert.equal(pendingFromMenu({ pageUrl, selectionText: 'x' }, { url: pageUrl }), null, pageUrl);
  }
});

test('the page context of a request is its text as the selection, without credentials or fragment in the address', () => {
  const ctx = pageContextOf({ kind: 'selection', text: 'hello', pageUrl: 'https://u:p@example.com/a#frag', title: 'T' });
  assert.deepEqual(ctx, { url: 'https://example.com/a', title: 'T', selection: 'hello', truncated: false });
  assert.equal(pageContextOf({ kind: 'zone', pageUrl: 'https://example.com' }), null, 'a zone carries a picture, not text');
});

test('recent agents: newest first, no duplicate, five at most', () => {
  assert.deepEqual(pushRecent(['b', 'a'], 'a'), ['a', 'b']);
  assert.deepEqual(pushRecent(['1', '2', '3', '4', '5'], '6'), ['6', '1', '2', '3', '4']);
  assert.deepEqual(pushRecent(undefined, 'x'), ['x']);
});

test('the agents offered: recent ones that still exist first, a search ignores case and accents', () => {
  const agents = [{ name: 'Ada' }, { name: 'Bob' }, { name: 'Éloïse' }]; // french-ok: an accented name to match
  const offer = offerAgents(agents, ['Bob', 'gone'], '');
  assert.deepEqual(offer.recent.map((a) => a.name), ['Bob']);
  assert.deepEqual(offer.others.map((a) => a.name), ['Ada', 'Éloïse']); // french-ok: an accented name to match
  assert.deepEqual(offerAgents(agents, ['Bob'], 'eloi').others.map((a) => a.name), ['Éloïse']); // french-ok: an accented name to match
  assert.deepEqual(offerAgents(agents, ['Bob'], 'bo').recent, []);
  assert.deepEqual(offerAgents(agents, ['Bob'], 'bo').others.map((a) => a.name), ['Bob']);
});

test('the crop follows the device pixel ratio, stays inside the picture and refuses a zone that is a click', () => {
  const view = { width: 1000, height: 500 };
  const picture = { width: 2000, height: 1000 };
  assert.deepEqual(cropPlan({ x: 10, y: 20, w: 100, h: 50 }, view, picture), { x: 20, y: 40, w: 200, h: 100, outW: 200, outH: 100 });
  // Dragged past the edge: clamped.
  const edge = cropPlan({ x: 900, y: 450, w: 500, h: 500 }, view, picture);
  assert.equal(edge.x + edge.w, 2000);
  assert.equal(edge.y + edge.h, 1000);
  assert.equal(cropPlan({ x: 5, y: 5, w: 2, h: 2 }, view, picture), null);
  assert.equal(cropPlan(null, view, picture), null);
  assert.equal(cropPlan({ x: 0, y: 0, w: 100, h: 100 }, { width: 0, height: 0 }, picture), null);
  // A huge zone is drawn smaller, never larger than 2000 px on its long side.
  const big = cropPlan({ x: 0, y: 0, w: 1000, h: 500 }, view, { width: 6000, height: 3000 });
  assert.equal(Math.max(big.outW, big.outH), 2000);
  assert.equal(Math.round(big.outW / big.outH), 2);
});

test('the request opens on the agent spoken to last that still exists, else the only agent, else none', () => {
  const agents = [{ name: 'Alice' }, { name: 'Bob' }, { name: 'Zed' }];
  assert.equal(defaultAgent(agents, ['Zed', 'Bob']).name, 'Zed');
  assert.equal(defaultAgent(agents, ['gone', 'Bob']).name, 'Bob', 'a deleted agent is skipped');
  assert.equal(defaultAgent(agents, []), null, 'no history: the person picks, never the alphabetical first');
  assert.equal(defaultAgent([{ name: 'Solo' }], []).name, 'Solo');
  assert.equal(defaultAgent([], ['Bob']), null);
});
