/**
 * What the app knows of the built-in terminal, which is a package
 * (`plugins/terminal-web/`): whether it answers, whose shells a view shows, and
 * how a button, a page or a command card asks for one. The package takes the
 * request (`onTerminalOpen`); without it every request is refused.
 */

export type TerminalSession = {
  id: string;
  /** `project:<slug>`, `agent:<name>`, or null (no context). */
  scope: string | null;
  cwd: string;
  shell: string;
  createdAt: number;
  lastActivityAt: number;
  clients: number;
  cols: number;
  rows: number;
  exited: boolean;
  exitCode: number | null;
};

export type TerminalUnavailableReason = 'unauthorized' | 'session_required' | 'forbidden' | 'disabled' | 'pty_unavailable';

export type TerminalStatus =
  | { enabled: true; sessions: TerminalSession[] }
  | { enabled: false; reason: TerminalUnavailableReason; sessions: [] };

export async function fetchTerminalStatus(signal?: AbortSignal): Promise<TerminalStatus> {
  const r = await fetch('/api/ui/terminal/web', { cache: 'no-store', signal });
  if (r.status === 401) return { enabled: false, reason: 'unauthorized', sessions: [] };
  // An older daemon without the module answers 404: say "disabled", not an error.
  if (r.status === 404) return { enabled: false, reason: 'disabled', sessions: [] };
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return await r.json() as TerminalStatus;
}

/**
 * What a terminal belongs to: the project of the current view, or the agent
 * when it has no project. Null: no context (cockpit, a page of its own).
 */
export type TerminalScope = { kind: 'project'; slug: string } | { kind: 'agent'; name: string };

/** Same key as the daemon stores on the session. */
export function scopeKey(scope: TerminalScope | null): string | null {
  if (!scope) return null;
  return scope.kind === 'project' ? `project:${scope.slug}` : `agent:${scope.name}`;
}

export function scopeFromKey(key: string | null): TerminalScope | null {
  if (!key) return null;
  if (key.startsWith('project:')) return { kind: 'project', slug: key.slice('project:'.length) };
  if (key.startsWith('agent:')) return { kind: 'agent', name: key.slice('agent:'.length) };
  return null;
}

/** The scope of a view: its project, else its agent, else none. */
export function scopeOfView(project: string | null, agent: string | null): TerminalScope | null {
  if (project) return { kind: 'project', slug: project };
  if (agent) return { kind: 'agent', name: agent };
  return null;
}

export const TERMINAL_OPEN_EVENT = 'timon:terminal-open';

/**
 * Fired once an open request put a terminal on screen. The terminal is an
 * island of the page's workspace: a modal dialog over that page (Settings)
 * would hide it and, trapping focus and clicks, keep it from being typed in,
 * so the dialog steps aside on this event.
 */
export const TERMINAL_SHOWN_EVENT = 'timon:terminal-shown';

export type TerminalOpenRequest = {
  /**
   * Whose shells. Absent: the scope of the current view. Given (null = the
   * "no context" scope), it must be the scope on screen, compared exactly as
   * the daemon files sessions — unless the view belongs to no project (the
   * multichat grid, the cockpit), which takes the scope named. A project's
   * shells are never opened over another project's view (`openScope`).
   */
  scope?: TerminalScope | null;
  /** Start a new shell in this folder (an agent cwd or a task worktree). */
  cwd?: string;
  /** Or show an existing session; one of another scope falls back to the active shell. */
  sessionId?: string;
  /**
   * Text typed at the prompt of the shell shown (a new one when the scope has
   * none), never followed by Enter: the user reads it and runs it.
   */
  insert?: string;
};

/**
 * The event's detail: the window marks it accepted, synchronously, and hands
 * back `settled`, which ends once the shell is found or started and shown.
 */
export type TerminalOpenEventDetail = TerminalOpenRequest & { accepted?: boolean; settled?: Promise<unknown> };

/** The view's terminal scope as `useTerminalScope` reports it. */
export type OpenView =
  | { state: 'pending' }
  | { state: 'ready'; scope: TerminalScope | null; key: string | null };

/**
 * Whose shells an open request may show on this view, or null when it is
 * refused. A request that names no scope takes the view's. One that names a
 * scope is taken when it is the view's own, or when the view belongs to no
 * project or agent at all: the multichat grid, or the cockpit, hosts
 * conversations of every project, and the click came from a card of one of
 * them. A view of another project refuses it: its shells are not mixed with
 * that project's. A view still resolving refuses everything — guessing "none"
 * would open the wrong shells.
 */
export function openScope(
  view: OpenView,
  requested: TerminalScope | null | undefined,
): { scope: TerminalScope | null } | null {
  if (view.state !== 'ready') return null;
  if (requested === undefined) return { scope: view.scope };
  const key = scopeKey(requested);
  if (key === view.key) return { scope: view.scope };
  if (view.key === null) return { scope: requested };
  return null;
}

export type TerminalOpenHandler = (scope: TerminalScope | null, request: TerminalOpenRequest) => Promise<unknown>;

let handler: TerminalOpenHandler | null = null;

/** The package's side of an open request: `scope` is settled by the view (`TerminalOpener`). One at a time; the returned function leaves. */
export function onTerminalOpen(next: TerminalOpenHandler): () => void {
  handler = next;
  return () => { if (handler === next) handler = null; };
}

/** Hands a request the view took to the package; `null` when it is not there to take it. */
export function handOverTerminalOpen(scope: TerminalScope | null, request: TerminalOpenRequest): Promise<unknown> | null {
  return handler ? handler(scope, request) : null;
}

function dispatchOpen(request: TerminalOpenRequest): TerminalOpenEventDetail | null {
  if (request.insert && CONTROL_CHARS.test(request.insert)) return null;
  const detail: TerminalOpenEventDetail = { ...request };
  window.dispatchEvent(new CustomEvent<TerminalOpenEventDetail>(TERMINAL_OPEN_EVENT, { detail }));
  return detail.accepted === true ? detail : null;
}

/**
 * Opens the terminal: a session of the scope shown as an island of the view's
 * workspace (`TerminalOpener`, mounted once at the root of the app, then the package). True when
 * the request was taken; false when it was refused: terminal plugin off or removed, no
 * workspace on this view, a `scope` the view does not take (`openScope`; the
 * view still resolving), or an `insert` holding a control character — a line
 * break would run the command, a tab complete it.
 */
export function openTerminalWindow(request: TerminalOpenRequest = {}): boolean {
  return dispatchOpen(request) !== null;
}

/**
 * `openTerminalWindow`, resolved once the terminal is on screen (or failed to
 * be): a button that types a line holds itself disabled until then, so a
 * second click cannot type the line a second time.
 */
export async function openTerminalWindowSettled(request: TerminalOpenRequest = {}): Promise<boolean> {
  const detail = dispatchOpen(request);
  if (!detail) return false;
  await Promise.resolve(detail.settled).catch(() => undefined);
  return true;
}

/**
 * The composer's button: a new shell in `cwd`, filed under the conversation's
 * project (else its agent). That is what a multichat cell needs, its view having
 * no scope of its own. A project unknown so far (`undefined`, not `null`) names
 * nothing rather than claim the agent's scope. A view of another project refuses
 * the scope: the shell then belongs to that view, as an open naming none does,
 * instead of the button doing nothing.
 */
export function openConversationTerminal(cwd: string, agent: { name: string; project?: string | null }): boolean {
  if (agent.project !== undefined && openTerminalWindow({ cwd, scope: scopeOfView(agent.project, agent.name) })) return true;
  return openTerminalWindow({ cwd });
}

// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u001f\u007f\u0080-\u009f\u2028\u2029]/;
