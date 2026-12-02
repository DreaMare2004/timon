import { proxyJson } from '@/lib/ui/proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** A one-time pairing code for the signed-in account; the browser's body is not forwarded. */
export async function POST(): Promise<Response> {
  return proxyJson('POST', '/api/chrome-extension/codes', {});
}
