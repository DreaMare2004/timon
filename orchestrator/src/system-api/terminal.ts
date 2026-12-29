/**
 * System area `terminal`: the shells of this machine. The daemon keeps them:
 * they need a native module, and a process of their own to outlive it. The
 * package that asks is their screen, and its unloading ends them.
 */
import { decideAccess, denialBody, denialStatus, isSameOriginUpgrade } from '../command-requests/terminal-access.js';
import { dbApi } from '../db.js';
import { getHost, type Host } from '../host/index.js';
import { getAgent } from '../agent.js';
import { readMeta } from '../projects.js';
import { isKnownCwd } from '../known-cwd.js';
import { openSessions, releaseSessions } from '../terminal-host/open.js';
import { loadNodePty } from '../terminal-host/pty.js';
import { TerminalLimitError } from '../terminal-host/sessions.js';
import { defaultCwd, resolveShell, shellEnv } from '../terminal-host/shell.js';
import type { SessionStore } from '../terminal-host/store.js';
import type { SystemScope } from './index.js';

export type { ServerMessage } from '../terminal-host/sessions.js';
export type { AttachHandle, SessionStore } from '../terminal-host/store.js';

/** Whose shells these are: a project's, or an agent's without one. */
export type TerminalScope = { kind: 'project'; slug: string } | { kind: 'agent'; name: string };

export function open({ root, ctx }: SystemScope) {
  return {
    /** Who may open one; every route and every upgrade asks. */
    decideAccess, denialBody, denialStatus, isSameOriginUpgrade,
    /** The sessions, wherever they run. Unloading the package kills them; a daemon stop only lets go. */
    openSessions(): SessionStore {
      const sessions = openSessions((root.get('host') as Host | undefined) ?? getHost());
      ctx.effect(() => () => { void releaseSessions(sessions); });
      return sessions;
    },
    /** Whether this machine can start one at all. */
    available: (): boolean => loadNodePty() !== null,
    LimitError: TerminalLimitError,
    /** The user's own shell, in an environment without the daemon's variables. */
    shell: () => ({ ...resolveShell(), env: shellEnv() }),
    /** Only the folders Timon already knows: the path comes from a browser. */
    isKnownCwd, defaultCwd,
    /** The folder of a scope, unchecked: it may be gone. */
    scopeCwd: (scope: TerminalScope): string | null =>
      (scope.kind === 'project' ? readMeta(scope.slug).cwd : getAgent(scope.name)?.cwd) ?? null,
    /** Who attached to which shell, in the audit trail. */
    auditAttach: (userId: string, sessionId: string, ip: string | null): void => {
      dbApi.insertAuditLog({ userId, actor: null, action: 'terminal.attach', target: sessionId, ip });
    },
  };
}
