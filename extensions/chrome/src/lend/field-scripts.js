// The only page-side functions that touch a form value, kept apart from page-scripts.js (which never does).
// They run inside the lent page like the others, so each must be self-contained.

/**
 * Before the agent types: what a text field holds, kept only to put it back on "undo". A password, a payment
 * or a one-time-code field is never read (nor a field of an unknown kind). The element is remembered here, in
 * the page's isolated world, under a key of its own: refs change at every snapshot, the key does not.
 */
export function fieldValueFn({ ref, key, max }) {
  const el = globalThis.__timonRefs?.get(ref);
  if (!el || !el.isConnected) return { found: false };
  const tag = el.tagName.toLowerCase();
  const hint = `${el.autocomplete || ''} ${el.name || ''} ${el.id || ''} ${el.getAttribute('aria-label') || ''}`;
  if (/password|pass|pwd|cc-|card|cvv|cvc|iban|one-time|otp|secret|token|pin\b/i.test(hint)) return { found: true, readable: false };
  const textual = ['text', 'search', 'email', 'url', 'tel', 'number', ''].includes(el.type || '');
  let value;
  if (tag === 'textarea' || (tag === 'input' && textual)) value = el.value;
  else if (el.isContentEditable) value = el.textContent;
  else return { found: true, readable: false };
  if (value.length > max) return { found: true, readable: false };
  (globalThis.__timonUndo ??= new Map()).set(key, el);
  return { found: true, readable: true, value };
}

/** "Undo" of a typed text: puts back the value a field had, if that same element is still on the page. */
export function restoreFieldFn({ key, value }) {
  const el = globalThis.__timonUndo?.get(key);
  if (!el || !el.isConnected) return { found: false };
  if (el.isContentEditable && !('value' in el)) el.textContent = value;
  else {
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
  }
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  globalThis.__timonUndo.delete(key);
  return { found: true };
}
