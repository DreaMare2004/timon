/** What this package paints outside its card (the bell's list), inside the reach of its styles. */
import { createElement, Fragment, type ReactNode } from 'react';
import { scopedToPackage } from '@timon/system';

export const PLUGIN = 'notifications';

export const Scope = scopedToPackage<{ children: ReactNode }>(PLUGIN, ({ children }) => <>{children}</>);
