import { proxyJson } from '@/lib/ui/proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** What "install everywhere" would do on this computer, and whether it is on. */
export async function GET(): Promise<Response> {
  return proxyJson('GET', '/api/chrome-extension/install-everywhere');
}

/** Turns it on: the body is fixed to the explicit confirmation, nothing else of the browser's body is forwarded. */
export async function POST(): Promise<Response> {
  return proxyJson('POST', '/api/chrome-extension/install-everywhere', { confirm: true });
}

/** Turns it off again. */
export async function DELETE(): Promise<Response> {
  return proxyJson('DELETE', '/api/chrome-extension/install-everywhere');
}
