// The only module that talks to chrome.debugger (CDP 1.3). Attached on demand, detached after 30 s without
// a command. Scripts run in an isolated world; the page's own scripts never see them.
import { fieldValueFn, restoreFieldFn } from './field-scripts.js';
import { MAX_PREV_CHARS } from './journal.js';
import { snapshotFn, probeFn, prepareFn, scrollFn, hasTextFn, haloFn, haloMoveFn, haloVisibleFn } from './page-scripts.js';

export const IDLE_DETACH_MS = 30_000;
const SNAPSHOT = { maxText: 50_000, maxElements: 300 };
const WAIT_MAX_MS = 30_000;
const THUMB_WIDTH = 320;
const FRAME_WIDTH = 480;
const KEYS = {
  Enter: { key: 'Enter', code: 'Enter', vk: 13, text: '\r' }, Tab: { key: 'Tab', code: 'Tab', vk: 9 },
  Escape: { key: 'Escape', code: 'Escape', vk: 27 }, Backspace: { key: 'Backspace', code: 'Backspace', vk: 8 },
  ArrowUp: { key: 'ArrowUp', code: 'ArrowUp', vk: 38 }, ArrowDown: { key: 'ArrowDown', code: 'ArrowDown', vk: 40 },
  ArrowLeft: { key: 'ArrowLeft', code: 'ArrowLeft', vk: 37 }, ArrowRight: { key: 'ArrowRight', code: 'ArrowRight', vk: 39 },
  PageUp: { key: 'PageUp', code: 'PageUp', vk: 33 }, PageDown: { key: 'PageDown', code: 'PageDown', vk: 34 },
  Home: { key: 'Home', code: 'Home', vk: 36 }, End: { key: 'End', code: 'End', vk: 35 }, Space: { key: ' ', code: 'Space', vk: 32, text: ' ' },
};
export const KEY_NAMES = Object.keys(KEYS);

export class ActionError extends Error {
  constructor(code, message) { super(message ?? code); this.code = code; }
}

export function createCdp({ api = chrome.debugger, tabs = chrome.tabs, now = Date.now, setTimer = setTimeout, clearTimer = clearTimeout, sleep = (ms) => new Promise((r) => setTimer(r, ms)) } = {}) {
  let undoSeq = 0;
  const attached = new Map(); // tabId -> idle timer
  const worlds = new Map(); // tabId -> execution context id
  const focused = new Set(); // tabs whose page was told it has focus (a background tab paints nothing otherwise)
  const serial = new Map(); // tabId -> tail of the queue: one command at a time per tab

  const idle = (tabId) => {
    clearTimer(attached.get(tabId));
    attached.set(tabId, setTimer(() => detach(tabId), IDLE_DETACH_MS));
  };
  async function ensure(tabId) {
    if (!attached.has(tabId)) {
      await api.attach({ tabId }, '1.3');
      attached.set(tabId, null);
      await api.sendCommand({ tabId }, 'Page.enable');
    }
    idle(tabId);
  }
  async function detach(tabId) {
    clearTimer(attached.get(tabId));
    attached.delete(tabId);
    worlds.delete(tabId);
    focused.delete(tabId);
    await api.detach({ tabId }).catch(() => {});
  }
  const send = async (tabId, method, params) => { await ensure(tabId); return api.sendCommand({ tabId }, method, params); };

  async function world(tabId) {
    if (worlds.has(tabId)) return worlds.get(tabId);
    const { frameTree } = await send(tabId, 'Page.getFrameTree');
    const { executionContextId } = await send(tabId, 'Page.createIsolatedWorld', { frameId: frameTree.frame.id, worldName: 'timon', grantUniveralAccess: false /* sic: CDP spells it this way */ });
    worlds.set(tabId, executionContextId);
    return executionContextId;
  }
  async function run(tabId, fn, args) {
    const expression = `(${fn.toString()})(${JSON.stringify(args)})`;
    for (let attempt = 0; ; attempt += 1) {
      const contextId = await world(tabId);
      try {
        const res = await send(tabId, 'Runtime.evaluate', { expression, contextId, returnByValue: true, awaitPromise: true });
        if (res.exceptionDetails) throw new ActionError('failed', res.exceptionDetails.exception?.description ?? 'script failed');
        return res.result?.value;
      } catch (err) {
        // The page navigated: the world is gone. Refs died with it; a snapshot is the only thing that can start over.
        if (attempt === 0 && /context|Cannot find/i.test(String(err?.message))) { worlds.delete(tabId); continue; }
        throw err;
      }
    }
  }

  api.onEvent?.addListener((source, method, params) => {
    if (method === 'Page.frameNavigated' && !params?.frame?.parentId && source.tabId !== undefined) worlds.delete(source.tabId);
  });
  api.onDetach?.addListener((source) => { clearTimer(attached.get(source.tabId)); attached.delete(source.tabId); worlds.delete(source.tabId); focused.delete(source.tabId); });

  async function click(tabId, x, y) {
    const base = { x, y, button: 'left', clickCount: 1 };
    await send(tabId, 'Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await send(tabId, 'Input.dispatchMouseEvent', { ...base, type: 'mousePressed' });
    await send(tabId, 'Input.dispatchMouseEvent', { ...base, type: 'mouseReleased' });
  }
  async function press(tabId, name) {
    const k = KEYS[name];
    if (!k) throw new ActionError('key_not_allowed', `Unknown key: ${name}`);
    const common = { key: k.key, code: k.code, windowsVirtualKeyCode: k.vk };
    await send(tabId, 'Input.dispatchKeyEvent', { ...common, type: k.text ? 'keyDown' : 'rawKeyDown', ...(k.text ? { text: k.text } : {}) });
    await send(tabId, 'Input.dispatchKeyEvent', { ...common, type: 'keyUp' });
  }
  async function waitLoaded(tabId, limitMs) {
    const end = now() + limitMs;
    while (now() < end) {
      await sleep(250);
      const ready = await run(tabId, () => document.readyState, {}).catch(() => null);
      if (ready === 'complete') return;
    }
  }

  const queue = (tabId, job) => {
    const tail = (serial.get(tabId) ?? Promise.resolve()).catch(() => {}).then(job);
    serial.set(tabId, tail);
    return tail;
  };

  return {
    /** What the person must be asked about for this ref. */
    probe: (tabId, ref) => queue(tabId, () => run(tabId, probeFn, { ref })),
    /** Runs one action. Never reads a form value (only `readField` does, before a `type`), never evaluates the agent's own script. */
    act: (tabId, action, args, { label, mascot }) => queue(tabId, async () => {
      const refOf = async (focus) => {
        if (typeof args.ref !== 'string') throw new ActionError('ref_required', 'This action needs a ref from a snapshot.');
        const spot = await run(tabId, prepareFn, { ref: args.ref, focus });
        if (!spot?.found) throw new ActionError('stale_ref', 'That element is gone: take a new snapshot.');
        return spot;
      };
      await run(tabId, haloFn, { on: true, label, mascot }).catch(() => {});
      // The agent's mascot follows where it acts.
      const follow = (spot) => run(tabId, haloMoveFn, { x: spot.x, y: spot.y }).catch(() => {});
      switch (action) {
        case 'snapshot': return run(tabId, snapshotFn, SNAPSHOT);
        case 'screenshot': {
          // The halo is part of the page: it must not be in what the agent sees.
          await run(tabId, haloVisibleFn, { visible: false }).catch(() => {});
          try {
            const shot = await send(tabId, 'Page.captureScreenshot', { format: 'jpeg', quality: 70 });
            return { mime: 'image/jpeg', image_base64: shot.data };
          } finally {
            await run(tabId, haloVisibleFn, { visible: true }).catch(() => {});
          }
        }
        case 'navigate': {
          const res = await send(tabId, 'Page.navigate', { url: args.url });
          if (res.errorText) throw new ActionError('navigation_failed', res.errorText);
          worlds.delete(tabId);
          await waitLoaded(tabId, 15_000);
          return { navigated: true };
        }
        case 'click': { const s = await refOf(false); await follow(s); await click(tabId, s.x, s.y); return { clicked: true }; }
        case 'type': {
          if (typeof args.text !== 'string') throw new ActionError('text_required', 'type needs a text.');
          await follow(await refOf(true));
          await send(tabId, 'Input.insertText', { text: args.text });
          if (args.submit === true) await press(tabId, 'Enter');
          return { typed: args.text.length };
        }
        case 'press': await press(tabId, String(args.key)); return { pressed: String(args.key) };
        case 'scroll': return run(tabId, scrollFn, { direction: ['up', 'down', 'left', 'right'].includes(args.direction) ? args.direction : 'down', amount: Math.min(Math.max(Number(args.amount) || 600, 1), 5000) });
        case 'wait_for': {
          const limit = Math.min(Math.max(Number(args.timeout_ms) || 10_000, 500), WAIT_MAX_MS);
          if (typeof args.text !== 'string') { await sleep(Math.min(limit, 10_000)); return { waited: true }; }
          const end = now() + limit;
          while (now() < end) {
            if (await run(tabId, hasTextFn, { text: args.text })) return { found: true };
            await sleep(300);
          }
          return { found: false };
        }
        default: throw new ActionError('action_not_allowed', 'Unknown action.');
      }
    }),
    /** Before a `type`: what the field holds, for the journal's undo. { found, readable, value?, key? } (never a sensitive field). */
    readField: (tabId, ref) => queue(tabId, async () => {
      const key = `u${(undoSeq += 1)}`;
      const res = await run(tabId, fieldValueFn, { ref, key, max: MAX_PREV_CHARS });
      return res?.readable ? { ...res, key } : { found: !!res?.found, readable: false };
    }).catch(() => ({ found: false, readable: false })),
    /** Puts a field's earlier value back. -> { found } */
    restoreField: (tabId, key, value) => queue(tabId, () => run(tabId, restoreFieldFn, { key, value })),
    /** A small capture of what the tab shows now (the halo is hidden for it), or null. */
    thumb: (tabId) => queue(tabId, async () => {
      await run(tabId, haloVisibleFn, { visible: false }).catch(() => {});
      try {
        const { cssVisualViewport: v } = await send(tabId, 'Page.getLayoutMetrics');
        const scale = Math.min(1, THUMB_WIDTH / Math.max(v.clientWidth, 1));
        const shot = await send(tabId, 'Page.captureScreenshot', { format: 'jpeg', quality: 45, clip: { x: 0, y: 0, width: v.clientWidth, height: v.clientHeight, scale } });
        return shot.data;
      } finally {
        await run(tabId, haloVisibleFn, { visible: true }).catch(() => {});
      }
    }).catch(() => null),
    /**
     * One frame of the live view of a tab that is not on screen: small, low quality, the halo stays (it is part of the
     * show). Not queued behind the agent's actions: a long wait must not freeze the picture. Keeps the tab attached.
     */
    frame: async (tabId) => {
      if (!focused.has(tabId)) { await send(tabId, 'Emulation.setFocusEmulationEnabled', { enabled: true }); focused.add(tabId); }
      const { cssVisualViewport: v } = await send(tabId, 'Page.getLayoutMetrics');
      const scale = Math.min(1, FRAME_WIDTH / Math.max(v.clientWidth, 1));
      const shot = await send(tabId, 'Page.captureScreenshot', { format: 'jpeg', quality: 40, clip: { x: 0, y: 0, width: v.clientWidth, height: v.clientHeight, scale } });
      return shot.data;
    },
    showHalo: (tabId, label, mascot) => queue(tabId, () => run(tabId, haloFn, { on: true, label, mascot })),
    /** Takes the halo off the page (lend ended); best effort, the tab may already be gone. */
    clearHalo: (tabId) => queue(tabId, () => run(tabId, haloFn, { on: false, label: '' })).catch(() => {}),
    detach,
    detachAll: () => Promise.all([...attached.keys()].map(detach)),
    isAttached: (tabId) => attached.has(tabId),
  };
}
