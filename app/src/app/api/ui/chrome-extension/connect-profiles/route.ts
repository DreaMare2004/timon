import { proxyJson } from '@/lib/ui/proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Opens each Chrome profile with no pairing on the pairing page. */
export async function POST(): Promise<Response> {
  return proxyJson('POST', '/api/chrome-extension/connect-profiles', {});
}
