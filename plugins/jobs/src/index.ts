import type { PluginContext } from '@timon-ai/sdk';
import * as z from 'zod/mini';
import { readJobs } from './jobs.js';
import type { Ref } from './work.js';

export const name = 'jobs';
const server = 'timon-jobs';
const pattern = /^(mission|task):[A-Za-z0-9_-]{1,255}$/;
const idSchema = z.string().check(z.regex(pattern));
const empty = z.strictObject({});
const rpc = z.object({
  jsonrpc: z.literal('2.0'),
  id: z.optional(z.union([z.string(), z.int()])),
  method: z.string(),
  params: z.optional(z.unknown()),
});
const call = z.object({
  name: z.literal('job_status'),
  arguments: z.optional(z.strictObject({ id: z.optional(idSchema) })),
});
const tool = {
  name: 'job_status',
  description: 'List current and recent jobs across projects, or check one request by mission:<id> or task:<id>. Returns progress, blockers and decisions waiting for a person.',
  inputSchema: { type: 'object', properties: { id: { type: 'string', pattern: pattern.source } }, additionalProperties: false },
  annotations: { readOnlyHint: true },
};
function reference(value: string): Ref {
  return { kind: value.startsWith('task:') ? 'task' : 'mission', id: value.slice(value.indexOf(':') + 1) };
}

export async function apply(ctx: PluginContext) {
  const router = ctx.router();
  // Also refuse anonymous requests before the first account is set up.
  router.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (!ctx.user()) {
      res.status(401).json({ code: 'unauthorized', error: 'Sign in to view jobs.' });
      return;
    }
    try {
      ctx.assertPermission('missions:read');
      ctx.assertPermission('kanban:read');
    } catch {
      res.status(403).json({ code: 'forbidden', error: 'You need access to missions and tasks.' });
      return;
    }
    next();
  });

  router.get(['/jobs', '/jobs/:id'], async (req, res) => {
    const params = z.strictObject({ id: z.optional(idSchema) }).safeParse(req.params);
    if (!params.success || !empty.safeParse(req.query).success) {
      res.status(400).json({ code: 'invalid_request', error: 'Use mission:<id> or task:<id>.' });
      return;
    }
    const result = await readJobs(ctx, params.data.id ? reference(params.data.id) : undefined, true);
    if (!result) res.status(404).json({ code: 'not_found', error: 'Job not found.' });
    else res.json(result);
  });

  // Stateless Streamable HTTP. No event stream or session to keep alive.
  router.post('/mcp', async (req, res) => {
    const request = rpc.safeParse(req.body);
    const id = request.success ? request.data.id ?? null : null;
    const error = (code: number, message: string) => res.json({ jsonrpc: '2.0', id, error: { code, message } });
    const answer = (result: unknown) => res.json({ jsonrpc: '2.0', id, result });
    if (!request.success) { error(-32600, 'Invalid request'); return; }
    const { method, params } = request.data;
    if (id === null) { res.status(202).end(); return; }
    switch (method) {
      case 'initialize': {
        const version = z.object({ protocolVersion: z.string() }).safeParse(params);
        if (!version.success) { error(-32602, 'Invalid parameters'); return; }
        const supported = ['2025-11-25', '2025-06-18', '2025-03-26'];
        const protocolVersion = supported.includes(version.data.protocolVersion) ? version.data.protocolVersion : supported[0];
        answer({ protocolVersion, capabilities: { tools: {} }, serverInfo: { name: server, version: '0.1.0' } });
        return;
      }
      case 'ping': answer({}); return;
      case 'tools/list': answer({ tools: [tool] }); return;
      case 'tools/call': {
        const input = call.safeParse(params);
        if (!input.success) { error(-32602, 'Invalid tool or arguments'); return; }
        const ref = input.data.arguments?.id;
        const result = await readJobs(ctx, ref ? reference(ref) : undefined);
        answer({ isError: !result, content: [{ type: 'text', text: result ? JSON.stringify(result) : 'Job not found.' }] });
        return;
      }
      default: error(-32601, 'Method not found');
    }
  });

  await ctx.mcpServers.put(server, { name: 'timon_jobs', transport: { type: 'plugin', path: '/mcp' } });
  ctx.effect(() => async () => { await ctx.mcpServers.rm(server); });
}
