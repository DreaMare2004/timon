/**
 * `/api/plugins/gpt-live/*` — what the browser half of the engine asks for a
 * call the call package keeps: the session itself, what the voice delegates, and
 * the words the page brings. Who asked for what, the answers of the agent and
 * the end of the call are that package's.
 *
 * Every route wants a signed-in person holding `missions:spawn`, and each one on
 * a call wants its owner.
 */
import type { Request, Response, Router } from 'express';
import { MIN_CODEX_VERSION, type CodexVoice } from './codex/calls.js';
import { callNotFound, failed, VoiceError } from './codex/errors.js';
import { voicePace, voicePrompt } from './prompt.js';
import { schema, timon, type Timon } from './timon.js';

const GPT_LIVE_SETTING = 'TIMON_GPT_LIVE_ENABLED';
const MAX_HISTORY_MESSAGES = 40;

/** `ctx.voice.ownsCall`: the call is live, this engine's, and the caller's. */
type OwnsCall = (request: Request, callId: string) => boolean;
type ApiError = Timon['kit']['apiError'];

const CallId = schema((z) => z.string().uuid());
const EventsQuery = schema((z) => z.object({ after: z.coerce.number().int().min(0).max(1_000_000).default(0) }));
const HistoryMessage = schema((z) => z.object({
  role: z.enum(['user', 'assistant']),
  text: z.string().trim().min(1).max(4_000),
}));
const SessionBody = schema((z) => z.object({
  sdp: z.string().min(1).max(64_000),
  /** Optional extra context from the chat (agent name, language). */
  instructions: z.string().max(4_000).optional(),
  /** Latest text messages of the chat, oldest first, so the voice picks up
   *  the thread instead of starting blank. */
  history: z.array(HistoryMessage()).max(MAX_HISTORY_MESSAGES).optional(),
  /** One of `GET /accounts`. Without it, the person's usual one. */
  account: z.string().max(100).regex(/^[A-Za-z0-9._-]+(@[A-Za-z0-9_-]+)?$/).optional(),
}));
const SayBody = schema((z) => z.object({
  text: z.string().trim().min(1).max(4_000),
  kind: z.enum(['answer', 'note', 'notice']),
}).strict());

const TroubleBody = schema((z) => z.object({ what: z.string().trim().min(1).max(300) }).strict());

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

function refuse(res: Response, error: unknown): void {
  if (error instanceof VoiceError) {
    res.status(error.status).json(error.body);
    return;
  }
  console.warn(`[gpt-live] codex route failed: ${error instanceof Error ? error.name : 'error'}`);
  res.status(500).json(failed().body);
}

export function registerRoutes(router: Router, voice: CodexVoice, ownsCall: OwnsCall): void {
  const apiError: ApiError = timon.kit.apiError;

  /** The caller and their call, or `null` once the refusal is sent. */
  function owner(req: Request, res: Response): { userId: string; id: string } | null {
    const userId = caller(req, res);
    if (!userId) return null;
    const id = CallId().safeParse(req.params.id);
    if (id.success && ownsCall(req, id.data)) return { userId, id: id.data };
    refuse(res, callNotFound());
    return null;
  }

  router.get('/status', async (req: Request, res: Response) => {
    const userId = caller(req, res);
    if (!userId) return;
    try {
      res.json({
        ...await voice.status(userId), required: MIN_CODEX_VERSION,
        enabled: timon.settings.settingBool(GPT_LIVE_SETTING), pace: voicePace(),
      });
    } catch (error) {
      refuse(res, error);
    }
  });

  // The caller's own, by the names they have in Timon: no address, no path.
  router.get('/accounts', (req: Request, res: Response) => {
    const userId = caller(req, res);
    if (!userId) return;
    try {
      res.json({ accounts: voice.accounts(userId) });
    } catch (error) {
      refuse(res, error);
    }
  });

  router.post('/calls/:id', async (req: Request, res: Response) => {
    const call = owner(req, res);
    if (!call) return;
    const parsed = SessionBody().safeParse(req.body ?? {});
    if (!parsed.success) { res.status(400).json(apiError('gpt_live_session_invalid', 'an SDP offer is required, with at most 40 history messages and a well-formed account')); return; }
    if (!timon.settings.settingBool(GPT_LIVE_SETTING)) { res.status(409).json(apiError('gpt_live_disabled', 'GPT-Live is disabled')); return; }
    const { sdp, instructions, history = [], account = null } = parsed.data;
    try {
      res.status(201).json({ sdp: await voice.start(call.userId, call.id, { sdp, prompt: voicePrompt(instructions), history, account }) });
    } catch (error) {
      refuse(res, error);
    }
  });

  // Never held: the page is told when to come back.
  router.get('/calls/:id/events', (req: Request, res: Response) => {
    const call = owner(req, res);
    if (!call) return;
    const query = EventsQuery().safeParse(req.query);
    if (!query.success) { res.status(400).json(apiError('gpt_live_session_invalid', 'after must be a positive integer')); return; }
    try {
      res.json(voice.poll(call.userId, call.id, query.data.after));
    } catch (error) {
      refuse(res, error);
    }
  });

  router.post('/calls/:id/say', async (req: Request, res: Response) => {
    const call = owner(req, res);
    if (!call) return;
    const parsed = SayBody().safeParse(req.body ?? {});
    if (!parsed.success) { res.status(400).json(apiError('gpt_live_session_invalid', 'a text (4000 characters max) and a kind are required')); return; }
    try {
      // Every kind is said, as when the daemon brings it (`codex/calls.ts`, `say`).
      await voice.speak(call.userId, call.id, parsed.data.text);
      res.status(204).end();
    } catch (error) {
      refuse(res, error);
    }
  });

  // For the log alone: the page hears of some ends the daemon is not told of.
  router.post('/calls/:id/trouble', (req: Request, res: Response) => {
    const call = owner(req, res);
    if (!call) return;
    const parsed = TroubleBody().safeParse(req.body ?? {});
    if (!parsed.success) { res.status(400).json(apiError('gpt_live_session_invalid', 'a text (300 characters max) is required')); return; }
    try {
      voice.report(call.userId, call.id, parsed.data.what);
      res.status(204).end();
    } catch (error) {
      refuse(res, error);
    }
  });

  router.delete('/calls/:id',(req: Request, res: Response) => {
    const call = owner(req, res);
    if (!call) return;
    try {
      voice.stop(call.userId, call.id);
      res.status(204).end();
    } catch (error) {
      refuse(res, error);
    }
  });
}
