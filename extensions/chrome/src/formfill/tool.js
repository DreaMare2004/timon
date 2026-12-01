// What runs INSIDE the page for "Fill with Timon". No chrome.* here, so node --test can run this file.
//
// `formTool` is injected with chrome.scripting.executeScript, so it must stay self-contained: it uses only the
// page's own globals. It never submits anything: it reads the structure of a form, puts proposed values in the
// fields (highlighted), and puts the original values back.
//
// Never read, never filled: password, payment card (autocomplete cc-*), one-time codes, identity documents and
// bank details, hidden / file / button inputs, disabled and read-only fields. A field that already has a value is
// left alone, and no existing value is ever sent: the structure carries labels, types and options only.

/**
 * op 'detect'  -> { count }                       how many fields Timon could fill in the main form
 * op 'extract' -> { fields, excluded, skipped, truncated, url, title }
 * op 'apply'   -> arg: [{ id, value }]  -> { applied: [id], missing: [id] }
 * op 'restore' -> arg: [id] or null (all) -> { restored: [id] }
 */
export function formTool(op, arg) {
  const STORE = '__timonFormFill';
  const FIELD_MAX_N = 60;
  const OPTIONS_MAX_N = 50;
  const LABEL_MAX = 200;
  const NOT_FILLABLE = new Set(['hidden', 'file', 'submit', 'button', 'reset', 'image', 'range', 'color']);
  const SENSITIVE_AUTOCOMPLETE = /(^|\s)(cc-|current-password|new-password|one-time-code)/i;
  const IDENTITY = /\b(ssn|social[\s_-]?security|passport|passeport|national[\s_-]?id|id[\s_-]?(number|card)|nif|nir|s[eé]curit[eé][\s_-]?sociale|carte[\s_-]?d.?identit[eé]|permis[\s_-]?de[\s_-]?conduire|driver.?s?[\s_-]?licen[sc]e|tax[\s_-]?id|num[eé]ro[\s_-]?fiscal)\b/i; // french-ok: French field names a form can carry
  const PAYMENT = /\b(iban|bic|swift|cvv|cvc|cvv2|card[\s_-]?number|credit[\s_-]?card|num[eé]ro[\s_-]?de[\s_-]?carte|carte[\s_-]?bancaire|routing[\s_-]?number|account[\s_-]?number)\b/i; // french-ok: French field names a form can carry
  const SECRET = /\b(password|passwd|mot[\s_-]?de[\s_-]?passe|pin|otp|2fa|captcha|token|secret)\b/i;
  const INNER = new Set(['SELECT', 'INPUT', 'TEXTAREA', 'OPTION', 'SCRIPT', 'STYLE']);

  const state = (globalThis[STORE] ??= { elements: new Map(), originals: new Map() });
  const clip = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

  const textOf = (node) => {
    if (!node) return '';
    if (node.nodeType === 3) return String(node.nodeValue ?? '');
    if (node.nodeType !== 1 || INNER.has(String(node.tagName).toUpperCase())) return '';
    return Array.from(node.childNodes ?? []).map(textOf).join(' ');
  };

  const labelOf = (el) => {
    const parts = [];
    for (const l of Array.from(el.labels ?? [])) parts.push(textOf(l));
    let text = clip(parts.join(' '), LABEL_MAX);
    if (!text) text = clip(el.getAttribute?.('aria-label'), LABEL_MAX);
    if (!text) {
      const ids = String(el.getAttribute?.('aria-labelledby') ?? '').split(/\s+/).filter(Boolean);
      text = clip(ids.map((i) => textOf(document.getElementById?.(i))).join(' '), LABEL_MAX);
    }
    return text || clip(el.getAttribute?.('placeholder') || el.getAttribute?.('title') || el.name || el.id, LABEL_MAX);
  };

  const sensitiveReason = (el, label) => {
    const type = String(el.type ?? '').toLowerCase();
    const auto = String(el.getAttribute?.('autocomplete') ?? '');
    if (type === 'password' || /(^|\s)(current-password|new-password)/i.test(auto)) return 'password';
    if (/(^|\s)cc-/i.test(auto)) return 'payment';
    if (/(^|\s)one-time-code/i.test(auto)) return 'secret';
    const hay = `${el.name ?? ''} ${el.id ?? ''} ${label}`;
    if (PAYMENT.test(hay)) return 'payment';
    if (IDENTITY.test(hay)) return 'identity';
    if (SECRET.test(hay)) return 'secret';
    return null;
  };

  const visible = (el) => {
    if (typeof el.checkVisibility === 'function') return el.checkVisibility({ visibilityProperty: true });
    const style = getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden';
  };

  // Every control of the page, grouped in forms; the main form is the one with the most fillable fields.
  const scan = () => {
    const all = Array.from(document.querySelectorAll('input,textarea,select'));
    const groups = new Map();
    const excluded = [];
    for (const el of all) {
      const tag = String(el.tagName).toUpperCase();
      const type = tag === 'INPUT' ? String(el.type ?? 'text').toLowerCase() : tag.toLowerCase();
      if (NOT_FILLABLE.has(type)) continue;
      if (el.disabled || el.readOnly || !visible(el)) continue;
      const label = labelOf(el);
      const reason = sensitiveReason(el, label);
      if (reason) { excluded.push({ label, reason }); continue; }
      const key = el.form ?? null;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push({ el, type, label });
    }
    let best = [];
    let bestKey = null;
    for (const [key, list] of groups) {
      // Controls outside any <form> count as one loose group.
      if (list.length > best.length) { best = list; bestKey = key; }
    }
    return { controls: best, formEl: bestKey, excluded };
  };

  const buildFields = () => {
    const { controls, excluded } = scan();
    const fields = [];
    const elements = new Map();
    let skipped = 0;
    let truncated = false;
    const radios = new Map();
    for (const { el, type, label } of controls) {
      if (type === 'radio') {
        const key = `${el.name ?? ''}`;
        if (!radios.has(key)) radios.set(key, []);
        radios.get(key).push({ el, label });
        continue;
      }
      const filled = type === 'checkbox' ? el.checked === true : type !== 'select' && String(el.value ?? '').trim() !== '';
      if (filled) { skipped += 1; continue; }
      const field = { id: '', type, label, required: el.required === true };
      if (type === 'select') {
        field.options = Array.from(el.options ?? []).filter((o) => String(o.value ?? '') !== '').slice(0, OPTIONS_MAX_N)
          .map((o) => ({ value: clip(o.value, 100), label: clip(o.textContent ?? o.label, 100) }));
        if (el.multiple) continue;
      }
      if (el.maxLength > 0 && el.maxLength < 100000) field.maxLength = el.maxLength;
      if (type === 'number' || type === 'date' || type === 'time' || type === 'month') {
        for (const k of ['min', 'max']) { const v = el.getAttribute?.(k); if (v) field[k] = clip(v, 30); }
      }
      const ph = clip(el.getAttribute?.('placeholder'), 80);
      if (ph && ph !== label) field.placeholder = ph;
      fields.push(field);
      elements.set(field, [el]);
    }
    for (const [name, group] of radios) {
      if (group.some((r) => r.el.checked)) { skipped += 1; continue; }
      const first = group[0].el;
      const legend = first.closest?.('fieldset')?.querySelector?.('legend');
      const label = clip(textOf(legend), LABEL_MAX) || clip(name, LABEL_MAX) || group[0].label;
      const options = group.slice(0, OPTIONS_MAX_N).map((r) => ({ value: clip(r.el.value, 100), label: r.label }));
      const field = { id: '', type: 'radio', label, required: group.some((r) => r.el.required === true), options };
      fields.push(field);
      elements.set(field, group.map((r) => r.el));
    }
    if (fields.length > FIELD_MAX_N) { fields.length = FIELD_MAX_N; truncated = true; }
    fields.forEach((f, i) => { f.id = `f${i + 1}`; });
    return { fields, elements, excluded, skipped, truncated };
  };

  const setNative = (el, value) => {
    const tag = String(el.tagName).toUpperCase();
    const proto = tag === 'TEXTAREA' ? globalThis.HTMLTextAreaElement?.prototype : tag === 'SELECT' ? globalThis.HTMLSelectElement?.prototype : globalThis.HTMLInputElement?.prototype;
    const desc = proto && Object.getOwnPropertyDescriptor(proto, 'value');
    if (desc?.set) desc.set.call(el, value); else el.value = value;
  };
  const notify = (el) => {
    el.dispatchEvent?.(new Event('input', { bubbles: true }));
    el.dispatchEvent?.(new Event('change', { bubbles: true }));
  };
  const remember = (id, els) => {
    if (state.originals.has(id)) return;
    state.originals.set(id, els.map((el) => ({
      el, value: el.value, checked: el.checked,
      outline: el.style?.outline ?? '', outlineOffset: el.style?.outlineOffset ?? '', background: el.style?.backgroundColor ?? '',
    })));
  };
  const highlight = (el) => {
    if (!el.style) return;
    el.style.outline = '2px solid #7c5cff';
    el.style.outlineOffset = '2px';
    if (!['checkbox', 'radio'].includes(String(el.type).toLowerCase())) el.style.backgroundColor = 'rgba(124,92,255,0.12)';
  };

  if (op === 'detect') {
    return { count: buildFields().fields.length };
  }

  if (op === 'extract') {
    const built = buildFields();
    state.elements = new Map(built.fields.map((f) => [f.id, built.elements.get(f)]));
    state.originals = new Map();
    return {
      fields: built.fields, excluded: built.excluded.slice(0, 30), skipped: built.skipped, truncated: built.truncated,
      url: location.href, title: document.title,
    };
  }

  if (op === 'apply') {
    const applied = [];
    const missing = [];
    for (const item of Array.isArray(arg) ? arg : []) {
      const els = state.elements.get(item.id);
      if (!els || els.some((el) => el.isConnected === false)) { missing.push(item.id); continue; }
      remember(item.id, els);
      const first = els[0];
      const type = String(first.type ?? '').toLowerCase();
      if (els.length > 1 || type === 'radio') {
        const target = els.find((el) => String(el.value) === String(item.value));
        if (!target) { missing.push(item.id); continue; }
        for (const el of els) el.checked = el === target;
        highlight(target);
        notify(target);
      } else if (type === 'checkbox') {
        first.checked = item.value === true;
        highlight(first);
        notify(first);
      } else if (String(first.tagName).toUpperCase() === 'SELECT') {
        if (!Array.from(first.options ?? []).some((o) => String(o.value) === String(item.value))) { missing.push(item.id); continue; }
        setNative(first, String(item.value));
        highlight(first);
        notify(first);
      } else {
        setNative(first, String(item.value));
        highlight(first);
        notify(first);
      }
      applied.push(item.id);
    }
    const firstApplied = applied.length ? state.elements.get(applied[0])?.[0] : null;
    firstApplied?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
    return { applied, missing };
  }

  if (op === 'restore') {
    const wanted = Array.isArray(arg) ? arg : Array.from(state.originals.keys());
    const restored = [];
    for (const id of wanted) {
      const saved = state.originals.get(id);
      if (!saved) continue;
      for (const o of saved) {
        if (o.el.isConnected === false) continue;
        const type = String(o.el.type ?? '').toLowerCase();
        if (type === 'checkbox' || type === 'radio') o.el.checked = o.checked; else setNative(o.el, o.value);
        if (o.el.style) {
          o.el.style.outline = o.outline;
          o.el.style.outlineOffset = o.outlineOffset;
          o.el.style.backgroundColor = o.background;
        }
        notify(o.el);
      }
      state.originals.delete(id);
      restored.push(id);
    }
    return { restored };
  }

  return null;
}
