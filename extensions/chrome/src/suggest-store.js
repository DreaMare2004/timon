// Where the rules of the person live: chrome.storage.sync, so they follow them from one Chrome to another.
// A sync item is capped at 8 KB, so the list is an index plus one item per rule, never one big item.
import { sanitizeRule, MAX_RULES } from './suggest-rules.js';

const INDEX = 'timon.suggest';
const RULE = 'timon.suggest.r.';

/** { rules, disabled }: the person's rules in order, and the ids of the default rules they switched off. */
export async function loadRules(c = chrome) {
  const index = (await c.storage.sync.get(INDEX))[INDEX];
  const ids = Array.isArray(index?.order) ? index.order.filter((i) => typeof i === 'string').slice(0, MAX_RULES) : [];
  const stored = ids.length ? await c.storage.sync.get(ids.map((i) => RULE + i)) : {};
  const rules = ids.map((i) => sanitizeRule({ ...stored[RULE + i], id: i })).filter(Boolean);
  const disabled = new Set(Array.isArray(index?.disabled) ? index.disabled.filter((i) => typeof i === 'string') : []);
  return { rules, disabled };
}

/** Writes the whole state; the items of rules that are gone are removed. */
export async function saveRules({ rules, disabled }, c = chrome) {
  const previous = (await c.storage.sync.get(INDEX))[INDEX];
  const kept = rules.slice(0, MAX_RULES);
  const items = { [INDEX]: { order: kept.map((r) => r.id), disabled: [...disabled] } };
  for (const r of kept) items[RULE + r.id] = r;
  await c.storage.sync.set(items);
  const gone = (Array.isArray(previous?.order) ? previous.order : []).filter((i) => !kept.some((r) => r.id === i));
  if (gone.length) await c.storage.sync.remove(gone.map((i) => RULE + i));
}

export const SUGGEST_KEYS = { INDEX, RULE };
