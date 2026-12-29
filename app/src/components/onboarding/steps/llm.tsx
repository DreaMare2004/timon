'use client';

import { Fragment, useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import { ArrowRight, Check, ChevronDown, ExternalLink, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BrandMark } from '@/components/brand-mark';
import { AgentMascotHost } from '@/components/mascot/agent-mascot';
import type { AgentLook } from '@/components/mascot/agent-look';
import { ProviderCliCards } from '@/components/provider-cli/provider-cli-cards';
import { InstallPageNotice } from '@/components/provider-cli/provider-cli-rows';
import type { ProviderCli } from '@/lib/provider-clis';
import type { ProviderCliRowPainter, ProviderCliRowsProgress } from '@/components/provider-cli/provider-cli-row-order';
import { t } from '@/lib/i18n';
import {
  aiChoices, EMPTY_INVENTORY, llmOutcome, modelName, OLLAMA_DOWNLOAD_URL, OLLAMA_NAME, skipOutcome,
  type AiPick, type Inventory, type PreviousAi,
} from '../llm-choice';
import { clisWithVersions, readInventory, readPreviousAi, rememberAi, saveChoice, startingMode, versionPending } from '../ai-setup';
import { useOnboarding, useOnboardingBack } from '../onboarding-context';
import { reopenedFromWelcome } from '../onboarding-flow';
import { TelemetryNotice } from '../telemetry-notice';

/** The row above the title: a small crowd of every skull, standing on one line. */
const TEAM: readonly { look: Partial<AgentLook>; size: number }[] = [
  { look: { shape: 'round', color: '#7ed957', eyes: 'happy' }, size: 54 },
  { look: { shape: 'squircle', color: '#ff5fbf', eyes: 'big' }, size: 38 },
  { look: { shape: 'hex', color: '#d4a373', eyes: 'pill', acc: 'loupe' }, size: 64 },
  { look: { shape: 'round', color: '#8a5a3b', eyes: 'wink', acc: 'coffee' }, size: 92 },
  { look: { shape: 'gem', color: '#a35bff', eyes: 'star' }, size: 70 },
  { look: { shape: 'squircle', color: '#3fa9ff', eyes: 'surprised' }, size: 36 },
  { look: { shape: 'cloud', color: '#ffc233', eyes: 'squint', acc: 'pen' }, size: 50 },
];

export function LlmStep(): ReactElement {
  const { next, setOutcome } = useOnboarding();
  const [list, setList] = useState<ProviderCli[] | null>();
  const [inventory, setInventory] = useState<Inventory>();
  const [expanded, setExpanded] = useState(false);
  const [previous, setPrevious] = useState<PreviousAi>();
  const [preferred, setPreferred] = useState<string | null>();
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const action = useRef<AbortController | null>(null);
  const moreRows = useRef<HTMLDivElement>(null);
  const onBackends = useCallback((answer: ProviderCli[] | null) => setList(answer), []);

  useEffect(() => {
    if (!list?.some(versionPending)) return;
    void clisWithVersions(list).then((checked) => {
      const refused = checked.filter((cli) => cli.unsupportedVersion && !list.find(({ name }) => name === cli.name)?.unsupportedVersion);
      if (refused.length) {
        setList((current) => current === list ? list.map((cli) => refused.find(({ name }) => name === cli.name) ?? cli) : current);
      }
    });
  }, [list]);

  useEffect(() => {
    let live = true;
    void readPreviousAi(reopenedFromWelcome(window.location.search)).then((value) => { if (live) setPrevious(value); });
    return () => { live = false; };
  }, []);
  useEffect(() => {
    if (!list) return;
    const controller = new AbortController();
    void readInventory(controller.signal).catch(() => EMPTY_INVENTORY).then((value) => {
      if (!controller.signal.aborted) setInventory(value);
    });
    return () => controller.abort();
  }, [list]);
  useEffect(() => () => action.current?.abort(), []);
  // The rows unfolded land below the fold on a small screen: bring them in, or the click seems to do nothing.
  useEffect(() => { if (expanded) moreRows.current?.scrollIntoView?.({ block: 'nearest' }); }, [expanded]);
  useOnboardingBack(() => saving);
  // Nothing is selected before the earlier choice is known: the selection would jump.
  const known = previous && inventory ? inventory : EMPTY_INVENTORY;
  const { local } = known;
  const { rows, picks, unproven, selected, ready, failed } = aiChoices(list ?? [], known, preferred, previous);
  const loaded = !!previous && (list === null || (!!list && !!inventory));

  async function choose(pick: AiPick, kind: 'connected' | 'unproven' | 'local') {
    if (action.current) return;
    const controller = new AbortController();
    action.current = controller;
    setSaveFailed(false);
    setSaving(true);
    try {
      await saveChoice(pick, startingMode(pick, inventory?.backends ?? []), controller.signal);
      if (!previous?.reopened) await rememberAi(selected!);
      if (controller.signal.aborted) return;
      setOutcome(llmOutcome(pick, kind));
      next();
    } catch {
      if (!controller.signal.aborted) setSaveFailed(true);
    } finally {
      action.current = null;
      setSaving(false);
    }
  }

  const select = (name: string, label: string, primary = false) => (
    <Button type="button" size="sm" variant={selected === name ? 'secondary' : primary ? 'default' : 'ghost'}
      aria-pressed={selected === name} aria-label={t('onboarding.llm.choose', { name: label })}
      disabled={saving} onClick={() => {
        // An unproven AI is let go by a second click: its row gets "Sign in" back.
        setPreferred(selected === name && unproven.has(name) ? null : name);
        setSaveFailed(false);
      }}>
      {selected === name && <Check className="size-4" aria-hidden />}
      {selected === name ? t('onboarding.llm.selected') : t('onboarding.llm.select')}
    </Button>
  );

  /** Said under the row of the AI the welcome came back from. */
  const justFailed = (row: string, label: string) => failed === row && (
    <p data-just-failed={row} className="pb-2 pl-[52px] pr-2 text-xs text-warning">{t('onboarding.llm.justFailed', { name: label })}</p>
  );

  const localSection = (openPage: (name: string) => void) => (
    <section aria-label={OLLAMA_NAME} data-ollama className="flex items-center gap-3 rounded-xl p-2 hover:bg-muted/50">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-background">
        <BrandMark brand="ollama" className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-medium">{OLLAMA_NAME}</span>
        <span className="block text-xs text-muted-foreground">
          {local.pick ? t('onboarding.llm.localReady', { model: local.pick.model ?? '' })
            : local.needsRunner ? t('onboarding.llm.runner', { name: local.needsRunner })
            : local.installed ? t('onboarding.llm.noModel') : t('onboarding.llm.local')}
        </span>
      </span>
      {local.pick && select(OLLAMA_NAME, OLLAMA_NAME)}
      {!local.installed && (
        <a href={OLLAMA_DOWNLOAD_URL} target="_blank" rel="noreferrer noopener" onClick={() => openPage(OLLAMA_NAME)}
          className="inline-flex h-8 items-center gap-1 rounded-md bg-secondary px-3 text-xs font-medium text-secondary-foreground hover:bg-secondary/80">
          {t('providerClis.install')}<ExternalLink className="size-3" aria-hidden />
        </a>
      )}
    </section>
  );
  const localRow = ({ openPage, opened, rechecked }: ProviderCliRowsProgress) => (
    <>
      {localSection(openPage)}
      {!local.installed && opened.has(OLLAMA_NAME) && <InstallPageNotice rechecked={rechecked.has(OLLAMA_NAME)} />}
      {justFailed(OLLAMA_NAME, OLLAMA_NAME)}
    </>
  );
  const model = modelName(ready, known.backends);

  /** One AI: its row, and under it what the person can still do with it. */
  const aiRow = (row: ProviderCliRowPainter, cli: ProviderCli, handedOver: ReadonlySet<string>, first: boolean) => {
    const canPick = picks.has(cli.name) || selected === cli.name;
    // Nothing to sign in to: once installed, choosing it is the only gesture left.
    const pickOnly = unproven.has(cli.name) && cli.signInNeeded === false;
    const waiting = handedOver.has(cli.name);
    return (
      <Fragment key={cli.name}>
        {row(cli, canPick || pickOnly ? select(cli.name, cli.label, pickOnly && first) : undefined, first)}
        {justFailed(cli.name, cli.label)}
        {selected === cli.name && unproven.has(cli.name) && model && (
          <p data-model className="pb-2 pl-[52px] pr-2 text-xs text-muted-foreground">{t('onboarding.llm.model', { model })}</p>
        )}
        {unproven.has(cli.name) && !pickOnly && selected !== cli.name && (
          <div className="pb-2 pl-[52px] pr-2">
            {/* Without this line the person comes back to a row that never changes. */}
            {waiting && <p className="pb-1 text-xs">{t('onboarding.llm.cannotCheck')}</p>}
            <button type="button" disabled={saving} data-unproven={cli.name}
              className={waiting
                ? 'inline-flex h-8 items-center rounded-md bg-secondary px-3 text-xs font-medium text-secondary-foreground hover:bg-secondary/80'
                : 'block text-left text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline'}
              onClick={() => { setPreferred(cli.name); setSaveFailed(false); }}>
              {t('onboarding.llm.unproven', { name: cli.label })}
            </button>
          </div>
        )}
      </Fragment>
    );
  };

  /** The featured AIs, then the ones this machine has or is getting; the rest waits behind "See more". */
  const arrange = (row: ProviderCliRowPainter, progress: ProviderCliRowsProgress) => {
    const featured = rows.filter((cli) => cli.featured);
    const others = rows.filter((cli) => !cli.featured);
    const inSight = (cli: ProviderCli) => !!cli.path || progress.active.has(cli.name) || failed === cli.name;
    const localInSight = local.installed || progress.opened.has(OLLAMA_NAME) || failed === OLLAMA_NAME;
    // An older daemon features none: nothing to fold the others behind.
    const showAll = expanded || featured.length === 0;
    const first = ready ? undefined : rows.find((cli) => cli.path && !picks.has(cli.name) && !cli.unsupportedVersion)?.name;
    const paint = (cli: ProviderCli) => aiRow(row, cli, progress.handedOver, cli.name === first);
    return (
      <>
        {featured.map(paint)}
        <div ref={moreRows} className="scroll-mb-12">
          {others.filter((cli) => showAll || inSight(cli)).map(paint)}
          {(showAll || localInSight) && localRow(progress)}
        </div>
        {featured.length > 0 && !(localInSight && others.every(inSight)) && (
          // Held at the bottom of the list: on a small screen it was cut, and nothing said there was more.
          // It covers the list's own padding (`p-1.5`), so no row shows through under it.
          <div className="sticky -bottom-1.5 -mx-1.5 -mb-1.5 bg-card p-1.5">
            <button type="button" className="flex w-full items-center justify-center gap-1 rounded-xl py-2.5 text-sm font-medium hover:bg-muted"
              aria-expanded={expanded} onClick={() => setExpanded(!expanded)} data-more>
              {expanded ? t('onboarding.llm.less') : t('onboarding.llm.more')}
              <ChevronDown className={expanded ? 'size-4 rotate-180' : 'size-4'} aria-hidden />
            </button>
          </div>
        )}
      </>
    );
  };

  return (
    <section className="flex max-h-full min-h-0 w-[min(520px,100%)] flex-col items-center gap-3 px-3 text-center" data-llm-step>
      <div className="flex shrink-0 items-end justify-center gap-2" aria-hidden>
        {TEAM.map((member, i) => (
          <div key={i} className="timon-onboarding-drop" style={{ animationDelay: `${0.06 * i}s` }}>
            <AgentMascotHost look={member.look} size={Math.round(member.size * 0.7)} live fit shadow={false} />
          </div>
        ))}
      </div>
      <div className="shrink-0">
        <h1 className="text-[clamp(28px,5vh,38px)] font-bold leading-tight tracking-tight">{t('onboarding.llm.title')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('onboarding.llm.subtitle')}</p>
      </div>
      <ProviderCliCards mode="onboarding" disabled={saving} onBackends={onBackends} renderRows={arrange} />
      {loaded && (
        <div className="flex shrink-0 flex-col items-center gap-2" aria-live="polite">
          {saveFailed && <p role="alert" className="text-sm text-destructive">{t('onboarding.llm.saveFailed')}</p>}
          {saving ? (
            <p role="status" className="flex items-center gap-2 text-sm"><Loader2 className="size-4 animate-spin" aria-hidden />{t('onboarding.llm.saving')}</p>
          ) : ready ? (
            <Button type="button" className="gap-2" data-continue
              onClick={() => void choose(ready, selected === OLLAMA_NAME ? 'local' : unproven.has(selected!) ? 'unproven' : 'connected')}>
              {t('onboarding.continue')}<ArrowRight className="size-4" aria-hidden />
            </Button>
          ) : (
            // No AI ready is never a dead end: the agent is made, and says what it waits for.
            <>
              <p className="text-sm text-muted-foreground">{t('onboarding.llm.offline')}</p>
              <Button type="button" variant="secondary" data-anyway onClick={() => { setOutcome(skipOutcome(list)); next(); }}>
                {t('onboarding.llm.skip')}
              </Button>
            </>
          )}
          <TelemetryNotice />
        </div>
      )}
    </section>
  );
}
