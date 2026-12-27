import { proxyJson } from '@/lib/ui/proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

export async function PUT(req: Request, props: Params): Promise<Response> {
  const { id } = await props.params;
  return proxyJson('PUT', `/api/integrations/connections/${encodeURIComponent(id)}/people`, await req.json().catch(() => null));
}
