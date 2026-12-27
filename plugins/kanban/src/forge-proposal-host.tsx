/**
 * Opens the "Publish on GitHub" dialog over any page when the address asks
 * for it (`?forge-proposal=<id>&forge-project=<slug>`): where the notification
 * card of a proposal leads, on this screen as in a push notification
 * (`lib/notification-href.ts`). Closing it takes the two parameters out of
 * the address and leaves the page as it was.
 *
 * The dialog is fetched on its first use, not with the entry every page loads.
 */

import { createElement, lazy, Suspense, type ReactElement } from 'react';
import { usePathname, useRouter, useSearchParams } from '@timon/system';
import { FORGE_PROJECT_PARAM, FORGE_PROPOSAL_PARAM, isProposalAddress } from './forge-proposal-link.js';
import { Scope } from './scope.js';

export { FORGE_PROJECT_PARAM, FORGE_PROPOSAL_PARAM } from './forge-proposal-link.js';

const PublishDialog = lazy(() => import('./publish-dialog.js').then((m) => ({ default: m.PublishDialog })));

export function ForgeProposalDialogHost(): ReactElement | null {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const id = params.get(FORGE_PROPOSAL_PARAM);
  const project = params.get(FORGE_PROJECT_PARAM);
  if (!id || !project || !isProposalAddress(project, id)) return null;
  const close = () => {
    const next = new URLSearchParams(params.toString());
    next.delete(FORGE_PROPOSAL_PARAM);
    next.delete(FORGE_PROJECT_PARAM);
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  };
  return <Scope><Suspense fallback={null}><PublishDialog key={`${project}:${id}`} project={project} proposalId={id} onClose={close} /></Suspense></Scope>;
}
