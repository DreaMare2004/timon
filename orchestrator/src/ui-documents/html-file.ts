/** The HTML file an agent names for a document (`ui_render` with a path): read where the mission's files live, nowhere else. */
import { closeSync, fstatSync, openSync, readSync } from 'node:fs';
import { loadConfig } from '../agent-config.js';
import { MediaError, explainPathRefusal, parseMediaPath, resolveMissionPath } from '../chat-media.js';
import type { MissionRow } from '../db.js';
import { MAX_HTML_BYTES } from './model.js';

export class HtmlFileError extends Error {
  constructor(readonly status: 400 | 403 | 404 | 413 | 415, readonly code: string, readonly detail?: string) {
    super(code);
  }
}

/** Where a mission's files may be read from: its worktree, else its agent's directory. */
export function missionRoots(mission: MissionRow): string[] {
  let cwd: string | undefined;
  try { cwd = loadConfig(mission.agent_name).cwd; } catch { cwd = undefined; }
  return [mission.cwd_override ?? cwd].filter((root): root is string => typeof root === 'string' && root.length > 0);
}

/**
 * An HTML file named by absolute path, read only under the mission's roots
 * (the check of `chat_show_media`), bounded and decoded as UTF-8. A refusal
 * outside the roots answers like a missing file, unless `explain` (the
 * caller is the mission's own agent): then it says why (TODO #1160).
 */
export function readMissionHtml(raw: string, roots: readonly string[], explain = false): string {
  let path: string;
  try { path = parseMediaPath(raw); } catch (err) {
    if (err instanceof MediaError) throw new HtmlFileError(400, err.code);
    throw err;
  }
  const resolved = resolveMissionPath(path, roots);
  if ('refusal' in resolved) {
    if (!explain) throw new HtmlFileError(404, 'not_found');
    const why = explainPathRefusal(resolved.refusal);
    throw new HtmlFileError(why.status, why.code, why.message);
  }
  const real = resolved.real;
  let fd: number;
  try { fd = openSync(real, 'r'); } catch { throw new HtmlFileError(404, 'not_found'); }
  try {
    // Checked on the descriptor read below: whatever the path points to by now.
    const st = fstatSync(fd);
    if (!st.isFile()) throw new HtmlFileError(404, 'not_found');
    if (st.size > MAX_HTML_BYTES) throw new HtmlFileError(413, 'document_too_large');
    const buf = Buffer.alloc(st.size);
    let read = 0;
    while (read < st.size) {
      const n = readSync(fd, buf, read, st.size - read, read);
      if (n === 0) break;
      read += n;
    }
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(buf.subarray(0, read));
    } catch {
      throw new HtmlFileError(415, 'not_utf8_text');
    }
  } finally {
    closeSync(fd);
  }
}
