import { proxyJson } from '@/lib/ui/proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Every browser profile on this computer with where its Timon extension stands. */
export async function GET(): Promise<Response> {
  return proxyJson('GET', '/api/chrome-extension/profiles');
}
