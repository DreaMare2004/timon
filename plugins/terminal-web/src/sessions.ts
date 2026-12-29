/** The user's shells: the daemon's routes (through the app's proxy), the stream, and what is typed in them. */
import { apiErrorMessage, type TerminalScope, type TerminalSession } from '@timon/system';

export async function createTerminalSession(input: { cwd?: string; cols?: number; rows?: number; scope?: TerminalScope | null }): Promise<TerminalSession> {
  const r = await fetch('/api/ui/terminal/web/sessions', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...input, scope: input.scope ?? undefined }),
  });
  const j = await r.json().catch(() => ({})) as { session?: TerminalSession; error?: string };
  if (!r.ok || !j.session) throw new Error(apiErrorMessage(j, { status: r.status }));
  return j.session;
}

export async function killTerminalSession(id: string): Promise<void> {
  const r = await fetch(`/api/ui/terminal/web/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!r.ok && r.status !== 404) throw new Error(`HTTP ${r.status}`);
}

/** Same origin as the page: the app server proxies the upgrade to the daemon. */
export function terminalStreamUrl(id: string, location: { protocol: string; host: string } = window.location): string {
  const scheme = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${scheme}//${location.host}/api/ui/terminal/web/sessions/${encodeURIComponent(id)}/ws`;
}

/** Last path segment, for a tab label. */
export function cwdLabel(cwd: string): string {
  const parts = cwd.split(/[\\/]+/).filter(Boolean);
  return parts.at(-1) ?? cwd;
}

/**
 * Bytes a key of the mobile key bar sends. Ctrl+<letter> maps to the C0
 * control code (Ctrl+C = 0x03), the way a physical keyboard does.
 */
export function ctrlSequence(char: string): string | null {
  if (char.length !== 1) return null;
  const code = char.toUpperCase().charCodeAt(0);
  if (code >= 64 && code <= 95) return String.fromCharCode(code - 64);
  if (char === ' ') return '\u0000';
  if (char === '?') return '\u007f';
  return null;
}

export const KEY_SEQUENCES = {
  esc: '\u001b',
  tab: '\t',
  up: '\u001b[A',
  down: '\u001b[B',
  right: '\u001b[C',
  left: '\u001b[D',
  home: '\u001b[H',
  end: '\u001b[F',
} as const;

/**
 * What empties the line at the shell's prompt before text is typed there, so
 * the text replaces whatever was left (a line typed by an earlier click, then
 * not run) instead of being glued to it. Ctrl+U for the POSIX shells (bash,
 * zsh, fish, sh); PowerShell's PSReadLine binds Ctrl+Home to
 * BackwardDeleteLine instead — a bare Esc would merge with the next character
 * into Alt+<char> once it crosses ConPTY. Another Windows shell gets nothing
 * rather than a key it may print.
 */
export function clearLineSequence(shell: string | null | undefined): string {
  const name = (shell ?? '').split(/[\\/]/).pop()?.toLowerCase() ?? '';
  if (/^(pwsh|powershell)(\.exe)?$/.test(name)) return '\u001b[1;5H';
  if (name.endsWith('.exe') || name === 'cmd') return '';
  return '\u0015';
}

/** Text to type at a shell's prompt, the current line emptied first. */
export function typedAtPrompt(shell: string | null | undefined, text: string): string {
  return clearLineSequence(shell) + text;
}

export type InsertStep = { kind: 'type'; sessionId: string } | { kind: 'wait' } | { kind: 'create' };

/**
 * Where text waiting to be typed goes: a shell being started (wait for it —
 * an open with a folder is starting the one it is meant for), else the active
 * shell, else the latest one, else a new one.
 */
export function insertStep(sessions: readonly { id: string }[], activeId: string | null, creating: boolean): InsertStep {
  if (creating) return { kind: 'wait' };
  if (activeId && sessions.some((s) => s.id === activeId)) return { kind: 'type', sessionId: activeId };
  const latest = sessions.at(-1);
  return latest ? { kind: 'type', sessionId: latest.id } : { kind: 'create' };
}
