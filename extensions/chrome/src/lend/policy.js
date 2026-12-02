// What an agent may do on a tab the person lent, and when the person must be asked.
// Pure functions: the actions, the sites and the approvals. No chrome.* here, so they are tested alone.

/** The whole vocabulary. Scripts, secrets and uploads are not in it, on purpose (the daemon refuses them too). */
export const ACTIONS = ['snapshot', 'screenshot', 'navigate', 'click', 'type', 'press', 'scroll', 'wait_for', 'close_tab'];

/** The person has this long to answer a card; silence is a refusal. */
export const APPROVAL_TIMEOUT_MS = 100_000;
/** The extension stops acting this long before the daemon gives up on a command. */
export const COMMAND_MARGIN_MS = 10_000;

/** The origin of a web page, or null for anything an agent may never drive (browser pages, files, the extension itself). */
export function siteOf(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.origin : null;
  } catch {
    return null;
  }
}

/** An OAuth consent screen: asked every time, even on a site the person allowed. */
export function isOAuthUrl(url) {
  try {
    const u = new URL(url);
    return /oauth|authorize/i.test(u.pathname) && u.searchParams.has('client_id');
  } catch {
    return false;
  }
}

/** What a field is, from what the page probe reported: these are asked every time. */
export function sensitiveReason(flags) {
  if (!flags) return null;
  if (flags.sensitive) return 'sensitiveField';
  if (flags.framed || flags.closedShadow) return 'closedContext';
  return null;
}

/**
 * Site decisions. `store` keeps what the person chose "always" (allow | deny) per origin; "once" lasts for the
 * current turn only (`endTurn`). `ask(site, reason, { once })` shows the card and resolves 'once' | 'always' | 'deny'.
 * A reason that must always be asked (`mustAsk`) never reads or writes the stored choice and offers no "always".
 */
export function createApprovals({ store, ask, timeoutMs = APPROVAL_TIMEOUT_MS, setTimer = setTimeout, clearTimer = clearTimeout }) {
  const turn = new Set();
  const withTimeout = (promise) => new Promise((resolve) => {
    const timer = setTimer(() => resolve('deny'), timeoutMs);
    promise.then((v) => { clearTimer(timer); resolve(v); }, () => { clearTimer(timer); resolve('deny'); });
  });
  return {
    /** Resolves true when the action may go on. */
    async check(site, { mustAsk = false, reason = 'site' } = {}) {
      if (!site) return false;
      if (!mustAsk) {
        const saved = await store.get(site);
        if (saved === 'deny') return false;
        if (saved === 'allow' || turn.has(site)) return true;
      }
      const answer = await withTimeout(ask(site, reason, { always: !mustAsk }));
      if (answer === 'always' && !mustAsk) { await store.set(site, 'allow'); return true; }
      if (answer === 'once') { if (!mustAsk) turn.add(site); return true; }
      return false;
    },
    endTurn() { turn.clear(); },
  };
}
