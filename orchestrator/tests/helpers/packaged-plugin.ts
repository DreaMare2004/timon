/** A package of `plugins/`, running, as the gallery and the role editor receive it: from its real manifest. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readManifest } from '../../src/plugins/manifest.js';
import { toPublicPlugin, type PluginPublic } from '../../src/plugins/public.js';

const PLUGINS = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'plugins');

export function packagedPlugin(name: string): PluginPublic {
  const dir = join(PLUGINS, name);
  const json = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as { name: string; version: string };
  const read = readManifest(json);
  assert.ok(read.ok, `${name}: its manifest is admitted`);
  return toPublicPlugin({
    id: read.manifest.id, pkg: json.name, dir, version: json.version, state: 'active', reason: null, error: null,
    manifest: read.manifest, client: read.manifest.client !== undefined, signed: false, signature: null, builtin: true,
  }, { get: () => null });
}
