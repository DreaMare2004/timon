'use client';

/**
 * "Timon in your other tools", at the head of the MCP tab: the ONE address an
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
 * `styles/globals.css`): the address on the left, the three steps on the
 * right, the approved apps as chips below.
 */
import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import { ArrowUpRight, Check, Copy, Globe, Link2, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { MakeReachable } from '@/components/settings/devices-settings';
import { setSettingValue } from '@/components/plugins-area/connectors/api';
import { confirmAction } from '@/components/confirm-dialog/confirm-dialog-context';
import { BRAND } from '@/lib/brand';
import { fetchCapabilities, useCapabilities } from '@/lib/capabilities';
import { copyToClipboard } from '@/lib/clipboard';
import { t } from '@/lib/i18n';
import { formatRelativeTime } from '@/lib/intl';
import { useMcpTab } from '@/lib/mcp-tab-context';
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
    <div className="relative mt-5 flex h-[52px] min-w-0 items-center rounded-xl bg-background/70 shadow-[inset_0_0_0_1px_hsl(var(--foreground)/0.08)] has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring">
      <span aria-hidden className="ml-2 grid size-9 shrink-0 place-items-center rounded-lg bg-primary/15 text-primary">
        <Link2 className="size-[17px]" />
      </span>
      <input
        readOnly
        value={url}
        aria-label={t('remoteAccess.addressLabel')}
        onFocus={(event) => event.currentTarget.select()}
        onClick={(event) => { event.currentTarget.select(); void copy(); }}
        // code-font: an address to copy
        className="h-full min-w-0 flex-1 truncate bg-transparent pl-3 pr-14 font-mono text-[15px] outline-none [@media_(pointer:coarse)]:text-[16px]"
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={copied ? t('remoteAccess.copied') : t('remoteAccess.copy')}
        title={copied ? t('remoteAccess.copied') : t('remoteAccess.copy')}
        onClick={() => void copy()}
        className="absolute right-2 top-1/2 size-9 -translate-y-1/2 rounded-lg text-muted-foreground hover:bg-foreground/10 hover:text-foreground"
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
    <span className="inline-flex items-center gap-2 rounded-full bg-background/55 px-2.5 py-1 text-[12px] font-medium text-foreground/85">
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

function GuideLink(): ReactElement {
  return (
    <a
      href={REMOTE_ACCESS_DOCS_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex shrink-0 items-center gap-0.5 rounded-sm underline-offset-4 hover:text-foreground hover:underline"
    >
      {t('remoteAccess.guide')}
      <ArrowUpRight aria-hidden className="size-3.5" />
    </a>
  );
}

function Heading(): ReactElement {
  return (
    <>
      <h2
        id="mcp-remote-access"
        data-toc={t('remoteAccess.title')}
        className="m-0 mt-3.5 text-[24px] font-semibold leading-tight -tracking-[0.02em]"
      >
        {t('remoteAccess.title')}
      </h2>
      <p className="m-0 mt-1.5 max-w-[48ch] text-[14px] leading-relaxed text-muted-foreground">{t('remoteAccess.subtitle')}</p>
    </>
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
    <div className="min-w-0">
      <ReachBadge reach="off" />
      <Heading />
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 min-w-0 max-w-[52ch] flex-1 basis-56 text-[12.5px] leading-relaxed text-muted-foreground">
          {t(canTurnOn ? 'remoteAccess.note.off' : 'remoteAccess.note.offMember')}
        </p>
        {canTurnOn ? (
          <Button type="button" size="sm" disabled={busy} onClick={() => void turnOn()}>{t('remoteAccess.switch.on')}</Button>
        ) : <span className="text-[12px] text-muted-foreground"><GuideLink /></span>}
      </div>
    </div>
  );
}

const QUIET_ACTION = 'rounded-sm underline-offset-4 hover:text-destructive hover:underline disabled:opacity-50';

function Address({ address, onChanged }: { address: RemoteAccessAddress; onChanged: () => void }): ReactElement {
  const [publishing, setPublishing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<PublishFailure | null>(null);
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
      <ReachBadge reach={reach} />
      <Heading />
      <AddressField url={url} />
      <div className="mt-2.5 flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2.5 text-[12px] text-muted-foreground">
        <span className="min-w-0 flex-1 basis-56 leading-relaxed">{t(`remoteAccess.note.${note}`)}</span>
        {canOpen ? (
          <Button type="button" size="sm" disabled={busy} onClick={() => void change(true)}>
            {busy ? <Loader2 aria-hidden className="animate-spin" /> : <Globe aria-hidden />}
            {t('remoteAccess.internet.open')}
          </Button>
        ) : null}
        {canPublish && !publishing ? (
          <Button type="button" size="sm" onClick={() => setPublishing(true)}>{t('remoteAccess.publish')}</Button>
        ) : null}
      </div>
      {failure ? <PublishError failure={failure} /> : null}
      {canPublish && publishing ? <div className="mt-3"><MakeReachable onAddress={onChanged} /></div> : null}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-muted-foreground">
        <GuideLink />
        {isOpen && address.canPublish ? (
          <button type="button" disabled={busy} onClick={() => void change(false)} className={QUIET_ACTION}>
            {t('remoteAccess.internet.close')}
          </button>
        ) : null}
        {address.canPublish ? (
          <button type="button" disabled={busy} onClick={() => void turnOff()} className={QUIET_ACTION}>
            {t('remoteAccess.switch.off')}
          </button>
        ) : null}
      </div>
    </div>
  );
}

const STEPS = ['copy', 'add', 'allow'] as const;

function Steps(): ReactElement {
  return (
    <ol aria-label={t('remoteAccess.steps.title')} className="m-0 flex list-none flex-col gap-1 self-start rounded-xl bg-background/40 p-2">
      {STEPS.map((step, index) => (
        <li key={step} className="flex gap-3 rounded-lg p-2.5">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-[13px] font-semibold tabular-nums text-primary-foreground">
            {index + 1}
          </span>
          <div className="min-w-0">
            <p className="m-0 text-[14px] font-medium">{t(`remoteAccess.steps.${step}.title`)}</p>
            <p className="m-0 mt-0.5 text-[12.5px] text-muted-foreground">{t(`remoteAccess.steps.${step}.detail`)}</p>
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
    <div className="mt-6">
      <h3 className="m-0 mb-2.5 text-[12.5px] font-medium text-muted-foreground">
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
  const tab = useMcpTab();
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
  // A view of one category, or of what is connected, is about connectors only.
  if (tab?.category || tab?.connectedOnly || tab?.query) return null;
  const card = 'timon-glow-card timon-glow-border mb-8 overflow-hidden rounded-2xl p-6 md:p-7';
  if (!on) {
    return (
      <section aria-labelledby="mcp-remote-access" className={card}>
        <AccessOff canTurnOn={me.user?.is_superadmin === true} />
      </section>
    );
  }
  // Not loaded, or the daemon did not answer: nothing rather than a broken card.
  if (!address) return null;
  return (
    <section aria-labelledby="mcp-remote-access" className={card}>
      <div className="grid gap-7 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-10">
        <Address address={address} onChanged={() => void load()} />
        <Steps />
      </div>
      <ConnectedApps apps={apps} onRevoke={(app) => void revoke(app)} />
    </section>
  );
}
