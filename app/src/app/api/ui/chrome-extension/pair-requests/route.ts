import { proxyJson } from '@/lib/ui/proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** The Chrome profiles that asked to be paired and wait for a decision. */
export async function GET(): Promise<Response> {
  return proxyJson('GET', '/api/chrome-extension/pair-requests');
}
