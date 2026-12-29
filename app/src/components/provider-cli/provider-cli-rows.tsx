'use client';

/**
 * The provider cards in the onboarding (`mode: 'onboarding'`): each AI CLI is
 * the providers list's own row (`ProviderRow`, slot `providers.row`) — logo,
 * name, one status line — with ONE gesture at its end. A CLI not on the
 * machine gets "Install and sign in": the vendor's installer runs, and its
 * sign-in starts by itself once the daemon finds the new program. Nothing
 * else: no path, no authorization, no token, no version. Every gesture answers
 * under its row: the install that runs, the one that failed and what to run by
 * hand, the command waiting for a terminal, and that Timon looked again.
 *
 * A provider whose host sign-in Timon can keep (Claude) signs in in the app
 * instead: "Sign in" opens the page-and-code dialog, no terminal. The rest of
 * its configuration (long-lived token, reconnecting) lives on its own page.
 */
import { useCallback, useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { ExternalLink, KeyRound, Loader2, LogIn, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CommandToRun } from '@/components/command-to-run';
import { ProviderRow } from '@/components/provider-list/provider-row';
import { onboardingProvider, otherCopyNotice, providerCliState, type InstallJob, type ProviderCli } from '@/lib/provider-clis';
import type { HostFlowKind } from '@/lib/host-sign-in';
import { HostSignInDialog } from './host-sign-in-dialog';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useProviderCliCards, type ProviderCliSignInOutcome } from './provider-cli-context';
import { useProviderCliRowOrder, type ProviderCliRowsProgress } from './provider-cli-row-order';

/** Rows drawn while the daemon looks: the list's length is not known yet. */
const SEARCH_ROWS = 3;

/** How a sign-in was handed over, and how many times: a second click must show, even with the same answer. */
type Handover = { outcome: ProviderCliSignInOutcome; count: number };
const NONE: ReadonlySet<string> = new Set();

export function ProviderCliRows(): ReactElement | null {
  const host = useProviderCliCards();
  const order = useProviderCliRowOrder();
  const [handovers, setHandovers] = useState<Readonly<Record<string, Handover>>>({});
  // The sign-ins on their way to a terminal, and the installs the daemon has not answered for yet.
  const [sending, setSending] = useState(NONE);
  const [starting, setStarting] = useState(NONE);
  // The CLIs whose vendor page was opened to install by hand.
  const [opened, setOpened] = useState(NONE);
  // The CLIs looked at again since the person was sent to a terminal or a page.
  const [rechecked, setRechecked] = useState(NONE);
  // The CLIs whose install was started with "Install and sign in": their sign-in follows the install.
  const [chained, setChained] = useState(NONE);
  // The CLIs whose installer succeeded while the list read after it still shows no program.
  const [unfound, setUnfound] = useState(NONE);
  // The CLIs installed here that have no sign-in to go on with.
  const [installed, setInstalled] = useState(NONE);
  // One sign-in dialog at a time: two installs that end together wait for each other.
  const [dialogs, setDialogs] = useState<readonly { name: string; kind: HostFlowKind }[]>([]);
  // The list last seen while each chained install ran: a different one was read after it ended.
  const listWhileRunning = useRef(new Map<string, ProviderCli[]>());
  const refresh = host?.refresh;
  const hostSignIn = host?.signIn;
  const hostInstall = host?.install;

  // A sign-in or an install by hand happens in another window: coming back to this one is the moment to look again.
  const away = useRef<ReadonlySet<string>>(NONE);
  away.current = new Set([...Object.keys(handovers), ...opened]);
  const awaiting = away.current.size > 0;
  const recheck = useCallback(async (): Promise<void> => {
    if (!refresh) return;
    const names = away.current;
    await refresh();
    setRechecked((prev) => new Set([...prev, ...names]));
  }, [refresh]);
  const latestRecheck = useRef(recheck);
  latestRecheck.current = recheck;

  useEffect(() => {
    if (!awaiting) return;
    const again = (): void => {
      if (document.visibilityState === 'hidden') return;
      void latestRecheck.current();
    };
    window.addEventListener('focus', again);
    document.addEventListener('visibilitychange', again);
    return () => {
      window.removeEventListener('focus', again);
      document.removeEventListener('visibilitychange', again);
    };
  }, [awaiting]);

  const signIn = useCallback((cli: ProviderCli): void => {
    // Signed in in the app when Timon can keep the sign-in, after an install too: a terminal is the last resort.
    // A macOS service outside the session reads no sign-in: the long-lived token alone runs it.
    const kind: HostFlowKind | null = cli.host?.tokenOnly === true ? 'token' : cli.host?.browser === true ? 'login' : null;
    if (kind) { setDialogs((prev) => (prev.some(({ name }) => name === cli.name) ? prev : [...prev, { name: cli.name, kind }])); return; }
    if (!hostSignIn) return;
    const { name } = cli;
    setSending((prev) => new Set(prev).add(name));
    setRechecked((prev) => without(prev, [name]));
    void hostSignIn(name).catch((): ProviderCliSignInOutcome => 'failed').then((outcome) => {
      setSending((prev) => without(prev, [name]));
      setHandovers((prev) => ({ ...prev, [name]: { outcome, count: (prev[name]?.count ?? 0) + 1 } }));
    });
  }, [hostSignIn]);

  const installThenSignIn = useCallback(async (name: string): Promise<void> => {
    if (!hostInstall) return;
    setUnfound((prev) => without(prev, [name]));
    setStarting((prev) => new Set(prev).add(name));
    await hostInstall(name);
    // Marked once the new job is in the host: an earlier failed job must not end the chain at once.
    setChained((prev) => new Set(prev).add(name));
    setStarting((prev) => without(prev, [name]));
  }, [hostInstall]);

  const openPage = useCallback((name: string): void => {
    setRechecked((prev) => without(prev, [name]));
    setOpened((prev) => new Set(prev).add(name));
  }, []);

  const backends = host?.backends ?? null;
  const jobs = host?.jobs;
  useEffect(() => {
    if (!backends || !jobs || chained.size === 0) return;
    const done: string[] = [];
    const lost: string[] = [];
    const ready: string[] = [];
    for (const name of chained) {
      const job = jobs[name];
      if (job?.state === 'running') { listWhileRunning.current.set(name, backends); continue; }
      if (job?.state === 'failed') { done.push(name); continue; }
      const cli = backends.find((entry) => entry.name === name);
      if (cli?.path) {
        done.push(name);
        if (cli.signInNeeded === false) ready.push(name);
        else if (providerCliState(cli) !== 'ready') signIn(cli);
        continue;
      }
      // The host reads the list again once the installer ended: until then, the old list proves nothing.
      if (listWhileRunning.current.get(name) === backends) continue;
      // Read after the end and still no program (a PATH not refreshed): the row gets its button back.
      done.push(name);
      lost.push(name);
    }
    if (done.length > 0) {
      for (const name of done) listWhileRunning.current.delete(name);
      setChained((prev) => without(prev, done));
    }
    if (lost.length > 0) setUnfound((prev) => new Set([...prev, ...lost]));
    if (ready.length > 0) setInstalled((prev) => new Set([...prev, ...ready]));
  }, [backends, jobs, chained, signIn]);

  if (!host) return null;
  if (host.unavailable) return (
    <Button type="button" variant="ghost" onClick={() => void host.refresh()} disabled={host.busy}>
      {t('providerClis.unavailable')} {t('providerClis.retry')}
    </Button>
  );
  const row = (cli: ProviderCli, action?: ReactNode, primary = false) => (
    <OnboardingProviderRow
      key={cli.name} cli={cli} actionOverride={action} primary={primary}
      job={host.jobs[cli.name] ?? null}
      installing={starting.has(cli.name) || chained.has(cli.name)}
      unfound={unfound.has(cli.name)}
      installed={installed.has(cli.name)}
      sending={sending.has(cli.name)}
      handover={handovers[cli.name] ?? null}
      opened={opened.has(cli.name)}
      rechecked={rechecked.has(cli.name)}
      dialog={dialogs[0]?.name === cli.name ? dialogs[0].kind : null}
      onDialogClose={() => setDialogs((prev) => prev.filter(({ name }) => name !== cli.name))}
      onInstall={() => void installThenSignIn(cli.name)}
      onSignIn={() => signIn(cli)}
      onOpenPage={() => openPage(cli.name)}
    />
  );
  const progress: ProviderCliRowsProgress = {
    active: new Set([
      ...Object.values(host.jobs).filter((job) => job.state !== 'succeeded').map((job) => job.name),
      ...starting, ...chained, ...unfound, ...opened,
    ]),
    handedOver: new Set(Object.keys(handovers)),
    opened, rechecked, openPage,
  };
  return (
    <div className="flex w-full min-h-0 flex-col items-center gap-2">
      <div className="w-full min-h-0 overflow-y-auto rounded-2xl bg-card p-1.5 text-left shadow-elev-2" data-provider-rows>
        {host.backends
          ? order ? order(row, progress) : host.backends.map((cli) => row(cli))
          : Array.from({ length: SEARCH_ROWS }, (_, i) => <SearchRow key={i} />)}
      </div>
      {host.backends && (
        <Button type="button" size="sm" variant="ghost" className="h-7 gap-1.5 text-xs text-muted-foreground" disabled={host.busy || host.disabled} onClick={() => void recheck()}>
          <RefreshCw className={cn('size-3.5', host.busy && 'animate-spin')} aria-hidden />
          {t('chatPage.refresh')}
        </Button>
      )}
    </div>
  );
}

function without(set: ReadonlySet<string>, names: readonly string[]): ReadonlySet<string> {
  if (!names.some((name) => set.has(name))) return set;
  const next = new Set(set);
  for (const name of names) next.delete(name);
  return next;
}

function SearchRow(): ReactElement {
  return (
    <div className="flex items-center gap-3 rounded-xl p-2.5" aria-hidden>
      <span className="size-8 shrink-0 animate-pulse rounded-lg bg-muted" />
      <span className="h-2.5 w-28 animate-pulse rounded-full bg-muted" />
      <span className="ml-auto inline-flex h-7 items-center gap-1.5 rounded-full bg-muted px-3 text-xs font-medium text-muted-foreground">
        <Loader2 className="size-3.5 animate-spin" />{t('providerClis.rows.searching')}
      </span>
    </div>
  );
}

/**
 * What a row says under itself. It brings itself into view: the list scrolls on
 * a small screen, and an answer below the fold is no answer.
 */
function RowNotice({ children, alert = false, className }: { children: ReactNode; alert?: boolean; className?: string }): ReactElement {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.scrollIntoView?.({ block: 'nearest' }); }, []);
  return (
    <div ref={box} role={alert ? 'alert' : 'status'} className={cn('scroll-mb-14 space-y-1 pb-2 pl-[52px] pr-2 text-xs animate-in fade-in-0 duration-300', className)}>
      {children}
    </div>
  );
}

/** The vendor's page was opened to install by hand: what Timon waits for, and that it did look again. */
export function InstallPageNotice({ rechecked }: { rechecked: boolean }): ReactElement {
  return (
    <RowNotice key={String(rechecked)}>
      <p>{t(rechecked ? 'providerClis.rows.notYet' : 'providerClis.rows.pageOpened')}</p>
    </RowNotice>
  );
}

function OnboardingProviderRow({
  cli, job, installing, unfound, installed, sending, handover, opened, rechecked, dialog,
  onDialogClose, onInstall, onSignIn, onOpenPage, actionOverride, primary,
}: {
  actionOverride?: ReactNode;
  primary: boolean;
  cli: ProviderCli;
  job: InstallJob | null;
  /** Asked for here: the daemon has not answered yet, or its sign-in starts once the install ends. */
  installing: boolean;
  /** Its installer succeeded, yet the daemon still finds no program. */
  unfound: boolean;
  /** Installed here, with nothing to sign in to. */
  installed: boolean;
  /** Its sign-in command is on its way to a terminal. */
  sending: boolean;
  handover: Handover | null;
  opened: boolean;
  rechecked: boolean;
  dialog: HostFlowKind | null;
  onDialogClose: () => void;
  onInstall: () => void;
  onSignIn: () => void;
  onOpenPage: () => void;
}): ReactElement {
  const host = useProviderCliCards();
  const state = providerCliState(cli);
  const otherCopy = otherCopyNotice(cli.label, cli);
  const running = job?.state === 'running' || (installing && state === 'missing');
  // A job stays readable after it: one that failed says nothing any more once the program is there.
  const failed = !running && state === 'missing' && job?.state === 'failed' ? job : null;
  const canInstall = cli.installable && !cli.unsupportedVersion && state === 'missing';
  const blocked = !host || host.disabled || running;
  const manual = failed?.result?.command ?? cli.installCommand;
  const signingIn = (state === 'signIn' || state === 'bundled') && cli.signInNeeded !== false;
  const tokenOnly = signingIn && cli.host?.tokenOnly === true;

  let action: ReactElement | null = null;
  if (running) {
    action = (
      <span className="inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-full bg-muted px-3 text-xs font-medium text-muted-foreground">
        <Loader2 className="size-3.5 animate-spin" aria-hidden />{t('providerClis.installing')}
      </span>
    );
  } else if (signingIn) {
    const Icon = sending ? Loader2 : tokenOnly ? KeyRound : LogIn;
    action = (
      <Button type="button" size="sm" variant={primary ? 'default' : 'secondary'} className="gap-1.5" disabled={blocked || sending}
        onClick={onSignIn} data-host-sign-in-offer={tokenOnly ? 'token' : cli.host?.browser === true ? 'login' : undefined}>
        <Icon className={cn('size-3.5', sending && 'animate-spin')} aria-hidden />
        {tokenOnly ? t('hostSignIn.token.createAction') : t('providerClis.signIn')}
      </Button>
    );
  } else if (canInstall) {
    action = (
      <Button type="button" size="sm" variant="secondary" disabled={blocked} onClick={onInstall}>
        {cli.signInNeeded === false ? t('providerClis.install') : t('providerClis.rows.installAndSignIn')}
      </Button>
    );
  } else if (state === 'missing' && cli.installDocs) {
    action = (
      <a href={cli.installDocs} target="_blank" rel="noreferrer noopener" onClick={onOpenPage} className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-md bg-secondary px-3 text-xs font-medium text-secondary-foreground hover:bg-secondary/80">
        {t('providerClis.install')}<ExternalLink className="size-3" aria-hidden />
      </a>
    );
  }

  return (
    <section aria-label={cli.label} data-state={running ? 'installing' : state} className="rounded-xl transition-colors hover:bg-muted/50">
      <ProviderRow provider={onboardingProvider(cli)} program={cli.program} mode="onboarding" action={actionOverride ?? action} />
      {cli.unsupportedVersion && (
        <p className="pb-2 pl-[52px] pr-2 text-xs text-warning">{t('providerClis.unsupportedVersion', { name: cli.label, version: cli.version ?? '' })}</p>
      )}
      {otherCopy && <p className="pb-2 pl-[52px] pr-2 text-xs text-warning [overflow-wrap:anywhere]" data-other-copy>{otherCopy}</p>}
      {tokenOnly && (
        <p role="status" className="pb-2 pl-[52px] pr-2 text-xs text-muted-foreground">{t('hostSignIn.tokenOnlyHint')}</p>
      )}
      {running && <RowNotice className="text-muted-foreground"><p>{t('providerClis.rows.installWait')}</p></RowNotice>}
      {unfound && state === 'missing' && !running && (
        <RowNotice alert className="text-warning"><p>{t('providerClis.rows.installedNotFound')}</p></RowNotice>
      )}
      {failed && (
        <RowNotice key={failed.finishedAt} className="[overflow-wrap:anywhere]">
          <p role="alert" className="whitespace-pre-wrap break-words text-destructive">{failed.result?.reason ?? t('providerClis.failed')}</p>
          {manual && <CommandToRun command={manual} label={t('providerClis.manual')} />}
        </RowNotice>
      )}
      {installed && state !== 'missing' && !cli.unsupportedVersion && (
        <RowNotice><p>{t('providerClis.rows.installedReady', { name: cli.label })}</p></RowNotice>
      )}
      {opened && state === 'missing' && !running && <InstallPageNotice rechecked={rechecked} />}
      {handover && signingIn && (
        <RowNotice key={handover.count}>
          <p>
            {t(`providerClis.rows.signInOutcome.${handover.outcome}`)}
            {cli.signInThen && handover.outcome !== 'failed' ? ` ${t('providerClis.signInThen', { command: cli.signInThen })}` : null}
          </p>
          {/* Shown whenever the person has to run it: a copy nobody sees looks like a button that does nothing. */}
          {handover.outcome !== 'terminal' && (
            <CommandToRun command={cli.signInCommand} label={handover.outcome === 'failed' && cli.signInThen ? t('providerClis.signInThen', { command: cli.signInThen }) : t('providerClis.rows.signInCommand')} />
          )}
          {/* Only a provider that can tell gets a verdict; for the others, nobody knows. */}
          {host?.busy ? (
            <p className="flex items-center gap-1.5 text-muted-foreground"><Loader2 className="size-3 animate-spin" aria-hidden />{t('providerClis.rows.checking')}</p>
          ) : rechecked && cli.signedIn === false ? <p className="text-warning">{t('providerClis.rows.notYet')}</p> : null}
        </RowNotice>
      )}
      {cli.host ? (
        <HostSignInDialog backend={cli.host.backend} name={cli.label} kind={dialog ?? 'login'} open={dialog !== null}
          onOpenChange={(open) => { if (!open) onDialogClose(); }} onDone={() => void host?.refresh()} />
      ) : null}
    </section>
  );
}
