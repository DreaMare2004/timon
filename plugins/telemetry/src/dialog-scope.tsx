import { Fragment, createElement, type ReactNode } from 'react';
import { scopedToPackage } from '@timon/system';

/** A dialog is painted at the end of the page, away from the row that opens it: the package's styles need their scope again inside. */
export const DialogScope = scopedToPackage('telemetry', ({ children }: { children: ReactNode }) => <>{children}</>);
