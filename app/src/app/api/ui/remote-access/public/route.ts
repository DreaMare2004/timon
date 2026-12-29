import { proxyJson } from '@/lib/ui/proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Publish the MCP endpoint on the internet, for Claude and ChatGPT (administrator only, decided by the daemon). */
export async function POST(): Promise<Response> {
  return proxyJson('POST', '/api/remote-access/public', undefined, { machine: 'local' });
}

/** Take it back off the internet; the tailnet address keeps working. */
export async function DELETE(): Promise<Response> {
  return proxyJson('DELETE', '/api/remote-access/public', undefined, { machine: 'local' });
}
