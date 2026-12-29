/**
 * Test-only: what a launch of the claude dialect hands the CLI in `--settings`
 * and `--mcp-config`. Both are inline JSON, or the path of a file: on Windows,
 * where a `.cmd` shim would mangle the quotes of an inline value, and for a
 * minimal launch. The file lives in the mission's scratch folder, which may go
 * with the process: read it while the launch is alive.
 */
import { readFileSync } from 'node:fs';

/** The JSON of one such option, inline or in the file it names. */
export function jsonOption(value: string): Record<string, unknown> {
  return JSON.parse(value.trimStart().startsWith('{') ? value : readFileSync(value, 'utf8')) as Record<string, unknown>;
}

/** Every `--settings` of a launch, merged; empty when it carries none. */
export function launchSettings(args: readonly string[]): Record<string, unknown> {
  return Object.assign({}, ...args.flatMap((arg, i) => (args[i - 1] === '--settings' ? [jsonOption(arg)] : []))) as Record<string, unknown>;
}
