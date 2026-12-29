/**
 * The commands of computer use: what each accepts, what the journal keeps of
 * them. Both ends read this: the routes that relay an agent's command, and the
 * machine that runs one for an agent of another daemon (`machines/`).
 */
import { posix } from 'node:path';
import { z } from 'zod';

// Logical points of the screenshot's frame: bounded so a bad value never reaches the desktop's input driver.
const coord = z.number().finite().min(-100_000).max(100_000);
const empty = z.object({}).strict();
// The number of a mark of the last annotated capture: the desktop clicks its centre, or acts on its element.
const mark = z.number().int().min(1).max(200);
const aim = { x: coord.optional(), y: coord.optional(), mark: mark.optional() };
// A point, or a mark instead: never both, never neither.
const aimedOnce = (args: { x?: number; y?: number; mark?: number }): boolean =>
  args.mark === undefined ? args.x !== undefined && args.y !== undefined : args.x === undefined && args.y === undefined;
const AIM_MESSAGE = { message: 'give x and y, or mark' };

/** The closed list of commands, each with the only arguments it accepts. */
export const SCHEMAS = {
  status: empty,
  // `windowId`: an id from list_windows, or "front" for the window in front; only its rectangle is captured.
  // `marks`: numbers the elements an agent can act on, on the picture and in the answer (`maxMarks`, 80 by default).
  screenshot: z.object({
    maxWidth: z.number().int().min(64).max(4096).optional(), windowId: z.string().regex(/^[A-Za-z0-9:_.-]{1,64}$/).optional(),
    marks: z.boolean().optional(), maxMarks: z.number().int().min(1).max(200).optional(),
  }).strict().refine((args) => args.maxMarks === undefined || args.marks === true, { message: 'maxMarks goes with marks: true' }),
  cursor_position: empty,
  move: z.object(aim).strict().refine(aimedOnce, AIM_MESSAGE),
  click: z.object({ ...aim, button: z.enum(['left', 'right', 'middle']).optional() }).strict().refine(aimedOnce, AIM_MESSAGE),
  double_click: z.object(aim).strict().refine(aimedOnce, AIM_MESSAGE),
  drag: z.object({ fromX: coord, fromY: coord, toX: coord, toY: coord }).strict(),
  type: z.object({ text: z.string().min(1).max(2000) }).strict(),
  key: z.object({ keys: z.string().min(1).max(100) }).strict(),
  scroll: z.object({ ...aim, deltaX: coord.optional(), deltaY: coord }).strict().refine(aimedOnce, AIM_MESSAGE),
  list_windows: empty,
  // An opaque id read from list_windows (a window number, `pid:index`): never a path or a title.
  focus_window: z.object({ id: z.string().regex(/^[A-Za-z0-9:_.-]{1,64}$/) }).strict(),
  // An application by name, bundle identifier or absolute path of its .app; the desktop resolves it and judges the result.
  open_app: z.object({ app: z.string().trim().min(1).max(1024).refine((app) => ![...app].some((c) => c.charCodeAt(0) < 0x20), { message: 'no control character' }) }).strict(),
  // Read a window as elements; `windowId` is an id from list_windows, absent = the window in front.
  a11y_tree: z.object({
    windowId: z.string().regex(/^[A-Za-z0-9:_.-]{1,64}$/).optional(),
    maxDepth: z.number().int().min(1).max(15).optional(),
    maxNodes: z.number().int().min(1).max(1500).optional(),
    query: z.string().max(200).optional(),
  }).strict(),
  // An element id read from a11y_tree (the window id, `#`, then the index path), or the number of a mark of
  // the last annotated capture: one of the two. `value` is for set_value only.
  a11y_action: z.object({
    id: z.string().regex(/^[A-Za-z0-9:_.-]{1,64}#\d{1,4}(\.\d{1,4}){0,14}$/).optional(),
    mark: mark.optional(),
    action: z.enum(['press', 'focus', 'set_value', 'select', 'expand', 'collapse', 'show_menu', 'scroll_into_view']),
    value: z.string().max(2000).optional(),
  }).strict()
    .refine((args) => (args.id === undefined) !== (args.mark === undefined), { message: 'give id or mark' })
    .refine((args) => (args.action === 'set_value') === (args.value !== undefined), { message: 'value is required by set_value and refused by every other action' }),
  // A person's question when adding an application: is its tree rich enough for the background mode?
  a11y_probe_app: z.object({ windowId: z.string().regex(/^[A-Za-z0-9:_.-]{1,64}$/) }).strict(),
  wait: z.object({ ms: z.number().int().min(0).max(10_000) }).strict(),
  // Waits for a change instead of a fixed delay; the desktop answers once, `met: false` when the delay ran out.
  // Each condition takes its own arguments only: a stray one is an invalid call, not something silently ignored.
  wait_for: z.object({
    condition: z.enum(['window', 'foreground', 'element', 'stable']),
    match: z.string().trim().min(1).max(200).optional(),
    gone: z.boolean().optional(),
    app: z.string().trim().min(1).max(1024).optional(),
    query: z.string().trim().min(1).max(200).optional(),
    windowId: z.string().regex(/^[A-Za-z0-9:_.-]{1,64}$/).optional(),
    quietMs: z.number().int().min(50).max(5000).optional(),
    timeoutMs: z.number().int().min(0).max(15_000).optional(),
  }).strict().refine((args) => {
    const { condition, match, gone, app, query, windowId, quietMs } = args;
    if (condition === 'window') return match !== undefined && app === undefined && query === undefined && windowId === undefined && quietMs === undefined;
    if (condition === 'foreground') return app !== undefined && match === undefined && gone === undefined && query === undefined && windowId === undefined && quietMs === undefined;
    if (condition === 'element') return query !== undefined && match === undefined && gone === undefined && app === undefined && quietMs === undefined;
    return match === undefined && gone === undefined && app === undefined && query === undefined;
  }, { message: 'window needs match (and may have gone), foreground needs app, element needs query (and may have windowId), stable may have windowId and quietMs' }),
  stop: empty,
  resume: empty,
  request_permissions: empty,
  // Which macOS list to clear: a fixed choice, the desktop adds the app's own bundle id.
  reset_permission: z.object({ kind: z.enum(['accessibility', 'screen']) }).strict(),
  // Both macOS lists at once, then the desktop asks again: nothing the caller sends reaches the system.
  repair_permissions: empty,
  // Cua Driver: the click on the card is the person's agreement; nothing the caller sends reaches the installer.
  cua_install: empty,
  cua_update: empty,
  cua_grant: empty,
  // The agent's cursor and virtual screen (Settings → Computer use): no argument reads, any other sets. The desktop
  // validates again, since it is the one writing its preference file.
  cursor_settings: z.object({
    enabled: z.boolean().optional(),
    style: z.enum(['adaptive', 'signature_arc']).optional(),
    timing: z.enum(['steady', 'relaxed', 'calm', 'fitts', 'deliberate', 'native', 'fixed']).optional(),
    glideMs: z.number().int().min(0).max(5000).optional(),
    virtualDisplay: z.boolean().optional(),
    displayWidth: z.number().int().min(640).max(7680).optional(),
    displayHeight: z.number().int().min(640).max(7680).optional(),
  }).strict(),
  restart_app: empty,
  // Timon in front of the window an agent needs: minimised only once a person approved this call on a card
  // (`confirmMinimize`), put back at the end of the agent's turn or by Stop.
  minimize_timon: empty,
  restore_timon: empty,
} as const;
export type ComputerCommand = keyof typeof SCHEMAS;

export const isComputerCommand = (value: string): value is ComputerCommand => Object.hasOwn(SCHEMAS, value);
export const COMPUTER_COMMANDS: readonly string[] = Object.freeze(Object.keys(SCHEMAS));

const approvalId = z.string().uuid();
const guardedEnvelope = z.object({
  command: z.enum(['click', 'double_click', 'move', 'drag', 'scroll', 'type', 'key', 'a11y_action', 'focus_window', 'open_app']),
  args: z.record(z.string(), z.unknown()),
}).strict();
const confirmedEnvelope = guardedEnvelope.extend({ approval: approvalId });
/** What the desktop answers before a confirmed action: the target a person is shown. */
export const preparedAction = z.object({
  approval: approvalId,
  application: z.string().min(1).max(1024),
  window: z.string().max(4096).optional(),
  windowId: z.string().regex(/^[A-Za-z0-9:_.-]{1,64}$/).optional(),
}).strict();

/** These verbs are private to the paired host transport and the local desktop IPC. */
export function isGuardedComputerCommand(name: string): name is 'prepare_action' | 'confirmed_action' {
  return name === 'prepare_action' || name === 'confirmed_action';
}

export function parseGuardedComputerCommand(name: 'prepare_action' | 'confirmed_action', input: unknown) {
  const envelope = (name === 'prepare_action' ? guardedEnvelope : confirmedEnvelope).safeParse(input);
  if (!envelope.success) return null;
  const { command, args } = envelope.data;
  const parsed = SCHEMAS[command].safeParse(args);
  return parsed.success ? { ...envelope.data, args: parsed.data } : null;
}

/**
 * A launch waits for the application (10 s at most) then for its first window (4 s), and a `wait_for`
 * for up to 15 s plus the reads around it: longer than the 20 s default leaves for the rest. Within the
 * 30 s the computer MCP gives one call.
 */
export function commandTimeout(command: string): { timeoutMs?: number } {
  return command === 'open_app' || command === 'wait_for' ? { timeoutMs: 25_000 } : {};
}

/** What the journal keeps of the arguments: coordinates and keys yes, typed text and a set value never (only their length). */
export function journalArgs(command: ComputerCommand, body: unknown, machine?: string): Record<string, unknown> {
  const args = reducedArgs(command, body);
  // The computer the command was aimed at, by name: absent for the machine the agent runs on.
  return machine ? { ...args, machine } : args;
}

export function reducedArgs(command: ComputerCommand, body: unknown): Record<string, unknown> {
  const parsed = SCHEMAS[command].safeParse(body ?? {});
  if (!parsed.success) return { invalid: true };
  const args = parsed.data as Record<string, unknown>;
  if (command === 'type') return { length: (args.text as string).length };
  // The value written into a field can be a password: only its length is kept.
  if (command === 'a11y_action' && typeof args.value === 'string') {
    return { ...(args.mark === undefined ? { id: args.id } : { mark: args.mark }), action: args.action, valueLength: args.value.length };
  }
  // A path can name the user's folders: the bundle's name is enough to tell which application.
  if (command === 'open_app' && typeof args.app === 'string' && args.app.includes('/')) return { app: posix.basename(args.app), path: true };
  return args;
}
