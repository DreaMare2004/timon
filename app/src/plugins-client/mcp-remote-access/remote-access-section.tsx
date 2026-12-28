'use client';

/**
 * "Timon in your other tools", at the top of the Discover page: the ONE address an
 * outside AI app (Claude, ChatGPT, Cursor, another agent) is given to drive
 * Timon with its tools. Nothing else to copy: the app finds Timon's sign-in on
 * its own (OAuth, `orchestrator/src/remote-mcp/oauth-routes.ts`) and the person
 * approves it there. Below the address, the apps already approved, each with
 * its revoke button.
 *
 * Two separate acts, both the administrator's: turning the access on (off by
 * default, it answers on the addresses Timon already has), then opening that
 * same address to the internet for Claude and ChatGPT, whose connectors call
 * from their own servers (`orchestrator/src/remote-mcp/funnel.ts`). The second
 * one says what becomes public and is asked before it is done.
 *
 * One card holds it all (`.timon-glow-card` + `.timon-glow-border`,
 * `styles/globals.css`), short in both states so the catalogue under it stays
 * in view. Off, it is its head, one line and the button. Turned on, the same
 * card opens under that head: the address and its one main action on a row, a
 * line about it, the approved apps as chips. Everything else (the steps, the
 * guide, turning off) waits in the "…" menu at the top right.
 */
import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import { ArrowUpRight, Check, Copy, Globe, Loader2, MoreHorizontal, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MakeReachable } from '@/components/settings/devices-settings';
import { setSettingValue } from '@/components/plugins-area/connectors/api';
import { confirmAction } from '@/components/confirm-dialog/confirm-dialog-context';
import { BRAND } from '@/lib/brand';
import { fetchCapabilities, useCapabilities } from '@/lib/capabilities';
import { copyToClipboard } from '@/lib/clipboard';
import { t } from '@/lib/i18n';
import { formatRelativeTime } from '@/lib/intl';
import { useMe } from '@/hooks/use-me';
import {
  fetchConnectedApps, fetchRemoteAccess, revokeConnectedApp, setPublicAccess,
  type ConnectedApp, type PublishFailure, type RemoteAccessAddress,
} from '@/lib/mcp-remote-access';

export const REMOTE_ACCESS_DOCS_URL = `https://docs.${BRAND.domain}/usage/connect-ai-tools`;

// Long enough to be seen, short enough that a second copy finds the picto back.
const COPIED_FOR_MS = 1500;

function useCopy(text: string): [boolean, () => Promise<void>] {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const copy = useCallback(async () => {
    if (!(await copyToClipboard(text))) {
      toast.error(t('remoteAccess.copyFailed'));
      return;
    }
    toast.success(t('remoteAccess.copied'));
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), COPIED_FOR_MS);
  }, [text]);
  return [copied, copy];
}

function AddressField({ url }: { url: string }): ReactElement {
  const [copied, copy] = useCopy(url);
  const Picto = copied ? Check : Copy;
  return (
    // The focus ring sits on the whole field, picto and copy button included, never on the text alone.
    <div className="relative flex h-10 min-w-0 shrink-0 items-center rounded-lg bg-background/70 has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring sm:flex-1">
      <input
        readOnly
        value={url}
        aria-label={t('remoteAccess.addressLabel')}
        onFocus={(event) => event.currentTarget.select()}
        onClick={(event) => { event.currentTarget.select(); void copy(); }}
        // code-font: an address to copy
        className="h-full min-w-0 flex-1 truncate bg-transparent pl-3 pr-11 font-mono text-[13.5px] outline-none [@media_(pointer:coarse)]:text-[16px]"
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={copied ? t('remoteAccess.copied') : t('remoteAccess.copy')}
        title={copied ? t('remoteAccess.copied') : t('remoteAccess.copy')}
        onClick={() => void copy()}
        className="absolute right-1 top-1/2 size-8 -translate-y-1/2 rounded-md text-muted-foreground hover:bg-foreground/10 hover:text-foreground"
      >
        <Picto aria-hidden className={copied ? 'text-primary' : undefined} />
      </Button>
    </div>
  );
}

type Reach = 'off' | 'internet' | 'tailnet' | 'public' | 'local';

function reachOf(address: RemoteAccessAddress): Reach {
  if (!address.url) return 'local';
  return address.source ?? 'public';
}

function ReachBadge({ reach }: { reach: Reach }): ReactElement {
  const quiet = reach === 'local' || reach === 'off';
  const dot = reach === 'off' ? 'bg-muted-foreground' : quiet ? 'bg-warning' : 'bg-success';
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-background/55 px-2.5 py-0.5 text-[12px] font-medium text-foreground/85">
      <span className="relative flex size-2">
        {quiet ? null : <span className={`absolute inline-flex size-full animate-ping rounded-full opacity-60 motion-reduce:hidden ${dot}`} />}
        <span className={`relative inline-flex size-2 rounded-full ${dot}`} />
      </span>
      {t(`remoteAccess.badge.${reach}`)}
    </span>
  );
}

const PUBLISH_FAILURES = new Set([
  'not_installed', 'not_connected', 'tailscale_too_old', 'interface_not_published', 'port_not_ours', 'not_answering',
  'not_filtered', 'funnel_disabled', 'permission', 'unreadable', 'superadmin_required',
]);

function CommandLine({ command }: { command: string }): ReactElement {
  const [copied, copy] = useCopy(command);
  const Picto = copied ? Check : Copy;
  return (
    <div className="relative mt-2 flex h-9 min-w-0 items-center rounded-lg bg-background/70 has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring">
      <input
        readOnly
        value={command}
        aria-label={t('remoteAccess.internet.commandLabel')}
        onFocus={(event) => event.currentTarget.select()}
        // code-font: a command to paste in a terminal
        className="h-full min-w-0 flex-1 truncate bg-transparent pl-3 pr-10 font-mono text-[12.5px] outline-none [@media_(pointer:coarse)]:text-[16px]"
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={t('remoteAccess.copy')}
        title={t('remoteAccess.copy')}
        onClick={() => void copy()}
        className="absolute right-1 top-1/2 size-7 -translate-y-1/2 rounded-md text-muted-foreground hover:bg-foreground/10 hover:text-foreground"
      >
        <Picto aria-hidden className="size-3.5" />
      </Button>
    </div>
  );
}

function PublishError({ failure }: { failure: PublishFailure }): ReactElement {
  const reason = PUBLISH_FAILURES.has(failure.reason) ? failure.reason : 'failed';
  return (
    <div role="alert" className="mt-3 rounded-xl bg-background/55 p-3 text-[12.5px] leading-relaxed">
      <p className="m-0 text-foreground/90">{t(`remoteAccess.internet.errors.${reason}`)}</p>
      {failure.enableUrl ? (
        <a
          href={failure.enableUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1.5 inline-flex items-center gap-0.5 font-medium text-primary underline-offset-4 hover:underline"
        >
          {t('remoteAccess.internet.enableFunnel')}
          <ArrowUpRight aria-hidden className="size-3.5" />
        </a>
      ) : null}
      {failure.command ? <CommandLine command={failure.command} /> : null}
    </div>
  );
}

/** A menu entry a finger can hit. */
const TOUCH = '[@media_(pointer:coarse)]:min-h-10';

type MenuProps = {
  /** The steps fold under the card; absent while there is no address to use. */
  steps?: { open: boolean; onToggle: (open: boolean) => void };
  /** The administrator's, once the access is on. */
  onTurnOff?: () => void;
  busy?: boolean;
};

/** What the card does besides its main action, the guide included. */
function CardMenu({ steps, onTurnOff, busy }: MenuProps): ReactElement {
  // The check of the steps entry takes a column: the other labels line up with it.
  const inset = steps !== undefined;
  return (
    // Not modal: turning off opens a dialog, which a modal menu would leave unclickable while it closes.
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label={t('remoteAccess.more')}
          title={t('remoteAccess.more')}
          // The margins keep the button from making the head taller.
          className="-my-1.5 -mr-2 size-8 shrink-0 rounded-md text-muted-foreground hover:bg-foreground/10 hover:text-foreground [@media_(pointer:coarse)]:-my-2.5 [@media_(pointer:coarse)]:size-10"
        >
          <MoreHorizontal aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        {steps ? (
          <DropdownMenuCheckboxItem className={TOUCH} checked={steps.open} onCheckedChange={steps.onToggle}>
            {t('remoteAccess.steps.title')}
          </DropdownMenuCheckboxItem>
        ) : null}
        <DropdownMenuItem asChild inset={inset} className={TOUCH}>
          <a href={REMOTE_ACCESS_DOCS_URL} target="_blank" rel="noopener noreferrer">
            {t('remoteAccess.guide')}
            <ArrowUpRight aria-hidden className="ml-auto" />
          </a>
        </DropdownMenuItem>
        {onTurnOff ? (
          <DropdownMenuItem inset={inset} className={TOUCH} disabled={busy} onSelect={onTurnOff}>
            {t('remoteAccess.switch.off')}
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** The card's head, the same off and on: turning the access on opens the rest under it. */
function Head({ reach, busy, menu }: { reach?: Reach; busy?: boolean; menu?: ReactElement }): ReactElement {
  return (
    <div className="flex min-w-0 items-start gap-x-2.5">
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1">
        <h2
          id="mcp-remote-access"
          data-toc={t('remoteAccess.title')}
          className="m-0 text-[16px] font-semibold leading-snug -tracking-[0.01em]"
        >
          {t('remoteAccess.title')}
        </h2>
        {reach ? <ReachBadge reach={reach} /> : null}
        {busy ? <Loader2 aria-hidden className="size-4 animate-spin text-muted-foreground" /> : null}
      </div>
      {menu}
    </div>
  );
}

/** Writes the switch, then checks it holds: the environment or the config file wins over it. */
async function switchAccess(on: boolean): Promise<boolean> {
  try {
    await setSettingValue('TIMON_REMOTE_MCP', String(on));
  } catch (err) {
    toast.error(err instanceof Error ? err.message : String(err));
    return false;
  }
  const caps = await fetchCapabilities(true);
  if (caps && (caps.remoteMcp === true) !== on) {
    toast.error(t('remoteAccess.switch.locked'));
    return false;
  }
  return true;
}

function AccessOff({ canTurnOn }: { canTurnOn: boolean }): ReactElement {
  const [busy, setBusy] = useState(false);
  const turnOn = async (): Promise<void> => {
    setBusy(true);
    await switchAccess(true);
    setBusy(false);
  };
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2.5">
      <div className="min-w-0 flex-1 basis-56">
        <Head reach="off" menu={canTurnOn ? undefined : <CardMenu />} />
        <p className="m-0 mt-0.5 text-[13px] leading-relaxed text-muted-foreground">
          {t(canTurnOn ? 'remoteAccess.note.off' : 'remoteAccess.note.offMember')}
        </p>
      </div>
      {canTurnOn ? (
        <Button type="button" size="sm" disabled={busy} onClick={() => void turnOn()}>{t('remoteAccess.switch.on')}</Button>
      ) : null}
    </div>
  );
}

// The card's main action: small, and at the right edge when the row stacks on a phone.
const MAIN_ACTION = 'shrink-0 max-sm:self-end';

function Address({ address, onChanged }: { address: RemoteAccessAddress; onChanged: () => void }): ReactElement {
  const [publishing, setPublishing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<PublishFailure | null>(null);
  const [stepsOpen, setStepsOpen] = useState(false);
  const reach = reachOf(address);
  // Not reachable from outside: an app on this very computer can still use the local address.
  const url = address.url ?? address.localUrl;
  const canPublish = reach === 'local' && address.canPublish;
  const canOpen = reach === 'tailnet' && address.canPublish;
  const isOpen = reach === 'internet';

  const setInternet = useCallback(async (open: boolean): Promise<boolean> => {
    setFailure(null);
    const result = await setPublicAccess(open);
    if (!result.ok) setFailure(result);
    return result.ok;
  }, []);

  const change = async (open: boolean): Promise<void> => {
    const ok = await confirmAction(open ? {
      title: t('remoteAccess.internet.openTitle'),
      description: t('remoteAccess.internet.openDetail', { address: url }),
      confirmLabel: t('remoteAccess.internet.open'),
    } : {
      title: t('remoteAccess.internet.closeTitle'),
      description: t('remoteAccess.internet.closeDetail'),
      confirmLabel: t('remoteAccess.internet.close'),
      destructive: true,
    });
    if (!ok) return;
    setBusy(true);
    if (await setInternet(open)) {
      toast.success(t(open ? 'remoteAccess.internet.opened' : 'remoteAccess.internet.closed'));
      onChanged();
    }
    setBusy(false);
  };

  const turnOff = async (): Promise<void> => {
    const ok = await confirmAction({
      title: t('remoteAccess.switch.offTitle'),
      description: t('remoteAccess.switch.offDetail'),
      confirmLabel: t('remoteAccess.switch.off'),
      destructive: true,
    });
    if (!ok) return;
    setBusy(true);
    // Off the internet first: once the access is off, this card can no longer close it.
    if (!isOpen || await setInternet(false)) await switchAccess(false);
    setBusy(false);
  };

  const note = reach === 'tailnet' && !address.canPublish ? 'tailnetMember' : reach;
  return (
    <div className="min-w-0">
      <Head
        reach={reach}
        menu={(
          <CardMenu
            steps={{ open: stepsOpen, onToggle: setStepsOpen }}
            onTurnOff={address.canPublish ? () => void turnOff() : undefined}
            busy={busy}
          />
        )}
      />
      <div className="mt-2.5 flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
        <AddressField url={url} />
        {canOpen ? (
          <Button type="button" size="sm" className={MAIN_ACTION} disabled={busy} onClick={() => void change(true)}>
            {busy ? <Loader2 aria-hidden className="animate-spin" /> : <Globe aria-hidden />}
            {t('remoteAccess.internet.open')}
          </Button>
        ) : null}
        {/* Closing stands where opening stood. */}
        {isOpen && address.canPublish ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={`${MAIN_ACTION} text-muted-foreground hover:bg-destructive/10 hover:text-destructive`}
            disabled={busy}
            onClick={() => void change(false)}
          >
            {busy ? <Loader2 aria-hidden className="animate-spin" /> : null}
            {t('remoteAccess.internet.close')}
          </Button>
        ) : null}
        {canPublish && !publishing ? (
          <Button type="button" size="sm" className={MAIN_ACTION} onClick={() => setPublishing(true)}>{t('remoteAccess.publish')}</Button>
        ) : null}
      </div>
      <p className="m-0 mt-2 text-[12px] leading-relaxed text-muted-foreground">{t(`remoteAccess.note.${note}`)}</p>
      <Steps open={stepsOpen} />
      {failure ? <PublishError failure={failure} /> : null}
      {canPublish && publishing ? <div className="mt-3"><MakeReachable onAddress={onChanged} /></div> : null}
    </div>
  );
}

const STEPS = ['copy', 'add', 'allow'] as const;

/** The three steps, shown when the menu asks for them. */
function Steps({ open }: { open: boolean }): ReactElement {
  return (
    <ol
      aria-label={t('remoteAccess.steps.title')}
      hidden={!open}
      className={open ? 'm-0 mt-2.5 grid list-none gap-3 rounded-xl bg-background/40 p-3 sm:grid-cols-3' : 'hidden'}
    >
      {STEPS.map((step, index) => (
        <li key={step} className="flex gap-2.5">
          <span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary text-[11px] font-semibold tabular-nums text-primary-foreground">
            {index + 1}
          </span>
          <div className="min-w-0">
            <p className="m-0 text-[13px] font-medium leading-5">{t(`remoteAccess.steps.${step}.title`)}</p>
            <p className="m-0 text-[12px] leading-snug text-muted-foreground">{t(`remoteAccess.steps.${step}.detail`)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function appStatus(app: ConnectedApp): string {
  const when = formatRelativeTime(app.lastUsedAt ?? app.createdAt);
  return app.lastUsedAt === null ? t('remoteAccess.apps.approved', { when }) : t('remoteAccess.apps.lastUsed', { when });
}

function ConnectedApps({ apps, onRevoke }: { apps: ConnectedApp[]; onRevoke: (app: ConnectedApp) => void }): ReactElement | null {
  if (apps.length === 0) return null;
  return (
    <div className="mt-3">
      <h3 className="m-0 mb-2 text-[12.5px] font-medium text-muted-foreground">
        {t('remoteAccess.apps.title')} <span className="tabular-nums text-foreground/70">{apps.length}</span>
      </h3>
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
        {apps.map((app) => {
          const label = t('remoteAccess.apps.revokeNamed', { name: app.clientName });
          return (
            <li key={app.id} className="flex min-w-0 max-w-full items-center gap-2.5 rounded-xl bg-background/55 py-1.5 pl-1.5 pr-1" title={app.redirectHost ?? undefined}>
              <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/15 text-[13px] font-semibold uppercase text-primary">
                {app.clientName.trim().charAt(0) || '?'}
              </span>
              <div className="min-w-0 pr-1">
                <p className="m-0 truncate text-[13px] font-medium leading-tight">{app.clientName}</p>
                <p className="m-0 truncate text-[11.5px] leading-tight text-muted-foreground">{appStatus(app)}</p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={label}
                title={label}
                onClick={() => onRevoke(app)}
                className="size-7 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              >
                <X aria-hidden className="size-[15px]" />
              </Button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function RemoteAccessSection(): ReactElement | null {
  const on = useCapabilities()?.remoteMcp === true;
  const me = useMe();
  const [address, setAddress] = useState<RemoteAccessAddress | null | undefined>(undefined);
  const [apps, setApps] = useState<ConnectedApp[]>([]);

  const load = useCallback(async () => {
    const [next, list] = await Promise.all([fetchRemoteAccess(), fetchConnectedApps()]);
    setAddress(next);
    if (list) setApps(list);
  }, []);
  // Off, those routes do not exist.
  useEffect(() => { if (on) void load(); }, [on, load]);

  const revoke = useCallback(async (app: ConnectedApp) => {
    const ok = await confirmAction({
      title: t('remoteAccess.apps.confirmTitle', { name: app.clientName }),
      description: t('remoteAccess.apps.confirmDetail'),
      confirmLabel: t('remoteAccess.apps.revoke'),
      destructive: true,
    });
    if (!ok) return;
    if (await revokeConnectedApp(app.id)) {
      setApps((rows) => rows.filter((row) => row.id !== app.id));
      toast.success(t('remoteAccess.apps.revoked', { name: app.clientName }));
    } else {
      toast.error(t('remoteAccess.apps.revokeFailed'));
    }
  }, []);

  // The access and its address are this computer's: nothing while another machine is the active one.
  if (!me || me.acting) return null;
  const card = 'timon-glow-card timon-glow-border overflow-hidden rounded-2xl px-5';
  if (!on) {
    return (
      <section aria-labelledby="mcp-remote-access" className={`${card} py-3.5`}>
        <AccessOff canTurnOn={me.user?.is_superadmin === true} />
      </section>
    );
  }
  // The daemon did not answer: nothing rather than a broken card.
  if (address === null) return null;
  // Still being read: the head stays put, so the card opens where it was.
  if (!address) {
    return (
      <section aria-labelledby="mcp-remote-access" aria-busy className={`${card} py-3.5`}>
        <Head busy />
      </section>
    );
  }
  return (
    <section aria-labelledby="mcp-remote-access" className={`${card} py-3.5`}>
      <Address address={address} onChanged={() => void load()} />
      <ConnectedApps apps={apps} onRevoke={(app) => void revoke(app)} />
    </section>
  );
}
