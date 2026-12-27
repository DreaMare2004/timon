/**
 * The voice calls in progress. A call is one `codex app-server` process held
 * from the SDP exchange to its end: the call package saying the call is over (it
 * notices a page that went away), the maximum duration, the process dying or the
 * daemon stopping the module. Audio flows browser ↔ OpenAI; the process only
 * holds the server side of the session, where the answers of the mission are
 * pushed and the delegations read.
 */
import type { ChildProcess } from 'node:child_process';
import { schema, timon } from '../timon.js';
import { readReopening, readUsage, type CodexAccount } from './accounts.js';
import { AppServer, LINK_LOG, RpcError } from './app-server.js';
import {
  accountUnavailable, callNotFound, cliMissing, cliOutdated, failed, incompatible, maxDuration, noAccount, refused, sessionClosed,
  signedOut, stopped, usageLimit, VoiceError, type ApiErrorBody,
} from './errors.js';
import { createVoiceHome, isChatGptSignIn, removeVoiceHome, returnRefreshedAuth, sweepVoiceHomes, type VoiceHome } from './home.js';
import { classifyFailure, readNotice } from './notices.js';

/** The oldest version a voice call was seen to work with. */
export const MIN_CODEX_VERSION = '0.179.0';

/** An unknown name stops the CLI at launch: never a call with one of these left on. */
const DISABLED_FEATURES = ['shell_tool', 'unified_exec', 'view_image', 'apps', 'plugins', 'image_generation'];
export const APP_SERVER_ARGS = ['app-server', ...DISABLED_FEATURES.flatMap((feature) => ['--disable', feature])];

const DEVELOPER_INSTRUCTIONS = 'This thread only hosts a voice conversation. Never do any work: no tool, no command, no file. The client does the work elsewhere.';

/** The service takes 128 items and 8,192 tokens at the start of a session. */
const MAX_INITIAL_ITEMS = 128;
/** Bytes, not characters: a CJK character costs about a token. */
const MAX_INITIAL_BYTES = 24_000;

export type VoiceLimits = {
  maxCallMs: number;
  sweepMs: number;
  rpcMs: number;
  /** For the SDP answer, after the start request. */
  answerMs: number;
  /** For the reopening time, once the service refused a call for its usage. */
  reopeningMs: number;
  /** How long an ended call still tells its page why. */
  retainMs: number;
};

const DEFAULT_LIMITS: VoiceLimits = {
  maxCallMs: 30 * 60_000,
  sweepMs: 5_000,
  rpcMs: 20_000,
  answerMs: 30_000,
  reopeningMs: 3_000,
  retainMs: 60_000,
};

export type CodexLauncher = {
  /** What `codex --version` prints, or `null` when there is no CLI to run. */
  version: () => Promise<string | null>;
  spawn: (args: string[], options: { cwd: string; env: NodeJS.ProcessEnv }) => ChildProcess;
};

/** The system variables alone: no token, no key, no Codex setting of the daemon's. */
export function voiceEnv(source: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  const env = timon.host.systemEnv(source);
  for (const key of Object.keys(env)) if (/^(TIMON|OPENAI|ANTHROPIC|CODEX)_/i.test(key)) delete env[key];
  return env;
}

export function hostCodexLauncher(): CodexLauncher {
  return {
    async version() {
      try {
        const answer = await timon.host.getHost().execAsync('codex', ['--version'], { env: voiceEnv(), timeout: 5_000 });
        return answer.code === 0 ? answer.stdout : null;
      } catch {
        return null;
      }
    },
    // A group of its own on POSIX, so ending a call ends what the CLI started.
    spawn: (args, options) => timon.host.getHost().spawn('codex', args, {
      ...options, stdio: ['pipe', 'pipe', 'pipe'], detached: process.platform !== 'win32',
    }),
  };
}

export type CodexVoiceState =
  | { state: 'cli_missing' }
  | { state: 'cli_outdated'; version: string }
  | { state: 'no_account' }
  | { state: 'signed_out' }
  | { state: 'ready'; version: string };

export type CallEvent = { seq: number; type: 'delegation'; id: string; request: string };
/** `error` is `null` when the call was hung up, else why it ended. */
export type CallEnd = { error: ApiErrorBody | null };
export type CallPoll = { events: CallEvent[]; ended: CallEnd | null };
export type StartInput = {
  sdp: string;
  prompt: string;
  history: ReadonlyArray<{ role: 'user' | 'assistant'; text: string }>;
  /** One of `accounts`, as the page names it. `null`: the first. */
  account: string | null;
};
/** An account as a page may read it. */
export type OfferedAccount = { id: string; label: string | null; usable: boolean; reopensAt: number | null };

/** Newest messages kept whole within the budget, oldest first. */
export function toInitialItems(history: StartInput['history']): Array<{ role: 'user' | 'assistant'; text: string }> {
  const kept: Array<{ role: 'user' | 'assistant'; text: string }> = [];
  let budget = MAX_INITIAL_BYTES;
  for (let i = history.length - 1; i >= 0 && kept.length < MAX_INITIAL_ITEMS; i -= 1) {
    const { role, text } = history[i]!;
    budget -= Buffer.byteLength(text, 'utf8');
    if (budget < 0) break;
    kept.unshift({ role, text });
  }
  return kept;
}

/** `codex-cli 0.179.0` → `0.179.0`. */
export function parseCodexVersion(printed: string): string | null {
  return /(\d+\.\d+\.\d+)/.exec(printed)?.[1] ?? null;
}

export function olderThan(version: string, floor: string): boolean {
  const a = version.split('.').map(Number);
  const b = floor.split('.').map(Number);
  for (let i = 0; i < 3; i += 1) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) < (b[i] ?? 0);
  }
  return false;
}

const AccountAnswer = schema((z) => z.object({ account: z.object({ type: z.string() }).nullable() }));
const ThreadAnswer = schema((z) => z.object({ thread: z.object({ id: z.string().min(1).max(200) }) }));

type Call = {
  id: string;
  userId: string;
  /** The account it opens on, once found. */
  account: string | null;
  server: AppServer | null;
  home: VoiceHome | null;
  threadId: string | null;
  /** Set once the SDP answer is out. */
  live: boolean;
  ended: CallEnd | null;
  events: CallEvent[];
  /** The delegations already heard of. */
  delegated: Set<string>;
  unknown: Set<string>;
  startedAt: number;
  /** For the log: when the last delegation came, when words were last given to the voice, what it opened with. */
  delegatedAt: number | null;
  toldAt: number | null;
  opening: string;
  /** Lines its page added to the log. */
  reported: number;
  /** The last error told by a session that did not close: it may still be there, or not. */
  trouble: string | null;
  /** The service let go of the session: what the call ends with, once its account was asked about its limit. */
  closing: VoiceError | null;
  answer: { resolve: (sdp: string) => void; reject: (error: Error) => void } | null;
  /** Resolves when the process is gone and its folder removed. */
  done: Promise<void>;
};

const FAILURES = { usage_limit: usageLimit, refused, incompatible, failed } as const;

/** What the service said, for the log: first line only, never one that carries an SDP, and no token. */
function quoted(message: string): string {
  const said = message.split('\n')[0]!.slice(0, 300).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\bBearer\s+\S+|\b(?:sk-|eyJ)[\w.-]+/g, '[hidden]');
  return said && !said.includes('v=0') ? `: ${said}` : '';
}

function toVoiceError(error: unknown): VoiceError {
  if (error instanceof VoiceError) return error;
  const message = error instanceof Error ? error.message : '';
  const kind = classifyFailure(message, error instanceof RpcError ? error.rpcCode : null);
  console.warn(`[gpt-live] codex call failed (${kind})${quoted(message)}`);
  return FAILURES[kind]();
}

/** Something nobody asked for happened to a call in progress: the page cannot say what, this line does. */
function logTrouble(call: Call, what: string): void {
  const now = Date.now();
  const since = (at: number | null, of: string): string => (at === null ? '' : `, ${now - at} ms after ${of}`);
  const when = `${since(call.delegatedAt, 'a request')}${since(call.toldAt, 'words given to the voice')}`;
  const link = call.server?.linkLines() ?? [];
  console.warn(`[gpt-live] ${Math.round((now - call.startedAt) / 1_000)} s into a call${when} (${call.opening}): ${what}${link.length ? ` [codex: ${link.join(' | ')}]` : ''}`);
}

/** A page says what its own channel told it, a few times a call. */
const MAX_REPORTS = 10;

export type CodexVoiceDeps = {
  launcher: CodexLauncher;
  /** The sign-ins the caller may use now, the one their missions use first. */
  accounts: (userId: string) => CodexAccount[];
  /** Where the private `CODEX_HOME` of each call is made. */
  homeRoot: string;
  /** This call has something new for its page, which comes and reads it (`poll`). */
  changed: (userId: string, callId: string) => void;
  limits?: Partial<VoiceLimits>;
};

export type CodexVoice = ReturnType<typeof createCodexVoice>;

export function createCodexVoice(deps: CodexVoiceDeps) {
  const limits: VoiceLimits = { ...DEFAULT_LIMITS, ...deps.limits };
  const calls = new Map<string, Call>();
  const byUser = new Map<string, Call>();
  const ending = new Set<Promise<void>>();

  sweepVoiceHomes(deps.homeRoot);

  async function status(userId: string): Promise<CodexVoiceState> {
    const printed = await deps.launcher.version();
    const version = printed === null ? null : parseCodexVersion(printed);
    if (version === null) return { state: 'cli_missing' };
    if (olderThan(version, MIN_CODEX_VERSION)) return { state: 'cli_outdated', version };
    const all = deps.accounts(userId);
    if (all.length === 0) return { state: 'no_account' };
    return all.some((account) => isChatGptSignIn(account.authFile)) ? { state: 'ready', version } : { state: 'signed_out' };
  }

  /** When an account refused for its usage said it reopens. Lost with the daemon: the next refusal says it again. */
  const reopenings = new Map<string, number>();

  /** The ones a call can open on: a sign-in with an API key, or none at all, carries no voice. */
  function signedIn(userId: string): CodexAccount[] {
    return deps.accounts(userId).filter((account) => isChatGptSignIn(account.authFile)).map((account) => {
      const told = reopenings.get(account.id) ?? 0;
      if (told <= Date.now()) {
        reopenings.delete(account.id);
        return account;
      }
      return { ...account, exhausted: true, reopensAt: told };
    });
  }

  function accounts(userId: string): OfferedAccount[] {
    return signedIn(userId).map(({ id, label, exhausted, reopensAt }) => ({ id, label, usable: !exhausted, reopensAt }));
  }

  /** Asked once, of the process that was just refused. Without an answer, the account is only known to be refused. */
  async function askUsage(call: Call): Promise<ReturnType<typeof readUsage>> {
    if (!call.account || !call.server || call.ended) return null;
    const answer = await call.server.request('account/rateLimits/read', {}, limits.reopeningMs).catch(() => null);
    const usage = readUsage(answer);
    const reopensAt = readReopening(answer);
    if (reopensAt !== null && usage?.spent) reopenings.set(call.account, reopensAt);
    return usage;
  }

  /**
   * The service let go of a call in progress, and seldom says why: its account
   * is asked, while the process is there to, whether its limit is what ended it.
   */
  async function letGo(call: Call, failure: VoiceError): Promise<void> {
    if (call.closing || call.ended) return;
    call.closing = failure;
    const usage = await askUsage(call);
    if (call.ended) return;
    logTrouble(call, `its account has used ${usage ? `${usage.used}${usage.spent ? ', nothing is left' : ''}` : 'an unknown share of its limit'}`);
    end(call, usage?.spent ? usageLimit() : failure);
  }

  /** Ends a call once, whoever asks first. */
  function end(call: Call, reason: VoiceError | null): void {
    if (call.ended) return;
    call.ended = { error: reason?.body ?? null };
    if (byUser.get(call.userId) === call) byUser.delete(call.userId);
    call.answer?.reject(new Error('the call ended before the session answered'));
    call.answer = null;
    deps.changed(call.userId, call.id);
    const { server, home, threadId } = call;
    const finished = (async () => {
      if (server) {
        // Asked to hang up first: a killed process leaves the session open server side.
        if (threadId) await server.request('thread/realtime/stop', { threadId }, 2_000).catch(() => {});
        server.close();
        await server.exited;
      }
      if (home) removeVoiceHome(home.dir);
    })();
    ending.add(finished);
    call.done = finished;
    void finished.finally(() => ending.delete(finished));
    setTimeout(() => forget(call), limits.retainMs).unref();
  }

  /** An id given by the caller may name a newer call by now. */
  function forget(call: Call): void {
    if (calls.get(call.id) === call) calls.delete(call.id);
  }

  function onNotification(call: Call, method: string, params: unknown): void {
    const notice = readNotice(method, params);
    if (!notice) return;
    if (notice.kind === 'unknown') {
      if (!call.unknown.has(notice.type)) console.info(`[gpt-live] unknown codex event type ${notice.type}`);
      call.unknown.add(notice.type);
      return;
    }
    if (notice.threadId !== call.threadId || call.ended) return;
    switch (notice.kind) {
      case 'sdp':
        call.answer?.resolve(notice.sdp);
        call.answer = null;
        return;
      case 'turn':
        // The voice must not work: the mission's agent does.
        void call.server?.request('turn/interrupt', { threadId: notice.threadId, turnId: notice.turnId }, limits.rpcMs)
          .catch(() => console.warn('[gpt-live] a codex turn could not be interrupted'));
        return;
      case 'delegation': {
        if (call.delegated.has(notice.id)) return;
        call.delegated.add(notice.id);
        call.delegatedAt = Date.now();
        call.events.push({ seq: call.events.length + 1, type: 'delegation', id: notice.id, request: notice.request });
        deps.changed(call.userId, call.id);
        return;
      }
      case 'failed':
      case 'closed': {
        const said = notice.kind === 'failed' ? notice.message : notice.reason ?? '';
        if (call.answer) {
          call.answer.reject(new Error(said || 'the realtime session closed'));
          call.answer = null;
          return;
        }
        // The end itself often names nothing: the error told just before does.
        const kind = classifyFailure(notice.kind === 'closed' ? `${said} ${call.trouble ?? ''}` : said);
        logTrouble(call, `the session ${notice.kind === 'failed' ? 'told an error' : 'closed'} (${kind})${quoted(said)}`);
        // Codex 0.179 drops the session for any error of the service, a passing
        // one included, but says so apart: `closed` ends the call, not the error.
        if (notice.kind === 'failed' && kind !== 'usage_limit') {
          call.trouble = said;
          return;
        }
        void letGo(call, kind === 'usage_limit' ? usageLimit() : kind === 'refused' ? refused() : sessionClosed());
      }
    }
  }

  async function open(call: Call, input: StartInput): Promise<string> {
    const state = await status(call.userId);
    switch (state.state) {
      case 'cli_missing':
        throw cliMissing();
      case 'cli_outdated':
        throw cliOutdated(MIN_CODEX_VERSION);
      case 'no_account':
        throw noAccount();
      case 'signed_out':
        throw signedOut();
      case 'ready':
        break;
    }
    const abortIfEnded = (): void => {
      if (call.ended) throw failed();
    };
    abortIfEnded();
    // Read again here: the page may name anything, and a right may be gone since it asked.
    const own = signedIn(call.userId);
    const account = input.account === null ? own[0] : own.find((one) => one.id === input.account);
    if (!account) throw accountUnavailable();
    call.account = account.id;
    call.home = createVoiceHome(deps.homeRoot, account.authFile);
    const server = new AppServer(
      deps.launcher.spawn(APP_SERVER_ARGS, { cwd: call.home.work, env: { ...voiceEnv(), RUST_LOG: LINK_LOG, CODEX_HOME: call.home.dir } }),
      {
        notification: (method, params) => onNotification(call, method, params),
        exit: (how) => {
          if (call.live && !call.ended) logTrouble(call, `the codex process stopped (${how})`);
          end(call, call.closing ?? stopped());
        },
      },
    );
    call.server = server;
    const rpc = async (method: string, params: unknown): Promise<unknown> => {
      const answer = await server.request(method, params, limits.rpcMs);
      abortIfEnded();
      return answer;
    };

    await rpc('initialize', {
      clientInfo: { name: 'timon', title: 'Timon', version: '1' },
      capabilities: { experimentalApi: true },
    });
    server.notify('initialized');
    const signIn = AccountAnswer().safeParse(await rpc('account/read', {}));
    if (!signIn.success) throw new RpcError(-32602, 'account/read answered an unknown shape');
    if (signIn.data.account?.type !== 'chatgpt') throw signedOut();
    const thread = ThreadAnswer().safeParse(await rpc('thread/start', {
      cwd: call.home.work,
      ephemeral: true,
      sandbox: 'read-only',
      approvalPolicy: 'never',
      environments: [],
      dynamicTools: [],
      developerInstructions: DEVELOPER_INSTRUCTIONS,
    }));
    if (!thread.success) throw new RpcError(-32602, 'thread/start answered an unknown shape');
    call.threadId = thread.data.thread.id;

    const answer = new Promise<string>((resolve, reject) => { call.answer = { resolve, reject }; });
    // Rejected by `end` or by an error notice, possibly before it is awaited.
    answer.catch(() => {});
    const initialItems = toInitialItems(input.history);
    call.opening = `opened with ${initialItems.length} messages, ${initialItems.reduce((sum, { text }) => sum + Buffer.byteLength(text, 'utf8'), 0)} bytes`;
    await rpc('thread/realtime/start', {
      threadId: call.threadId,
      outputModality: 'audio',
      version: 'v3',
      clientManagedHandoffs: true,
      includeStartupContext: false,
      initialItems,
      prompt: input.prompt,
      transport: { type: 'webrtc', sdp: input.sdp },
    });
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        answer,
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('no SDP answer in time')), limits.answerMs);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  }

  /** The SDP answer. One call per user: a new one ends the previous one. */
  async function start(userId: string, callId: string, input: StartInput): Promise<string> {
    const previous = byUser.get(userId);
    if (previous) end(previous, null);
    const call: Call = {
      id: callId, userId, account: null, server: null, home: null, threadId: null, live: false, ended: null, events: [], delegated: new Set(),
      unknown: new Set(), startedAt: Date.now(), delegatedAt: null, toldAt: null, opening: 'not opened yet', reported: 0, trouble: null, closing: null, answer: null, done: Promise.resolve(),
    };
    // Taken before the first await, so two starts cannot both keep a process.
    calls.set(call.id, call);
    byUser.set(userId, call);
    try {
      const sdp = await open(call, input);
      if (call.ended) throw new Error('the call ended while it was starting');
      call.live = true;
      call.startedAt = Date.now();
      if (call.account) reopenings.delete(call.account);
      return sdp;
    } catch (error) {
      const refusal = toVoiceError(error);
      if (refusal.code === usageLimit().code) await askUsage(call);
      end(call, failed());
      forget(call);
      throw refusal;
    }
  }

  /** The call, for its owner alone: another user's looks like none. */
  function owned(userId: string, callId: string): Call {
    const call = calls.get(callId);
    if (!call || call.userId !== userId) throw callNotFound();
    return call;
  }

  /** What happened since `after`, answered at once: a connection held here is one less for the pages of the browser. */
  function poll(userId: string, callId: string, after: number): CallPoll {
    const call = owned(userId, callId);
    return { events: call.events.filter((event) => event.seq > after), ended: call.ended };
  }

  async function push(call: Call, text: string): Promise<void> {
    if (call.ended || call.closing || !call.server || !call.threadId) throw callNotFound();
    call.toldAt = Date.now();
    try {
      await call.server.request('thread/realtime/appendSpeech', { threadId: call.threadId, text }, limits.rpcMs);
    } catch (error) {
      const failure = toVoiceError(error);
      // It told an error, and now takes nothing: it is over, without having said so.
      if (call.trouble !== null) void letGo(call, failure.code === usageLimit().code ? failure : sessionClosed());
      throw failure;
    }
  }

  /** Said aloud, brought by the page of the call's owner. */
  async function speak(userId: string, callId: string, text: string): Promise<void> {
    await push(owned(userId, callId), text);
  }

  /**
   * What the call package brings, page frozen or not. `false`: the voice did not
   * take it. A note is said too: given as mere context, this voice keeps it to
   * itself, and the person would never hear the answer to what they typed.
   */
  async function say(callId: string, { text }: { text: string; kind: 'answer' | 'note' | 'notice' }): Promise<boolean> {
    const call = calls.get(callId);
    if (!call || call.ended) return false;
    try {
      await push(call, text);
      return true;
    } catch {
      console.warn('[gpt-live] the voice did not take an answer');
      return false;
    }
  }

  /** What the page's own channel was told by the service, or that it closed: the log is where a cut call is explained. */
  function report(userId: string, callId: string, what: string): void {
    const call = owned(userId, callId);
    if (call.reported >= MAX_REPORTS) return;
    call.reported += 1;
    logTrouble(call, `told by its page${quoted(what)}`);
  }

  function stop(userId: string, callId: string): void {
    end(owned(userId, callId), null);
  }

  /** The call package says the call is over. */
  function release(callId: string): void {
    const call = calls.get(callId);
    if (call) end(call, null);
  }

  const sweep = setInterval(() => {
    const now = Date.now();
    for (const call of byUser.values()) {
      if (!call.live) continue;
      if (now - call.startedAt > limits.maxCallMs) {
        logTrouble(call, 'the maximum length is reached');
        end(call, maxDuration());
      // A sign-in refreshed during a long call reaches the account at once.
      } else if (call.home) returnRefreshedAuth(call.home.dir);
    }
  }, limits.sweepMs);
  sweep.unref();

  /** A daemon that exits cannot wait for a hang-up: the processes are ended. */
  const onProcessExit = (): void => {
    for (const call of calls.values()) call.server?.close();
  };
  process.once('exit', onProcessExit);

  /** Ends every call and waits for their processes. */
  async function dispose(): Promise<void> {
    clearInterval(sweep);
    process.off('exit', onProcessExit);
    for (const call of [...byUser.values()]) {
      if (call.live) logTrouble(call, 'the voice plugin stops');
      end(call, stopped());
    }
    await settled();
  }

  /** Resolves once no ended call still holds a process. */
  async function settled(): Promise<void> {
    await Promise.all([...ending]);
  }

  return { status, accounts, start, poll, speak, say, report, stop, release, dispose, settled };
}
