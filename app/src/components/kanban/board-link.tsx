'use client';

import type { ComponentProps, ReactElement, ReactNode } from 'react';
import Link from 'next/link';
import { isModuleOn, useCapabilities } from '@/lib/capabilities';

/** Whether the Kanban runs: a package a person may switch off or remove, its pages with it. */
export function useBoardOn(): boolean {
  return isModuleOn(useCapabilities(), '@timon/kanban');
}

/** A link to a page of the Kanban, from a screen that stays without it: `otherwise` is painted then, nothing by default. */
export function BoardLink({ otherwise = null, ...link }: ComponentProps<typeof Link> & { otherwise?: ReactNode }): ReactElement {
  return useBoardOn() ? <Link {...link} /> : <>{otherwise}</>;
}
