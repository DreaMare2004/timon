'use client';

import type { ReactElement } from 'react';
import { Mic } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog';
import { useActiveMachineName } from '@/components/dictation/engine-consent-card';
import { t } from '@/lib/i18n';
import type { CallConsentItem } from '@/lib/voice/consent';
import type { CallConsentAsk } from '@/lib/voice/lease';

function where(item: CallConsentItem, machine: string): string[] {
  const lines = item.egress === 'none' ? [] : [item.egress === 'daemon'
    ? t('call.consent.daemon', { machine })
    : t('call.consent.hosts', { hosts: item.egress.join(', ') })];
  if (item.webrtc) lines.push(t('call.consent.webrtc', { service: item.webrtc }));
  return lines.length > 0 ? lines : [t('call.consent.window')];
}

/**
 * What a first call with an engine asks, before any microphone: what each
 * engine is given and where it goes, read from the signed manifest. One card
 * for a call made of several engines. Closed without an answer, nothing is
 * kept and nothing opens.
 */
export function VoiceConsentCard({ ask }: { ask: CallConsentAsk }): ReactElement {
  const machine = useActiveMachineName();
  const names = [...new Set(ask.items.map((item) => item.engine))].join(' + ');
  return (
    <Dialog open onOpenChange={(open) => { if (!open) ask.answer(null); }}>
      <DialogContent className="max-w-md gap-4 rounded-xl">
        <div className="flex items-start gap-3 pr-6">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><Mic className="size-4" aria-hidden /></span>
          <DialogTitle className="self-center text-base leading-snug">{t('call.consent.title', { engine: names })}</DialogTitle>
        </div>
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {ask.items.map((item) => (
            <li key={`${item.plugin} ${item.engine} ${item.data}`} className="rounded-lg bg-muted/50 px-3 py-2.5 text-[13px] leading-snug">
              <p className="m-0 font-medium">{t(`call.consent.${item.data}`)}</p>
              {where(item, machine).map((line) => <p key={line} className="m-0 break-words">{line}</p>)}
              <p className="m-0 mt-1 text-[12px] text-muted-foreground">
                {ask.items.length > 1 ? `${item.engine} · ` : ''}{t('call.consent.from', { plugin: item.plugin })}
              </p>
            </li>
          ))}
        </ul>
        <DialogDescription className="text-[12px] leading-snug">
          {ask.items.some((item) => item.webrtc) ? `${t('call.consent.declared')} ` : ''}{t('call.consent.scope', { machine })}
        </DialogDescription>
        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={() => ask.answer('refused')}>{t('call.consent.deny')}</Button>
          <Button onClick={() => ask.answer('granted')}>{t('call.consent.allow')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
