// The first amount in a text, as a number ("1 299,99 €", "$1,299.99", "1.299,99", "12,5"). Same rule as the daemon's
// parsePrice (orchestrator/src/chrome-extension/watch-extract.ts): the last separator is the decimal one, unless it is the only kind,
// appears once and is followed by exactly three digits.
export function parsePrice(text) {
  const m = /\d[\d\s  .,']*/.exec(String(text));
  if (!m) return null;
  let raw = m[0].replace(/[\s  ']/g, '').replace(/[.,]+$/, '');
  if (!raw) return null;
  const last = Math.max(raw.lastIndexOf('.'), raw.lastIndexOf(','));
  if (last !== -1) {
    const decimals = raw.length - last - 1;
    const sep = raw[last];
    const kinds = new Set(raw.match(/[.,]/g));
    const isDecimal = kinds.size > 1 || (raw.split(sep).length === 2 && decimals !== 3);
    raw = isDecimal ? `${raw.slice(0, last).replace(/[.,]/g, '')}.${raw.slice(last + 1)}` : raw.replace(/[.,]/g, '');
  }
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}
