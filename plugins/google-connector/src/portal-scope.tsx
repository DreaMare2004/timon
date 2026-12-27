import { Fragment, createElement, type ReactNode } from 'react';
import { scopedToPackage } from '@timon/system';

/** A dialog or a menu is painted at the end of the document, away from the page that opens it: the package's styles need their scope again inside. */
export const PortalScope = scopedToPackage('google-connector', ({ children }: { children: ReactNode }) => <>{children}</>);
