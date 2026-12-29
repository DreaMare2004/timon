/**
 * How each entry of the connectors' catalogue looks, painted by the functions
 * of the interface itself: its tile on a card and in a list, its banner on the
 * connector's page, and what in them does not read. Used by
 * `catalog-visuals.test.ts` over every entry and by the contact sheet
 * (`connector-contact-sheet.tsx`).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { AppIcon } from '@/components/app-card/app-card';
import { coverPaintOf, ProductPluginCover } from '@/components/plugins-area/cover';
import { PluginCoverProvider } from '@/components/plugins-area/cover-context';
import { connectorCover, connectorTile } from '@/components/plugins-area/connectors/parts';
import { appCardApp, type AppView } from '@/components/plugins-area/connectors/catalogue';
import { connectorEntries, type ConnectorEntry } from '@/components/plugins-area/connectors/source';
import { ItemTile } from '@/components/plugins-area/items/pieces';
import { TIMON_THEME_TOKENS_CSS } from '@/plugins-client/theme-timon-floor';

export const CATALOG_DIR = fileURLToPath(new URL('../../plugins/mcp-apps/src/catalog/', import.meta.url));

/** The catalogue as the daemon would list it on a machine where nothing is connected. */
export function catalogViews(dir: string = CATALOG_DIR): AppView[] {
  return readdirSync(dir).filter((file) => file.endsWith('.json')).sort().map((file) => {
    const entry = JSON.parse(readFileSync(join(dir, file), 'utf8')) as Omit<AppView, 'state'>;
    return { ...entry, state: { connected: false, blocked: false, mcp_id: `app-${entry.slug}`, oauth_status: null } };
  });
}

/**
 * What a mark has to reach on its tile (WCAG contrast). The ink the interface
 * picks for a path without `fill` is a choice between black and white, so it is
 * held to the threshold of a graphic; a brand's own fills are only held to
 * being seen, and one of them to being read.
 */
const DEFAULT_INK_MIN = 3;
const FILL_MIN = 1.4;
const BEST_FILL_MIN = 2;
/** The banner's ink on its ground. */
const BANNER_INK_MIN = 3;
/** Under this between its own colours, a banner is one flat slab. */
const FLAT_MIN = 1.2;
/** Under this from the page, for the ground and both halos alike, a banner is not seen. */
const PAGE_MIN = 1.25;

type Rgb = [number, number, number];

function rgb(hex: string): Rgb {
  return [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as Rgb;
}

function luminance(color: Rgb): number {
  const [r, g, b] = color.map((c) => {
    const share = c / 255;
    return share <= 0.03928 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

export function contrast(a: Rgb, b: Rgb): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light! + 0.05) / (dark! + 0.05);
}

/** A `--token: H S% L%` of the Timon theme, as RGB. */
function themeColor(block: string, token: string): Rgb {
  const found = new RegExp(`--${token}:\\s*([\\d.]+)\\s+([\\d.]+)%\\s+([\\d.]+)%`).exec(block);
  if (!found) throw new Error(`the theme no longer declares --${token} as "H S% L%"`);
  const [hue, saturation, lightness] = [Number(found[1]), Number(found[2]) / 100, Number(found[3]) / 100];
  const channel = (n: number): number => {
    const k = (n + hue / 30) % 12;
    return Math.round(255 * (lightness - saturation * Math.min(lightness, 1 - lightness) * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return [channel(0), channel(8), channel(4)];
}

/** The ground a connector's page is painted on, in the product's two themes. */
export function pageGrounds(): Record<'light' | 'dark', Rgb> {
  const [dark, light] = TIMON_THEME_TOKENS_CSS.split(':root.light');
  return { dark: themeColor(dark!, 'surface-0'), light: themeColor(light!, 'surface-0') };
}

export type ConnectorVisual = {
  slug: string;
  name: string;
  /** The tile of a card, of a list's row, and the banner of the page, as static markup. */
  card: string;
  tile: string;
  cover: string;
  problems: string[];
};

function tileProblems(where: string, markup: string): string[] {
  const background = /background-color:(#[0-9a-fA-F]{6})/.exec(markup)?.[1];
  const ink = /[;"]color:(#[0-9a-fA-F]{6})/.exec(markup)?.[1];
  if (!background || !ink) return [`${where}: no colours to read in the tile`];
  const fills = [...markup.matchAll(/<path [^>]*fill="(#[0-9a-fA-F]{6})"/g)].map((match) => match[1]!);
  if (fills.length === 0) return [`${where}: no logo`];
  const problems: string[] = [];
  let best = 0;
  for (const fill of new Set(fills)) {
    const ratio = contrast(rgb(fill), rgb(background));
    best = Math.max(best, ratio);
    // A fill equal to the interface's ink is the default ink, declared or not.
    const min = fill.toUpperCase() === ink.toUpperCase() ? DEFAULT_INK_MIN : FILL_MIN;
    if (ratio < min) problems.push(`${where}: ${fill} on ${background} has a contrast of ${ratio.toFixed(2)}, under ${min}`);
  }
  if (problems.length === 0 && best < BEST_FILL_MIN) {
    problems.push(`${where}: no fill of the logo reaches a contrast of ${BEST_FILL_MIN} on ${background} (best ${best.toFixed(2)})`);
  }
  return problems;
}

/**
 * A publisher's own icon is theirs to make readable: what is held is that the
 * tile paints it, and from the answer itself, never from an address.
 */
function pictureProblems(where: string, markup: string): string[] {
  return /<img src="data:image\/(png|webp);base64,/.test(markup) ? [] : [`${where}: the image is not painted`];
}

/** The banner's colours, read back from the CSS the interface paints it with. */
export function bannerProblems(background: string, ink: string): string[] {
  const stops = /linear-gradient\(\d+deg, (#[0-9a-f]{6}), (#[0-9a-f]{6}) 55%, (#[0-9a-f]{6})\)/i.exec(background);
  const halos = [...background.matchAll(/radial-gradient\([^,]+, (#[0-9a-f]{6}), transparent/gi)].map((match) => rgb(match[1]!));
  if (!stops || halos.length !== 2) return ['banner: not painted from colours (no logo and no palette)'];
  const ground = rgb(stops[2]!);
  const all = [rgb(stops[1]!), ground, rgb(stops[3]!), ...halos];
  const problems: string[] = [];
  const readable = contrast(rgb(ink), ground);
  if (readable < BANNER_INK_MIN) problems.push(`banner: its ink has a contrast of ${readable.toFixed(2)} on its ground, under ${BANNER_INK_MIN}`);
  if (Math.max(...all.flatMap((a) => all.map((b) => contrast(a, b)))) < FLAT_MIN) problems.push('banner: flat, its colours cannot be told apart');
  for (const [theme, page] of Object.entries(pageGrounds())) {
    if (Math.max(...[ground, ...halos].map((color) => contrast(color, page))) < PAGE_MIN) {
      problems.push(`banner: near-identical to the page in the ${theme} theme`);
    }
  }
  return problems;
}

function visualOf(view: AppView, entry: ConnectorEntry): ConnectorVisual {
  const card = renderToStaticMarkup(<AppIcon icon={appCardApp(view, 'en').icon} />);
  const tile = renderToStaticMarkup(<ItemTile value={connectorTile(entry, 'md')} />);
  const source = connectorCover(entry);
  const paint = coverPaintOf(source, []);
  const cover = renderToStaticMarkup(
    <PluginCoverProvider value={{ kind: source.kind, id: source.id, name: source.name, imageUrl: null, mark: source.mark, ...paint }}>
      <ProductPluginCover />
    </PluginCoverProvider>,
  );
  const problems = view.icon.logo
    ? [...new Set([...tileProblems('card tile', card), ...tileProblems('list tile', tile)])]
    : view.icon.image
      ? [...pictureProblems('card tile', card), ...pictureProblems('list tile', tile)]
      : ['tile: no logo'];
  return { slug: view.slug, name: view.name, card, tile, cover, problems: [...problems, ...bannerProblems(paint.background, paint.ink)] };
}

export function connectorVisuals(views: readonly AppView[]): ConnectorVisual[] {
  const entries = new Map(connectorEntries(views, [], 'en').map((entry) => [entry.view!.slug, entry]));
  return views.map((view) => visualOf(view, entries.get(view.slug)!));
}
