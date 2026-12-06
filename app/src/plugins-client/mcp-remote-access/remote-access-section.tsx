'use client';

/**
 * "Timon in your other tools", at the head of the MCP tab: the ONE address an
 * outside AI app (Claude, ChatGPT, Cursor, another agent) is given to drive
 * Timon with its tools. Nothing else to copy: the app finds Timon's sign-in on
 * its own (OAuth, `orchestrator/src/remote-mcp/oauth-routes.ts`) and the person
 * approves it there. Below the address, the apps already approved, each with
 * its revoke button.
 *
 * One card holds it all (`.timon-glow-card` + `.timon-glow-border`,
 * `styles/globals.css`): the address, its status, how to add it and the apps.
 */
import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import { ArrowUpRight, Check, ChevronDown, ChevronRight, Copy, Unplug } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ProviderSettingRow } from '@/components/provider-page/provider-section';
import { MakeReachable } from '@/components/settings/devices-settings';
import { confirmAction } from '@/components/confirm-dialog/confirm-dialog-context';
import { BRAND } from '@/lib/brand';
import { copyToClipboard } from '@/lib/clipboard';
import { t } from '@/lib/i18n';
import { formatRelativeTime } from '@/lib/intl';
import {
  fetchConnectedApps, fetchRemoteAccess, revokeConnectedApp, type ConnectedApp, type RemoteAccessAddress,
} from '@/lib/mcp-remote-access';

export const REMOTE_ACCESS_DOCS_URL = `https://docs.${BRAND.domain}/usage/connect-ai-tools`;

// Named after how each app adds a server, so no provider name is spelled in code: the tab labels come from the locales.
const HOW_TO_TABS = ['customConnector', 'developerMode', 'other'] as const;

// Long enough to be seen, short enough that a second copy finds the picto back.
const COPIED_FOR_MS = 1500;

function AddressField({ url }: { url: string }): ReactElement {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const copy = useCallback(async () => {
    if (!(await copyToClipboard(url))) {
      toast.error(t('remoteAccess.copyFailed'));
      return;
    }
    toast.success(t('remoteAccess.copied'));
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), COPIED_FOR_MS);
  }, [url]);

  const Picto = copied ? Check : Copy;
  return (
    <div className="relative min-w-0">
      <input
        readOnly
        value={url}
        aria-label={t('remoteAccess.addressLabel')}
        onFocus={(event) => event.currentTarget.select()}
        onClick={(event) => event.currentTarget.select()}
        // code-font: an address to copy
        className="h-11 w-full min-w-0 truncate rounded-lg bg-background/75 pl-3.5 pr-12 font-mono text-[14.5px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={copied ? t('remoteAccess.copied') : t('remoteAccess.copy')}
        title={copied ? t('remoteAccess.copied') : t('remoteAccess.copy')}
        onClick={() => void copy()}
        className="absolute right-1.5 top-1/2 size-8 -translate-y-1/2 text-muted-foreground hover:text-foreground"
      >
        <Picto aria-hidden className={copied ? 'text-primary' : undefined} />
      </Button>
    </div>
  );
}

function statusLine(address: RemoteAccessAddress): string {
  if (!address.url) return t('remoteAccess.status.local');
  return address.source === 'tailnet' ? t('remoteAccess.status.tailnet') : t('remoteAccess.status.public');
}

function Address({ address, onPublished }: { address: RemoteAccessAddress; onPublished: () => void }): ReactElement {
  const [publishing, setPublishing] = useState(false);
  // Not reachable from outside: an app on this very computer can still use the local address.
  const url = address.url ?? address.localUrl;
  const canPublish = !address.url && address.canPublish;
  return (
    <>
      <AddressField url={url} />
      <div className="mt-2.5 flex min-w-0 items-center gap-3">
        <p className="m-0 min-w-0 flex-1 text-xs text-muted-foreground">{statusLine(address)}</p>
        {canPublish && !publishing ? (
          <Button type="button" size="sm" className="shrink-0" onClick={() => setPublishing(true)}>
            {t('remoteAccess.publish')}
          </Button>
        ) : null}
      </div>
      {canPublish && publishing ? <div className="mt-3"><MakeReachable onAddress={onPublished} /></div> : null}
    </>
  );
}

function HowTo(): ReactElement {
  const [open, setOpen] = useState(false);
  const Chevron = open ? ChevronDown : ChevronRight;
  return (
    <div className="mt-4">
      <div className="flex items-center justify-between gap-3">
        <Button type="button" variant="ghost" size="sm" className="-ml-2 h-7 gap-1 text-[12.5px] text-muted-foreground" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          <Chevron aria-hidden className="size-3.5" />
          {t('remoteAccess.howTo.toggle')}
        </Button>
        <a
          href={REMOTE_ACCESS_DOCS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-0.5 rounded-sm text-[12.5px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          {t('remoteAccess.guide')}
          <ArrowUpRight aria-hidden className="size-3.5" />
        </a>
      </div>
      {open ? (
        <Tabs defaultValue={HOW_TO_TABS[0]} className="mt-2">
          <TabsList>
            {HOW_TO_TABS.map((tab) => <TabsTrigger key={tab} value={tab}>{t(`remoteAccess.howTo.tabs.${tab}`)}</TabsTrigger>)}
          </TabsList>
          {HOW_TO_TABS.map((tab) => (
            <TabsContent key={tab} value={tab} className="mt-2">
              <p className="m-0 max-w-[760px] text-[13px] text-muted-foreground">{t(`remoteAccess.howTo.steps.${tab}`)}</p>
            </TabsContent>
          ))}
        </Tabs>
      ) : null}
    </div>
  );
}

function appStatus(app: ConnectedApp): string {
  const when = formatRelativeTime(app.lastUsedAt ?? app.createdAt);
  const used = app.lastUsedAt === null ? t('remoteAccess.apps.approved', { when }) : t('remoteAccess.apps.lastUsed', { when });
  return app.redirectHost ? `${app.redirectHost} · ${used}` : used;
}

function ConnectedApps({ apps, onRevoke }: { apps: ConnectedApp[]; onRevoke: (app: ConnectedApp) => void }): ReactElement | null {
  if (apps.length === 0) return null;
  return (
    <div className="mt-5">
      <h3 className="m-0 mb-2 text-[13px] font-medium text-muted-foreground">{t('remoteAccess.apps.title')}</h3>
      <div className="space-y-1.5">
        {apps.map((app) => {
          const label = t('remoteAccess.apps.revokeNamed', { name: app.clientName });
          return (
            <ProviderSettingRow
              key={app.id}
              className="bg-background/60"
              title={<span className="truncate">{app.clientName}</span>}
              status={<span className="block truncate">{appStatus(app)}</span>}
              action={(
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={label}
                  title={label}
                  onClick={() => onRevoke(app)}
                  className="size-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Unplug aria-hidden />
                </Button>
              )}
            />
          );
        })}
      </div>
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
    <section aria-labelledby="mcp-remote-access" className="timon-glow-card timon-glow-border mb-8 rounded-2xl p-5">
      <h2
        id="mcp-remote-access"
        data-toc={t('remoteAccess.title')}
        className="m-0 mb-4 text-[18px] font-semibold -tracking-[0.01em]"
      >
        {t('remoteAccess.title')}
      </h2>
      <Address address={address} onPublished={() => void load()} />
      <HowTo />
      <ConnectedApps apps={apps} onRevoke={(app) => void revoke(app)} />
    </section>
  );
}
