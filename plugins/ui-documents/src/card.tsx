import { FileCode2 } from 'lucide-react';
import { createElement } from 'react';
import { UiDocumentNote } from '@timon/system';
import { UiDocumentFrame, useUiDocument } from '@timon/ui';
import { t } from './strings.js';

/** The product's card: title, state, and the document itself. Its state
 *  comes from the mission's events, `ui_document_resolved` included: both are
 *  persisted, so a replay already ends on the last one. */
export function UiDocumentCard() {
  const value = useUiDocument();
  if (!value) return null;
  const shown = value.document;
  const titleId = `ui-doc-title-${shown.id}`;
  if (shown.status === 'dismissed') return <UiDocumentNote title={shown.title} note={t('card.dismissed')} />;

  return (
    <section
      role="group"
      aria-labelledby={titleId}
      data-ui-document={shown.status}
      className="flex w-full min-w-0 flex-col gap-2 rounded-xl bg-card px-3 py-2.5 shadow-elev-1 dark:bg-surface-2"
    >
      <header className="flex min-w-0 items-center gap-2 text-[11.5px] text-muted-foreground">
        <FileCode2 aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
        <span id={titleId} className="min-w-0 truncate font-medium text-foreground">{shown.title}</span>
        {shown.status === 'answered' && (
          <span className="shrink-0 rounded bg-[hsl(var(--success)/0.12)] px-1.5 py-0.5 text-[10px] text-[hsl(var(--success))]">
            {t('card.answered')}
          </span>
        )}
        {shown.status === 'pending' && (
          <span className="shrink-0 rounded bg-[hsl(var(--info)/0.12)] px-1.5 py-0.5 text-[10px] text-[hsl(var(--info))]">
            {t('card.pending')}
          </span>
        )}
      </header>
      <UiDocumentFrame />
    </section>
  );
}
