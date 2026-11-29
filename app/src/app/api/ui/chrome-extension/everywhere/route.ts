import { proxyJson } from '@/lib/ui/proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Whether the browsers of this computer are offered the extension, and whether a store id exists to offer it from. */
export async function GET(): Promise<Response> {
  return proxyJson('GET', '/api/chrome-extension/everywhere');
}

/** "Add to all my profiles": no body is forwarded, the daemon decides what to write. */
export async function POST(): Promise<Response> {
  return proxyJson('POST', '/api/chrome-extension/everywhere', {});
}

/** "Remove from all my profiles": takes the entry away. */
export async function DELETE(): Promise<Response> {
  return proxyJson('DELETE', '/api/chrome-extension/everywhere');
}
