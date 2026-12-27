import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { JSDOM } from 'jsdom';
import { grantClientPermissions } from '../plugin-host/plugin-permissions';
import { register, resetSlotsForTests } from '../plugin-host/slots';
import { CallBubbleSlot, useCallBubble } from './bubble';
import type { CallBubbleContext } from './contract';

test('a bubble crash restores the product for the rest of the call without hanging up', async t => {
  resetSlotsForTests();
  const slot = 'call.bubble';
  assert.throws(() => register({ slot, pluginId: 'other' }), /call:bubble/);
  const grant = grantClientPermissions('other', ['call:bubble']);
  const product = grantClientPermissions('product', ['call:bubble']);
  assert.throws(() => register({ slot, pluginId: 'other', fallback: true }), /product/);
  assert.throws(() => register({ slot, pluginId: 'other', bubble: { frame: 'round' as never } }), /Unknown call bubble frame/);
  assert.throws(() => register({ slot: 'voice.engine', pluginId: 'other', bubble: { frame: 'none' } }), /Unexpected call bubble/);
  const dom = new JSDOM('<div id="root"></div>');
  const globals = { React, window: dom.window, document: dom.window.document, IS_REACT_ACT_ENVIRONMENT: true };
  for (const [key, value] of Object.entries(globals)) {
    const saved = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
    t.after(() => { if (saved) Object.defineProperty(globalThis, key, saved); else Reflect.deleteProperty(globalThis, key); });
  }
  const { createRoot } = await import('react-dom/client');
  const node = dom.window.document.getElementById('root')!;
  const root = createRoot(node, { onCaughtError() {} });
  t.mock.method(console, 'error', () => {});
  let ended = false;
  const value: CallBubbleContext = {
    call: {
      phase: 'live', activity: 'listening', muted: false, startedAt: 0,
      interlocutor: { agent: 'agent', label: 'Agent', missionId: null },
      engine: { id: 'my-engine', label: 'Test', account: null }, turns: [], pendingRequests: 0, problem: null,
    },
    commands: { hangUp() { ended = true; }, interrupt() {}, restart() {}, setMuted() {}, openConversation() {} },
    levels: () => ({ person: 0, voice: 0 }),
  };
  let fail = true;
  let fallen: string | null = null;
  const onFall = (to: string) => { fallen = to; };
  register({ slot, pluginId: 'product', official: true, fallback: true }, () => 'Product ' + useCallBubble().call.phase);
  register({ slot, pluginId: 'other' }, () => {
    if (fail) throw new Error('render failed');
    return 'Replacement';
  });
  assert.throws(() => register({ slot, pluginId: 'other' }), /already taken/);
  const render = (callId: string) => React.act(async () => {
    root.render(React.createElement(CallBubbleSlot, { callId, value: { ...value }, onFall }));
  });
  try {
    await render('first');
    assert.equal(node.textContent, 'Product live');
    assert.equal(fallen, 'product', 'the frame is told: it was made for the other one');
    fail = false;
    await render('first');
    assert.equal(node.textContent, 'Product live');
    await render('next');
    assert.equal(node.textContent, 'Replacement');
    await React.act(async () => { grant(); });
    assert.equal(node.textContent, 'Product live');
    assert.equal(ended, false);
  } finally {
    await React.act(async () => root.unmount());
    grant();
    product();
    dom.window.close();
  }
});
