import { proxyJson } from '@/lib/ui/proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

/** Allows or refuses one request. Only the decision is forwarded. */
export async function POST(req: Request, props: Params): Promise<Response> {
  const params = await props.params;
  const body = await req.json().catch(() => null) as { decision?: unknown } | null;
  const decision = body?.decision === 'allow' ? 'allow' : 'deny';
  return proxyJson('POST', `/api/chrome-extension/pair-requests/${encodeURIComponent(params.id)}`, { decision });
}
