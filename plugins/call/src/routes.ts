/**
 * `/api/call/*`: the voice call of the signed-in person, and
 * `POST /api/missions/:id/voice-transcript`: its spoken turns written into a
 * mission.
 *
 * A call is for a signed-in person (session cookie or paired device) holding
 * `missions:spawn`: only a screen with a microphone has a use for it. It
 * answers to its owner alone, a superadmin included.
 */
import type { Request, Response, Router } from 'express';
import type { Calls, Conversation } from './calls.js';
import { callFailed, callInvalid, callNotFound, CallError, missionNotFound } from './errors.js';
import { createPlaybackLog, PlaybackReport } from './playback.js';
import { schema, timon } from './timon.js';

const GPT_LIVE_SETTING = 'TIMON_GPT_LIVE_ENABLED';
const GPT_LIVE = { pluginId: 'gpt-live', engineId: 'gpt-live' };
/** Event type of a spoken turn in a mission's history. Its own type, not a
 *  fake `user` event: those feed resumes, backend switches and summaries as
 *  if the agent had been told them, and a voice-only exchange never was. */
export const VOICE_TRANSCRIPT_EVENT = 'voice_transcript';

const TimelineMs = schema((z) => z.number().int().min(0).max(24 * 3_600_000));

const VoiceTranscriptBody = schema((z) => z.object({
  /** `voice` is what the engine actually said aloud (its output transcript). */
  role: z.enum(['user', 'voice']),
  text: z.string().trim().min(1).max(4_000),
  startMs: TimelineMs().optional(),
  endMs: TimelineMs().optional(),
  /** Browser-minted id of the bubble already on screen, so the echo coming
   *  back through the stream does not paint it a second time. */
  clientId: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/).optional(),
  /** Said about an answer the agent wrote in the thread, or was about to: kept
   *  for the record, hidden from the thread so it is not shown twice. */
  relay: z.boolean().optional(),
  /** The service that spoke: for the record, the thread shows the agent's name. */
  engine: z.string().trim().min(1).max(80),
}));

const CallId = schema((z) => z.string().uuid());
const MissionId = schema((z) => z.string().min(1).max(100));
const EngineName = schema((z) => z.string().min(1).max(100));
const StartBody = schema((z) => z.object({
  engine: z.object({ pluginId: EngineName(), engineId: EngineName() }).strict(),
  missionId: MissionId().optional(),
  /** The person agreed to end their call in progress. */
  replace: z.boolean().optional(),
}).strict());
const ConversationBody = schema((z) => z.object({ missionId: MissionId() }).strict());
const RequestBody = schema((z) => z.object({
  requestId: z.string().min(1).max(200),
  missionId: MissionId(),
  text: z.string().trim().min(1).max(20_000),
  fallback: z.string().trim().min(1).max(500),
  /** Since the page posted the message: its clock may not be the daemon's. */
  askedMsAgo: z.number().int().min(0).max(3_600_000).default(0),
}).strict());
const EventsQuery = schema((z) => z.object({ after: z.coerce.number().int().min(0).max(1_000_000).default(0) }));
const NewsBody = schema((z) => z.object({ again: z.string().trim().min(1).max(200) }).strict());
const VisibilityBody = schema((z) => z.object({ hidden: z.boolean() }).strict());

/** The caller's user id, or `null` once the refusal is sent. */
function caller(req: Request, res: Response): string | null {
  const { forbidden, isPersonAuth, rejectIfDenied, requireAuth } = timon.identity;
  if (!requireAuth(req, res)) return null;
  if (!isPersonAuth(req.auth) || !req.auth.user) {
    forbidden(req, res, { kind: 'account_required', reason: 'a voice call is for a signed-in person' });
    return null;
  }
  if (rejectIfDenied(req, res, 'missions:spawn')) return null;
  return req.auth.user.id;
}

function valid<T>(result: { success: true; data: T } | { success: false }, what: string): T {
  if (!result.success) throw callInvalid(what);
  return result.data;
}

function callId(req: Request): string {
  const id = CallId().safeParse(req.params.id);
  if (!id.success) throw callNotFound();
  return id.data;
}

/** A mission of the caller's. Someone else's and a missing one get the same answer. */
function conversation(req: Request, missionId: string): Conversation {
  const viewer = timon.identity.viewerFromRequest(req);
  const mission = timon.missions.get(viewer, missionId);
  if (!mission) throw missionNotFound();
  return { missionId, ownerId: mission.owner_user_id, events: () => timon.missions.events(viewer, missionId) };
}

/** Identity first, then every refusal in one place. */
function guarded(run: (req: Request, res: Response, userId: string) => void | Promise<void>) {
  return async (req: Request, res: Response): Promise<void> => {
    const userId = caller(req, res);
    if (!userId) return;
    try {
      await run(req, res, userId);
    } catch (error) {
      if (!(error instanceof CallError)) console.warn(`[call] route failed: ${error instanceof Error ? error.name : 'error'}`);
      const refusal = error instanceof CallError ? error : callFailed();
      res.status(refusal.status).json(refusal.body);
    }
  };
}

export function registerRoutes(router: Router, calls: Calls): void {
  const { apiError } = timon.kit;
  const { settingBool } = timon.settings;
  const { rejectIfDenied, requireAuth, viewerFromRequest } = timon.identity;

  /** The engine this install already chose: GPT-Live stays on for whoever had it on, and off otherwise. */
  router.get('/api/call/status', guarded((_req, res) => {
    const chosen = settingBool(GPT_LIVE_SETTING) && timon.kit.moduleActive('@timon/gpt-live');
    res.json({ engine: chosen ? GPT_LIVE : null });
  }));

  router.post('/api/call', guarded((req, res, userId) => {
    const { engine, missionId, replace } = valid(StartBody().safeParse(req.body ?? {}), 'a voice engine is required');
    const id = calls.start(req, userId, {
      engine, replace, ...(missionId === undefined ? {} : { conversation: conversation(req, missionId) }),
    });
    res.status(201).json({ callId: id });
  }));

  router.post('/api/call/:id/conversation', guarded((req, res, userId) => {
    const id = callId(req);
    calls.join(userId, id, conversation(req, valid(ConversationBody().safeParse(req.body ?? {}), 'a mission is required').missionId));
    res.status(204).end();
  }));

  // The page posts the message to the mission itself, then names it here: a
  // phone may freeze the page before the agent answers.
  router.post('/api/call/:id/requests', guarded((req, res, userId) => {
    const id = callId(req);
    const { requestId, missionId, text, fallback, askedMsAgo } = valid(RequestBody().safeParse(req.body ?? {}),
      'a request, its mission, its text and a fallback text are required');
    const kind = calls.expect(userId, id, requestId, { conversation: conversation(req, missionId), text, fallback, askedAt: Date.now() - askedMsAgo });
    if (kind === 'note') res.json({ noted: true });
    else res.status(204).end();
  }));

  // Never held: the page is told when to come back. Also the call's heartbeat.
  router.get('/api/call/:id/events', guarded((req, res, userId) => {
    const id = callId(req);
    const { after } = valid(EventsQuery().safeParse(req.query), 'after must be a positive integer');
    res.json(calls.poll(userId, id, after));
  }));

  // The page alone hears a silence: it takes what waits when it can say it.
  router.post('/api/call/:id/news', guarded((req, res, userId) => {
    const id = callId(req);
    const { again } = valid(NewsBody().safeParse(req.body ?? {}), 'again must be a short text');
    res.json({ news: calls.takeNews(userId, id, again) });
  }));

  router.put('/api/call/:id/news', guarded((req, res, userId) => {
    calls.giveBackNews(userId, callId(req));
    res.status(204).end();
  }));

  router.delete('/api/call/:id/news', guarded((req, res, userId) => {
    calls.muteNews(userId, callId(req));
    res.status(204).end();
  }));

  router.post('/api/call/:id/visibility', guarded((req, res, userId) => {
    const id = callId(req);
    calls.setHidden(userId, id, valid(VisibilityBody().safeParse(req.body ?? {}), 'hidden must be a boolean').hidden);
    res.status(204).end();
  }));

  router.delete('/api/call/:id', guarded((req, res, userId) => {
    calls.stop(userId, callId(req));
    res.status(204).end();
  }));

  const logPlayback = createPlaybackLog();
  router.post('/api/call/diagnostics', guarded((req, res, userId) => {
    logPlayback(userId, valid(PlaybackReport().safeParse(req.body ?? {}), 'not a playback report'));
    res.status(204).end();
  }));

  // The spoken exchange is written into the mission's history, never sent to
  // its agent: the voice answered those turns itself, and the ones it passed on
  // reach the agent as ordinary messages through `/api/agents/:id/send`.
  router.post('/api/missions/:id/voice-transcript', (req: Request, res: Response) => {
    if (!requireAuth(req, res)) return;
    if (rejectIfDenied(req, res, 'missions:spawn')) return;
    const mission = timon.missions.get(viewerFromRequest(req), req.params.id as string);
    // Someone else's mission and a missing one get the same answer.
    if (!mission) { res.status(404).json(apiError('mission_not_found', 'mission not found')); return; }
    const parsed = VoiceTranscriptBody().safeParse(req.body ?? {});
    if (!parsed.success) { res.status(400).json(apiError('gpt_live_transcript_invalid', 'a role, a non-empty text (4000 characters max) and the name of the engine are required')); return; }
    const { role, text, startMs, endMs, clientId, relay, engine } = parsed.data;
    const payload = {
      type: VOICE_TRANSCRIPT_EVENT,
      role,
      text,
      start_ms: startMs ?? null,
      end_ms: endMs ?? null,
      client_id: clientId ?? null,
      ...(relay && role === 'voice' ? { relay: true } : {}),
      engine,
    };
    res.status(201).json(timon.missions.record(mission.id, VOICE_TRANSCRIPT_EVENT, payload));
  });
}
