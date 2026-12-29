/**
 * Browser half of the documents: the product's card for one, as the default
 * occupant of `chat.document`. Registered with the package and not with the
 * cards, so a plugin's replacement keeps the slot however many conversations
 * come and go.
 */
import { installPackageStyles, registerDefaultOccupant, scopedToPackage, type ClientContext } from '@timon/system';
import css from 'timon:styles';
import { UiDocumentCard } from './card.js';

const PLUGIN = 'ui-documents';

export function apply(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles(PLUGIN, css));
  registerDefaultOccupant(ctx, 'chat.document', scopedToPackage(PLUGIN, UiDocumentCard));
}
