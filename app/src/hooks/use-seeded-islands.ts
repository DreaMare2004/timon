'use client';

import { useEffect, useMemo, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useIslandContentTypes } from '@/components/islands/island-content';
import { useWorkspaceLayout } from '@/components/workspace-layout-provider';
import { useStoredLayout } from '@/hooks/use-stored-layout';
import { islandsScope, recallArrangement } from '@/lib/island-arrangements-io';
import type { IslandTree } from '@/lib/island-tree';

/**
 * Lays a page's islands out once per visit when the view's row is empty: the
 * first visit, or after the user brought the view down to its page alone.
 * That gesture holds until they leave, the next visit lays them out again.
 */
export function useSeededIslands(seed: { id: string; name: () => string; tree: () => IslandTree }): void {
  const pathname = usePathname();
  const { key, view } = useWorkspaceLayout();
  // The provider follows the route one render late: seeding before it names
  // this view would lay the islands on the page just left.
  const here = key && view === pathname ? key : null;
  const row = useStoredLayout(here ? islandsScope(here) : null);
  const registered = useIslandContentTypes();
  const types = useMemo(() => new Map([...registered].map(([typeId, type]) => [typeId, type.options])), [registered]);
  const seeded = useRef(new Set<string>());
  const latest = useRef(seed);
  latest.current = seed;
  useEffect(() => {
    if (!here || !row.ready || row.raw !== null) return;
    const scope = islandsScope(here);
    if (seeded.current.has(scope)) return;
    seeded.current.add(scope);
    const { id, name, tree } = latest.current;
    void recallArrangement(here, { id, name: name(), createdAt: 0, tree: tree(), menu: false }, types);
  }, [here, row.ready, row.raw, types]);
}
