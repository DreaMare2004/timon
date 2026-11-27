import { proxyJson } from '@/lib/ui/proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Mints a token for one extension id. The daemon validates the body (zod,
 * strict) and answers with the token and its own address (`base_url`): the app
 * hands both to the extension and keeps neither.
 */
export async function POST(req: Request): Promise<Response> {
  const body = await req.json().catch(() => ({}));
  return proxyJson('POST', '/api/chrome-extension/authorize', body);
}
