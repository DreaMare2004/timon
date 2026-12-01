import { proxyJson } from '@/lib/ui/proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** The account's paired extensions; the daemon decides whose (superadmin: all). */
export async function GET(): Promise<Response> {
  return proxyJson('GET', '/api/chrome-extension/tokens');
}
