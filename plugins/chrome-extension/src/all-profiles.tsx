/** Approving a profile that asks to be paired (shown on the connect screen and on the home card). */
import { createElement, useEffect, useState, type ReactElement } from 'react';
import { Button } from '@timon/ui';
import { toast } from '@timon/system';
import { decidePairRequest, listPairRequests, type PairRequest } from './pairing.js';
import { t } from './strings.js';

const POLL_MS = 5_000;

export function PairRequests(): ReactElement | null {
  const [requests, setRequests] = useState<PairRequest[]>([]);
  useEffect(() => {
    const load = () => { void listPairRequests().then((list) => { if (list) setRequests(list); }); };
    load();
    const timer = setInterval(load, POLL_MS);
    return () => clearInterval(timer);
  }, []);
  const decide = async (id: string, decision: 'allow' | 'deny') => {
    if (!(await decidePairRequest(id, decision))) toast.error(t('all.requestGone'));
    const list = await listPairRequests();
    if (list) setRequests(list);
  };
  if (requests.length === 0) return null;
  return (
    <section className="space-y-2" aria-label={t('all.requestsTitle')}>
      <h3 className="text-[13px] font-medium">{t('all.requestsTitle')}</h3>
      <ul className="space-y-2">
        {requests.map((r) => (
          <li key={r.id} className="flex flex-col gap-2 rounded-md bg-muted/30 px-3 py-2 sm:flex-row sm:items-center sm:justify-between" data-testid="pair-request">
            <p className="text-[13px]">{t('all.requestText', { label: r.label })}</p>
            <span className="flex gap-2">
              <Button type="button" size="sm" className="h-7 text-[12px]" onClick={() => void decide(r.id, 'allow')}>{t('all.allow')}</Button>
              <Button type="button" size="sm" variant="outline" className="h-7 text-[12px]" onClick={() => void decide(r.id, 'deny')}>{t('all.deny')}</Button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
