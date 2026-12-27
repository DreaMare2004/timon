import { proxyJson } from '@/lib/ui/proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request, props: { params: Promise<{ id: string }> }): Promise<Response> {
  const params = await props.params;
  const after = new URL(req.url).searchParams.get('after') ?? '0';
  return proxyJson('GET', `/api/call/${encodeURIComponent(params.id)}/events?after=${encodeURIComponent(after)}`);
}
