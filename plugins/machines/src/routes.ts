/**
 * HTTP side of the fleet of machines (multi-machine P2c, TODO #329), mounted
 * by the `machines` package.
 *
 *   GET    /api/machines                  the caller's fleet
 *   POST   /api/machines/pair             { url, code, name?, device_name? } → pairs with the remote
 *   PATCH  /api/machines/:id              { name } → rename
 *   DELETE /api/machines/:id              remove (and revoke this device on the remote, best effort)
 *   GET    /api/machines/:id/status       reachability, version, apiLevel, seen now
 *   GET    /api/machines/:id/credential   { id, url, token } — the app's relay ONLY
 *
 * Who: a person signed in to THIS daemon with a browser session, and only
 * over their own fleet (another account's machine is a 404, superadmin
 * included). The daemon-token (CLI, operator), a mission's api-token and a
 * paired device are refused: a device driving this daemon from elsewhere must
 * not be able to read the tokens of the other machines and hop on.
 *
 * `/credential` adds a second lock: the relay proof (`relay-proof.ts`). A
 * browser holding the session cookie gets a 403 from it, whatever it sends.
 * Its answer is `Cache-Control: no-store` and is neither logged nor audited
 * per call (the relay asks for it on every cache miss).
 */
import { hostname } from 'node:os';
import type { Request, Response, Router } from 'express';
import type { ApiErrorBody } from '../../../orchestrator/src/api-error.js';
import type { MachineResponse, MachineRow, MachineStatus, MachineUrlProblem } from '../../../orchestrator/src/system-api/machines.js';
import { timon } from './timon.js';

type TransportError = InstanceType<typeof timon.machines.MachineRequestError>;

/** Short calls made while the person waits on a button. */
const PROBE_TIMEOUT_MS = 5_000;

/** Built once the kit is there: this module is read before `apply` runs. */
function schemas() {
  const { z } = timon.kit;
  const { MACHINE_NAME_MAX, MACHINE_URL_MAX } = timon.machines;
  const displayName = z.string()
    .transform((value) => value.trim())
    .pipe(z.string().min(1).max(MACHINE_NAME_MAX).regex(/^[^\p{Cc}]+$/u));
  return {
    pair: z.object({
      url: z.string().min(1).max(MACHINE_URL_MAX),
      code: z.string().min(1).max(64),
      /** How this fleet names the machine. Defaults to its host name. */
      name: displayName.optional(),
      /** How the remote lists this daemon among its devices. */
      device_name: displayName.optional(),
    }).strict(),
    rename: z.object({ name: displayName }).strict(),
    /** The remote's `POST /api/devices/redeem` answer (`users/devices.ts` contract). */
    redeemAnswer: z.object({
      device: z.object({ id: z.string().min(1).max(128) }).passthrough(),
      token: z.string().regex(/^tdev_[A-Za-z0-9_-]{20,128}$/),
      user: z.object({
        email: z.string().max(320),
        name: z.string().max(256),
        is_superadmin: z.boolean(),
      }).passthrough(),
    }).passthrough(),
    capabilitiesAnswer: z.object({
      version: z.string().max(64).optional(),
      apiLevel: z.number().int().min(0).max(1_000_000).optional(),
    }).passthrough(),
    computerDecision: z.object({ decision: z.enum(['allow', 'refuse']) }).strict(),
  };
}
type Schemas = ReturnType<typeof schemas>;

/** The person who owns the fleet being touched, or `null` once refused. */
function fleetOwner(req: Request, res: Response): string | null {
  const auth = req.auth;
  if (!auth) {
    res.status(401).json({ error: 'unauthorized' });
    return null;
  }
  if (auth.kind !== 'session') {
    timon.identity.forbidden(req, res, {
      kind: 'scope',
      reason: 'the fleet of machines is managed from a browser session on this machine',
      hint: 'Open Settings → Machines on this machine.',
    });
    return null;
  }
  if (!auth.user) {
    timon.identity.forbidden(req, res, { kind: 'account_required' });
    return null;
  }
  return auth.user.id;
}

function ownedOr404(req: Request, res: Response, owner: string): MachineRow | null {
  const row = timon.machines.getOwnedMachine(owner, String(req.params.id));
  if (!row) {
    res.status(404).json(timon.kit.apiError('machine_unknown', 'machine not found'));
    return null;
  }
  return row;
}

function vaultOr503(res: Response): boolean {
  if (timon.machines.vaultEnabled()) return true;
  res.status(503).json(timon.kit.apiError('vault_unavailable', 'the secrets vault is switched off: machine tokens cannot be kept'));
  return false;
}

function sendVaultFailure(res: Response): void {
  res.status(503).json(timon.kit.apiError('vault_unavailable', 'the secrets vault cannot open machine tokens'));
}

/** A transport failure, as the interface shows it. Never the remote's own words. */
function sendTransportError(res: Response, err: TransportError): void {
  // One literal per code: the translation check reads them.
  switch (err.code) {
    case 'blocked_address': res.status(400).json(timon.kit.apiError('blocked_address', err.message)); return;
    case 'invalid_url': res.status(400).json(timon.kit.apiError('invalid_url', err.message)); return;
    case 'too_large': res.status(502).json(timon.kit.apiError('machine_bad_response', err.message)); return;
    case 'tls_error': res.status(502).json(timon.kit.apiError('machine_tls_error', err.message)); return;
    case 'redirect': res.status(502).json(timon.kit.apiError('machine_redirect', err.message)); return;
    default: res.status(502).json(timon.kit.apiError('machine_unreachable', err.message));
  }
}

/** Why an address cannot be a machine of the fleet. */
function urlRefusal(problem: MachineUrlProblem): ApiErrorBody {
  switch (problem) {
    case 'https_required': return timon.kit.apiError('https_required', 'a machine is reached over HTTPS, plain HTTP only on this computer');
    case 'credentials_in_url': return timon.kit.apiError('credentials_in_url', 'a machine address carries no login');
    case 'query_in_url': return timon.kit.apiError('query_in_url', 'a machine address carries no query or fragment');
    case 'blocked_address': return timon.kit.apiError('blocked_address', 'this address cannot be a machine of the fleet');
    default: return timon.kit.apiError('invalid_url', 'invalid machine URL');
  }
}

function statusOfFailure(err: unknown): MachineStatus {
  return err instanceof timon.machines.MachineRequestError && err.code === 'tls_error' ? 'tls_error' : 'unreachable';
}

function retryAfter(answer: MachineResponse): string | null {
  const raw = answer.headers['retry-after'];
  const value = Number(Array.isArray(raw) ? raw[0] : raw);
  return Number.isInteger(value) && value > 0 && value < 86_400 ? String(value) : null;
}

/** What the machine says about itself, recorded on the row. */
async function probe(row: MachineRow, token: string, capabilitiesAnswer: Schemas['capabilitiesAnswer']): Promise<{ status: MachineStatus; version: string | null; apiLevel: number | null }> {
  try {
    const answer = await timon.machines.machineRequest(row.url, { method: 'GET', path: '/api/capabilities', token, timeoutMs: PROBE_TIMEOUT_MS });
    if (answer.status === 200) {
      const caps = capabilitiesAnswer.safeParse(answer.json);
      // A daemon from before the contract answers without the fields: online,
      // version unknown — the interface warns, it does not block.
      const seen = {
        status: 'online' as const,
        version: caps.success ? caps.data.version ?? null : null,
        apiLevel: caps.success ? caps.data.apiLevel ?? null : null,
      };
      timon.machines.recordMachineStatus(row.id, seen);
      return seen;
    }
    const status: MachineStatus = answer.status === 401 ? 'unauthorized' : 'error';
    timon.machines.recordMachineStatus(row.id, { status });
    return { status, version: row.version, apiLevel: row.api_level };
  } catch (err) {
    const status = statusOfFailure(err);
    timon.machines.recordMachineStatus(row.id, { status });
    return { status, version: row.version, apiLevel: row.api_level };
  }
}

/** Best effort: the device this daemon holds on the remote is revoked there. */
async function revokeRemoteDevice(url: string, token: string, deviceId: string): Promise<boolean> {
  try {
    const answer = await timon.machines.machineRequest(url, {
      method: 'DELETE', path: `/api/devices/${encodeURIComponent(deviceId)}`, token, timeoutMs: PROBE_TIMEOUT_MS,
    });
    return answer.status === 200;
  } catch {
    return false;
  }
}

export function registerRoutes(app: Router): void {
  const schema = schemas();

  app.get('/api/machines', (req, res) => {
    const owner = fleetOwner(req, res);
    if (!owner) return;
    res.json({ machines: timon.machines.listMachines(owner).map(timon.machines.toPublicMachine) });
  });

  app.post('/api/machines/pair', async (req, res) => {
    const owner = fleetOwner(req, res);
    if (!owner) return;
    const body = schema.pair.safeParse(req.body ?? {});
    if (!body.success) {
      res.status(400).json(timon.kit.apiError('invalid_request', 'invalid_request'));
      return;
    }
    const parsed = timon.machines.parseMachineUrl(body.data.url);
    if (!parsed.ok) {
      res.status(400).json(urlRefusal(parsed.problem));
      return;
    }
    const url = parsed.value.url;
    if (!vaultOr503(res)) return;
    const known = timon.machines.findOwnedMachineByUrl(owner, url);
    if (!known && timon.machines.countOwnedMachines(owner) >= timon.machines.MACHINES_PER_OWNER) {
      res.status(409).json(timon.kit.apiError('too_many_machines', `a fleet holds at most ${timon.machines.MACHINES_PER_OWNER} machines`, { max: timon.machines.MACHINES_PER_OWNER }));
      return;
    }
    // Every failed pairing counts: a session must not turn this route into a
    // scanner of HTTPS hosts, nor into a code guesser against a remote.
    const keys = timon.machines.throttleKeys(req, 'machine-pair', owner);
    const verdict = timon.machines.checkThrottle(keys);
    if (!verdict.allowed) {
      timon.machines.sendThrottled(res, verdict);
      return;
    }
    const deviceName = body.data.device_name ?? `Timon — ${hostname()}`.slice(0, timon.machines.MACHINE_NAME_MAX);
    let answer: MachineResponse;
    try {
      answer = await timon.machines.machineRequest(url, {
        method: 'POST', path: '/api/devices/redeem', body: { code: body.data.code, name: deviceName }, timeoutMs: 10_000,
      });
    } catch (err) {
      timon.machines.noteAuthFailure(req, keys);
      sendTransportError(res, err instanceof timon.machines.MachineRequestError
        ? err
        : new timon.machines.MachineRequestError('unreachable', 'the machine could not be reached'));
      return;
    }
    if (answer.status !== 200) {
      timon.machines.noteAuthFailure(req, keys);
      const remoteError = (answer.json as { error?: unknown } | null)?.error;
      if (answer.status === 401) {
        res.status(422).json(timon.kit.apiError('invalid_code', 'the machine refused this pairing code: wrong, expired or already used'));
      } else if (answer.status === 429) {
        const after = retryAfter(answer);
        if (after) res.setHeader('Retry-After', after);
        res.status(429).json(timon.kit.apiError('machine_throttled', 'the machine refuses more attempts for now'));
      } else if (answer.status === 403 && remoteError === 'device_requires_tls') {
        res.status(502).json(timon.kit.apiError('machine_requires_tls', 'the machine does not see this connection as HTTPS (check its reverse proxy)'));
      } else if (answer.status === 404) {
        res.status(502).json(timon.kit.apiError('not_a_timon_machine', 'no Timon pairing endpoint at this address'));
      } else {
        res.status(502).json(timon.kit.apiError('machine_bad_response', 'the machine answered something unexpected'));
      }
      return;
    }
    const redeemed = schema.redeemAnswer.safeParse(answer.json);
    if (!redeemed.success) {
      timon.machines.noteAuthFailure(req, keys);
      res.status(502).json(timon.kit.apiError('machine_bad_response', 'the machine answered something unexpected'));
      return;
    }
    timon.machines.clearThrottle(keys);
    const { token, device, user } = redeemed.data;
    let saved: ReturnType<typeof timon.machines.savePairedMachine>;
    try {
      saved = timon.machines.savePairedMachine({
        ownerUserId: owner,
        name: body.data.name ?? new URL(url).hostname,
        url,
        token,
        remoteDeviceId: device.id,
        remoteUser: { email: user.email, name: user.name, is_superadmin: user.is_superadmin },
      });
    } catch (err) {
      // The remote device exists but cannot be kept: do not leave it behind.
      await revokeRemoteDevice(url, token, device.id);
      if (timon.machines.isVaultFailure(err)) sendVaultFailure(res);
      else res.status(500).json(timon.kit.apiError('machine_not_saved', 'the machine could not be saved'));
      return;
    }
    if (saved.replacedDeviceId) await revokeRemoteDevice(url, token, saved.replacedDeviceId);
    timon.identity.auditRequest(req, saved.created ? 'machine.pair' : 'machine.repair', `machine:${saved.row.id}`);
    timon.machines.fleetChanged();
    await probe(saved.row, token, schema.capabilitiesAnswer);
    res.status(saved.created ? 201 : 200).json({ machine: timon.machines.toPublicMachine(timon.machines.getOwnedMachine(owner, saved.row.id)!), created: saved.created });
  });

  app.patch('/api/machines/:id', (req, res) => {
    const owner = fleetOwner(req, res);
    if (!owner) return;
    const row = ownedOr404(req, res, owner);
    if (!row) return;
    const body = schema.rename.safeParse(req.body ?? {});
    if (!body.success) {
      res.status(400).json(timon.kit.apiError('invalid_request', 'invalid_request'));
      return;
    }
    const renamed = timon.machines.renameMachine(owner, row.id, body.data.name)!;
    timon.identity.auditRequest(req, 'machine.rename', `machine:${row.id}`);
    timon.machines.fleetChanged();
    res.json({ machine: timon.machines.toPublicMachine(renamed) });
  });

  app.delete('/api/machines/:id', async (req, res) => {
    const owner = fleetOwner(req, res);
    if (!owner) return;
    const row = ownedOr404(req, res, owner);
    if (!row) return;
    let remoteRevoked = false;
    try {
      remoteRevoked = await revokeRemoteDevice(row.url, timon.machines.machineToken(row), row.remote_device_id);
    } catch {
      // A token the vault cannot open is a token nobody can use: remove anyway.
    }
    timon.machines.deleteMachine(owner, row.id);
    timon.identity.auditRequest(req, 'machine.remove', `machine:${row.id}`);
    timon.machines.fleetChanged();
    res.json({ removed: true, remote_revoked: remoteRevoked });
  });

  // What this machine's agents may do on THIS computer: a person's session only (fleetOwner), like the rest of the fleet.
  app.get('/api/machines/:id/computer-policy', (req, res) => {
    const owner = fleetOwner(req, res);
    if (!owner) return;
    const row = ownedOr404(req, res, owner);
    if (!row) return;
    res.json({ policy: timon.machines.machineComputerPolicy(row) });
  });

  app.put('/api/machines/:id/computer-policy', (req, res) => {
    const owner = fleetOwner(req, res);
    if (!owner) return;
    const row = ownedOr404(req, res, owner);
    if (!row) return;
    const body = timon.machines.computerHostPolicySchema.safeParse(req.body ?? {});
    if (!body.success) {
      res.status(400).json(timon.kit.apiError('invalid_request', 'invalid_request'));
      return;
    }
    const saved = timon.machines.setMachineComputerPolicy(owner, row.id, body.data)!;
    timon.identity.auditRequest(req, 'machine.computer_policy', `machine:${row.id}`);
    // Sharing on opens the channel, off closes it: no waiting for the next tick.
    timon.machines.computerHostChanged();
    res.json({ policy: timon.machines.machineComputerPolicy(saved) });
  });

  // Requests of agents the policy refused: a person of this computer allows or refuses them.
  app.get('/api/machines/:id/computer-requests', (req, res) => {
    const owner = fleetOwner(req, res);
    if (!owner) return;
    const row = ownedOr404(req, res, owner);
    if (!row) return;
    res.setHeader('Cache-Control', 'no-store');
    res.json({ requests: timon.machines.listConsentRequests(owner, row.id) });
  });

  app.post('/api/machines/:id/computer-requests/:requestId', (req, res) => {
    const owner = fleetOwner(req, res);
    if (!owner) return;
    const row = ownedOr404(req, res, owner);
    if (!row) return;
    const body = schema.computerDecision.safeParse(req.body ?? {});
    if (!body.success) {
      res.status(400).json(timon.kit.apiError('invalid_request', 'invalid_request'));
      return;
    }
    const outcome = timon.machines.resolveConsentRequest(owner, row.id, String(req.params.requestId), body.data.decision);
    if (!outcome) {
      res.status(404).json(timon.kit.apiError('computer_request_unknown', 'This request is unknown, already answered or expired.'));
      return;
    }
    timon.identity.auditRequest(req, body.data.decision === 'allow' ? 'machine.computer_request.allowed' : 'machine.computer_request.refused', `machine:${row.id}`);
    timon.machines.computerHostChanged();
    res.json({ policy: outcome.policy });
  });

  app.get('/api/machines/:id/status', async (req, res) => {
    const owner = fleetOwner(req, res);
    if (!owner) return;
    const row = ownedOr404(req, res, owner);
    if (!row) return;
    let token: string;
    try {
      token = timon.machines.machineToken(row);
    } catch {
      sendVaultFailure(res);
      return;
    }
    const seen = await probe(row, token, schema.capabilitiesAnswer);
    res.json({
      machine: timon.machines.toPublicMachine(timon.machines.getOwnedMachine(owner, row.id)!),
      reachable: seen.status === 'online',
      version: seen.version,
      apiLevel: seen.apiLevel,
    });
  });

  app.get('/api/machines/:id/credential', (req, res) => {
    const owner = fleetOwner(req, res);
    if (!owner) return;
    const id = String(req.params.id);
    // The relay proof is checked before the row is looked up: a caller
    // without it learns nothing, not even whether the machine exists.
    if (!timon.machines.isAppRelay(req.headers, id)) {
      timon.identity.forbidden(req, res, {
        kind: 'scope',
        reason: 'a machine credential is handed to the app relay only, never to a browser',
      });
      return;
    }
    const row = ownedOr404(req, res, owner);
    if (!row) return;
    if (!vaultOr503(res)) return;
    let token: string;
    try {
      token = timon.machines.machineToken(row);
    } catch {
      sendVaultFailure(res);
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Pragma', 'no-cache');
    res.json({ id: row.id, url: row.url, token, version: row.version, api_level: row.api_level });
  });
}
