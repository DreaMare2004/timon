import { createElement, Fragment, type ReactNode } from 'react';
import { scopedToPackage } from '@timon/system';

export const PLUGIN = 'workflows';

/** What a dialog paints is mounted outside the page: it takes the scope of the package's styles again. */
export const PackageScope = scopedToPackage<{ children?: ReactNode }>(PLUGIN, ({ children }) => <>{children}</>);
