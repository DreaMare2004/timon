'use client';

/**
 * How the AI step arranges the product's own rows: its order, the choice at a
 * row's end, a local program that has no sign-in CLI between two of them.
 *
 * Beside the public host value (`provider-cli-context.ts`), never in it: it
 * speaks of the product's rows, which a plugin that takes `providers.cli` does
 * not draw. It is not exported to plugins, so it may change freely.
 */
import { createContext, useContext, type ReactNode } from 'react';
import type { ProviderCli } from '@/lib/provider-clis';

/** Paints one row; `action` replaces its gesture, `primary` puts that gesture forward. */
export type ProviderCliRowPainter = (cli: ProviderCli, action?: ReactNode, primary?: boolean) => ReactNode;

/** What the person started from the rows, so that the step never folds away a row that has something to say. */
export type ProviderCliRowsProgress = {
  /** Rows being installed, or saying how an install or a sign-in went. */
  active: ReadonlySet<string>;
  /** Rows whose sign-in was handed to a terminal: Timon waits for the person. */
  handedOver: ReadonlySet<string>;
  /** Rows whose vendor page was opened to install by hand. */
  opened: ReadonlySet<string>;
  /** Rows looked at again since that gesture. */
  rechecked: ReadonlySet<string>;
  /** The vendor's page of `name` was opened: look again when the person comes back. */
  openPage: (name: string) => void;
};
export type ProviderCliRowOrder = (row: ProviderCliRowPainter, progress: ProviderCliRowsProgress) => ReactNode;

const RowOrderContext = createContext<ProviderCliRowOrder | null>(null);

export const ProviderCliRowOrderProvider = RowOrderContext.Provider;

/** `null`: the rows in the list's own order, each with its own gesture. */
export function useProviderCliRowOrder(): ProviderCliRowOrder | null {
  return useContext(RowOrderContext);
}
