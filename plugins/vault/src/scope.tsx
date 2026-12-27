import { createElement, Fragment, type ReactNode } from 'react';
import { scopedToPackage } from '@timon/system';

export const PLUGIN = 'vault';

/** Around what is painted out of the page or the card (`createPortal`): the package's styles only reach inside its scope. */
export const PackageScope = scopedToPackage<{ children?: ReactNode }>(PLUGIN, ({ children }) => <>{children}</>);
