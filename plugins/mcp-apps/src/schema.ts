/**
 * The shape of an Apps catalogue entry (docs/MCP-APPS.md §3): one JSON file
 * per publisher in `catalog/`, reviewed by hand, never written by a tool.
 *
 * Strict on purpose: an unknown key is a typo in a reviewed file, and a typo
 * that silently drops a field (`privacy` spelt `privacey`) ships a card without
 * its policy link.
 */
import { APP_CATEGORIES } from './categories.js';
import { RASTER_MAX_BYTES, RASTER_TYPES, rasterProblem } from './raster.js';
import { timon } from './timon.js';

export { APP_CATEGORIES, type AppCategory } from './categories.js';

/** Built on the daemon's zod, which the package only has once applied. */
function build() {
  const { z } = timon.kit;
  const https = z.string().max(2_048).refine((value) => {
    try {
      return new URL(value).protocol === 'https:';
    } catch {
      return false;
    }
  }, 'must be an https URL');

  const hexColor = z.string().regex(/^#[0-9A-Fa-f]{6}$/);

  const text = (max: number) => z.string().trim().min(1).max(max);
  const localized = (max: number) => z.object({ en: text(max), fr: text(max) }).strict();
  const examples = z.array(text(160)).min(2).max(3);

  /**
   * How the agent's requests are authenticated. `oauth`: the MCP authorization
   * flow of `oauth.ts`, which needs dynamic client registration (RFC 7591).
   * `key`: a token the user pastes, kept in the vault and sent as `header`
   * (`prefix` + value). `none`: the endpoint answers anonymous calls.
   */
  const auth = z.discriminatedUnion('type', [
    z.object({ type: z.literal('oauth') }).strict(),
    z.object({
      type: z.literal('key'),
      header: z.string().regex(/^[A-Za-z][A-Za-z0-9-]{0,63}$/),
      prefix: z.string().max(16).regex(/^[A-Za-z0-9 _-]*$/).optional(),
      /** Where the publisher lets a user create the key. */
      help_url: https,
      label: localized(60),
    }).strict(),
    z.object({ type: z.literal('none') }).strict(),
  ]);

  const registryName = z.string().regex(/^[A-Za-z0-9.-]+\/[A-Za-z0-9._-]+$/);

  /**
   * Why the entry is the publisher's own (docs/MCP-APPS.md §2). `domain`: the
   * registry verified the namespace by domain and the endpoint is hosted on that
   * domain. `documented`: the namespace is verified (domain or GitHub
   * organisation) but the endpoint lives elsewhere; `evidence` is a page of the
   * publisher that names the endpoint. `publisher`: the server is not in the
   * registry, so there is no `name`; `evidence` is a page of the publisher's own
   * site that gives the endpoint's address. Whose site it is, is checked by
   * `scripts/mcp-apps-catalog.mjs` (`evidenceProblems`), run over every entry by
   * its test.
   */
  const registry = z.discriminatedUnion('proof', [
    z.object({ name: registryName, proof: z.literal('domain') }).strict(),
    z.object({ name: registryName, proof: z.literal('documented'), evidence: https }).strict(),
    z.object({ proof: z.literal('publisher'), evidence: https }).strict(),
  ]);

  return z.object({
    slug: z.string().regex(/^[a-z0-9][a-z0-9-]{0,39}$/),
    name: text(40),
    publisher: text(60),
    category: z.enum(APP_CATEGORIES),
    tagline: localized(90),
    description: localized(420),
    examples: z.object({ en: examples, fr: examples }).strict(),
    mcp: z.object({
      url: https,
      // `type: "http"` of the agents' MCP configurations is streamable HTTP:
      // an SSE-only endpoint would be written in a shape no CLI reads.
      transport: z.literal('streamable-http'),
    }).strict(),
    auth,
    links: z.object({ website: https, privacy: https, terms: https }).strict(),
    registry,
    /**
     * The brand tile: `color` is its background, `monogram` what a card paints
     * when there is no mark. The mark is one of two things. `logo` is SVG path
     * data, painted with `fill` or, without it, in the ink that reads on `color`.
     * Path data rather than SVG markup: a card draws `<path d>` itself, so a
     * reviewed file can never carry a script or an external reference. `image`,
     * for a publisher without a usable SVG, is their PNG or WebP icon carried in
     * the entry as base64 (`raster.ts`), so that no screen fetches it; it fills
     * the tile.
     */
    icon: z.object({
      monogram: z.string().regex(/^[A-Za-z0-9]{1,2}$/),
      color: hexColor,
      logo: z.object({
        viewBox: z.string().regex(/^-?\d+(\.\d+)? -?\d+(\.\d+)? \d+(\.\d+)? \d+(\.\d+)?$/),
        paths: z.array(z.object({
          d: z.string().min(1).max(12_000).regex(/^[MmZzLlHhVvCcSsQqTtAa0-9eE.,\s+-]+$/),
          fill: hexColor.optional(),
        }).strict()).min(1).max(8),
        /** Where the mark was taken from: Simple Icons (CC0 drawings) or the publisher's own site. */
        source: https,
      }).strict().optional(),
      image: z.object({
        type: z.enum(RASTER_TYPES),
        // The base64 alphabet alone: an address can never stand here.
        data: z.string().min(1).max(Math.ceil(RASTER_MAX_BYTES / 3) * 4).regex(/^[A-Za-z0-9+/]+={0,2}$/),
        /** The publisher's file the picture was made from, by resizing only. */
        source: https,
      }).strict()
        .refine((image) => rasterProblem(image.type, image.data) === null, 'not an acceptable image (raster.ts)')
        .optional(),
    }).strict().refine((icon) => !(icon.logo && icon.image), 'one mark: a logo or an image, not both'),
    /**
     * Colours of the banner at the head of the connector's page, when the logo's
     * own do not say the brand (a white tile, a second brand colour). The first
     * one is the ground.
     */
    palette: z.array(hexColor).min(2).max(4).optional(),
    reviewed: z.object({
      on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      /** What the live probe answered on that day (`node scripts/mcp-apps-catalog.mjs probe`). */
      probe: text(200),
    }).strict(),
  }).strict();
}

let schema: ReturnType<typeof build> | null = null;

export function appEntrySchema(): ReturnType<typeof build> {
  return (schema ??= build());
}

export type AppEntry = ReturnType<ReturnType<typeof build>['parse']>;
export type AppAuth = AppEntry['auth'];
