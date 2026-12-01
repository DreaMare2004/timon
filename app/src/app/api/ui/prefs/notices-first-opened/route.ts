import { proxyJson } from '@/lib/ui/proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * When the signed-in account first opened the app, recorded by the daemon at
 * the first call (docs/NOTICES.md, `afterDays`). No body: the date is the
 * daemon's. Session cookie only, like every proxy route.
 */
export async function POST(): Promise<Response> {
  return proxyJson('POST', '/api/prefs/notices-first-opened', {});
}
