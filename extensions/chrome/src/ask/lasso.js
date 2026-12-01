// The overlay the person draws their zone on. It is injected on their click (the context menu item), runs in the
// tab's isolated world, reads nothing from the page and sends one message back: the rectangle, in CSS pixels of
// the viewport. Self-contained: executeScript serialises this function, so it can use nothing outside it.
export function drawLasso(labels) {
  const existing = document.getElementById('timon-lasso');
  if (existing) existing.remove();
  const root = document.createElement('div');
  root.id = 'timon-lasso';
  const shadow = root.attachShadow({ mode: 'closed' });
  const layer = document.createElement('div');
  const hint = document.createElement('div');
  const box = document.createElement('div');
  const base = 'position:fixed;inset:0;z-index:2147483647;';
  layer.style.cssText = `${base}cursor:crosshair;background:rgba(10,20,40,.35);`;
  box.style.cssText = 'position:fixed;display:none;border:2px solid #4c9aff;background:rgba(76,154,255,.12);border-radius:3px;pointer-events:none;';
  hint.style.cssText = 'position:fixed;top:14px;left:50%;transform:translateX(-50%);padding:6px 12px;border-radius:999px;background:#1b1f24;color:#fff;font:13px system-ui,sans-serif;pointer-events:none;';
  hint.textContent = labels?.hint ?? '';
  shadow.append(layer, box, hint);
  let start = null;
  const finish = (rect) => {
    document.removeEventListener('keydown', onKey, true);
    root.remove();
    // Two frames: the overlay must be gone from the next capture.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      chrome.runtime.sendMessage({ type: 'lasso-result', rect, viewport: { width: window.innerWidth, height: window.innerHeight } });
    }));
  };
  const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); finish(null); } };
  const rectOf = (e) => ({ x: Math.min(start.x, e.clientX), y: Math.min(start.y, e.clientY), w: Math.abs(e.clientX - start.x), h: Math.abs(e.clientY - start.y) });
  layer.addEventListener('mousedown', (e) => { e.preventDefault(); start = { x: e.clientX, y: e.clientY }; box.style.display = 'block'; });
  layer.addEventListener('mousemove', (e) => {
    if (!start) return;
    const r = rectOf(e);
    box.style.left = `${r.x}px`; box.style.top = `${r.y}px`; box.style.width = `${r.w}px`; box.style.height = `${r.h}px`;
  });
  layer.addEventListener('mouseup', (e) => { if (start) finish(rectOf(e)); });
  document.addEventListener('keydown', onKey, true);
  document.documentElement.append(root);
}
