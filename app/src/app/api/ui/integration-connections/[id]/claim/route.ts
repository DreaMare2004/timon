import { proxyJson } from '@/lib/ui/proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

export async function POST(_req: Request, props: Params): Promise<Response> {
  const { id } = await props.params;
  return proxyJson('POST', `/api/integrations/connections/${encodeURIComponent(id)}/claim`);
}
