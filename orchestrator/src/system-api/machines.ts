/**
 * System area `machines`: the other computers a person paired with this one.
 * The device tokens stay sealed in the vault, the network guard and the two
 * relays stay in the daemon, and the daemon token never leaves it: the package
 * asks whether a request carries the app's proof, it does not compute one.
 */
import { ensureDaemonToken } from '../plugins-bundled/http/auth.js';
import { MachineRequestError, machineRequest } from '../machines/client.js';
import { listConsentRequests, resolveConsentRequest } from '../machines/computer-consent.js';
import { computerHostChanged, startComputerHost } from '../machines/computer-host.js';
import { fleetChanged, startMachinePushRelay } from '../machines/push-relay.js';
import { carriesBrowserMetadata, RELAY_PROOF_HEADER, verifyRelayProof } from '../machines/relay-proof.js';
import {
  computerHostPolicySchema, countOwnedMachines, deleteMachine, ensureMachineSchema, findOwnedMachineByUrl, getOwnedMachine, listMachines,
  MACHINE_NAME_MAX, machineComputerPolicy, MACHINES_PER_OWNER, machineToken, recordMachineStatus, renameMachine, savePairedMachine,
  setMachineComputerPolicy, toPublicMachine,
} from '../machines/store.js';
import { MACHINE_URL_MAX, parseMachineUrl } from '../machines/url.js';
import { vaultEnabled } from '../secrets/availability.js';
import { SecretBoxError } from '../secrets/box.js';
import { SecretStoreError } from '../secrets/store.js';
import { checkThrottle, clearThrottle } from '../users/login-throttle.js';
import { noteAuthFailure, sendThrottled, throttleKeys } from '../users/throttle-http.js';
import type { IncomingHttpHeaders } from 'node:http';
import type { SystemScope } from './index.js';

export type { MachineResponse } from '../machines/client.js';
export type { MachineRow, MachineStatus } from '../machines/store.js';
export type { MachineUrlProblem } from '../machines/url.js';

export function open({ ctx }: SystemScope) {
  return {
    MACHINE_NAME_MAX, MACHINE_URL_MAX, MACHINES_PER_OWNER, MachineRequestError, computerHostPolicySchema,
    checkThrottle, clearThrottle, countOwnedMachines, deleteMachine, findOwnedMachineByUrl, getOwnedMachine, listConsentRequests, listMachines,
    machineComputerPolicy, machineRequest, machineToken, noteAuthFailure, parseMachineUrl, recordMachineStatus, renameMachine,
    resolveConsentRequest, savePairedMachine, sendThrottled, setMachineComputerPolicy, throttleKeys, toPublicMachine, vaultEnabled,
    /** The vault refused to seal or to open a token. */
    isVaultFailure: (err: unknown): boolean => err instanceof SecretStoreError || err instanceof SecretBoxError,
    /** The app's own server asks for this machine's token: never a browser, whatever it sends. */
    isAppRelay: (headers: IncomingHttpHeaders, machineId: string): boolean =>
      !carriesBrowserMetadata(headers) && verifyRelayProof(headers[RELAY_PROOF_HEADER], ensureDaemonToken(), machineId),
    /** A machine joined, left or changed what it shares: the relays follow without waiting for their next pass. */
    fleetChanged(): void {
      fleetChanged();
      computerHostChanged();
    },
    computerHostChanged,
    /**
     * Until the package unloads: one event stream per machine, whose
     * notifications are raised here, and one outgoing channel per machine a
     * person shares this computer with.
     */
    startRelays(): void {
      ensureMachineSchema();
      ctx.effect(() => startMachinePushRelay());
      ctx.effect(() => startComputerHost());
    },
  };
}
