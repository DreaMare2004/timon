#!/usr/bin/env node
/**
 * Builds a plugin whose screens use Timon's own styles (`import css from
 * 'timon:styles'`). That build needs Timon's theme and tools, which live in
 * the Timon repository: this file hands the work to a copy of it.
 *
 *   "build": "node ../../scripts/build-package.mjs ."      in plugins/<id>/package.json
 *
 * In CI, `TIMON_REF` in .github/workflows/publish.yml says which version to
 * fetch. On your machine, once:
 *
 *   git clone --depth 1 --branch <tag> https://github.com/ai-timon/timon .timon-source
 *   cd .timon-source/app && npm ci --ignore-scripts
 *
 * or set TIMON_SOURCE to a checkout you already have. A plugin with a build of
 * its own, or none, does not need any of this.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const source = resolve(process.env.TIMON_SOURCE || join(import.meta.dirname, '..', '.timon-source'));
const script = join(source, 'scripts', 'build-package.mjs');
if (!existsSync(script) || !existsSync(join(source, 'app', 'node_modules'))) {
  process.stderr.write(`build-package: this plugin is built with Timon's own tools, and no ready copy of Timon is in ${source}.\n`
    + 'In CI, set TIMON_REF in .github/workflows/publish.yml; on your machine, see the top of this file.\n');
  process.exit(1);
}
process.exit(spawnSync(process.execPath, [script, ...process.argv.slice(2)], { stdio: 'inherit' }).status ?? 1);
