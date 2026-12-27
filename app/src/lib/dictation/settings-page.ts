'use client';

import { createContext, useContext } from 'react';

type DictationSettingsPage = { isOpen: boolean; open(): void; back(): void };

const PageContext = createContext<DictationSettingsPage | null>(null);
export const DictationSettingsPageProvider = PageContext.Provider;

/** Only panels whose engine declares a page can navigate to it. */
export function useDictationSettingsPage(): DictationSettingsPage | null {
  return useContext(PageContext);
}
