// The one function injected into a page for the watches (chrome.scripting.executeScript, `func` + `args`). It has to be
// self-contained: Chrome serialises it, so nothing outside its body exists over there.
//   'detect'     -> { title, url, prices: [{ selector, text }] }   the prices the page shows
//   'pick'       -> Promise<{ selector, text } | null>             the element the person clicks (Esc or 'cancelPick': null)
//   'cancelPick' -> true
//   'read', { target, selector } -> { found, text }                 what a background check reads
// Nothing here writes markup into the page's own nodes: the picker's frame is one styled <div>.
export function watchPageScript(op, arg) {
  const MAX_TEXT = 200000;
  const IDENT = /^[\w-]+$/;
  const flat = (text) => String(text ?? '').replace(/\s+/g, ' ').trim();

  // A selector the daemon's small matcher understands too: tag#id when the id is unique, else a path of tag:nth-of-type(n).
  function selectorOf(el) {
    const parts = [];
    for (let node = el; node && node.nodeType === 1; node = node.parentElement) {
      const tag = node.tagName.toLowerCase();
      if (node.id && IDENT.test(node.id) && document.getElementById(node.id) === node) {
        parts.unshift(`${tag}#${node.id}`);
        break;
      }
      let n = 1;
      for (let s = node.previousElementSibling; s; s = s.previousElementSibling) if (s.tagName === node.tagName) n++;
      parts.unshift(tag === 'body' || tag === 'html' ? tag : `${tag}:nth-of-type(${n})`);
      if (tag === 'body') break;
    }
    return parts.join(' > ');
  }

  const textOfElement = (el) => (el.tagName === 'META' ? flat(el.getAttribute('content')) : flat(el.innerText ?? el.textContent));

  if (op === 'read') {
    if (arg?.target === 'page' || !arg?.selector) return { found: true, text: flat(document.body?.innerText).slice(0, MAX_TEXT) };
    let el = null;
    try { el = document.querySelector(arg.selector); } catch { /* an invalid selector finds nothing */ }
    return el ? { found: true, text: textOfElement(el).slice(0, MAX_TEXT) } : { found: false, text: '' };
  }

  if (op === 'detect') {
    const prices = [];
    const seen = new Set();
    const add = (selector, text) => {
      const key = flat(text);
      if (!key || seen.has(key) || prices.length >= 5) return;
      seen.add(key);
      prices.push({ selector, text: key });
    };
    for (const selector of ['meta[property="product:price:amount"]', 'meta[property="og:price:amount"]', 'meta[itemprop="price"]']) {
      const meta = document.querySelector(selector);
      const content = flat(meta?.getAttribute('content'));
      if (content && /\d/.test(content)) add(selector, content);
    }
    const CURRENCY = /[€$£¥]|\b(?:EUR|USD|GBP|CHF|CAD)\b/i;
    const nodes = document.querySelectorAll('[itemprop="price"], [data-price], [class*="price" i], [id*="price" i]');
    for (let i = 0; i < nodes.length && i < 80; i++) {
      const el = nodes[i];
      const text = flat(el.innerText ?? el.textContent);
      if (!text || text.length > 40 || !/\d/.test(text)) continue;
      if (!CURRENCY.test(text) && !el.matches('[itemprop="price"]')) continue;
      // "From 49,90 €" is a price, "free shipping over 50 €" is a sentence.
      if (text.replace(/[\d\s.,'€$£¥%+-]/g, '').length > 8) continue;
      const box = el.getBoundingClientRect();
      if (box.width === 0 && box.height === 0) continue;
      add(selectorOf(el), text);
    }
    return { title: flat(document.title), url: location.href, prices };
  }

  if (op === 'cancelPick') {
    window.__timonWatchPick?.cancel();
    return true;
  }

  if (op === 'pick') {
    window.__timonWatchPick?.cancel();
    return new Promise((resolve) => {
      const frame = document.createElement('div');
      frame.setAttribute('style', 'position:fixed;z-index:2147483647;pointer-events:none;border:2px solid #3b82f6;background:rgba(59,130,246,.15);border-radius:3px;display:none');
      document.documentElement.append(frame);
      let target = null;
      const move = (event) => {
        target = event.target instanceof Element ? event.target : null;
        if (!target) return;
        const r = target.getBoundingClientRect();
        frame.style.display = 'block';
        frame.style.left = `${r.left}px`;
        frame.style.top = `${r.top}px`;
        frame.style.width = `${r.width}px`;
        frame.style.height = `${r.height}px`;
      };
      const finish = (answer) => {
        document.removeEventListener('mousemove', move, true);
        document.removeEventListener('click', click, true);
        document.removeEventListener('keydown', key, true);
        frame.remove();
        window.__timonWatchPick = undefined;
        resolve(answer);
      };
      const click = (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (!target) return;
        finish({ selector: selectorOf(target), text: textOfElement(target).slice(0, 200) });
      };
      const key = (event) => { if (event.key === 'Escape') { event.preventDefault(); finish(null); } };
      document.addEventListener('mousemove', move, true);
      document.addEventListener('click', click, true);
      document.addEventListener('keydown', key, true);
      window.__timonWatchPick = { cancel: () => finish(null) };
    });
  }
  return null;
}
