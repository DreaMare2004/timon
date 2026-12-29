/** System area `backends`: whose subscription a person's own sessions run on, and which models a short question may go to. */
import { activeBackendCooldowns, isBackendCoolingDown } from '../backend-fallback.js';
import { BackendAccountError, missionLaunchBackend, ownConnections, resolveLaunchBackend } from '../backends/account-launch.js';
import { accountConfigDir, getBackendAccount } from '../backends/accounts.js';
import { backendBinaryAvailable } from '../backends/binary-check.js';
import { backendCatalog, catalogBackend } from '../backends/catalog.js';
import { getHostSignIn, hostSignInDir } from '../backends/host-sign-in.js';
import { splitBackendInstance } from '../backends/instance-id.js';
import { backendRunsMinimalPrompt } from '../backends/registry.js';
import { providerSignedOut } from '../backends/sign-in-state.js';

export function open() {
  return {
    BackendAccountError,
    /**
     * The folder of the sign-in this person's missions use on a backend: their
     * account, else the host sign-in Timon keeps. `null`: the CLI's own place.
     * Throws the account's refusal, never falls back on another subscription.
     */
    signInFolder(backend: string, userId: string | null): string | null {
      const { account } = resolveLaunchBackend(backend, userId);
      if (account) return accountConfigDir(account.id);
      return getHostSignIn(backend) ? hostSignInDir(backend) : null;
    },
    /**
     * Every sign-in this person may use on a backend by right of their own, the
     * one their missions use first. Another user's account is never in it, even
     * for a superadmin. `id` is what `signInFolder` takes, `name` the account's in
     * Timon (`null`: this computer's sign-in), `reopensAt` set only when the
     * provider itself gave the time. A record, not a verdict: an account said to
     * be cooling down may answer again.
     */
    ownSignIns(backend: string, userId: string): { id: string; name: string | null; coolingDown: boolean; reopensAt: number | null }[] {
      const cooldowns = activeBackendCooldowns();
      return ownConnections(backend, userId).map((id) => {
        const { accountId } = splitBackendInstance(id);
        const cooldown = cooldowns.find((one) => one.backend === id);
        return {
          id, name: accountId ? getBackendAccount(accountId)?.name ?? null : null,
          coolingDown: !!cooldown, reopensAt: cooldown?.exact ? cooldown.until : null,
        };
      });
    },
    /** The providers and their models, the one a mission runs on, and the account a launch would really use. */
    backendCatalog, catalogBackend, missionLaunchBackend, resolveLaunchBackend,
    /** Whether a provider can answer a one-off question with no tool, and whether it can answer now. */
    backendRunsMinimalPrompt,
    canAnswerNow: (backend: string): boolean => !isBackendCoolingDown(backend) && backendBinaryAvailable(backend) && !providerSignedOut(backend),
  };
}
