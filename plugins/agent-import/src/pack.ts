/**
 * Team packs: a plugin of kind `team` ships a `timon-agent-import` document,
 * which the daemon serves to a signed-in person (`GET /api/plugins/<id>/-/team`).
 * The assistant hands it to `pack/stage`; from there it is an import like any
 * other — the same staging, preview and apply — with the pack rules on top
 * (`PackRules` in `plan.ts`) and three things of its own:
 *
 *  - **the pack is the daemon's word**, not the request's: its id must be an
 *    active team pack `ctx.plugins.list()` shows the caller, and its version,
 *    author and label are read there;
 *  - **installations**: the first one is made once (staging it again is
 *    refused: enabling the pack again installs nothing); another one, in
 *    another project, gets its own number, its own name prefix and its own
 *    source app, so names and import records never collide; an installation
 *    staged again is an update;
 *  - **a target**: an existing project, a new one, or a new one in a
 *    workspace. Its agents get that project, whose folder is theirs: a pack
 *    never names a folder.
 *
 * Each agent's import record keeps the pack, version, author and
 * installation it comes from (`records.ts`): `GET packs` lists them, and
 * removing an installation with its agents reaches exactly those. A number
 * is never given twice while an agent still carries it.
 *
 * Limit: the document reaches `pack/stage` from the person's browser, and no
 * ctx member serves it to this plugin, so the SHA-256 checked at apply only
 * proves the document is the one the preview showed.
 *
 * REQUIREMENT FOR THE UI: the tamper check holds only if the client fetches
 * `GET -/team` again right before apply and sends that answer's `sha256` as
 * `packSha256`. The daemon then serves the digest of the pack as it is now;
 * a pack changed on disk since the preview gives another one, and apply
 * refuses it (`archive_changed`). Sending the preview's digest back would
 * install the staged document even after the pack changed.
 *
 * The provenance records
 * the daemon's id, version and author, not proof of the content: a person
 * could label any document as a pack for their own account. The pack rules
 * apply to it all the same, and nothing leaves that account.
 */
import { createHash } from 'node:crypto';
import { zipSync } from 'fflate';
import * as z from 'zod/mini';
import type { PluginContext } from '@timon-ai/sdk';
import type {
  AgentImportErrorCode, ApplyResponse, ImportOptions, PackInstallation, PackPreview, PackRemoveRequest, PackRemoveResponse,
  PackStageRequest, PackTarget,
} from './contract.js';
import { MANIFEST_FILE, ManifestError, parseManifestText, type AgentImportManifest } from './manifest.js';
import { slugPrefix } from './plan.js';
import type { Records } from './records.js';

const INSTALL_PREFIX = 'pack-install:';
/** Name prefixes the import accepts (`ImportOptions.prefix`). */
const PREFIX_MAX = 30;

export class PackError extends Error {
  constructor(readonly code: AgentImportErrorCode, message: string) {
    super(message);
    this.name = 'PackError';
  }
}

const TARGET_KINDS = ['project', 'new-project', 'workspace'] as const;

const InstallationSchema = z.strictObject({
  pack: z.string(),
  version: z.string(),
  author: z.nullable(z.string()),
  label: z.nullable(z.string()),
  installation: z.int().check(z.minimum(1)),
  ownerUserId: z.nullable(z.string()),
  project: z.string(),
  target: z.enum(TARGET_KINDS),
  sha256: z.string(),
  installedAt: z.number(),
});
export type InstallationRecord = z.infer<typeof InstallationSchema>;

const digest = (...parts: string[]): string => createHash('sha256').update(parts.join('\0')).digest('hex');
export const sha256Of = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');

/** The agents' name prefix of installation `n`: the pack id, then `-<n>`. */
export function packPrefix(id: string, n: number): string {
  const base = slugPrefix(id);
  if (n === 1) return base;
  const tail = `-${n}`;
  return base.slice(0, PREFIX_MAX - tail.length).replace(/-+$/, '') + tail;
}

/**
 * The source app of `owner`'s installation `n`: the key of its import records,
 * one per installation. Numbers are counted per account, so the owner is part
 * of it (hashed): two accounts' installation 1 never share a source app.
 * Eight hex characters keep the worst case (40-character id, installation
 * 9999) within the 64 characters the `applied` event accepts.
 */
export const packSourceApp = (id: string, n: number, owner: string): string => `pack:${id}:${n}:${digest(owner).slice(0, 8)}`;

type Kv = PluginContext['storage']['kv'];

/** What the plugin remembers of each installation, one key per account, pack and number. */
export function createInstallations(kv: Kv) {
  const key = (owner: string | null, pack: string, n: number): string => INSTALL_PREFIX + digest(owner ?? '', pack, String(n));
  return {
    async list(owner: string | null, pack?: string): Promise<InstallationRecord[]> {
      const out: InstallationRecord[] = [];
      for (const { value } of await kv.list(INSTALL_PREFIX)) {
        const parsed = InstallationSchema.safeParse(value);
        if (parsed.success && parsed.data.ownerUserId === owner && (pack === undefined || parsed.data.pack === pack)) out.push(parsed.data);
      }
      return out.sort((a, b) => a.pack.localeCompare(b.pack) || a.installation - b.installation);
    },
    async get(owner: string | null, pack: string, n: number): Promise<InstallationRecord | null> {
      const parsed = InstallationSchema.safeParse(await kv.get(key(owner, pack, n)));
      return parsed.success ? parsed.data : null;
    },
    async put(record: InstallationRecord): Promise<void> {
      await kv.set(key(record.ownerUserId, record.pack, record.installation), record);
    },
    async del(owner: string | null, pack: string, n: number): Promise<void> {
      await kv.del(key(owner, pack, n));
    },
  };
}
export type Installations = ReturnType<typeof createInstallations>;

/** The pack as the daemon lists it to the caller: an active plugin of kind `team`. */
export async function installedPack(ctx: Pick<PluginContext, 'plugins'>, id: string): Promise<{ version: string; author: string | null; label: string | null }> {
  const info = (await ctx.plugins.list()).find((p) => p.id === id);
  if (!info || !info.kind.includes('team') || info.state !== 'active') {
    throw new PackError('not_found', 'No active team pack of that id is installed.');
  }
  return { version: info.version, author: info.author, label: info.label };
}

/**
 * Checks a pack's document and makes what `staging.stage` takes: the archive
 * of the document as served, and the pack it holds.
 */
export async function preparePack(
  ctx: Pick<PluginContext, 'plugins'>,
  installations: Installations,
  records: Records,
  owner: string,
  request: PackStageRequest,
): Promise<{ zip: Uint8Array; pack: PackPreview }> {
  const info = await installedPack(ctx, request.plugin);
  const manifest = parseManifestText(request.document);
  // Admission refuses it already; a document served by an older daemon is checked again.
  const index = manifest.agents.findIndex((a) => a.hints?.cwd !== undefined);
  if (index >= 0) throw new ManifestError(`agents.${index}.hints.cwd: a team pack carries no working folder; the folder comes from the project it is installed in.`);

  const made = (await installations.list(owner, request.plugin)).map((i) => i.installation);
  // A removed installation whose agents were kept still owns its number: its records sit under `pack:<id>:<n>:<owner hash>`.
  const next = Math.max(0, ...made, ...await records.packInstallations(owner, request.plugin)) + 1;
  let installation: number;
  let fresh = true;
  if (request.installation === undefined) {
    if (made.length > 0) throw new PackError('already_installed', 'This team is already installed: install it in another project, or update that installation.');
    installation = next;
  } else if (request.installation === 'new') {
    installation = next;
  } else {
    if (!made.includes(request.installation)) throw new PackError('not_found', 'No installation of this team has that number.');
    installation = request.installation;
    fresh = false;
  }
  const zip = zipSync({ [MANIFEST_FILE]: new TextEncoder().encode(request.document) });
  return {
    zip,
    pack: {
      id: request.plugin, ...info, sha256: sha256Of(request.document), installation, fresh, prefix: packPrefix(request.plugin, installation),
    },
  };
}

/** The document under the installation's source app: its records never meet another installation's. */
export function packManifest(manifest: AgentImportManifest, pack: PackPreview, owner: string): AgentImportManifest {
  return { ...manifest, source: { ...manifest.source, app: packSourceApp(pack.id, pack.installation, owner) } };
}

/** What preview and apply of a pack take from the options: its prefix, never the request's. */
export function packOptions(options: ImportOptions, pack: PackPreview): ImportOptions {
  return { ...options, prefix: pack.prefix };
}

type ProjectsCtx = Pick<PluginContext, 'projects'>;

/**
 * The project of a target. `create: false` (a preview) only checks it can be
 * made; `apply` makes it. The slug of a `workspace` target is the
 * installation's prefix.
 */
export async function resolveTarget(ctx: ProjectsCtx, target: PackTarget, pack: PackPreview, create: boolean): Promise<string> {
  if (target.kind === 'project') {
    if (!await ctx.projects.get(target.project)) throw new PackError('not_found', 'No project of that name is visible to your account.');
    return target.project;
  }
  const slug = target.kind === 'new-project' ? target.project : pack.prefix;
  if (await ctx.projects.get(slug)) throw new PackError('invalid', `A project named ${slug} already exists: choose it, or another name.`);
  if (target.workspace !== undefined && target.createWorkspace !== true) {
    const wanted = target.workspace.toLowerCase();
    if (!(await ctx.projects.workspaces()).some((w) => w.slug.toLowerCase() === wanted || w.name.toLowerCase() === wanted)) {
      throw new PackError('not_found', 'No workspace of that name exists.');
    }
  }
  if (!create) return slug;
  const made = await ctx.projects.create({
    slug,
    name: target.kind === 'new-project' ? target.name ?? slug : pack.label ?? pack.id,
    ...(target.kind === 'new-project' && target.cwd !== undefined ? { cwd: target.cwd } : {}),
    ...(target.workspace !== undefined ? { workspace: target.workspace } : {}),
    ...(target.createWorkspace === true ? { createWorkspace: true } : {}),
  });
  return made.project.slug;
}

/**
 * What `apply` checks before it spends the token: a person installs, the
 * document is the one the preview showed, and the pack was not changed since.
 */
export async function checkBeforeApply(ctx: Pick<PluginContext, 'plugins'>, pack: PackPreview, options: ImportOptions): Promise<void> {
  if (pack.fresh && !options.target) throw new PackError('invalid', 'Choose where to install the team: a project, a new project or a workspace.');
  if (options.packSha256 !== pack.sha256) {
    throw new PackError('archive_changed', 'The team is not the one the preview showed: open the preview again.');
  }
  if ((await installedPack(ctx, pack.id)).version !== pack.version) {
    throw new PackError('archive_changed', 'The team pack was updated since the preview: open it again.');
  }
}

/** Under the import lock: the installation is still free (or still there), the target is made, then the import runs. */
export async function applyPack(
  ctx: ProjectsCtx,
  installations: Installations,
  owner: string,
  pack: PackPreview,
  target: PackTarget | undefined,
  run: (project: string) => Promise<ApplyResponse>,
): Promise<ApplyResponse> {
  const before = await installations.get(owner, pack.id, pack.installation);
  if (pack.fresh && before) throw new PackError('already_installed', 'This installation was made meanwhile: open the team again.');
  if (!pack.fresh && !before) throw new PackError('not_found', 'This installation of the team no longer exists.');
  // An update stays on the project it was installed in.
  let project: string;
  let kind: PackTarget['kind'];
  if (before) {
    project = before.project;
    kind = before.target;
  } else {
    if (!target) throw new PackError('invalid', 'Choose where to install the team: a project, a new project or a workspace.');
    project = await resolveTarget(ctx, target, pack, true);
    kind = target.kind;
  }
  const result = await run(project);
  if (result.agents.some((a) => a.status === 'created' || a.status === 'updated')) {
    await installations.put({
      pack: pack.id,
      version: pack.version,
      author: pack.author,
      label: pack.label,
      installation: pack.installation,
      ownerUserId: owner,
      project,
      target: kind,
      sha256: pack.sha256,
      installedAt: Date.now(),
    });
  }
  return {
    ...result,
    pack: { id: pack.id, version: pack.version, author: pack.author, label: pack.label, installation: pack.installation, project },
  };
}

/** The account's installations, each with the agents it made that still exist. */
export async function listInstallations(installations: Installations, records: Records, owner: string): Promise<PackInstallation[]> {
  const out: PackInstallation[] = [];
  for (const i of await installations.list(owner)) {
    const agents = (await records.byPack(owner, i.pack, i.installation)).map((r) => ({ name: r.agent, sourceRef: r.sourceRef }));
    out.push({
      id: i.pack, version: i.version, author: i.author, label: i.label, installation: i.installation,
      project: i.project, target: i.target, sha256: i.sha256, installedAt: i.installedAt, agents,
    });
  }
  return out;
}

/**
 * Forgets an installation. Its agents stay unless `removeAgents`: then each
 * one goes to the agent trash, where it can be restored — never purged.
 */
export async function removeInstallation(
  ctx: Pick<PluginContext, 'agents' | 'log'>,
  installations: Installations,
  records: Records,
  owner: string,
  request: PackRemoveRequest,
): Promise<PackRemoveResponse> {
  if (!await installations.get(owner, request.pack, request.installation)) {
    throw new PackError('not_found', 'No installation of this team has that number.');
  }
  const trashed: string[] = [];
  const failed: string[] = [];
  if (request.removeAgents === true) {
    for (const record of await records.byPack(owner, request.pack, request.installation)) {
      try {
        await ctx.agents.delete(record.agent);
        trashed.push(record.agent);
      } catch (err) {
        ctx.log.warn(`agent ${record.agent} of a team pack could not be moved to the trash:`, err instanceof Error ? err.message : 'unknown error');
        failed.push(record.agent);
      }
    }
  }
  // Kept while an agent is left behind: removing again tries those.
  if (failed.length === 0) await installations.del(owner, request.pack, request.installation);
  return { removed: true, trashed, failed };
}
