// Functions that run INSIDE the lent page, in an isolated world (CDP `Page.createIsolatedWorld`): the page's
// own scripts cannot see their variables. Each one is serialised with `toString()`, so it must be
// self-contained. Nothing here reads a form value: only labels, and a field is named, never quoted.

export function snapshotFn({ maxText, maxElements }) {
  const refs = (globalThis.__timonRefs = new Map());
  const lines = [];
  let n = 0;
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
  };
  const clean = (s) => (s || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  const SELECTOR = 'a[href],button,input,select,textarea,summary,iframe,frame,[role=button],[role=link],[role=checkbox],[role=tab],[role=menuitem],[contenteditable=""],[contenteditable=true],[tabindex]:not([tabindex="-1"])';
  const walk = (root) => {
    for (const el of root.querySelectorAll(SELECTOR)) {
      if (n >= maxElements) return;
      if (!visible(el)) continue;
      const ref = `e${++n}`;
      refs.set(ref, el);
      const tag = el.tagName.toLowerCase();
      if (tag === 'iframe' || tag === 'frame') { lines.push(`[${ref}] ${tag} (content not reachable)`); continue; }
      const type = tag === 'input' ? (el.type || 'text') : '';
      const sensitive = type === 'password' || /(^|\s)cc-/.test(el.autocomplete || '');
      const name = sensitive ? '' : clean(el.getAttribute('aria-label') || el.innerText || el.placeholder || el.title || el.getAttribute('name'));
      lines.push(`[${ref}] ${el.getAttribute('role') || tag}${type ? `(${type})` : ''}${name ? ` "${name}"` : ''}${sensitive ? ' (sensitive field)' : ''}`);
    }
    for (const host of root.querySelectorAll('*')) if (host.shadowRoot && n < maxElements) walk(host.shadowRoot);
  };
  walk(document);
  return { url: location.href, title: document.title, text: (document.body?.innerText || '').slice(0, maxText), elements: lines };
}

/** What the person must be asked about before the agent touches this element. */
export function probeFn({ ref }) {
  const el = globalThis.__timonRefs?.get(ref);
  if (!el || !el.isConnected) return { found: false };
  const tag = el.tagName.toLowerCase();
  return {
    found: true,
    sensitive: (tag === 'input' && el.type === 'password') || /(^|\s)cc-/.test(el.autocomplete || ''),
    framed: tag === 'iframe' || tag === 'frame',
    // A custom element whose shadow root we cannot open: what is inside is out of sight.
    closedShadow: tag.includes('-') && !el.shadowRoot && el.childElementCount === 0,
  };
}

export function prepareFn({ ref, focus }) {
  const el = globalThis.__timonRefs?.get(ref);
  if (!el || !el.isConnected) return { found: false };
  el.scrollIntoView({ block: 'center', inline: 'center' });
  if (focus) el.focus();
  const r = el.getBoundingClientRect();
  return { found: true, x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

export function scrollFn({ direction, amount }) {
  const dy = direction === 'up' ? -amount : direction === 'down' ? amount : 0;
  const dx = direction === 'left' ? -amount : direction === 'right' ? amount : 0;
  window.scrollBy(dx, dy);
  return { x: Math.round(scrollX), y: Math.round(scrollY) };
}

export function hasTextFn({ text }) {
  return (document.body?.innerText || '').toLowerCase().includes(String(text).toLowerCase());
}

/** The "<agent> uses this tab" halo: a closed shadow root, never catching a pointer event. */
export function haloFn({ on, label }) {
  const ID = '__timon_halo';
  document.getElementById(ID)?.remove();
  if (!on) return true;
  const host = document.createElement('div');
  host.id = ID;
  host.setAttribute('style', 'all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none');
  const root = host.attachShadow({ mode: 'closed' });
  const frame = document.createElement('div');
  frame.setAttribute('style', 'position:fixed;inset:0;pointer-events:none;box-shadow:inset 0 0 0 3px #c9a7ff,inset 0 0 24px 4px rgba(201,167,255,.55)');
  const tag = document.createElement('div');
  tag.textContent = label;
  tag.setAttribute('style', 'position:fixed;top:8px;left:50%;transform:translateX(-50%);pointer-events:none;background:#c9a7ff;color:#110e15;font:600 12px system-ui,sans-serif;padding:3px 10px;border-radius:999px');
  root.append(frame, tag);
  document.documentElement.append(host);
  return true;
}

export function haloVisibleFn({ visible }) {
  const host = document.getElementById('__timon_halo');
  if (host) host.style.visibility = visible ? 'visible' : 'hidden';
  return true;
}
