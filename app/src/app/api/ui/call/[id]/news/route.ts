import { proxyJson } from '@/lib/ui/proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ id: string }> };

const pathOf = async ({ params }: Context): Promise<string> => `/api/call/${encodeURIComponent((await params).id)}/news`;

export async function POST(req: Request, context: Context): Promise<Response> {
  const body = await req.json().catch(() => ({}));
  return proxyJson('POST', await pathOf(context), body);
}

export async function PUT(_req: Request, context: Context): Promise<Response> {
  return proxyJson('PUT', await pathOf(context));
}

export async function DELETE(_req: Request, context: Context): Promise<Response> {
  return proxyJson('DELETE', await pathOf(context));
}
