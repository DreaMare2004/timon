/** What this package paints outside its view (the content of a menu), inside the reach of its styles. */
import { createElement, Fragment, type ReactNode } from 'react';
import { scopedToPackage } from '@timon/system';

export const PLUGIN = 'agents-projects';

export const Scope = scopedToPackage<{ children: ReactNode }>(PLUGIN, ({ children }) => <>{children}</>);
