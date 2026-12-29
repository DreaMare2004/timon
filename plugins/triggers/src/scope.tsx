import { createElement, Fragment, type ComponentType, type ReactNode } from 'react';
import { scopedToPackage } from '@timon/system';

type Scope = ComponentType<{ children?: ReactNode }>;

const Children: Scope = ({ children }) => <>{children}</>;

/** What a dialog paints is mounted outside the page: it takes the scope of the package's styles again. */
export let PackageScope: Scope = scopedToPackage('triggers', Children);

/** The `routines` package bundles this page too, with styles written for its own scope. Said before anything is painted. */
export function paintedBy(plugin: string): void {
  PackageScope = scopedToPackage(plugin, Children);
}
