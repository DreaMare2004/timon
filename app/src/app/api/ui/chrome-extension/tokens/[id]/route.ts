import { proxyJson } from '@/lib/ui/proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

/** Revokes an extension token: effective on the extension's next request. */
export async function DELETE(_req: Request, props: Params): Promise<Response> {
  const params = await props.params;
  return proxyJson('DELETE', `/api/chrome-extension/tokens/${encodeURIComponent(params.id)}`);
}
