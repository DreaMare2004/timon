// One command from the daemon, from the arrival to the answer. Every guard lives here, in this order:
// deadline, vocabulary, lent tab, page type, site approval, sensitive field. All collaborators are injected.
import { SHOWN } from './journal.js';
import { ACTIONS, COMMAND_MARGIN_MS, isOAuthUrl, sensitiveReason, siteOf } from './policy.js';

const FAIL = (error, message) => ({ ok: false, error, ...(message ? { message } : {}) });

/**
 * deps: now, isLent(tabId), getTab(tabId) -> { url } | throws, approvals, cdp { probe, act }, post(result),
 *       label(): "<agent> uses this tab", mascot?(): the agent's small mascot as data (halo), setTimer/clearTimer,
 *       journal?: { record(entry) } (what was done, for the history and its undo).
 */
export function createExecutor(deps) {
  const { now = Date.now, setTimer = setTimeout, clearTimer = clearTimeout } = deps;

  const CAPTURE_MS = 3_000;
  const { sleep = (ms) => new Promise((r) => setTimer(r, ms)) } = deps;
  // A click returns before the page it triggers has started to load: look for the new address for a moment.
  const SETTLE_POLLS = 6;
  const SETTLE_MS = 150;
  // The journal never slows the agent down for long and never fails an action that worked.
  async function journalStep({ tabId, action, args, ok, error, target, before, prev, noCapture }) {
    if (!deps.journal) return;
    try {
      let after = action === 'close_tab' ? null : await deps.getTab(tabId).catch(() => null);
      for (let i = 0; action === 'click' && after && after.url === before && i < SETTLE_POLLS; i += 1) {
        await sleep(SETTLE_MS);
        after = await deps.getTab(tabId).catch(() => after);
      }
      let thumb = null;
      // A step on a password, payment or hidden-context field is journaled without a capture: the page may show anything.
      if (ok && !noCapture && SHOWN.has(action) && deps.cdp.thumb) {
        let timer;
        const late = new Promise((resolve) => { timer = setTimer(() => resolve(null), CAPTURE_MS); });
        thumb = await Promise.race([deps.cdp.thumb(tabId), late]).catch(() => null);
        clearTimer(timer);
      }
      const urlAfter = after?.url ?? before;
      let undo;
      if (action === 'navigate' || (action === 'click' && siteOf(urlAfter) && urlAfter !== before)) undo = { kind: 'back' };
      else if (action === 'type') undo = prev?.readable ? { kind: 'value', key: prev.key, value: prev.value } : { kind: 'none', reason: prev?.found === false ? 'field_gone' : 'field_private' };
      else if (action === 'close_tab') undo = { kind: 'none', reason: 'closed' };
      else if (action === 'click' || action === 'press') undo = { kind: 'none', reason: action };
      deps.journal.record({ tab: tabId, action, ok, error, target, urlBefore: before, urlAfter, thumb, undo });
    } catch { /* a journal that fails must not fail the action */ }
  }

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
      await journalStep({ tabId, action, args, ok: true, target: {}, before: tab.url });
      return { ok: true, data: { closed: true } };
    }
    // What the journal will say about this step, learned before it changes the page.
    const target = {};
    let prev = null;
    let noCapture = false;
    if (action === 'navigate') target.url = args.url;
    if (action === 'press') target.key = String(args.key);
    if (action === 'scroll') target.direction = String(args.direction ?? 'down');
    if (action === 'type' && typeof args.text === 'string') target.chars = args.text.length;
    if ((action === 'click' || action === 'type') && typeof args.ref === 'string') {
      const flags = await deps.cdp.probe(tabId, args.ref);
      if (!flags?.found) return FAIL('stale_ref', 'That element is gone: take a new snapshot.');
      const reason = sensitiveReason(flags);
      if (reason && !(await deps.approvals.check(here, { mustAsk: true, reason }))) return FAIL('denied');
      target.label = flags.label ?? '';
      noCapture = !!reason;
      // The earlier value is remembered for "undo" only for a field that is not sensitive (the page script checks again).
      if (action === 'type' && !reason && deps.journal && deps.cdp.readField) prev = await deps.cdp.readField(tabId, args.ref);
    }
    // Approvals can take a minute: the deadline is checked again right before acting.
    if (now() >= stopAt) return FAIL('expired');
    try {
      const data = await deps.cdp.act(tabId, action, args, { label: deps.label(), mascot: deps.mascot?.() });
      await journalStep({ tabId, action, args, ok: true, target, before: tab.url, prev, noCapture });
      return { ok: true, data };
    } catch (err) {
      const code = typeof err?.code === 'string' ? err.code : 'failed';
      await journalStep({ tabId, action, args, ok: false, error: code, target, before: tab.url });
      return FAIL(code, String(err?.message ?? err).slice(0, 200));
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
