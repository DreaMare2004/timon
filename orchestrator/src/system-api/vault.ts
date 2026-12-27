/**
 * System area `vault`: the vaults this machine declares and what a path in one
 * is allowed to be. The daemon reads them too (prompts, librarian), so they
 * stay in it when the package that shows them is removed.
 */
import {
  addVault, configuredVaults, declaredVaults, DEFAULT_VAULT_EXCLUDES, isExcluded, isInsideRoot, removeVault, setVaultExcludes,
} from '../vault-root.js';

export function open() {
  return { addVault, configuredVaults, declaredVaults, DEFAULT_VAULT_EXCLUDES, isExcluded, isInsideRoot, removeVault, setVaultExcludes };
}
