/** Same-origin proxy to the `call` package: whether this person may call, and the engine the install already chose. */
import { proxyJson } from '@/lib/ui/proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(): Promise<Response> {
  return proxyJson('GET', '/api/call/status');
}
