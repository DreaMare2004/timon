// Which sites an agent may work on. Pure: the settings, the question to the person and the clock come in.
//  - a blocked site (and its subdomains) is refused, always;
//  - without "ask before each new site", every other site is open;
//  - with it, the first visit asks: allow this site / only this time / refuse. Silence is a refusal.
import { siteOf, matchSite } from './lib.js';

/** The person has this long to answer; the daemon gives up on a command at 120 s, so the answer must come first. */
export const APPROVAL_TIMEOUT_MS = 100_000;
/** "Only this time" holds for this long for the same agent and site: one visit is many calls, not one. */
export const ONCE_TTL_MS = 5 * 60_000;

export class AccessError extends Error {}

/**
 * `deps`: { load() -> settings, remember(list, site, entry) -> Promise (writes into blocked/approved),
 *           ask({ agent, site, url }) -> 'always' | 'once' | 'deny', now(), setTimer, clearTimer }.
 */
export function createAccess({ load, remember, ask, now = Date.now, timeoutMs = APPROVAL_TIMEOUT_MS, setTimer = setTimeout, clearTimer = clearTimeout }) {
  const asking = new Map(); // site -> Promise<'always'|'once'|'deny'>: one question per site, however many calls wait
  const once = new Map(); // `${agent} ${site}` -> expiry

  const withTimeout = (promise) => new Promise((resolve) => {
    const timer = setTimer(() => resolve('timeout'), timeoutMs);
    promise.then((v) => { clearTimer(timer); resolve(v); }, () => { clearTimer(timer); resolve('deny'); });
  });

  return {
    /** Resolves when `agent` may work on `url`; throws an AccessError whose text is for the agent. */
    async check(agent, url) {
      const site = siteOf(url); // throws for a page an agent may never drive (browser pages, files)
      const { blocked, approved, ask: askFirst } = await load();
      if (site !== null && matchSite(site, blocked)) throw new AccessError(`The user blocked ${site}. Do not retry.`);
      if (site === null || !askFirst || matchSite(site, approved)) return;
      const key = `${agent} ${site}`;
      if ((once.get(key) ?? 0) > now()) return;
      if (!asking.has(site)) asking.set(site, withTimeout(ask({ agent, site, url })).finally(() => asking.delete(site)));
      const answer = await asking.get(site);
      if (answer === 'always') { await remember('approved', site, { agent }); return; }
      if (answer === 'once') { once.set(key, now() + ONCE_TTL_MS); return; }
      // Refusing remembers the site as blocked; a silence or a closed window decides nothing for next time.
      if (answer === 'deny') await remember('blocked', site, { agent });
      throw new AccessError(`Access to ${site} was not granted. Do not retry without the user's consent.`);
    },
  };
}
