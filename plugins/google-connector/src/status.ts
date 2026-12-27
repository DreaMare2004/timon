import { t } from './strings.js';
import type { GoogleAccountsAnswer } from './model.js';

/** The connector's own state, in one line: the account count, or why nothing can be connected. */
export function connectorStatus(answer: GoogleAccountsAnswer): { tone: 'ready' | 'action' | 'off'; text: string } {
  const { connector, accounts } = answer;
  // A connector with no client at all is hidden before this line is read: what remains is a malformed pair.
  if (!connector.available) return { tone: 'action', text: t('status.misconfigured') };
  if (!connector.vault) return { tone: 'action', text: t('status.vaultOff') };
  const reconnect = accounts.filter((a) => a.state === 'reconnect_required').length;
  if (reconnect > 0) return { tone: 'action', text: t('status.reconnect', { count: reconnect }) };
  if (accounts.length === 0) return { tone: 'off', text: t('status.none') };
  return { tone: 'ready', text: t('status.accounts', { count: accounts.length }) };
}
