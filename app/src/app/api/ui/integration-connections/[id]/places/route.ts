import { proxyJson } from '@/lib/ui/proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

const path = async (props: Params): Promise<string> => `/api/integrations/connections/${encodeURIComponent((await props.params).id)}/places`;

export async function GET(req: Request, props: Params): Promise<Response> {
  const cursor = new URL(req.url).searchParams.get('cursor');
  return proxyJson('GET', `${await path(props)}${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`);
}
export async function PUT(req: Request, props: Params): Promise<Response> {
  return proxyJson('PUT', await path(props), await req.json().catch(() => null));
}
export async function DELETE(req: Request, props: Params): Promise<Response> {
  return proxyJson('DELETE', await path(props), await req.json().catch(() => null));
}
