'use client';

import { useState, type ReactElement } from 'react';
import { Check, Copy } from 'lucide-react';
import { copyToClipboard } from '@/lib/clipboard';
import { t } from '@/lib/i18n';

/**
 * A command the user runs THEMSELVES, shown so it can be pasted.
 *
 * Extracted from `setup/page.tsx` when the `WebUI` settings tab needed the
 * same block: the two screens carry the same `tailscale` commands, and a
 * second copy of the widget is a second place for the copy button to drift.
 */
export function CommandToRun({ command, label }: { command: string; label?: string }): ReactElement {
  const [copied, setCopied] = useState(false);
  const name = copied ? t('setupPage.copied') : t('setupPage.copy');
  return (
    <div className="mt-2 space-y-1">
      <p className="text-xs text-muted-foreground">{label ?? t('setupPage.runYourself')}</p>
      <div className="flex items-center gap-1 rounded-md bg-muted pr-1">
        <code /* code-font: shell command */ className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap p-2 font-mono text-xs">{command}</code>
        <button
          className="shrink-0 rounded p-1.5 text-muted-foreground hover:bg-background hover:text-foreground"
          // The command stays selectable: a copy the browser refuses is not announced as done.
          onClick={() => void copyToClipboard(command).then(setCopied)}
          title={name}
          aria-label={name}
          type="button"
        >
          {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
        </button>
      </div>
    </div>
  );
}
