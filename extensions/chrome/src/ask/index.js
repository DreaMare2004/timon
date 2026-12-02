// The "ask without opening the panel" feature: context menu, lasso, selection bubble. One call from the background script.
import { registerMenus } from './menu.js';
import { registerBubbleBridge } from './bridge.js';

export function registerAsk(c = chrome) {
  registerMenus(c);
  registerBubbleBridge(c);
}
