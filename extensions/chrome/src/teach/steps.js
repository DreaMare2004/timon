// The steps of a journey being shown, as the panel keeps them: pure functions, nothing here touches Chrome.
// A step is exactly what the daemon's skill route accepts (orchestrator/src/chrome-extension/taught-skill.ts),
// plus a local `id` for the editor and a `sensitive` flag the panel strips before sending.
export const STEPS_MAX = 100;
/** A navigation this soon after a click or Enter is that gesture's own effect, not a step of its own. */
export const IMPLIED_NAVIGATION_MS = 2500;

let counter = 0;
const nextId = () => `s${++counter}`;
const VARIABLE = /^[a-z][a-z0-9_]{0,39}$/;

/** `Password` -> `password`, `Card number` -> `card_number`: a variable name the daemon accepts. */
export function variableName(text, taken = []) {
  const base = String(text ?? '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/^[^a-z]+/, '').slice(0, 32) || 'value';
  let name = base;
  for (let n = 2; taken.includes(name); n++) name = `${base}_${n}`;
  return name;
}

const sameTarget = (a, b) => !!a && !!b && a.selector === b.selector && a.name === b.name;

/** A step as the editor holds it, from an event of the page or the tab. Null for what is not a step. */
function fromEvent(event, now, taken) {
  if (!event || typeof event !== 'object') return null;
  const step = { id: nextId(), at: now };
  switch (event.kind) {
    case 'navigate': return typeof event.url === 'string' ? { ...step, kind: 'navigate', url: event.url } : null;
    case 'click': return event.target ? { ...step, kind: 'click', target: event.target, ...(event.label ? { label: event.label } : {}) } : null;
    case 'type':
      if (!event.target) return null;
      // A secret never has a value here: the page script did not read it.
      return event.sensitive
        ? { ...step, kind: 'type', target: event.target, sensitive: true, variable: variableName(event.target.name || event.target.role, taken) }
        : { ...step, kind: 'type', target: event.target, value: String(event.value ?? '') };
    case 'key': return typeof event.key === 'string' ? { ...step, kind: 'key', key: event.key } : null;
    case 'scroll': return event.direction === 'up' || event.direction === 'down' ? { ...step, kind: 'scroll', direction: event.direction } : null;
    default: return null;
  }
}

/**
 * Adds what just happened. Typing again in the same field replaces its step, scrolling the same way twice is one scroll,
 * and a page change caused by a click or Enter is left out (the click already says it).
 */
export function addEvent(steps, event, now = Date.now()) {
  const step = fromEvent(event, now, steps.map((s) => s.variable).filter(Boolean));
  if (!step || steps.length >= STEPS_MAX) return steps;
  const last = steps.at(-1);
  if (last) {
    if (step.kind === 'type' && last.kind === 'type' && sameTarget(last.target, step.target)) return [...steps.slice(0, -1), { ...step, label: last.label, id: last.id }];
    if (step.kind === 'scroll' && last.kind === 'scroll' && last.direction === step.direction) return steps;
    if (step.kind === 'navigate' && (last.kind === 'click' || last.kind === 'key') && now - last.at < IMPLIED_NAVIGATION_MS) return steps;
    if (step.kind === 'navigate' && last.kind === 'navigate' && last.url === step.url) return steps;
  }
  return [...steps, step];
}

export const removeStep = (steps, id) => steps.filter((s) => s.id !== id);
export const renameStep = (steps, id, label) => steps.map((s) => (s.id === id ? { ...s, label: String(label).trim().slice(0, 200) || undefined } : s));
export const addWait = (steps, seconds = 3) => (steps.length >= STEPS_MAX ? steps : [...steps, { id: nextId(), at: Date.now(), kind: 'wait', seconds }]);

/** Turns a typed step into a variable to ask for, or back into its literal. A sensitive field cannot go back: it has no value. */
export function setVariable(steps, id, on) {
  const taken = steps.filter((s) => s.id !== id && s.variable).map((s) => s.variable);
  return steps.map((s) => {
    if (s.id !== id || s.kind !== 'type') return s;
    if (on) return { ...s, variable: s.variable ?? variableName(s.target?.name || s.target?.role, taken) };
    if (s.sensitive) return s;
    const { variable, ...rest } = s;
    return rest;
  });
}

/** Renames the variable of a step, keeping names valid and distinct. Returns the steps unchanged when the name is not usable. */
export function renameVariable(steps, id, name) {
  const clean = String(name).trim();
  if (!VARIABLE.test(clean) || steps.some((s) => s.id !== id && s.variable === clean)) return steps;
  return steps.map((s) => (s.id === id && s.variable ? { ...s, variable: clean } : s));
}

/** One line of the editor, in the person's own words: what the step does. */
export function summarize(step, translate) {
  const what = step.target ? [step.target.role, step.target.name && `“${step.target.name}”`].filter(Boolean).join(' ') || translate('teachElement') : '';
  switch (step.kind) {
    case 'navigate': return translate('teachStep_navigate', step.url);
    case 'click': return translate('teachStep_click', what);
    case 'type': return step.variable ? translate('teachStep_typeVariable', step.variable, what) : translate('teachStep_type', step.value ?? '', what);
    case 'key': return translate('teachStep_key', step.key);
    case 'scroll': return translate(`teachStep_scroll_${step.direction}`);
    case 'wait': return translate('teachStep_wait', String(step.seconds));
    default: return '';
  }
}

/**
 * The body of POST /api/chrome-extension/skills: only what the daemon takes. A sensitive step carries no value at all, and
 * a variable the person named is declared with a hint saying what it is.
 */
export function toBody({ name, description, startUrl, agent, steps, routine }) {
  const variables = [];
  const out = steps.map((s) => {
    const base = { kind: s.kind, ...(s.label ? { label: s.label } : {}) };
    switch (s.kind) {
      case 'navigate': return { ...base, url: s.url };
      case 'click': return { ...base, target: s.target };
      case 'type':
        if (s.variable) {
          if (!variables.some((v) => v.name === s.variable)) variables.push({ name: s.variable, ...(s.target?.name ? { hint: s.target.name } : {}) });
          return { ...base, target: s.target, variable: s.variable };
        }
        return { ...base, target: s.target, value: s.value ?? '' };
      case 'key': return { ...base, key: s.key };
      case 'scroll': return { ...base, direction: s.direction };
      default: return { ...base, seconds: s.seconds };
    }
  });
  return {
    name, start_url: startUrl, agent, steps: out,
    ...(description ? { description } : {}),
    ...(variables.length ? { variables } : {}),
    ...(routine ? { routine } : {}),
  };
}
