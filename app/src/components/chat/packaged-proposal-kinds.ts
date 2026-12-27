'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import type { ProposalKindRenderer } from './layout-proposal-kinds';

type Load = () => Promise<ProposalKindRenderer>;

/**
 * The proposals a package shows in the chat, by kind, beside the app's own
 * (`PROPOSAL_KINDS`). Its renderer is fetched when a card of that kind paints.
 * Without the package, the card says it cannot show the proposal.
 */
let kinds: ReadonlyMap<string, Load> = new Map();
const listeners = new Set<() => void>();

function change(edit: (next: Map<string, Load>) => void): void {
  const next = new Map(kinds);
  edit(next);
  kinds = next;
  for (const listener of listeners) listener();
}

/** Answers for the proposals of `kind`; the returned function stops it. */
export function registerProposalKind(kind: string, load: Load): () => void {
  change((next) => { next.set(kind, load); });
  return () => { if (kinds.get(kind) === load) change((next) => { next.delete(kind); }); };
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** The renderer of a package for `kind`: undefined while it loads, and when no package answers for it. */
export function usePackagedProposalKind(kind: string): ProposalKindRenderer | undefined {
  const load = useSyncExternalStore(subscribe, () => kinds, () => kinds).get(kind);
  const [loaded, setLoaded] = useState<{ load: Load; renderer: ProposalKindRenderer } | null>(null);
  useEffect(() => {
    if (!load) return;
    let here = true;
    load().then((renderer) => { if (here) setLoaded({ load, renderer }); }, () => { /* the card keeps saying it cannot show it */ });
    return () => { here = false; };
  }, [load]);
  return load && loaded?.load === load ? loaded.renderer : undefined;
}
