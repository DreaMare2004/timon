/**
 * Where the app opens once onboarding is over: `/bots`, the main bot's chat
 * beside the rail of bots — the view that reads at a glance. Back on the
 * cockpit (`/`) when this viewer cannot reach it: its package removed or switched off, or
 * a surface their role does not grant.
 */
import { BOTS_PAGE, botsPageAvailable } from '@/lib/bots-page';
import type { Capabilities } from '@/lib/capabilities';
import { MAIN_AGENT_REPAIR_PATH } from '@/lib/first-run-gate';

export const SETUP_LANDING = BOTS_PAGE;

/** `null` capabilities (read failed): the cockpit, which every install has. */
export function setupLanding(caps: Capabilities | null): string {
  return caps && botsPageAvailable(caps) ? SETUP_LANDING : '/';
}

/**
 * Where the onboarding hands over once the main agent is made: its welcome, on
 * the TIMs page, or the app's own welcome screen, which hosts the same
 * conversation, when this viewer cannot reach that page. `null` capabilities: the TIMs page, whose
 * gate (`firstRunTarget`) corrects the address once they are read.
 */
export function welcomeLanding(caps: Capabilities | null): string {
  if (!caps) return SETUP_LANDING;
  return setupLanding(caps) === SETUP_LANDING ? SETUP_LANDING : MAIN_AGENT_REPAIR_PATH;
}
