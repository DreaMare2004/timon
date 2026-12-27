/** `timon.config.json` as the plugin commands edit it: read whole, changed in place, written back. */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

export type Json = Record<string, unknown>;

export function readJson(file: string): Json {
  if (!existsSync(file)) return {};
  const parsed = JSON.parse(readFileSync(file, 'utf8')) as unknown;
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error(`${file}: the root must be a JSON object`);
  }
  return parsed as Json;
}

export function writeJson(file: string, data: Json): void {
  writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
}
