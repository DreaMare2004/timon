// One command from the daemon, from the arrival to the answer. Every guard lives here, in this order:
// deadline, vocabulary, lent tab, page type, site approval, sensitive field. All collaborators are injected.
import { ACTIONS, COMMAND_MARGIN_MS, isOAuthUrl, sensitiveReason, siteOf } from './policy.js';

const FAIL = (error, message) => ({ ok: false, error, ...(message ? { message } : {}) });

/**
 * deps: now, isLent(tabId), getTab(tabId) -> { url } | throws, approvals, cdp { probe, act }, post(result),
 *       label(): "<agent> uses this tab", mascot?(): the agent's small mascot as data (halo), setTimer/clearTimer.
 */
export function createExecutor(deps) {
  const { now = Date.now, setTimer = setTimeout, clearTimer = clearTimeout } = deps;

  async function guarded(command, stopAt) {
    const { tab: tabId, action, args = {} } = command;
    if (!ACTIONS.includes(action)) return FAIL('action_not_allowed');
    if (!deps.isLent(tabId)) return FAIL('tab_not_lent');
    let tab;
    try { tab = await deps.getTab(tabId); } catch { return FAIL('tab_closed'); }
    const here = siteOf(tab.url);
    if (!here) return FAIL('page_not_allowed', 'Browser pages cannot be driven.');

    // A consent screen is asked every time, even on a site the person allowed.
    if (!(await deps.approvals.check(here, { mustAsk: isOAuthUrl(tab.url), reason: isOAuthUrl(tab.url) ? 'oauth' : 'site' }))) return FAIL('denied');

    if (action === 'navigate') {
      const target = siteOf(args.url);
      if (!target) return FAIL('page_not_allowed', 'Only web addresses can be opened.');
      if (!(await deps.approvals.check(target, { mustAsk: isOAuthUrl(args.url), reason: isOAuthUrl(args.url) ? 'oauth' : 'site' }))) return FAIL('denied');
    }
    if (action === 'close_tab') {
      await deps.closeTab(tabId);
      return { ok: true, data: { closed: true } };
    }
    if ((action === 'click' || action === 'type') && typeof args.ref === 'string') {
      const flags = await deps.cdp.probe(tabId, args.ref);
      if (!flags?.found) return FAIL('stale_ref', 'That element is gone: take a new snapshot.');
      const reason = sensitiveReason(flags);
      if (reason && !(await deps.approvals.check(here, { mustAsk: true, reason }))) return FAIL('denied');
    }
    // Approvals can take a minute: the deadline is checked again right before acting.
    if (now() >= stopAt) return FAIL('expired');
    try {
      return { ok: true, data: await deps.cdp.act(tabId, action, args, { label: deps.label(), mascot: deps.mascot?.() }) };
    } catch (err) {
      return FAIL(typeof err?.code === 'string' ? err.code : 'failed', String(err?.message ?? err).slice(0, 200));
    }
  }

  return {
    /** Runs the command and posts its answer. Past `deadline - 10 s` nothing is done: the daemon has stopped waiting. */
    async handle(command) {
      const stopAt = command.deadline - COMMAND_MARGIN_MS;
      if (now() >= stopAt) return;
      let timer;
      const expired = new Promise((resolve) => { timer = setTimer(() => resolve(FAIL('expired')), Math.max(0, stopAt - now())); });
      const result = await Promise.race([guarded(command, stopAt), expired]).catch((err) => FAIL('failed', String(err?.message ?? err).slice(0, 200)));
      clearTimer(timer);
      // An answer after the deadline would be a lie about what happened: drop it.
      if (now() >= command.deadline) return;
      await deps.post({ command_id: command.id, ...result });
    },
  };
}
