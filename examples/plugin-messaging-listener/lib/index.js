/** @typedef {import('@timon-ai/sdk').PluginJsonObject} JsonObject */
/** @typedef {import('@timon-ai/sdk').PluginTransportContext} Context */
/** @typedef {import('@timon-ai/sdk').PluginTransportSink} Sink */
/** @typedef {import('@timon-ai/sdk').PluginMessagePlace} Place */

/** @param {unknown} value @returns {JsonObject} */
function object(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Expected an object');
  return /** @type {JsonObject} */ (value);
}
/** @param {unknown} value @param {number} [max] */
function text(value, max = 256) {
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw new Error('Invalid text');
  return value;
}
/** @param {unknown} value @returns {Place} */
function place(value) {
  const { id, name, kind } = object(value);
  return { id: text(id), kind: kind === 'direct' ? 'direct' : 'group', ...(typeof name === 'string' ? { name } : {}) };
}
const configSchema = {
  /** @param {unknown} value */
  parse(value) { return { url: new URL(text(object(value).url, 2048)).origin }; } };

export const name = 'messaging-listener';

/** @param {import('@timon-ai/sdk').PluginContext} ctx */
export function apply(ctx) {
  /** @param {Context} context @param {string} path @param {JsonObject} [body] */
  async function service(context, path, body) {
    const token = await context.secret('token');
    if (!token || !ctx.fetch) throw new Error('The token or the HTTP capability is missing');
    const response = await ctx.fetch(`${text(context.connection.config.url, 2048)}${path}`, {
      method: body ? 'POST' : 'GET', redirect: 'error',
      signal: AbortSignal.any([context.signal, AbortSignal.timeout(30_000)]),
      headers: { authorization: `Bearer ${token}`, ...(body ? { 'content-type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (!response.ok) { await response.body?.cancel(); throw new Error(`The service answered ${response.status}`); }
    return object(await response.json());
  }

  /** What the service sends, handed to Timon. It returns once Timon holds it. @param {Context} context @param {Sink} sink @param {JsonObject} event */
  async function handle(context, sink, event) {
    const from = object(event.sender);
    const sender = { id: text(from.id), ...(typeof from.name === 'string' ? { name: from.name } : {}) };
    const where = place(event.place);
    if (event.kind === 'button') {
      const [prompt = '', choice = ''] = text(event.value).split(':');
      const outcome = await sink.answer(prompt, choice, sender.id);
      if (outcome !== 'accepted') await service(context, '/messages', { place: where.id, text: outcome === 'forbidden' ? 'This choice is not yours to make.' : 'This question is closed.' });
      return;
    }
    const conversationKey = text(event.conversation);
    if (event.text === '/stop') { await sink.stop(conversationKey, sender.id); return; }
    const files = Array.isArray(event.files) ? event.files.map(object) : [];
    const result = await sink.message({
      externalId: text(event.id), text: typeof event.text === 'string' ? event.text : '', conversationKey, sender, place: where,
      replyContext: { place: where.id, message: text(event.id) },
      attachments: files.map((file) => ({ name: text(file.name), data: Buffer.from(text(file.base64, 25_000_000), 'base64') })),
    });
    if (result.status === 'claimed') await service(context, '/messages', { place: where.id, text: 'You are now the owner of this connection.' });
    // `notify` is true at most once a day for one person.
    if (result.status === 'refused' && result.notify) await service(context, '/messages', { place: where.id, text: 'Your request was passed on.' });
  }

  /** One long poll after another, until Timon stops it. @param {Context} context @param {Sink} sink */
  async function poll(context, sink) {
    for (let cursor = 0; !context.signal.aborted;) {
      const { events } = await service(context, `/events?after=${cursor}`);
      sink.status('online');
      for (const event of Array.isArray(events) ? events.map(object) : []) {
        try { await handle(context, sink, event); }
        catch (error) {
          // A message Timon refuses for good must not come back for ever. Anything else stops the listener, and the cursor with it.
          if (!(error instanceof Error && 'code' in error && error.code === 'invalid')) throw error;
        }
        cursor = Number(event.cursor);
      }
    }
  }

  const transport = `${ctx.id}:local-chat@1`;
  ctx.transports.register({
    name: 'local-chat', version: 1, configSchema,

    listen(context, sink) {
      sink.status('connecting');
      const done = poll(context, sink).catch((error) => {
        // Timon opens the listener again, after a growing delay.
        if (!context.signal.aborted) sink.status('error', error instanceof Error ? error.message : 'The service cannot be reached');
      });
      // Resolved once nothing reads the service any more: a second reader would steal its messages.
      return () => done;
    },

    // Each file the agent showed comes in a `send` of its own, after the text.
    sendsAttachments: true,
    async send(context, reply) {
      const target = object(reply.replyContext);
      const file = reply.attachments?.[0];
      if (file) {
        // Timon offers a file once: an error here leaves it in Timon, and the person is told.
        await service(context, '/messages', { place: text(target.place), text: '', key: reply.idempotencyKey, file: { name: file.name, mime: file.mime, base64: Buffer.from(file.data).toString('base64') } });
        return { done: true, checkpoint: null };
      }
      await service(context, '/messages', { place: text(target.place), text: reply.text, key: reply.idempotencyKey });
      return { done: true, checkpoint: null };
    },

    // Best effort: a hook that fails never holds the reply.
    async onAccepted(context, target) { await service(context, '/reactions', { message: text(object(target.replyContext).message), state: 'seen' }); },
    async onFinished(context, target) { await service(context, '/reactions', { message: text(object(target.replyContext).message), state: target.status }); },
    async onQuestion(context, prompt) {
      await service(context, '/messages', {
        place: text(object(prompt.replyContext).place), text: prompt.text,
        buttons: prompt.choices.map((choice) => ({ label: choice.label, value: `${prompt.id}:${choice.id}` })),
      });
    },

    async places(context) {
      const { places } = await service(context, '/places');
      return { places: Array.isArray(places) ? places.map(place) : [] };
    },
    async post(context, post) {
      const { id } = await service(context, '/messages', { place: post.placeId, text: post.text, key: post.idempotencyKey });
      return { messageId: text(id) };
    },
  });

  const router = ctx.router();
  /** @param {(req: import('express').Request) => Promise<unknown>} work @returns {import('express').RequestHandler} */
  const answer = (work) => (req, res, next) => { work(req).then((body) => { res.json(body); }, next); };
  router.get('/connections', answer(async () => ({ connections: await ctx.connections.list() })));
  router.post('/connections', answer(async (req) => {
    const input = object(req.body);
    return { connection: await ctx.connections.create({ transport, agent: text(input.agent), config: { url: text(input.url, 2048) }, secretRefs: { token: text(input.secret) } }) };
  }));
  router.delete('/connections/:id', answer(async (req) => { await ctx.connections.remove(text(req.params.id)); return { ok: true }; }));
  /** @type {import('express').ErrorRequestHandler} */
  const errors = (_error, _req, res, _next) => { return res.status(400).json({ error: 'Refused: check the permissions and the input' }); };
  router.use(errors);
}
