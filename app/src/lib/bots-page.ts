/** The TIMs page as the rest of the app knows it: a page a package brings, so it may be absent. */
import { isModuleOn, isPageSurfaceAllowed, type Capabilities } from './capabilities';

export const BOTS_PAGE = '/bots';
const BOTS_MODULE = '@timon/bots';

/** Whether this viewer can open the page: its package is there and on, and a role of theirs opens it. */
export function botsPageAvailable(caps: Capabilities | null): boolean {
  return isModuleOn(caps, BOTS_MODULE) && isPageSurfaceAllowed(caps, BOTS_PAGE);
}
