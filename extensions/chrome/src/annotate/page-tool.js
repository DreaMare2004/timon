// What runs INSIDE the page for "Annotate". No chrome.* except a one-line notice to the panel, so it stays testable.
//
// `annotateTool` is injected with chrome.scripting.executeScript (isolated world), so it must stay self-contained.
// It draws on a closed shadow root over the page: a canvas for the marks (kept in document coordinates, so they
// follow the scroll), and a small box to type a comment. It writes nothing into the page's own markup, reads no
// form value, sends nothing: the panel asks for a snapshot and the picture. `stop` removes every trace.
//
// op 'start'    arg: { tool, labels } -> { ok }     open the layer
// op 'tool'     arg: 'browse'|'pin'|'box'|'arrow'|'stroke'
// op 'snapshot' -> { url, title, viewport, scroll, items }   boxes are relative to the viewport
// op 'comment'  arg: { n, text }   op 'remove' arg: n   op 'clear'
// op 'quiet'    arg: boolean   hide the comment box and the hover frame (for the picture)
// op 'stop'     -> { ok }
export function annotateTool(op, arg) {
  const KEY = '__timonAnnotate';
  const COLOR = '#d4572e';
  const MAX_ITEMS = 40;
  const MAX_POINTS = 600;
  const TEXT_MAX = 200;
  const SELECTOR_MAX = 500;
  const MIN_SHAPE = 8;

  const clip = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
  const notify = () => { try { chrome.runtime.sendMessage({ type: 'annotate-changed' }).catch(() => {}); } catch { /* the panel is closed */ } };
  let S = globalThis[KEY];

  // ── A selector that survives a reload: id, test hooks, stable classes, then position ──
  const esc = (s) => (globalThis.CSS && CSS.escape ? CSS.escape(s) : String(s).replace(/[^\w-]/g, '\\$&'));
  // Generated names (css-modules, hashes, long digit runs) change at every build: they make a bad address.
  const generated = (s) => /\d{3,}|^[_-]?[a-z0-9]{1,3}[A-Z0-9][A-Za-z0-9]{4,}$|^css-|^[a-f0-9]{8,}$/.test(s);
  const count = (sel) => { try { return document.querySelectorAll(sel).length; } catch { return 0; } };
  function segment(el) {
    const tag = el.tagName.toLowerCase();
    if (el.id && !generated(el.id)) return { text: `${tag}#${esc(el.id)}`, anchored: true };
    for (const attr of ['data-testid', 'data-test', 'data-cy', 'data-qa']) {
      const v = el.getAttribute(attr);
      if (v) return { text: `${tag}[${attr}="${v.replace(/["\\]/g, '')}"]`, anchored: true };
    }
    const classes = [...(el.classList ?? [])].filter((c) => !generated(c)).slice(0, 2);
    let text = tag + classes.map((c) => `.${esc(c)}`).join('');
    const parent = el.parentElement;
    if (parent) {
      const same = [...parent.children].filter((c) => c.tagName === el.tagName && (!classes.length || classes.every((c2) => c.classList.contains(c2))));
      if (same.length > 1) text += `:nth-of-type(${[...parent.children].filter((c) => c.tagName === el.tagName).indexOf(el) + 1})`;
    }
    return { text, anchored: false };
  }
  function selectorOf(el) {
    const parts = [];
    for (let node = el, depth = 0; node && node.nodeType === 1 && depth < 8; node = node.parentElement, depth += 1) {
      const seg = segment(node);
      parts.unshift(seg.text);
      const path = parts.join(' > ');
      if (seg.anchored || node.tagName === 'BODY' || count(path) === 1) return path.slice(0, SELECTOR_MAX);
    }
    return parts.join(' > ').slice(0, SELECTOR_MAX);
  }
  // The visible words of an element, never a field's value (innerText leaves those out); cut short.
  const textOf = (el) => (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) ? clip(el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.getAttribute('name'), TEXT_MAX) : clip(el.innerText ?? el.textContent, TEXT_MAX));

  function elementAt(x, y) {
    S.host.style.display = 'none';
    const el = document.elementFromPoint(x, y);
    S.host.style.display = '';
    return el && el !== document.documentElement ? el : document.body;
  }
  const info = (el) => (el ? { selector: selectorOf(el), tag: el.tagName.toLowerCase(), text: textOf(el), el } : { selector: '', tag: '', text: '', el: null });

  // ── Geometry: marks live in document coordinates, drawn minus the scroll ──
  const sx = () => window.scrollX;
  const sy = () => window.scrollY;
  function anchorOf(it) {
    const g = it.geom;
    if (it.kind === 'pin') {
      if (it.el && it.el.isConnected) {
        const r = it.el.getBoundingClientRect();
        return [r.left + g.fx * r.width, r.top + g.fy * r.height];
      }
      return [g.x - sx(), g.y - sy()];
    }
    if (it.kind === 'box') return [g.x - sx(), g.y - sy()];
    if (it.kind === 'arrow') return [g.x1 - sx(), g.y1 - sy()];
    return [g.pts[0][0] - sx(), g.pts[0][1] - sy()];
  }
  function boxOf(it) {
    const g = it.geom;
    if (it.kind === 'pin' && it.el && it.el.isConnected) {
      const r = it.el.getBoundingClientRect();
      return { x: r.left, y: r.top, width: r.width, height: r.height };
    }
    let xs;
    let ys;
    if (it.kind === 'pin') { xs = [g.x, g.x]; ys = [g.y, g.y]; }
    else if (it.kind === 'box') { xs = [g.x, g.x + g.w]; ys = [g.y, g.y + g.h]; }
    else if (it.kind === 'arrow') { xs = [g.x1, g.x2]; ys = [g.y1, g.y2]; }
    else { xs = g.pts.map((p) => p[0]); ys = g.pts.map((p) => p[1]); }
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    return { x: x - sx(), y: y - sy(), width: Math.max(...xs) - x, height: Math.max(...ys) - y };
  }

  // ── Drawing ──
  function draw() {
    const { canvas } = S;
    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    c.lineWidth = 3;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = COLOR;
    c.fillStyle = COLOR;
    if (S.hover && !S.quiet) {
      const r = S.hover.getBoundingClientRect();
      c.save();
      c.setLineDash([6, 4]);
      c.strokeRect(r.left, r.top, r.width, r.height);
      c.restore();
    }
    const all = S.draft ? [...S.items, S.draft] : S.items;
    for (const it of all) shape(c, it);
    for (const it of S.items) badge(c, it);
  }
  function shape(c, it) {
    const g = it.geom;
    c.strokeStyle = COLOR;
    if (it.kind === 'box') {
      c.save();
      c.globalAlpha = 0.12;
      c.fillRect(g.x - sx(), g.y - sy(), g.w, g.h);
      c.restore();
      c.strokeRect(g.x - sx(), g.y - sy(), g.w, g.h);
    } else if (it.kind === 'arrow') {
      const [x1, y1, x2, y2] = [g.x1 - sx(), g.y1 - sy(), g.x2 - sx(), g.y2 - sy()];
      const a = Math.atan2(y2 - y1, x2 - x1);
      c.beginPath();
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
      c.moveTo(x2 - 14 * Math.cos(a - 0.45), y2 - 14 * Math.sin(a - 0.45));
      c.lineTo(x2, y2);
      c.lineTo(x2 - 14 * Math.cos(a + 0.45), y2 - 14 * Math.sin(a + 0.45));
      c.stroke();
    } else if (it.kind === 'stroke') {
      c.beginPath();
      g.pts.forEach(([x, y], i) => (i ? c.lineTo(x - sx(), y - sy()) : c.moveTo(x - sx(), y - sy())));
      c.stroke();
    } else if (it.kind === 'pin' && it.el && it.el.isConnected) {
      const r = it.el.getBoundingClientRect();
      c.save();
      c.globalAlpha = 0.6;
      c.strokeRect(r.left, r.top, r.width, r.height);
      c.restore();
    }
  }
  function badge(c, it) {
    const [x, y] = anchorOf(it);
    c.save();
    c.fillStyle = COLOR;
    c.strokeStyle = '#ffffff';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(x, y, 11, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#ffffff';
    c.font = '600 12px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(String(it.n), x, y + 0.5);
    c.restore();
  }
  const redraw = () => { if (S && !S.frame) S.frame = requestAnimationFrame(() => { S.frame = 0; if (S.canvas.isConnected) draw(); }); };

  // ── The comment box ──
  function closeBox() { S.box?.remove(); S.box = null; }
  function openBox(it) {
    closeBox();
    const root = S.root;
    const area = document.createElement('textarea');
    area.rows = 3;
    area.maxLength = 1000;
    area.placeholder = S.labels.placeholder;
    area.value = it.comment;
    const ok = document.createElement('button');
    ok.type = 'button';
    ok.textContent = S.labels.save;
    const box = document.createElement('div');
    box.className = 'box';
    box.append(area, ok);
    const [x, y] = anchorOf(it);
    box.style.left = `${Math.max(8, Math.min(window.innerWidth - 248, x + 14))}px`;
    box.style.top = `${Math.max(8, Math.min(window.innerHeight - 130, y + 14))}px`;
    const save = () => { it.comment = area.value.trim(); closeBox(); notify(); };
    ok.addEventListener('click', save);
    area.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); save(); }
      if (e.key === 'Escape') { e.preventDefault(); closeBox(); }
    });
    root.append(box);
    S.box = box;
    area.focus();
  }

  // ── Adding marks ──
  function push(kind, geom, target) {
    if (S.items.length >= MAX_ITEMS) return null;
    const it = { n: S.items.length + 1, kind, geom, comment: '', ...info(target) };
    S.items.push(it);
    redraw();
    notify();
    return it;
  }
  const bboxCenter = (it) => { const b = boxOf(it); return [b.x + b.width / 2, b.y + b.height / 2]; };

  function onDown(e) {
    if (S.tool === 'browse' || e.button !== 0) return;
    e.preventDefault();
    closeBox();
    S.canvas.setPointerCapture(e.pointerId);
    const x = e.clientX;
    const y = e.clientY;
    const dx = x + sx();
    const dy = y + sy();
    if (S.tool === 'pin') {
      const el = elementAt(x, y);
      const r = el.getBoundingClientRect();
      const it = push('pin', { fx: r.width ? (x - r.left) / r.width : 0, fy: r.height ? (y - r.top) / r.height : 0, x: dx, y: dy }, el);
      if (it) openBox(it);
      return;
    }
    S.draft = S.tool === 'box' ? { kind: 'box', n: 0, geom: { x: dx, y: dy, w: 0, h: 0 }, origin: [dx, dy] }
      : S.tool === 'arrow' ? { kind: 'arrow', n: 0, geom: { x1: dx, y1: dy, x2: dx, y2: dy } }
        : { kind: 'stroke', n: 0, geom: { pts: [[dx, dy]] } };
  }
  function onMove(e) {
    if (S.tool === 'browse') return;
    if (S.tool === 'pin') {
      const el = elementAt(e.clientX, e.clientY);
      if (el !== S.hover) { S.hover = el; redraw(); }
      return;
    }
    const d = S.draft;
    if (!d) return;
    const dx = e.clientX + sx();
    const dy = e.clientY + sy();
    if (d.kind === 'box') {
      const [ox, oy] = d.origin;
      d.geom = { x: Math.min(ox, dx), y: Math.min(oy, dy), w: Math.abs(dx - ox), h: Math.abs(dy - oy) };
    } else if (d.kind === 'arrow') {
      d.geom.x2 = dx;
      d.geom.y2 = dy;
    } else {
      const last = d.geom.pts[d.geom.pts.length - 1];
      if (Math.hypot(dx - last[0], dy - last[1]) > 3 && d.geom.pts.length < MAX_POINTS) d.geom.pts.push([dx, dy]);
    }
    redraw();
  }
  function onUp() {
    const d = S.draft;
    S.draft = null;
    if (!d) return;
    const big = { box: d.geom.w >= MIN_SHAPE && d.geom.h >= MIN_SHAPE, arrow: Math.hypot(d.geom.x2 - d.geom.x1, d.geom.y2 - d.geom.y1) >= MIN_SHAPE, stroke: d.geom.pts?.length > 2 }[d.kind];
    if (!big) { redraw(); return; }
    // The element a shape points at: the one under the middle of a box or a stroke, under the tip of an arrow.
    const probe = { ...d, n: 0 };
    const [cx, cy] = d.kind === 'arrow' ? [d.geom.x2 - sx(), d.geom.y2 - sy()] : bboxCenter(probe);
    const it = push(d.kind, d.geom, elementAt(cx, cy));
    if (it) openBox(it);
  }

  // ── Ops ──
  const snapshot = () => ({
    url: location.href,
    title: document.title,
    viewport: { width: window.innerWidth, height: window.innerHeight },
    scroll: { x: sx(), y: sy() },
    items: S.items.map((it) => ({ n: it.n, kind: it.kind, comment: it.comment, selector: it.selector, tag: it.tag, text: it.text, rect: boxOf(it) })),
  });
  function setTool(tool) {
    S.tool = ['pin', 'box', 'arrow', 'stroke'].includes(tool) ? tool : 'browse';
    S.canvas.style.pointerEvents = S.tool === 'browse' ? 'none' : 'auto';
    S.canvas.style.cursor = S.tool === 'pin' ? 'pointer' : 'crosshair';
    S.hover = null;
    S.draft = null;
    redraw();
  }
  function teardown() {
    if (!S) return;
    cancelAnimationFrame(S.frame);
    window.removeEventListener('scroll', redraw, true);
    window.removeEventListener('resize', redraw);
    S.host.remove();
    delete globalThis[KEY];
    S = undefined;
  }

  if (op === 'stop') { teardown(); return { ok: true }; }
  if (op === 'start') {
    if (S && S.host.isConnected) { setTool(arg?.tool); return { ok: true }; }
    const host = document.createElement('div');
    host.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none;';
    const root = host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = 'canvas{position:fixed;inset:0;width:100vw;height:100vh;}'
      + '.box{position:fixed;width:232px;display:flex;flex-direction:column;gap:6px;padding:8px;background:#fff;color:#1c1917;border-radius:10px;box-shadow:0 4px 18px rgba(0,0,0,.35);pointer-events:auto;font:13px system-ui,sans-serif}'
      + 'textarea{font:inherit;resize:none;border:1px solid #d6d3d1;border-radius:6px;padding:6px;color:inherit;background:#fff}'
      + 'button{align-self:flex-end;font:inherit;font-weight:600;color:#fff;background:#d4572e;border:0;border-radius:6px;padding:4px 12px;cursor:pointer}';
    const canvas = document.createElement('canvas');
    root.append(style, canvas);
    S = globalThis[KEY] = { host, root, canvas, items: [], draft: null, hover: null, tool: 'browse', box: null, frame: 0, quiet: false, labels: { placeholder: 'Comment', save: 'OK', ...(arg?.labels ?? {}) } };
    // A key typed in the comment box must not reach the page's own shortcuts.
    for (const type of ['keydown', 'keyup', 'keypress']) host.addEventListener(type, (e) => e.stopPropagation());
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    window.addEventListener('scroll', redraw, true);
    window.addEventListener('resize', redraw);
    (document.body ?? document.documentElement).append(host);
    setTool(arg?.tool);
    return { ok: true };
  }
  if (!S || !S.host.isConnected) return null;
  if (op === 'tool') { setTool(arg); return { ok: true }; }
  if (op === 'snapshot') return snapshot();
  if (op === 'comment') {
    const it = S.items.find((x) => x.n === arg?.n);
    if (it) it.comment = clip(arg.text, 1000);
    return { ok: Boolean(it) };
  }
  if (op === 'remove' || op === 'clear') {
    closeBox();
    S.items = op === 'clear' ? [] : S.items.filter((x) => x.n !== arg);
    S.items.forEach((x, i) => { x.n = i + 1; });
    redraw();
    return { ok: true };
  }
  if (op === 'quiet') {
    S.quiet = arg === true;
    if (S.quiet) { closeBox(); S.hover = null; }
    draw();
    return { ok: true };
  }
  return null;
}
