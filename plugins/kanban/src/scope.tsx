import { createElement, Fragment, type ReactNode } from 'react';
import { scopedToPackage } from '@timon/system';

/**
 * The styles of the package, laid from inside a piece that may paint nothing:
 * a wrapper around it would stay in the page, and the section that hides when
 * its rows are empty (a project's settings) would show an empty card.
 */
export const Scope = scopedToPackage<{ children?: ReactNode }>('kanban', ({ children }) => <Fragment>{children}</Fragment>);
