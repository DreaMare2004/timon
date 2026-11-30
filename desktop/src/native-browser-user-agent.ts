/** What the embedded browser presents to sites, derived from the Chromium Electron ships. */

type Brand = { brand: string; version: string };

export interface BrowserUserAgentMetadata {
  brands: Brand[];
  fullVersionList: Brand[];
  fullVersion: string;
  platform: string;
  platformVersion: string;
  architecture: string;
  model: string;
  mobile: boolean;
}

// The Chromium of the Electron in package.json (45: Chromium 156), for a user agent that names none.
const FALLBACK_CHROME = '156.0.0.0';

/** Drops the `Electron/x` and `<AppName>/x` tokens: identity providers refuse or loop on an embedded shell. */
export function desktopUserAgent(raw: string): string {
  return raw
    .replace(/\sElectron\/\S+/g, '')
    .replace(/(\(KHTML, like Gecko\))\s+\S+\/\S+(?=\s+Chrome\/)/, '$1');
}

export function chromeVersion(userAgent: string): string {
  return userAgent.match(/Chrome\/([\d.]+)/)?.[1] ?? FALLBACK_CHROME;
}

export function mobileUserAgent(chrome: string): string {
  return `Mozilla/5.0 (Linux; Android 14; Timon) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chrome} Mobile Safari/537.36`;
}

// Chromium's updated GREASE algorithm (components/embedder_support/user_agent_utils.cc), seeded by
// the major version: a fixed brand would set the embedded browser apart from the Chrome it announces.
const GREASE_CHARS = [' ', '(', ':', '-', '.', '/', ')', ';', '=', '?', '_'];
const GREASE_VERSIONS = ['8', '99', '24'];
const BRAND_ORDERS: ReadonlyArray<readonly [number, number, number]> = [
  [0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0],
];

/** The grease entry Chrome `major` announces, e.g. `Not:A-Brand` v8 for 156. */
export function greasedBrand(major: number): Brand {
  return {
    brand: `Not${GREASE_CHARS[major % GREASE_CHARS.length]}A${GREASE_CHARS[(major + 1) % GREASE_CHARS.length]}Brand`,
    version: GREASE_VERSIONS[major % GREASE_VERSIONS.length]!,
  };
}

/**
 * The brand list in Chromium's order for that major: grease, Chromium and the product brand
 * permuted by the version, or grease and Chromium alone for an unbranded build (Electron).
 * `full` gives every version as `x.0.0.0` for the grease and `version` for the others.
 */
export function brandList(version: string, product: string | null, full: boolean): Brand[] {
  const major = Number.parseInt(version, 10) || Number.parseInt(FALLBACK_CHROME, 10);
  const own = full ? version : String(major);
  const grease = greasedBrand(major);
  const brands: Brand[] = [
    { brand: grease.brand, version: full ? `${grease.version}.0.0.0` : grease.version },
    { brand: 'Chromium', version: own },
  ];
  if (product === null) return major % 2 === 0 ? brands : [brands[1]!, brands[0]!];
  brands.push({ brand: product, version: own });
  const order = BRAND_ORDERS[major % BRAND_ORDERS.length]!;
  const shuffled: Brand[] = [];
  order.forEach((slot, index) => { shuffled[slot] = brands[index]!; });
  return shuffled;
}

/**
 * Client hints (`Sec-CH-UA`, `navigator.userAgentData`) are sent separately from the UA string and
 * would otherwise still name Electron, so a login page that checks them keeps rejecting the browser.
 */
export function userAgentMetadata(
  chrome: string, mobile: boolean, platform: NodeJS.Platform, systemVersion: string,
): BrowserUserAgentMetadata {
  const desktopPlatform = platform === 'darwin' ? 'macOS' : platform === 'win32' ? 'Windows' : 'Linux';
  return {
    brands: brandList(chrome, 'Google Chrome', false),
    fullVersionList: brandList(chrome, 'Google Chrome', true),
    fullVersion: chrome,
    platform: mobile ? 'Android' : desktopPlatform,
    platformVersion: mobile ? '14.0.0' : systemVersion,
    architecture: mobile ? '' : 'x86',
    model: '', mobile,
  };
}

/** `Sec-CH-UA` header value for a brand list, e.g. `"Chromium";v="156", "Google Chrome";v="156"`. */
export function clientHintBrands(list: Brand[]): string {
  return list.map((entry) => `"${entry.brand}";v="${entry.version}"`).join(', ');
}

/**
 * Who the browser says it is on a page. `chrome` is the identity above, everywhere but one host:
 * on Google's sign-in host, a Chrome version Electron's engine cannot back up gets the sign-in
 * refused, so the page sees the UA without its Chrome version and Electron's own brands
 * (Chromium, no "Google Chrome"). The rule Ferdium ships for its Google sign-in.
 */
export type BrowserIdentity = 'chrome' | 'googleSignin';

const GOOGLE_SIGNIN_HOST = 'accounts.google.com';

export function isGoogleSigninUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && parsed.hostname === GOOGLE_SIGNIN_HOST;
  } catch { return false; }
}

export function identityForUrl(url: string): BrowserIdentity {
  return isGoogleSigninUrl(url) ? 'googleSignin' : 'chrome';
}

/** `Chrome/156.0.8078.100` becomes `Chrome`; every other token stays. */
export function versionlessUserAgent(userAgent: string): string {
  return userAgent.replace(/Chrome\/[\d.]+/, 'Chrome');
}

/** The `User-Agent` header a request leaves with: never Electron's tokens, and without its Chrome version for Google's sign-in. */
export function signinUserAgent(header: string, signin: boolean): string {
  const clean = desktopUserAgent(header);
  return signin ? versionlessUserAgent(clean) : clean;
}

/** The brand list Electron announces itself: Chromium and the grease entry, never "Google Chrome". */
export function withoutChromeBrand(metadata: BrowserUserAgentMetadata): BrowserUserAgentMetadata {
  return {
    ...metadata,
    brands: brandList(metadata.fullVersion, null, false),
    fullVersionList: brandList(metadata.fullVersion, null, true),
  };
}

/** What a tab applies for an identity: the UA string and the client hints it announces. */
export function identityOverride(identity: BrowserIdentity, userAgent: string, metadata: BrowserUserAgentMetadata): {
  userAgent: string; userAgentMetadata: BrowserUserAgentMetadata;
} {
  return identity === 'googleSignin'
    ? { userAgent: versionlessUserAgent(userAgent), userAgentMetadata: withoutChromeBrand(metadata) }
    : { userAgent, userAgentMetadata: metadata };
}

/**
 * Whether a request leaves with the sign-in identity: every request of a document already on
 * Google's sign-in host (or a popup opened onto it), and a top-level navigation heading there,
 * which leaves before `did-navigate` can switch the tab. A site's own frame embedding Google
 * (a "Sign in with Google" button) keeps its page's identity, like its `navigator`.
 */
export function isSigninRequest(request: { url: string; resourceType?: string; onSigninPage: boolean }): boolean {
  return request.onSigninPage || (request.resourceType === 'mainFrame' && isGoogleSigninUrl(request.url));
}

/** The identity headers a request leaves with: one coherent UA and brand list, never Electron's tokens. */
export function identityHeaders(
  headers: Record<string, string>, signin: boolean, metadata: BrowserUserAgentMetadata,
): Record<string, string> {
  const hints = signin ? withoutChromeBrand(metadata) : metadata;
  const rewritten = { ...headers };
  for (const name of Object.keys(rewritten)) {
    const lower = name.toLowerCase();
    if (lower === 'user-agent') rewritten[name] = signinUserAgent(rewritten[name]!, signin);
    else if (lower === 'sec-ch-ua') rewritten[name] = clientHintBrands(hints.brands);
    else if (lower === 'sec-ch-ua-full-version-list') rewritten[name] = clientHintBrands(hints.fullVersionList);
  }
  return rewritten;
}
