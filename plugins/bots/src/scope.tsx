/** What this package paints outside its page and its card (a menu, a dialog, a drawer), inside the reach of its styles. */
import { createElement, Fragment, type ReactNode } from 'react';
import { scopedToPackage } from '@timon/system';

export const PLUGIN = 'bots';

export const Scope = scopedToPackage<{ children: ReactNode }>(PLUGIN, ({ children }) => <>{children}</>);
