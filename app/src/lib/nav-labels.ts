'use client';

import { t } from './i18n';

/**
 * What the menu calls each page, by path: the island workspace names a page's
 * tab after it. A module of the app gives a key of the app's locale files, a
 * package its own text, read again at each call to follow the language.
 */
const labels = new Map<string, () => string>();

/** Names the page at `href`; the returned function forgets it. */
export function nameNavPage(href: string, label: () => string): () => void {
  labels.set(href, label);
  return () => { if (labels.get(href) === label) labels.delete(href); };
}

/** The same, with a key of the app's locale files. */
export const nameNavPageByKey = (href: string, labelKey: string): (() => void) => nameNavPage(href, () => t(labelKey));

/** What the menu calls the page at `pathname` (longest matching route), or `null`. */
export function navLabelOf(pathname: string): string | null {
  let best: string | null = null;
  for (const href of labels.keys()) {
    const match = href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
    if (match && (!best || href.length > best.length)) best = href;
  }
  return best ? labels.get(best)?.() ?? null : null;
}
