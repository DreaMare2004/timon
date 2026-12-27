/**
 * GPT-Live as a voice engine, by the public contract alone (`packages/sdk/src/voice.ts`).
 *
 * Audio goes browser ↔ OpenAI over WebRTC. The daemon holds the session, so what
 * the voice says and the hang-up go to it rather than on the data channel
 * (`daemon.ts`). Which words make a request, what becomes of it and where the
 * spoken turns are written are the call's business, not this file's.
 */
import type { VoiceEngine, VoiceEngineEvent, VoiceEngineSession, VoiceErrorCode, VoiceStartOptions } from '@timon/system';
import { accountDetails, closeSession, openSession, readAccounts, readStatus, reportTrouble, sayInSession, watchSession, type Api, type CodexStatus, type Realtime } from './daemon.js';
import { createDelegationGate, readChannelEvent, type Speaker } from './events.js';
import { missionFacts } from './facts.js';
import { t } from './strings.js';

/** Left to the data channel to announce a delegation before the daemon's word is taken. */
const DAEMON_DELEGATION_GRACE_MS = 1_500;
/** Left to the daemon to say why a session closed. It asks the account about its limit first, for 3 s at most. */
const REASON_MS = 3_500;
/** Past this, the session answer never came: better to say so than to hang. */
const ICE_TIMEOUT_MS = 10_000;
/** The status runs a CLI: a slow one is found out by the call itself. */
const STATUS_MS = 2_500;
/** Fragments further apart than this are two turns: how long the silence was matters to whoever groups them. */
const TURN_GAP_MS = 400;
/** A turn is told again whole with each fragment: past this it goes on under another id. */
const TURN_MAX_CHARS = 8_000;
/** Silence after which the voice is done with what it was given to say. */
const QUIET_MS = 1_200;
/** Given to say something, the voice starts within this or never. */
const SAY_START_MS = 15_000;
const TICK_MS = 300;

/** A session takes a history ending on the user as a question to answer. */
const OPENING = 'The messages you start with are the written history of this chat, already handled. Do not greet, answer or act on them: stay silent until the user speaks. They go from the oldest to the newest: asked to go on or to pick up where you left off, the user means the last ones.';
const HANDLED = { role: 'assistant', text: '(Handled in the chat. Waiting for the user to speak.)' } as const;

const ERRORS: Readonly<Record<string, VoiceErrorCode>> = {
  gpt_live_disabled: 'needs-setup',
  gpt_live_codex_cli_missing: 'needs-setup',
  gpt_live_codex_cli_outdated: 'needs-setup',
  gpt_live_codex_no_account: 'needs-setup',
  gpt_live_codex_signed_out: 'needs-setup',
  gpt_live_codex_account_unavailable: 'account',
  gpt_live_codex_usage_limit: 'quota',
  gpt_live_codex_refused: 'unavailable',
  gpt_live_codex_incompatible: 'unsupported',
  gpt_live_codex_call_not_found: 'network',
  unreachable: 'network',
};
const errorOf = (code: string): VoiceErrorCode => ERRORS[code] ?? 'crashed';

/** What a person must do first, or how ready Codex is. */
export function statusLine(status: CodexStatus): string {
  switch (status.state) {
    case 'cli_missing': return t('codexCliMissing');
    case 'cli_outdated': return t('codexCliOutdated', { version: status.version ?? '?', required: status.required });
    case 'no_account': return t('codexNoAccount');
    case 'signed_out': return t('codexSignedOut');
    case 'ready': return t('codexReady', { version: status.version ?? '?' });
  }
}

const later = (ms: number): Promise<void> => new Promise((resolve) => { setTimeout(resolve, ms); });

async function waitForIce(peer: RTCPeerConnection): Promise<void> {
  if (peer.iceGatheringState === 'complete') return;
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      peer.removeEventListener('icegatheringstatechange', onState);
      reject(new Error('ICE gathering timed out'));
    }, ICE_TIMEOUT_MS);
    function onState(): void {
      if (peer.iceGatheringState !== 'complete') return;
      clearTimeout(timer);
      peer.removeEventListener('icegatheringstatechange', onState);
      resolve();
    }
    peer.addEventListener('icegatheringstatechange', onState);
  });
}

const letters = (text: string): string => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

type Turn = { id: string; text: string; startMs: number | null; endMs: number | null };
type Reading = { started: boolean; since: number; done(result: 'said' | 'interrupted' | 'dropped'): void };

/** One session, from the click to the hang-up. */
async function startSession(api: Api, realtime: Realtime, options: VoiceStartOptions): Promise<VoiceEngineSession> {
  const { callId, account, microphone, output, signal, onEvent } = options;
  const peer = new RTCPeerConnection();
  const watching = new AbortController();
  const gate = createDelegationGate();
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const unknown = new Set<string>();
  const turns: Record<Speaker, Turn | null> = { user: null, voice: null };
  let readings: Reading[] = [];
  let over = false;
  /** The daemon said it holds nothing any more. */
  let gone = false;
  let detach = () => {};
  let remote: MediaStreamTrack | null = null;
  let spokeAt = 0;
  /** The words of the last request, up to that audio time: what comes late is already in it. */
  let asked: { text: string; until: number } | null = null;

  const emit = (event: VoiceEngineEvent) => { if (!over) onEvent(event); };
  const after = (ms: number, run: () => void) => {
    const timer = setTimeout(() => { timers.delete(timer); run(); }, ms);
    timers.add(timer);
  };
  const settle = (result: 'said' | 'interrupted' | 'dropped', which: (reading: Reading) => boolean = () => true) => {
    const due = readings.filter(which);
    readings = readings.filter((reading) => !due.includes(reading));
    for (const reading of due) reading.done(result);
  };
  const stop = () => {
    if (over) return;
    over = true;
    signal.removeEventListener('abort', stop);
    watching.abort();
    clearInterval(tick);
    timers.forEach(clearTimeout);
    timers.clear();
    detach();
    channel.close();
    peer.close();
    if (!gone) closeSession(api, callId);
    settle('dropped');
  };
  /** The session is over without anybody asking: said once, then everything goes. */
  const end = (code: string | null) => {
    if (over) return;
    if (code === 'gpt_live_codex_max_duration') emit({ type: 'ended', reason: 'limit' });
    else if (code === null || code === 'gpt_live_codex_closed') emit({ type: 'ended', reason: 'service' });
    else {
      emit({ type: 'error', code: errorOf(code), message: code || 'the session ended', fatal: true });
      emit({ type: 'ended', reason: 'error' });
    }
    stop();
  };

  const closeTurn = (speaker: Speaker) => {
    const turn = turns[speaker];
    turns[speaker] = null;
    if (turn) emit(told(speaker, turn, true));
  };
  const hear = (speaker: Speaker, delta: string, startMs: number | null, endMs: number | null) => {
    let turn = turns[speaker];
    const apart = turn && startMs !== null && turn.endMs !== null && startMs - turn.endMs > TURN_GAP_MS;
    if (turn && (apart || turn.text.length > TURN_MAX_CHARS)) { closeTurn(speaker); turn = null; }
    turn = turn
      ? { ...turn, text: turn.text + delta, endMs: endMs ?? turn.endMs }
      : { id: crypto.randomUUID(), text: delta, startMs, endMs };
    turns[speaker] = turn;
    emit(told(speaker, turn, false));
  };
  const request = (id: string, text: string) => {
    closeTurn('user');
    emit({ type: 'request', requestId: id, text: text.trim() || null });
  };

  const onMessage = (raw: string) => {
    const event = readChannelEvent(raw);
    switch (event.kind) {
      case 'started':
        emit({ type: 'connected' });
        return;
      case 'transcript':
        if (event.speaker === 'user') {
          // Transcribed after its delegation: neither a new turn nor the person
          // taking the floor again. Words the request does not carry are.
          if (asked && event.startMs !== null && event.startMs < asked.until && letters(asked.text).includes(letters(event.delta))) return;
          // A sound written between brackets ("[sniff]") is not the person taking the floor.
          if (letters(event.delta.replace(/\[[^\]]*\]?/g, ''))) { gate.heard(); listen(); }
        } else {
          spokeAt = Date.now();
          for (const reading of readings) reading.started = true;
        }
        hear(event.speaker, event.delta, event.startMs, event.endMs);
        return;
      case 'delegation':
        // Client delegation is the only kind this session opens, and some
        // events name no `target`: only an explicit other target is foreign.
        if (event.target !== null && event.target !== 'client') return;
        // Set even for a delegation the daemon's word already served.
        if (event.request && event.offsetMs !== null) asked = { text: event.request, until: event.offsetMs };
        if (gate.fromChannel(event.id, Date.now())) request(event.id, event.request);
        return;
      case 'closed':
        reportTrouble(api, callId, `the service closed the session, ${event.reason ?? 'no reason given'}`);
        // Closed maybe for a reason only the daemon knows: it gets the time to say it.
        after(REASON_MS, () => end(null));
        return;
      case 'error':
        console.warn(`[gpt-live] ${event.message}`);
        reportTrouble(api, callId, `the service told an error, ${event.message}`);
        return;
      case 'unknown':
        if (!unknown.has(event.type)) console.info(`[gpt-live] unknown event: ${event.type}`);
        unknown.add(event.type);
        return;
      case 'ignored':
    }
  };
  /** The voice is heard again, after an interruption. */
  const listen = () => { if (remote) remote.enabled = true; };

  peer.addEventListener('track', (event) => {
    if (over) return;
    detach();
    remote = event.track;
    detach = output.attach(new MediaStream([event.track]), () => peer.getStats());
  });
  for (const track of microphone.stream.getAudioTracks()) peer.addTrack(track, microphone.stream);
  // The event channel must exist before the offer, or it is not negotiated.
  const channel = peer.createDataChannel('oai-events');
  channel.addEventListener('message', ({ data }) => { if (!over && typeof data === 'string') onMessage(data); });
  channel.addEventListener('close', () => {
    if (over) return;
    reportTrouble(api, callId, `its channel closed, link ${peer.connectionState}, ice ${peer.iceConnectionState}`);
    after(REASON_MS, () => end('unreachable'));
  });
  const tick = setInterval(() => {
    const now = Date.now();
    if (now - spokeAt <= QUIET_MS) return;
    // The service has no word for it: what was cut is over once it paused.
    listen();
    settle('said', (reading) => reading.started);
    settle('dropped', (reading) => now - reading.since > SAY_START_MS);
  }, TICK_MS);
  signal.addEventListener('abort', stop, { once: true });

  try {
    await peer.setLocalDescription(await peer.createOffer());
    await waitForIce(peer);
    const sdp = peer.localDescription?.sdp;
    if (!sdp) throw new Error('no SDP offer');
    const history = options.context?.history ?? [];
    const opened = await openSession(api, callId, {
      sdp,
      // How a voice behaves in Timon is in the prompt the daemon opens the session with: `brief` would say it twice.
      instructions: `The user's interface language is ${options.language ?? 'unknown'}.\n${missionFacts(options.context?.facts ?? {})}\n${OPENING}`,
      history: history.at(-1)?.role === 'user' ? [...history, HANDLED] : history,
      ...(account === null ? {} : { account }),
    }, signal);
    if (over) throw new Error('the call ended while it was opening');
    if (!opened.ok) {
      // Refused, it holds nothing: a hang-up sent now could reach the next attempt of the same call.
      gone = opened.code !== '';
      // Signed out since it was listed: with another account, there is nothing to set up.
      const code = account !== null && opened.code === 'gpt_live_codex_signed_out' ? 'account' : errorOf(opened.code);
      emit({ type: 'error', code, message: opened.code || 'the session did not open', fatal: true });
      throw new Error(opened.code || 'the session did not open');
    }
    void watchSession(api, realtime, callId, {
      delegation: (id, text) => after(DAEMON_DELEGATION_GRACE_MS, () => { if (gate.fromDaemon(id, Date.now())) request(id, text); }),
      ended: (code) => { gone = code !== 'unreachable'; end(code); },
    }, watching.signal);
    await peer.setRemoteDescription({ type: 'answer', sdp: opened.sdp });
  } catch (error) {
    stop();
    throw error;
  }

  return {
    async say({ text, kind }) {
      if (over) return 'dropped';
      const reading = new Promise<'said' | 'interrupted' | 'dropped'>((resolve) => {
        readings.push({ started: false, since: Date.now(), done: resolve });
      });
      const mine = readings.at(-1)!;
      if (!await sayInSession(api, callId, text, kind)) settle('dropped', (each) => each === mine);
      return reading;
    },
    interrupt() {
      // The service is not told: it goes on, unheard, until it pauses or the person speaks.
      if (remote && Date.now() - spokeAt <= QUIET_MS) remote.enabled = false;
      settle('interrupted', (reading) => reading.started);
    },
    stop,
    setHidden(hidden) {
      // Back on screen: a phone may have cut the link while the page slept.
      if (hidden || over) return;
      const { connectionState } = peer;
      if (connectionState === 'failed' || connectionState === 'closed' || channel.readyState === 'closed') end('unreachable');
    },
  };
}

function told(speaker: Speaker, { id, text, startMs, endMs }: Turn, final: boolean): VoiceEngineEvent {
  return {
    type: speaker === 'user' ? 'heard' : 'spoken', turnId: id, text, final,
    ...(startMs === null ? {} : { startMs }),
    ...(endMs === null || (startMs !== null && endMs < startMs) ? {} : { endMs }),
  };
}

export function createEngine(api: Api, realtime: Realtime): VoiceEngine {
  return {
    id: 'gpt-live',
    label: 'GPT-Live',
    accountProvider: 'ChatGPT',
    languages: { codes: [], mode: 'auto' },
    capabilities: { bargeIn: true, verbatim: false },
    async availability() {
      const status = await Promise.race([readStatus(api), later(STATUS_MS).then(() => 'slow' as const)]);
      if (status === 'slow') return { state: 'ready' };
      if (!status) return { state: 'unavailable', reason: t('codexUnavailable') };
      if (!status.enabled) return { state: 'needs-setup', reason: t('disabled') };
      return status.state === 'ready' ? { state: 'ready' } : { state: 'needs-setup', reason: statusLine(status) };
    },
    async accounts(options) {
      const listed = await readAccounts(api);
      const details = options?.forSettings && listed.length > 1 ? await accountDetails() : null;
      return listed.map(({ id, label, usable, reopensAt }) => ({
        id, label: label ?? t('hostAccount'), detail: details?.get(id), usable, ...(reopensAt === null ? {} : { reopensAt }),
      }));
    },
    start: (options) => startSession(api, realtime, options),
  };
}
