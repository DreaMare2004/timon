/**
 * Provenance of a turn typed in the Chrome extension's side panel.
 *
 * It is persisted with the `user` event (`payload.origin`), so a later step can
 * tell the turns that came from Chrome from every other one (the app, a routine,
 * another agent): only those may reach a tab the person lent.
 */
import type { UserEventOrigin } from '../user-origin.js';

export const CHROME_ORIGIN_FROM = 'chrome-extension';

export const CHROME_ORIGIN: UserEventOrigin = Object.freeze({ kind: 'chrome', from: CHROME_ORIGIN_FROM });

/** Whether this origin (as read back from a persisted event) is the Chrome side panel's. */
export function isChromeOrigin(origin: { kind?: unknown; from?: unknown } | null | undefined): boolean {
  return origin?.kind === 'chrome' && origin.from === CHROME_ORIGIN_FROM;
}
