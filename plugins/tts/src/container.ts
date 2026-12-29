/** The local speech service: the `tts` container of the development stack. */
import { basename } from 'node:path';
import { timon, type Timon } from './timon.js';

type Service = ReturnType<Timon['speech']['service']>;

/**
 * Compose project name. Reproduces Compose's own rule (normalized basename
 * of the file's folder): deriving it instead of hardcoding it avoids
 * creating a SECOND stack alongside the one already running.
 */
export function composeProjectOf(repoRoot: string): string {
  return basename(repoRoot).toLowerCase().replace(/[^a-z0-9_-]/g, '');
}

/**
 * `docker compose --profile docker up -d --no-build tts`, with explicit
 * `-f` and `-p`: without them, the command would run against the daemon's
 * cwd, which isn't necessarily the repo.
 *
 * `--no-build` isn't a stylistic precaution. The `tts` service has a
 * `build:` and the project name is derived from the folder: on a repo whose
 * image was never built, `up -d` would build — several minutes of docker
 * build triggered at daemon startup that nobody asked for. Without an
 * image, the command fails in one second and the log says what to do.
 */
export function composeArgs(repoRoot: string, composeFile: string): string[] {
  return [
    'compose',
    '-f', composeFile,
    '-p', composeProjectOf(repoRoot),
    '--profile', 'docker',
    'up', '-d', '--no-build', 'tts',
  ];
}

/**
 * Starts the `tts` container, WITHOUT blocking boot.
 *
 * `host.containers.cli` is synchronous (the `exec` family, not `execAsync`):
 * calling it from `apply` would freeze the event loop — hence the whole
 * daemon, and `app.listen` with it — while docker responds. So we go
 * through `host.spawn`, and read the result in the exit listener.
 */
export function startContainer({ repoRoot, composeFile, url }: Pick<Service, 'repoRoot' | 'composeFile' | 'url'>): () => void {
  const child = timon.host.getHost().spawn('docker', composeArgs(repoRoot, composeFile), { stdio: 'inherit' });
  // No throw, no restart: a missing voice doesn't take the daemon down,
  // and a failing `up -d` would fail the same way on a second try.
  child.on('error', (err: Error) => {
    console.error(`[tts] container startup failed: ${err.message}`);
  });
  child.on('exit', (code) => {
    if (code === 0) console.log(`[tts] container started — the app points at ${url}`);
    else console.error(`[tts] container startup failed (code ${code ?? 'null'}) — missing image? \`docker compose --profile docker build tts\``);
  });
  return () => { if (child.pid !== undefined) child.kill(); };
}
