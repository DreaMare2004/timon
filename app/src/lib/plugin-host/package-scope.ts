'use client';

import { createContext, useContext } from 'react';

/** The attribute that says which package a node is painted by. */
export const PACKAGE_SCOPE = 'data-timon-plugin';

/**
 * The attribute the styles of a package are written for (`scripts/build-package.mjs`),
 * a name of its own per package: a browser rules out an ancestor by the names of
 * its attributes, never by their values. With one name for all, every element of
 * the page walked its ancestors once per rule of every package, and a letter
 * typed in the chat took a quarter of a second.
 */
export const packageStyleScope = (id: string): `data-timon-in-${string}` => `data-timon-in-${id}`;

/** What a node painted by a package carries. */
export function packageScopeProps(id: string): Record<`data-timon-${string}`, string> {
  return { [PACKAGE_SCOPE]: id, [packageStyleScope(id)]: '' };
}

/** The package whose surface is being painted: set by `scopedToPackage`. */
export const PackageScopeContext = createContext<string | null>(null);

/**
 * For what a component of `@timon/ui` paints in the body: a dialog, a menu, a
 * popover. It leaves the package's own node in the page, not in React: spread
 * on the panel, this keeps the package's styles on it.
 */
export function usePackageScope(): Record<`data-timon-${string}`, string> {
  const id = useContext(PackageScopeContext);
  return id ? packageScopeProps(id) : {};
}
