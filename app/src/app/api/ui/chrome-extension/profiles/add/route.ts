import { proxyJson } from '@/lib/ui/proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** "Add to this profile": only the profile's id is forwarded. */
export async function POST(req: Request): Promise<Response> {
  const body = await req.json().catch(() => null) as { id?: unknown } | null;
  return proxyJson('POST', '/api/chrome-extension/profiles/add', { id: typeof body?.id === 'string' ? body.id : '' });
}
