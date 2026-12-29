/**
 * The categories a catalogue entry may be filed under. A file of its own, with
 * no import: the app's test compares its own list to this one without compiling
 * the daemon.
 *
 * `business` is finance, payments and back office; `research` is search,
 * scraping, SEO data and knowledge.
 */
export const APP_CATEGORIES = ['code', 'data', 'design', 'productivity', 'business', 'marketing', 'research', 'automation'] as const;
export type AppCategory = typeof APP_CATEGORIES[number];
