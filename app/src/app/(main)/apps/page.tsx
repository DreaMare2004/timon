import { redirectToArea, type LegacySearchParams } from '@/lib/legacy-area-page';

/**
 * The former page of the official connectors, now the Connectors space of
 * Plugins. The daemon's closed list of OAuth return paths names it for any
 * server, so it answers without the package of the official connectors.
 */
export default async function AppsPage(props: { searchParams: LegacySearchParams }) {
  return redirectToArea('mcp', props.searchParams);
}
