import { proxyBinary } from '@/lib/ui/proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** A GitHub picture of someone named on a pull request's page, fetched by the
 *  daemon (`forge-avatar.ts`): the browser never loads GitHub. Only the `url`
 *  crosses; the daemon serves it only for `avatars.githubusercontent.com`. */
export async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url).searchParams.get('url') ?? '';
  return proxyBinary(`/api/forge/avatar?${new URLSearchParams({ url })}`, { securityHeaders: true });
}
