/**
 * Settings › Interface › Voice: which engine carries the calls, on which account,
 * what the person allowed it, and the engine's own settings, which its package
 * paints.
 */
import { createElement, useEffect, useId, useRef, useState, type ReactElement } from 'react';
import {
  callEngines, chooseAccount, chooseEngine, chosenAccount, chosenEngine, consentRequest, currentAccount, onAccountChange,
  subscribeCallConsent, subscribeCallEngines, type AccountChoice, type VoiceAccount,
} from '@timon/system';
import { Button, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SlotKeyed } from '@timon/ui';
import { firstReopening, planAccounts, whenText } from './accounts.js';
import { CHANGED } from './engine.js';
import { t } from './strings.js';

const AUTO = 'auto';
/** Before an account's id, which an engine could have named `auto`. */
const PICKED = 'account:';
const idOf = (ref: { pluginId: string; engineId: string }): string => `${ref.pluginId}/${ref.engineId}`;

function RowLabel({ label, status }: { label: string; status?: string }): ReactElement {
  return (
    <div className="min-w-0">
      <p className="text-[13px] font-medium leading-snug">{label}</p>
      {status && <p role="status" className="mt-0.5 break-words text-[12px] leading-snug text-muted-foreground">{status}</p>}
    </div>
  );
}

function accountInfo(accounts: readonly VoiceAccount[], choice: AccountChoice | null, chosen: VoiceAccount | undefined): { status?: string; hint: string } {
  if (!choice) {
    // The call also tries exhausted accounts last, in case the service has reopened them.
    if (!accounts.some(account => account.usable)) {
      const at = firstReopening(accounts);
      const status = at ? t('accountLimited', { when: whenText(at) }) : t('accountNone');
      return { status, hint: status };
    }
    const first = planAccounts(accounts, null).attempts[0]!;
    return { status: t('accountAutomatic', { account: first.label! }), hint: t('accountAutoHint') };
  }
  if (!chosen) return { status: t('accountMissing'), hint: t('accountGone', { account: choice.label }) };
  if (chosen.usable) return { hint: t('accountChosenHint') };
  if (!chosen.reopensAt) return { status: t('accountOffline'), hint: t('accountUnavailable') };
  const when = whenText(chosen.reopensAt);
  return { status: t('accountLimited', { when }), hint: t('accountUntil', { when }) };
}

/** Which of the person's accounts an engine runs on. Nothing for an engine that offers no choice. */
function AccountRow({ user, engine }: { user: string; engine: ReturnType<typeof callEngines>[number] }): ReactElement | null {
  const hintId = useId();
  const [accounts, setAccounts] = useState<readonly VoiceAccount[]>([]);
  const [, repaint] = useState(0);
  const latest = useRef(engine);
  latest.current = engine;
  const id = idOf(engine);
  useEffect(() => {
    let revision = 0;
    const read = () => {
      const current = ++revision;
      void latest.current.accounts({ forSettings: true }).then((listed) => {
        if (current === revision) setAccounts(listed ?? []);
      });
    };
    read();
    // Its package may have been turned on, or signed in, on this very page.
    window.addEventListener(CHANGED, read);
    return () => { revision++; window.removeEventListener(CHANGED, read); };
  }, [id]);
  if (accounts.length < 2) return null;

  const choice = chosenAccount(user, engine);
  const chosen = accounts.find((account) => account.id === choice?.id);
  const label = engine.accountProvider ? t('accountForCalls', { provider: engine.accountProvider }) : t('account');
  const { status, hint } = accountInfo(accounts, choice, chosen);
  const choose = (value: string) => {
    const picked = accounts.find((account) => PICKED + account.id === value);
    if (value !== AUTO && !picked) return;
    chooseAccount(user, engine, picked ? { id: picked.id, label: picked.label } : null);
    repaint((n) => n + 1);
  };
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <RowLabel label={label} status={status} />
      <span id={hintId} hidden>{hint}</span>
      <Select value={choice ? PICKED + choice.id : AUTO} onValueChange={choose}>
        <SelectTrigger className="h-7 w-40 max-w-full shrink-0 text-[12px]" aria-label={label} aria-describedby={hintId} title={hint}>
          <SelectValue>{chosen?.label ?? choice?.label ?? t('engineAuto')}</SelectValue>
        </SelectTrigger>
        <SelectContent className="max-w-[calc(100vw-2rem)]">
          <SelectItem value={AUTO}>{t('engineAuto')}</SelectItem>
          {accounts.map((account) => (
            <SelectItem key={account.id} value={PICKED + account.id} className="break-all">
              {account.label}{account.detail && account.detail !== account.label && <span className="opacity-75"> · {account.detail}</span>}
            </SelectItem>
          ))}
          {choice && !chosen && <SelectItem value={PICKED + choice.id} disabled>{choice.label}</SelectItem>}
        </SelectContent>
      </Select>
    </div>
  );
}

export function settingsOf(choiceChanged: () => void): () => ReactElement | null {
  return function CallSettings() {
    // Everything below is read as it is painted: an engine, a choice or an answer that changes paints it again.
    const [, repaint] = useState(0);
    useEffect(() => {
      const again = () => repaint((n) => n + 1);
      const offs = [subscribeCallEngines(again), subscribeCallConsent(again), onAccountChange(again)];
      return () => { for (const off of offs) off(); };
    }, []);
    const user = currentAccount();
    if (!user) return null;

    const engines = callEngines('voice');
    const choice = chosenEngine(user, 'voice');
    const gone = choice && !engines.some((engine) => idOf(engine) === idOf(choice)) ? choice : null;
    const choose = (id: string) => {
      const engine = engines.find((one) => idOf(one) === id);
      if (id !== AUTO && !engine) return;
      chooseEngine(user, 'voice', engine ? { pluginId: engine.pluginId, engineId: engine.engineId, label: engine.label } : null);
      repaint((n) => n + 1);
      choiceChanged();
    };

    return (
      <section className="max-w-2xl">
        <h3 className="text-[13px] font-semibold tracking-[-0.01em]">{t('settingsTitle')}</h3>
        <div className="mt-2 space-y-4 rounded-xl bg-panel p-4">
          {engines.length === 0 && !gone && <p role="status" className="text-[13px] leading-snug text-muted-foreground">{t('noEngine')}</p>}
          {(engines.length > 1 || gone) && (
            <div className="flex items-center justify-between gap-3">
              <RowLabel label={t('engine')} status={gone ? t('engineGone', { engine: gone.label }) : undefined} />
              <Select value={choice ? idOf(choice) : AUTO} onValueChange={choose}>
                <SelectTrigger className="h-7 w-40 max-w-[60%] shrink-0 text-[12px]" aria-label={t('engine')}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={AUTO}>{t('engineAuto')}</SelectItem>
                  {engines.map((engine) => <SelectItem key={idOf(engine)} value={idOf(engine)}>{engine.label}</SelectItem>)}
                  {gone && <SelectItem value={idOf(gone)} disabled>{gone.label}</SelectItem>}
                </SelectContent>
              </Select>
            </div>
          )}
          {engines.map((engine) => {
            const consent = consentRequest(user, 'voice', engine);
            return (
              <div key={idOf(engine)} className="space-y-4">
                {engines.length > 1 && <h4 className="text-[12px] font-medium text-muted-foreground">{engine.label}</h4>}
                <SlotKeyed name="voice.engine" entryKey={engine.engineId} />
                <AccountRow key={user} user={user} engine={engine} />
                {consent && consent.decision !== 'ask' && (
                  <div className="flex items-center justify-between gap-3">
                    <RowLabel
                      label={t('consent')}
                      status={t(consent.decision === 'refused' ? 'consentRefused' : 'consentGranted', { engine: engine.label })}
                    />
                    <Button type="button" variant="outline" size="sm" className="h-7 shrink-0 text-[12px]" onClick={() => { consent.decide(null); }}>
                      {t('consentAgain')}
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    );
  };
}
