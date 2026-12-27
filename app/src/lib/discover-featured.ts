/**
 * The plugins Discover puts forward while the catalog designates none. Edit this
 * list to change them; the first one takes the large card. A plugin named here
 * that is neither installed nor in the catalog reads "Coming soon": nothing of
 * it is claimed.
 */
export type ShippedFeature = {
  /** The plugin's id, as installed and as the catalog lists it. */
  id: string;
  /** A product name: the same in every language. */
  name: string;
  /** The sentence under the name, a key of the locales. */
  textKey: string;
  /**
   * Its mark and name in one picture, painted for the title. Files of
   * `app/public`, like `image`: dark ink, then white ink.
   */
  logo: { light: string; dark: string };
  /** A capture with invented data; `dark` when it has one per mode. */
  image: { light: string; dark?: string };
};

export const SHIPPED_FEATURES: readonly ShippedFeature[] = [
  {
    id: 'timon-mail',
    name: 'Timon Mail',
    textKey: 'pluginsDiscover.featuredText.mail',
    logo: { light: '/discover/timon-mail-logo-light.svg', dark: '/discover/timon-mail-logo-dark.svg' },
    image: { light: '/discover/timon-mail-light.webp', dark: '/discover/timon-mail-dark.webp' },
  },
  {
    id: 'growth-studio',
    name: 'Growth Studio',
    textKey: 'pluginsDiscover.featuredText.growth',
    logo: { light: '/discover/growth-studio-logo-light.svg', dark: '/discover/growth-studio-logo-dark.svg' },
    image: { light: '/discover/growth-studio.webp' },
  },
];

/** The logo of a plugin of ours put forward. A lookup, not a field of the card: other plugins have none to give. */
export function shippedLogo(id: string): ShippedFeature['logo'] | null {
  return SHIPPED_FEATURES.find((feature) => feature.id === id)?.logo ?? null;
}
