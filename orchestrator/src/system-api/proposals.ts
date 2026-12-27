/**
 * System area `proposals`: the cards an agent raises and a person decides, in
 * the conversation and in the settings. The kind that applies one is the
 * package's: its cards can no longer be applied once it unloads.
 */
import { splitCardMessage } from '../chat-post.js';
import { dbApi } from '../db.js';
import {
  createLayoutProposal, decideLayoutProposal, layoutProposalView, registerProposalKind, unregisterProposalKind, type ProposalKind,
} from '../plugins-bundled/settings/layout-proposals.js';
import type { SystemScope } from './index.js';

export type { LayoutProposalRow, LayoutProposalStatus } from '../db.js';

export function open({ ctx }: SystemScope) {
  return {
    create: createLayoutProposal,
    decide: decideLayoutProposal,
    view: layoutProposalView,
    get: (id: string) => dbApi.getLayoutProposal(id),
    listByKind: (...args: Parameters<typeof dbApi.listLayoutProposalsByKind>) => dbApi.listLayoutProposalsByKind(...args),
    registerKind(kind: string, handler: ProposalKind): void {
      ctx.effect(() => {
        registerProposalKind(kind, handler);
        return () => unregisterProposalKind(kind);
      });
    },
    /** The `message` an agent posts above its card, apart from the rest of the body. */
    splitCardMessage,
  };
}
