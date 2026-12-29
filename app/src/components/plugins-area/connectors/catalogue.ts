/**
 * An official connector as the Connectors space reads it: the entry the
 * catalogue package (`plugins/mcp-apps`) serves, and what a card says of it.
 * The space owns this and not the package: the lists, the search and a
 * connector's page read it too, and stand without the package.
 */
import type { AppCardApp, AppCardCategory, AppCardLogo, AppCardStatus } from '@/components/app-card/app-card-context';

type Localized = { en: string; fr: string };

/** An entry as `GET /api/mcp-apps` sends it (`AppView` of the daemon). */
export type AppView = {
  slug: string;
  name: string;
  publisher: string;
  category: AppCardCategory;
  tagline: Localized;
  description: Localized;
  examples: { en: string[]; fr: string[] };
  mcp: { url: string };
  auth: { type: 'oauth' } | { type: 'none' } | { type: 'key'; help_url: string; label: Localized };
  links: { website: string; privacy: string; terms: string };
  icon: {
    monogram: string;
    color: string;
    logo?: AppCardLogo & { source: string };
    /** The publisher's icon, when the entry has no path data: base64 of its file. */
    image?: { type: 'png' | 'webp'; data: string; source: string };
  };
  /** The colours of the page's banner, where the mark's own do not say the brand. */
  palette?: string[];
  state: {
    connected: boolean;
    blocked: boolean;
    mcp_id: string;
    oauth_status: 'none' | 'pending' | 'authorized' | 'expired' | null;
    last_status?: string | null;
  };
};

/** Fired by the screens that add, change or remove a server: the counts follow. */
export const CONNECTORS_CHANGED = 'timon-connectors-changed';

/** The grid of the space's cards. */
export const CARD_GRID = 'grid grid-cols-[repeat(auto-fill,minmax(min(258px,100%),1fr))] gap-3';

/** The catalogue's texts exist in English and French: any other language reads English. */
function catalogueLanguage(locale: string): 'en' | 'fr' {
  return locale === 'fr' || locale.startsWith('fr-') ? 'fr' : 'en';
}

/** The card's view of an entry, in the viewer's language. */
export function appCardApp(view: AppView, viewerLocale: string): AppCardApp {
  const locale = catalogueLanguage(viewerLocale);
  return {
    slug: view.slug,
    name: view.name,
    publisher: view.publisher,
    category: view.category,
    tagline: view.tagline[locale],
    description: view.description[locale],
    examples: view.examples[locale],
    url: view.mcp.url,
    auth: view.auth.type === 'key'
      ? { type: 'key', label: view.auth.label[locale], helpUrl: view.auth.help_url }
      : { type: view.auth.type },
    links: view.links,
    icon: cardIcon(view.icon),
    mcpId: view.state.mcp_id,
  };
}

/** An image stays inside the answer that brought it: a `data:` address, nothing to fetch. */
function cardIcon({ monogram, color, logo, image }: AppView['icon']): AppCardApp['icon'] {
  if (logo) return { monogram, color, logo: { viewBox: logo.viewBox, paths: logo.paths } };
  if (image) return { monogram, color, image: `data:image/${image.type};base64,${image.data}` };
  return { monogram, color };
}

/** What a card shows, from the daemon's state and the gesture under way. */
export function appStatus(view: AppView, busy: boolean): AppCardStatus {
  if (busy) return 'connecting';
  if (view.state.blocked) return 'blocked';
  if (!view.state.connected) return 'available';
  // A grant the publisher now refuses is a sign-in to do again, too.
  if (view.auth.type === 'oauth' && (view.state.oauth_status !== 'authorized' || view.state.last_status === 'needs-auth')) return 'consent';
  return 'connected';
}
