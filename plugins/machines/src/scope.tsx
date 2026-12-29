import { createElement, Fragment, type ReactNode } from 'react';
import { scopedToPackage } from '@timon/system';

export const PLUGIN = 'machines';

/** Around what is painted out of the switcher (its menu, the banner): the package's styles only reach inside its scope. */
export const PackageScope = scopedToPackage<{ children?: ReactNode }>(PLUGIN, ({ children }) => <>{children}</>);
