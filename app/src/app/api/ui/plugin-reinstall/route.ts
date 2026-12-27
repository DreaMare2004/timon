/**
 * `/api/ui/plugin-reinstall` → the daemon's `/api/plugins/-/reinstall`.
 *
 * Auth: the `timon_session` cookie only (`proxyJson`), as for the uninstall.
 * The daemon admits a superadmin SESSION and checks the body again.
 */
import { proxyJson } from '@/lib/ui/proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'invalid-body' }, { status: 400 });
  }
  return proxyJson('POST', '/api/plugins/-/reinstall', body);
}
