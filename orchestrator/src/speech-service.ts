/**
 * Which speech service this installation has, and at WHICH URL the web app and
 * the Chrome panel call it. Starting the local one is the `tts` package's job.
 *
 * Three setups, in the precedence order of plan §4.3.4:
 *
 *  1. `TIMON_TTS_URL` non-empty → an external TTS service already exists,
 *     hand it off to that. No child, no container.
 *  2. Otherwise, `containers` capability AND a `docker-compose.yml` next to
 *     the install → the compose `tts` container (`docker` profile) is started
 *     on demand, and the app points at the loopback. Docker being installed on
 *     the machine is NOT enough: the stack itself only exists in the
 *     development repository. A packaged client resolves `installDir` to
 *     `resources/orchestrator`, where no compose file has ever been shipped —
 *     concluding `container` there made every first launch on a machine with
 *     Docker print `open …/resources/docker-compose.yml: no such file` and
 *     advise a `docker compose build` that means nothing to an end user.
 *     A witness daemon (temporary home, test runner, TIMON_NO_CONTAINERS)
 *     has no `containers` capability at all: see `host/containers-policy.ts`.
 *  3. Otherwise → no voice, and the app will know because it won't receive a
 *     `TTS_URL`.
 *
 * Note for the next reader: when the package is off while the web app runs, the
 * app holds a URL that doesn't respond. This isn't an oversight: it is what
 * Compose does too, and making the app's environment depend on another feature's
 * state would be coupling for nothing.
 */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { TimonConfig } from './config/schema.js';
import { settingStr } from './settings.js';

/** Port of the `tts` container, published on the loopback by Compose. */
export const LOCAL_TTS_URL = 'http://127.0.0.1:5000';

export type TtsSource = 'external' | 'container' | 'none';
export type TtsResolution = { source: TtsSource; url: string | null };

/**
 * Which TTS URL the app must call.
 *
 * PURE function, exported so `web-app` can read it while composing the
 * child's environment: a Cordis service would make `tts` a HARD dependency
 * of `web-app` (Cordis 4 has no optional `inject`), and mutating
 * `process.env` would make the result depend on module mount order.
 *
 * `TIMON_TTS_URL` is read via `settingStr`, not `process.env`: it's a key of
 * the `settings.ts` registry, hence settable from the UI. Reading it the
 * other way would silently ignore a value the user set.
 */
export function resolveTts(hasContainers: boolean, hasComposeStack: boolean): TtsResolution {
  const external = settingStr('TIMON_TTS_URL').trim();
  if (external) return { source: 'external', url: external };
  // Both, not either: a Docker on the machine says nothing about whether THIS
  // installation carries the stack that defines the `tts` service.
  if (hasContainers && hasComposeStack) return { source: 'container', url: LOCAL_TTS_URL };
  return { source: 'none', url: null };
}

/** Repo root, where Compose is read from (`<installDir>/..`), like
 *  `appDirOf` for the app. */
export function repoRootOf(cfg: TimonConfig): string {
  return resolve(cfg.daemon.installDir, '..');
}

/** The Compose file the `tts` service is defined in. */
export function composeFileOf(repoRoot: string): string {
  return resolve(repoRoot, 'docker-compose.yml');
}

/**
 * Does THIS installation carry the Compose stack?
 *
 * The only impure part of the decision, kept OUT of `resolveTts` so
 * that function stays pure and callable from `web-app` (see above). A
 * development checkout answers yes; a packaged client answers no, and nothing
 * is broken by that — it simply has no container to offer.
 */
export function composeStackAvailable(cfg: TimonConfig): boolean {
  return existsSync(composeFileOf(repoRootOf(cfg)));
}
