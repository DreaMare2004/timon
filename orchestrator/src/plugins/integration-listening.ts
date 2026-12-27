/**
 * The outgoing connections transports listen on: one per enabled connection,
 * never two. A listener that ends for any reason other than "Timon stopped it"
 * comes back after a growing delay. Nothing a plugin throws leaves this file.
 */
import type { IntegrationRegistration } from './integration-registry.js';
import type {
  PluginConnectionStatus, PluginIntegrationDisposer, PluginListenerState, PluginMessagingConnection, PluginTransportDefinition,
} from './integration-types.js';

export type TransportLease = IntegrationRegistration<PluginTransportDefinition>;
export type WantedListener = { connection: PluginMessagingConnection; lease: TransportLease };
/** What the sink of one listener may do to it. Closed for good once the listener is over. */
export type ListenerControls = { closed(): boolean; report(state: PluginListenerState, reason?: string): void };
export type ListenerHost = {
  /** The connections that must be listening now, each with the transport loaded now. */
  wanted(): WantedListener[];
  open(target: WantedListener, signal: AbortSignal, secrets: Set<string>, controls: ListenerControls): Promise<PluginIntegrationDisposer | void>;
  /** A reason fit for the screen: no credential, bounded. */
  reason(error: unknown, secrets: ReadonlySet<string>): string;
};
export type ListenerTiming = {
  firstDelayMs: number; maxDelayMs: number;
  /** A listener that stayed online this long starts again from the first delay. */
  stableMs: number;
  /** How long an unloaded plugin or a stopping daemon waits for a listener to close. */
  closeMs: number;
  reconcileMs: number;
};
const TIMING: ListenerTiming = { firstDelayMs: 1_000, maxDelayMs: 300_000, stableMs: 60_000, closeMs: 10_000, reconcileMs: 30_000 };

type Entry = WantedListener & { stop: AbortController; done: Promise<void>; status: PluginConnectionStatus };

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal?.aborted) { resolve(); return; }
    const end = () => { clearTimeout(timer); signal?.removeEventListener('abort', end); resolve(); };
    const timer = setTimeout(end, ms);
    timer.unref?.();
    signal?.addEventListener('abort', end, { once: true });
  });
}
/** `watch` ends the wait: these signals outlive many listeners, which must not pile up on them. */
const aborted = (signal: AbortSignal, watch: AbortSignal): Promise<void> => signal.aborted ? Promise.resolve()
  : new Promise((resolve) => { signal.addEventListener('abort', () => resolve(), { once: true, signal: watch }); });

export class IntegrationListeners {
  readonly #entries = new Map<string, Entry>();
  readonly #timing: ListenerTiming;
  readonly #startedAt = Date.now();
  readonly #stopping = new AbortController();
  #timer: ReturnType<typeof setInterval> | undefined;
  #scheduled = false;

  constructor(private readonly host: ListenerHost, timing: Partial<ListenerTiming> = {}) { this.#timing = { ...TIMING, ...timing }; }

  /** Starts what must listen, then keeps up: `changed` says when, the timer catches what nobody announced (a disabled account). */
  start(): void {
    if (this.#timer || this.#stopping.signal.aborted) return;
    this.#timer = setInterval(() => this.reconcile(), this.#timing.reconcileMs);
    this.#timer.unref?.();
    this.reconcile();
  }
  /** Something about a connection or a plugin moved. Later, so that no plugin code runs inside the caller's request. */
  changed(): void {
    if (!this.#timer || this.#scheduled) return;
    this.#scheduled = true;
    setImmediate(() => { this.#scheduled = false; this.reconcile(); });
  }
  status(connectionId: string): PluginConnectionStatus {
    return this.#entries.get(connectionId)?.status ?? { state: 'off', reason: null, since: this.#startedAt, retryAt: null };
  }
  async stop(): Promise<void> {
    if (this.#timer) clearInterval(this.#timer);
    this.#timer = undefined;
    this.#stopping.abort();
    const running = [...this.#entries.values()];
    for (const entry of running) entry.stop.abort();
    await Promise.race([Promise.all(running.map((entry) => entry.done)), sleep(this.#timing.closeMs)]);
  }

  private reconcile(): void {
    if (this.#stopping.signal.aborted) return;
    let wanted: Map<string, WantedListener>;
    try { wanted = new Map(this.host.wanted().map((target) => [target.connection.id, target])); }
    catch { console.error('[integrations] could not read which connections listen'); return; }
    for (const [id, entry] of this.#entries) {
      const next = wanted.get(id);
      if (!next || next.connection.revision !== entry.connection.revision || next.lease !== entry.lease) entry.stop.abort();
    }
    for (const [id, target] of wanted) {
      // Still closing: its end calls this again, and only then does the new one open.
      if (this.#entries.has(id)) continue;
      const entry: Entry = { ...target, stop: new AbortController(), done: Promise.resolve(), status: { state: 'connecting', reason: null, since: Date.now(), retryAt: null } };
      this.#entries.set(id, entry);
      entry.done = this.run(entry)
        .catch(() => { console.error(`[integrations] listener of ${id} failed`); return sleep(this.#timing.maxDelayMs, entry.stop.signal); })
        .finally(() => { this.#entries.delete(id); this.changed(); });
    }
  }

  private async run(entry: Entry): Promise<void> {
    let failures = 0;
    while (!entry.stop.signal.aborted) {
      const { reason, onlineMs } = await this.listenOnce(entry);
      if (entry.stop.signal.aborted) return;
      failures = onlineMs >= this.#timing.stableMs ? 1 : failures + 1;
      const delay = Math.min(this.#timing.maxDelayMs, this.#timing.firstDelayMs * 2 ** Math.min(failures - 1, 20)) * (0.8 + Math.random() * 0.4);
      entry.status = { state: 'error', reason, since: entry.status.state === 'error' ? entry.status.since : Date.now(), retryAt: Date.now() + Math.round(delay) };
      await sleep(delay, entry.stop.signal);
    }
  }

  /** One listener from its opening to the end of its closing. */
  private async listenOnce(entry: Entry): Promise<{ reason: string | null; onlineMs: number }> {
    const secrets = new Set<string>();
    const controller = new AbortController();
    let closed = false;
    let reported = false;
    let onlineAt = 0;
    let end!: (reason: string | null) => void;
    const over = new Promise<string | null>((resolve) => { end = resolve; });
    const show = (state: 'connecting' | 'online', reason: string | null) => {
      if (state === 'online') onlineAt ||= Date.now(); else onlineAt = 0;
      const same = entry.status.state === state;
      entry.status = { state, reason, since: same ? entry.status.since : Date.now(), retryAt: null };
    };
    const controls: ListenerControls = {
      closed: () => closed,
      report: (state, reason) => {
        if (closed) return;
        reported = true;
        const text = reason === undefined ? null : this.host.reason(new Error(String(reason)), secrets);
        if (state === 'error') end(text); else show(state, text);
      },
    };
    show('connecting', null);
    const watch = new AbortController();
    void aborted(entry.stop.signal, watch.signal).then(() => end(null));
    const timer = setTimeout(() => end('The transport did not open in time'), entry.lease.definition.timeoutMs);
    const opening = Promise.resolve().then(() => this.host.open(entry, controller.signal, secrets, controls));
    opening.then(() => { clearTimeout(timer); if (!closed && !reported) show('online', null); },
      (error: unknown) => { end(this.host.reason(error, secrets)); });

    const reason = await over;
    const onlineMs = onlineAt ? Date.now() - onlineAt : 0;
    closed = true;
    clearTimeout(timer);
    controller.abort(new Error('Listener closed'));
    // The next one opens only after this one has closed, however late it opened.
    // Code that was unloaded, or a daemon on its way out, gets a bounded wait.
    const closing = opening.then((dispose) => typeof dispose === 'function' ? dispose() : undefined)
      .catch(() => { if (reason === null) console.error(`[integrations] listener of ${entry.connection.id} did not close cleanly`); });
    const abandoned = Promise.race([aborted(entry.lease.signal, watch.signal), aborted(this.#stopping.signal, watch.signal)]).then(() => sleep(this.#timing.closeMs));
    if (!entry.stop.signal.aborted) entry.status = { state: 'error', reason, since: Date.now(), retryAt: null };
    await Promise.race([closing, abandoned]);
    watch.abort();
    return { reason, onlineMs };
  }
}
