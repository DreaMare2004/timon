// The one function injected into the person's tab while they show Timon a journey (chrome.scripting.executeScript,
// `func` + `args`). Self-contained: Chrome serialises it, so nothing outside its body exists over there.
//   'start' -> true   listens to what the person does and reports each gesture to the panel (runtime message `teach-event`)
//   'stop'  -> true   stops listening
// A gesture is described, never copied: an element by its role, its visible name and a stable selector; a typed value
// only when the field is not a secret. The value of a password, payment or one-time-code field is NEVER read: the
// event says `sensitive` and the panel replaces it by a variable to ask for. Nothing is written into the page.
export function teachPageScript(op) {
  const KEY = '__timonTeach';
  if (op === 'stop') {
    window[KEY]?.stop();
    return true;
  }
  if (op !== 'start') return null;
  window[KEY]?.stop();

  const flat = (text) => String(text ?? '').replace(/\s+/g, ' ').trim();
  const IDENT = /^[A-Za-z][\w-]*$/;
  // An id made of digits or a long hash changes at every load: not worth a selector.
  const stableId = (id) => IDENT.test(id) && id.length <= 40 && !/\d{4,}/.test(id) && !/^[a-f0-9-]{16,}$/i.test(id);
  const SECRET_NAME = /pass(word|wd)?|pwd|secret|otp|one.?time|2fa|cvv|cvc|csc|card.?(number|num|no)|cc-?(num|number|csc|exp)|iban|\bpin\b|token/i;
  const SECRET_AUTOCOMPLETE = /current-password|new-password|one-time-code|cc-/i;

  const isSensitive = (el) => {
    const type = String(el.getAttribute?.('type') ?? el.type ?? '').toLowerCase();
    if (type === 'password') return true;
    if (SECRET_AUTOCOMPLETE.test(String(el.getAttribute?.('autocomplete') ?? ''))) return true;
    return SECRET_NAME.test(`${el.getAttribute?.('name') ?? ''} ${el.id ?? ''}`);
  };

  const roleOf = (el) => {
    const explicit = flat(el.getAttribute?.('role'));
    if (explicit) return explicit.toLowerCase();
    const tag = String(el.tagName ?? '').toLowerCase();
    if (tag === 'a') return 'link';
    if (tag === 'button') return 'button';
    if (tag === 'select') return 'combobox';
    if (tag === 'textarea') return 'textbox';
    if (tag === 'input') {
      const type = String(el.getAttribute?.('type') ?? 'text').toLowerCase();
      if (type === 'checkbox' || type === 'radio') return type;
      if (type === 'submit' || type === 'button' || type === 'reset' || type === 'image') return 'button';
      return 'textbox';
    }
    return '';
  };

  const nameOf = (el) => {
    const aria = flat(el.getAttribute?.('aria-label'));
    if (aria) return aria.slice(0, 120);
    // A label that wraps its control also holds the control's own text (a list's options): only its words count.
    const labelText = (l) => (l.childNodes
      ? [...l.childNodes].filter((n) => n.nodeType === 3 || (n.nodeType === 1 && !['SELECT', 'INPUT', 'TEXTAREA', 'BUTTON'].includes(n.tagName))).map((n) => n.textContent ?? '').join(' ')
      : (l.innerText ?? l.textContent));
    const labels = el.labels ? [...el.labels].map((l) => flat(labelText(l))).filter(Boolean) : [];
    if (labels.length) return labels.join(' ').slice(0, 120);
    const tag = String(el.tagName ?? '').toLowerCase();
    const type = String(el.getAttribute?.('type') ?? '').toLowerCase();
    if (tag === 'input' && (type === 'submit' || type === 'button')) return flat(el.value).slice(0, 120);
    const own = flat(el.innerText ?? el.textContent);
    if (own && tag !== 'input' && tag !== 'textarea' && tag !== 'select') return own.slice(0, 120);
    return flat(el.getAttribute?.('placeholder') || el.getAttribute?.('title') || el.getAttribute?.('alt') || el.getAttribute?.('name')).slice(0, 120);
  };

  const unique = (selector, el) => {
    try { return document.querySelectorAll(selector).length === 1 && document.querySelector(selector) === el; } catch { return false; }
  };
  const quote = (value) => `"${String(value).replace(/["\\]/g, '')}"`;

  // The most stable address the element offers: an id, a test attribute, a name, then a short path of tag:nth-of-type.
  const selectorOf = (el) => {
    const tag = String(el.tagName ?? '').toLowerCase();
    if (el.id && stableId(el.id) && unique(`#${el.id}`, el)) return `#${el.id}`;
    for (const attr of ['data-testid', 'data-test', 'data-qa', 'data-cy', 'name', 'aria-label']) {
      const value = el.getAttribute?.(attr);
      if (value && value.length <= 80) {
        const candidate = `${tag}[${attr}=${quote(value)}]`;
        if (unique(candidate, el)) return candidate;
      }
    }
    const parts = [];
    for (let node = el; node && node.nodeType === 1 && parts.length < 5; node = node.parentElement) {
      const t = String(node.tagName).toLowerCase();
      if (node !== el && node.id && stableId(node.id) && unique(`#${node.id}`, node)) { parts.unshift(`#${node.id}`); break; }
      let n = 1;
      for (let s = node.previousElementSibling; s; s = s.previousElementSibling) if (s.tagName === node.tagName) n++;
      parts.unshift(t === 'body' || t === 'html' ? t : `${t}:nth-of-type(${n})`);
      if (t === 'body') break;
    }
    return parts.join(' > ').slice(0, 500);
  };

  const describe = (el) => {
    const target = { tag: String(el.tagName ?? '').toLowerCase(), selector: selectorOf(el) };
    const role = roleOf(el);
    const name = nameOf(el);
    if (role) target.role = role;
    if (name) target.name = name;
    return target;
  };

  // The element a click really meant: the nearest thing that can be clicked, not the icon inside it.
  const clickable = (el) => {
    for (let node = el; node && node.nodeType === 1; node = node.parentElement) {
      const tag = String(node.tagName).toLowerCase();
      if (['a', 'button', 'select', 'summary', 'input'].includes(tag) || node.getAttribute?.('role') || node.hasAttribute?.('onclick')) return node;
    }
    return el;
  };
  const TEXT_TYPES = new Set(['text', 'search', 'email', 'tel', 'url', 'number', 'password', 'date', 'time', 'datetime-local', 'month', 'week']);
  const isTextField = (el) => {
    const tag = String(el.tagName ?? '').toLowerCase();
    if (tag === 'textarea') return true;
    if (tag !== 'input') return el.isContentEditable === true;
    return TEXT_TYPES.has(String(el.getAttribute?.('type') ?? 'text').toLowerCase());
  };

  const send = (event) => {
    try { chrome.runtime.sendMessage({ type: 'teach-event', event }); } catch { /* the panel is closed: nothing to tell */ }
  };

  // Typing is reported once per field, when the person leaves it or does something else: not one step per keystroke.
  let pending = null;
  const flush = () => {
    if (!pending) return;
    const el = pending;
    pending = null;
    const target = describe(el);
    if (isSensitive(el)) return send({ kind: 'type', target, sensitive: true });
    const tag = String(el.tagName ?? '').toLowerCase();
    if (tag === 'select') return;
    send({ kind: 'type', target, value: String(el.value ?? el.textContent ?? '').slice(0, 500) });
  };

  const onInput = (event) => {
    const el = event.target;
    if (el instanceof Element && isTextField(el)) { if (pending && pending !== el) flush(); pending = el; }
  };
  const onChange = (event) => {
    const el = event.target;
    if (!(el instanceof Element)) return;
    const tag = String(el.tagName ?? '').toLowerCase();
    if (tag === 'select') {
      const target = describe(el);
      const choice = flat(el.selectedOptions?.[0]?.textContent).slice(0, 120);
      return send({ kind: 'click', target, label: `Choose “${choice}” in ${target.name || 'the list'}` });
    }
    if (isTextField(el)) { pending = el; flush(); }
  };
  const onClick = (event) => {
    if (!(event.target instanceof Element) || event.isTrusted === false) return;
    flush();
    const el = clickable(event.target);
    // Clicking into a text field only focuses it: the typing that follows is the step.
    if (isTextField(el)) return;
    if (String(el.tagName).toLowerCase() === 'select') return;
    send({ kind: 'click', target: describe(el) });
  };
  const KEYS = new Set(['Enter', 'Escape', 'Tab']);
  const onKey = (event) => {
    if (!KEYS.has(event.key) || event.ctrlKey || event.metaKey || event.altKey || event.isTrusted === false) return;
    flush();
    send({ kind: 'key', key: event.key });
  };
  let lastY = window.scrollY;
  let scrollTimer = 0;
  const onScroll = () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      const moved = window.scrollY - lastY;
      lastY = window.scrollY;
      if (Math.abs(moved) > 120) send({ kind: 'scroll', direction: moved > 0 ? 'down' : 'up' });
    }, 400);
  };

  const on = [['input', onInput], ['change', onChange], ['click', onClick], ['keydown', onKey]];
  for (const [name, fn] of on) document.addEventListener(name, fn, true);
  window.addEventListener('scroll', onScroll, true);
  window[KEY] = {
    stop() {
      flush();
      clearTimeout(scrollTimer);
      for (const [name, fn] of on) document.removeEventListener(name, fn, true);
      window.removeEventListener('scroll', onScroll, true);
      window[KEY] = undefined;
    },
  };
  return true;
}
