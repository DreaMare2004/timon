'use client';

/**
 * "Timon in your other tools", at the head of the MCP tab: the ONE address an
 * outside AI app (Claude, ChatGPT, Cursor, another agent) is given to drive
 * Timon with its tools. Nothing else to copy: the app finds Timon's sign-in on
 * its own (OAuth, `orchestrator/src/remote-mcp/oauth-routes.ts`) and the person
 * approves it there. Below the address, the apps already approved, each with
 * its revoke button.
 *
 * On the tailnet, the administrator's copy of the address opens it on the
 * internet first: Claude's and ChatGPT's connectors call from their own
 * servers, so the MCP endpoint (and nothing else) goes out with Tailscale
 * Funnel (`orchestrator/src/remote-mcp/funnel.ts`), and the copied address is
 * that internet one.
 *
 * One card holds it all (`.timon-glow-card` + `.timon-glow-border`,
 * `styles/globals.css`): the address on the left, the three steps on the
 * right, the approved apps as chips below.
 */
import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import { ArrowUpRight, Check, Copy, Link2, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { MakeReachable } from '@/components/settings/devices-settings';
import { confirmAction } from '@/components/confirm-dialog/confirm-dialog-context';
import { BRAND } from '@/lib/brand';
import { copyToClipboard } from '@/lib/clipboard';
import { t } from '@/lib/i18n';
import { formatRelativeTime } from '@/lib/intl';
import {
  fetchConnectedApps, fetchRemoteAccess, revokeConnectedApp, setPublicAccess,
  type ConnectedApp, type PublishFailure, type RemoteAccessAddress,
} from '@/lib/mcp-remote-access';

export const REMOTE_ACCESS_DOCS_URL = `https://docs.${BRAND.domain}/usage/connect-ai-tools`;

// Long enough to be seen, short enough that a second copy finds the picto back.
const COPIED_FOR_MS = 1500;

/**
 * Copies `text`, or what `resolve` hands back first: the address field asks
 * the daemon to open the internet address before it copies it. `resolve`
 * answering `null` copies nothing (it reported why itself).
 */
function useCopy(text: string, resolve?: () => Promise<string | null>): [boolean, () => Promise<void>] {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const copy = useCallback(async () => {
    const value = resolve ? await resolve() : text;
    if (value === null) return;
    if (!(await copyToClipboard(value))) {
      toast.error(t('remoteAccess.copyFailed'));
      return;
    }
    toast.success(t('remoteAccess.copied'));
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), COPIED_FOR_MS);
  }, [text, resolve]);
  return [copied, copy];
}

function AddressField({ url, resolve, busy }: { url: string; resolve?: () => Promise<string | null>; busy: boolean }): ReactElement {
  const [copied, copy] = useCopy(url, resolve);
  const Picto = copied ? Check : busy ? Loader2 : Copy;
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
        onClick={(event) => { event.currentTarget.select(); if (!busy) void copy(); }}
        // code-font: an address to copy
        className="h-full min-w-0 flex-1 truncate bg-transparent pl-3 pr-14 font-mono text-[15px] outline-none [@media_(pointer:coarse)]:text-[16px]"
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={copied ? t('remoteAccess.copied') : t('remoteAccess.copy')}
        title={copied ? t('remoteAccess.copied') : t('remoteAccess.copy')}
        disabled={busy}
        onClick={() => void copy()}
        className="absolute right-2 top-1/2 size-9 -translate-y-1/2 rounded-lg text-muted-foreground hover:bg-foreground/10 hover:text-foreground"
      >
        <Picto aria-hidden className={copied ? 'text-primary' : busy ? 'animate-spin' : undefined} />
      </Button>
    </div>
  );
}

type Reach = 'funnel' | 'tailnet' | 'public' | 'local';

function reachOf(address: RemoteAccessAddress): Reach {
  if (!address.url) return 'local';
  if (address.source === 'funnel') return 'funnel';
  return address.source === 'tailnet' ? 'tailnet' : 'public';
}

function ReachBadge({ reach }: { reach: Reach }): ReactElement {
  const dot = reach === 'local' ? 'bg-warning' : 'bg-success';
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-background/55 px-2.5 py-1 text-[12px] font-medium text-foreground/85">
      <span className="relative flex size-2">
        {reach === 'local' ? null : <span className={`absolute inline-flex size-full animate-ping rounded-full opacity-60 motion-reduce:hidden ${dot}`} />}
        <span className={`relative inline-flex size-2 rounded-full ${dot}`} />
      </span>
      {t(`remoteAccess.badge.${reach}`)}
    </span>
  );
}

const PUBLISH_FAILURES = new Set([
  'not_installed', 'not_connected', 'funnel_disabled', 'permission', 'no_free_port',
  'listen_not_loopback', 'unreadable', 'superadmin_required',
]);

function CommandLine({ command }: { command: string }): ReactElement {
  const [copied, copy] = useCopy(command);
  const Picto = copied ? Check : Copy;
  return (
    <div className="relative mt-2 flex h-9 min-w-0 items-center rounded-lg bg-background/70 has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring">
      <input
        readOnly
        value={command}
        aria-label={t('remoteAccess.public.commandLabel')}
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
      <p className="m-0 text-foreground/90">{t(`remoteAccess.public.errors.${reason}`)}</p>
      {failure.enableUrl ? (
        <a
          href={failure.enableUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1.5 inline-flex items-center gap-0.5 font-medium text-primary underline-offset-4 hover:underline"
        >
          {t('remoteAccess.public.enableFunnel')}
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

function Address({ address, onPublished }: { address: RemoteAccessAddress; onPublished: () => void }): ReactElement {
  const [publishing, setPublishing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<PublishFailure | null>(null);
  const reach = reachOf(address);
  // Not reachable from outside: an app on this very computer can still use the local address.
  const url = address.url ?? address.localUrl;
  const canPublish = reach === 'local' && address.canPublish;
  const canOpen = reach === 'tailnet' && address.canPublish;
  const canClose = reach === 'funnel' && address.canPublish;

  const change = useCallback(async (open: boolean) => {
    if (!open) {
      const ok = await confirmAction({
        title: t('remoteAccess.public.closeTitle'),
        description: t('remoteAccess.public.closeDetail'),
        confirmLabel: t('remoteAccess.public.close'),
        destructive: true,
      });
      if (!ok) return;
    }
    setBusy(true);
    setFailure(null);
    const result = await setPublicAccess(open);
    setBusy(false);
    if (!result.ok) {
      setFailure(result);
      return;
    }
    toast.success(open ? t('remoteAccess.public.opened') : t('remoteAccess.public.closed'), {
      description: open ? t('remoteAccess.public.openedDetail') : undefined,
    });
    onPublished();
  }, [onPublished]);

  // On the tailnet, the administrator's copy opens the internet address first and copies that one:
  // the tailnet address never reaches Claude's or ChatGPT's servers, so copying it would hand over
  // an address that cannot work there. A failure says why and copies nothing.
  const openThenCopy = useCallback(async (): Promise<string | null> => {
    setBusy(true);
    setFailure(null);
    const result = await setPublicAccess(true);
    setBusy(false);
    if (!result.ok) {
      setFailure(result);
      return null;
    }
    onPublished();
    return result.url ?? url;
  }, [onPublished, url]);

  const note = reach === 'tailnet' && !address.canPublish ? 'tailnetMember' : reach;
  return (
    <div className="min-w-0">
      <ReachBadge reach={reach} />
      <h2
        id="mcp-remote-access"
        data-toc={t('remoteAccess.title')}
        className="m-0 mt-3.5 text-[24px] font-semibold leading-tight -tracking-[0.02em]"
      >
        {t('remoteAccess.title')}
      </h2>
      <p className="m-0 mt-1.5 max-w-[48ch] text-[14px] leading-relaxed text-muted-foreground">{t('remoteAccess.subtitle')}</p>
      <AddressField url={url} resolve={canOpen ? openThenCopy : undefined} busy={busy} />
      <div className="mt-2.5 flex min-w-0 items-center justify-between gap-3 text-[12px] text-muted-foreground">
        <span className="min-w-0">{t(`remoteAccess.note.${note}`)}</span>
        <span className="flex shrink-0 items-center gap-3">
          {canClose ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void change(false)}
              className="rounded-sm underline-offset-4 hover:text-destructive hover:underline disabled:opacity-50"
            >
              {t('remoteAccess.public.close')}
            </button>
          ) : null}
          {canPublish && !publishing ? (
            <Button type="button" size="sm" onClick={() => setPublishing(true)}>
              {t('remoteAccess.publish')}
            </Button>
          ) : <GuideLink />}
        </span>
      </div>
      {failure ? <PublishError failure={failure} /> : null}
      {canPublish && publishing ? <div className="mt-3"><MakeReachable onAddress={onPublished} /></div> : null}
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
  const [address, setAddress] = useState<RemoteAccessAddress | null | undefined>(undefined);
  const [apps, setApps] = useState<ConnectedApp[]>([]);

  const load = useCallback(async () => {
    const [next, list] = await Promise.all([fetchRemoteAccess(), fetchConnectedApps()]);
    setAddress(next);
    if (list) setApps(list);
  }, []);
  useEffect(() => { void load(); }, [load]);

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

  // Not loaded, or the daemon too old to answer: nothing rather than a broken card.
  if (!address) return null;
  return (
    <section aria-labelledby="mcp-remote-access" className="timon-glow-card timon-glow-border mb-8 overflow-hidden rounded-2xl p-6 md:p-7">
      <div className="grid gap-7 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-10">
        <Address address={address} onPublished={() => void load()} />
        <Steps />
      </div>
      <ConnectedApps apps={apps} onRevoke={(app) => void revoke(app)} />
    </section>
  );
}
