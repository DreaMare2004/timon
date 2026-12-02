import { proxyJson } from '@/lib/ui/proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Whether the agents may browse on their own in every connected profile, and whether the person already agreed to what that means. */
export async function GET(): Promise<Response> {
  return proxyJson('GET', '/api/chrome-extension/autonomy');
}

/** The one switch. Only `enabled` and the explicit `consent` are forwarded. */
export async function PUT(req: Request): Promise<Response> {
  const body = await req.json().catch(() => null) as { enabled?: unknown; consent?: unknown } | null;
  return proxyJson('PUT', '/api/chrome-extension/autonomy', { enabled: body?.enabled === true, ...(body?.consent === true ? { consent: true } : {}) });
}
