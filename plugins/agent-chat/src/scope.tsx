/** What this package paints outside its cards (a popover, a dialog), inside the reach of its styles. */
import { createElement, Fragment, type ReactNode } from 'react';
import { scopedToPackage } from '@timon/system';

export const PLUGIN = 'agent-chat';

export const Scope = scopedToPackage<{ children: ReactNode }>(PLUGIN, ({ children }) => <>{children}</>);
