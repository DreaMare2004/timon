import { LOCAL_MACHINE_ID } from '@/lib/machines/machine-id';
import { proxyBinary } from '@/lib/ui/proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** A file the browser half of a package loads on demand: this computer's copy, like the half itself. */
export async function GET(_request: Request, props: { params: Promise<{ id: string; part: string }> }): Promise<Response> {
  const { id, part } = await props.params;
  return proxyBinary(`/plugins/${encodeURIComponent(id)}/${encodeURIComponent(part)}`, { machine: LOCAL_MACHINE_ID });
}
