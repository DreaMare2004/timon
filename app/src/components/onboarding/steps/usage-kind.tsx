'use client';

/**
 * "Who do you use Timon for?", between the AI and the agent: one optional
 * question, written to the daemon on click. An agency applies to the partner
 * program from the panel its card opens (`AgencyApplicationSheet`), on its
 * own: an application the site cannot take yet waits in the daemon.
 *
 * Nothing here holds the person: "Continue" waits for no answer, no write and
 * no request, so a daemon or a partner site that does not reply costs the
 * answer at most, which Settings › Profile asks for too.
 */
import { useEffect, useState, type ReactElement } from 'react';
import { ArrowRight } from 'lucide-react';
import { AgencyApplicationSheet } from '@/components/agency-application/agency-application-sheet';
import { Button } from '@/components/ui/button';
import { refreshMe, useMe } from '@/hooks/use-me';
import { loadAgencyOffer, loadUsageKind, saveUsageKind, type AgencyOfferView, type UsageKind } from '@/lib/agency-offer';
import { t } from '@/lib/i18n';
import { useOnboarding } from '../onboarding-context';
import { UsageKindChoice } from '../usage-kind-choice';

export function UsageKindStep(): ReactElement {
  const { next, skip } = useOnboarding();
  const me = useMe();
  const [usage, setUsage] = useState<UsageKind | null>(null);
  const [offer, setOffer] = useState<AgencyOfferView | null>(null);
  const [applying, setApplying] = useState(false);
  const [failed, setFailed] = useState(false);

  // An answer given earlier (Back, a reload) shows as it stands, and so does an application.
  useEffect(() => {
    let live = true;
    // The page read the account before it was made: the form needs its address.
    void refreshMe().catch(() => undefined);
    loadUsageKind().then((kind) => { if (live && kind) setUsage((current) => current ?? kind); }).catch(() => undefined);
    loadAgencyOffer().then((view) => { if (live) setOffer((current) => current ?? view); }).catch(() => undefined);
    return () => { live = false; };
  }, []);

  const choose = async (kind: UsageKind): Promise<void> => {
    const before = usage;
    setUsage(kind);
    setFailed(false);
    try {
      await saveUsageKind(kind);
    } catch {
      // Only the refused answer is taken back, never one chosen since.
      setUsage((current) => (current === kind ? before : current));
      setFailed(true);
    }
  };

  return (
    <section data-onboarding-step="profile" className="flex w-full max-w-[560px] flex-col items-center text-center">
      <UsageKindChoice
        value={usage}
        onChoose={(kind) => { void choose(kind); }}
        offer={offer}
        onApply={() => setApplying(true)}
      />
      <AgencyApplicationSheet
        open={applying}
        onOpenChange={setApplying}
        accountEmail={me?.user?.email ?? ''}
        onSent={(view) => { setOffer(view); setApplying(false); }}
      />
      {failed && <p role="alert" className="mt-3 text-sm text-destructive">{t('onboarding.usage.failed')}</p>}
      <Button
        type="button"
        data-usage-continue
        variant={usage ? 'default' : 'secondary'}
        className="mt-6 min-w-[180px] gap-2"
        onClick={() => { if (usage) next(); else skip(); }}
      >
        {t('onboarding.continue')}<ArrowRight className="size-4" aria-hidden />
      </Button>
    </section>
  );
}
