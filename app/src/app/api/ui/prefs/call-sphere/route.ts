import { proxyJson } from '@/lib/ui/proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** The signed-in account's look for the voice call sphere. Session cookie only, like every proxy route. */
export async function GET(): Promise<Response> {
  return proxyJson('GET', '/api/prefs/call-sphere');
}

/** Body: { style: string | null }, validated by the daemon. */
export async function PUT(req: Request): Promise<Response> {
  const body = await req.json().catch(() => ({}));
  return proxyJson('PUT', '/api/prefs/call-sphere', body);
}
