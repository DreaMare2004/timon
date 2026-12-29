/** The windows of a connection: connect, enter credentials again, link a chat, become the owner, open a place. */
import { Fragment, createElement, useEffect, useId, useRef, useState, type FormEvent, type ReactElement } from 'react';
import { ExternalLink } from 'lucide-react';
import { Button, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Switch, type useMessagingConnections } from '@timon/ui';
import type { AgentChoice, ConnectionView, LinkView, MessagingApi, MessagingScreens } from './api.js';
import { useWatch } from './api.js';
import { AgentSelect, CopyField, OpenLink, useGesture, Waiting, Window } from './parts.js';
import { t } from './strings.js';

export type Timon = ReturnType<typeof useMessagingConnections>;
export type TimonConnection = Timon['connections'][number];
export type OpenPlace = TimonConnection['access']['places'][number];

/** What a person is waited for elsewhere is looked at more often than the rest of the screen. */
const WATCH_MS = 1_500;

/** The credentials of the own mode. Typed, sent, forgotten: none is ever read back. */
function useSecretFields({ own }: MessagingScreens) {
  const [values, setValues] = useState<Record<string, string>>({});
  const prefix = useId();
  const fields = own?.fields ?? [];
  return {
    values,
    complete: fields.every(({ name }) => values[name]?.trim()),
    inputs: (
      <>
        {own?.help ? (
          <a href={own.help.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[13px] text-primary underline-offset-4 hover:underline">
            {own.help.label}<ExternalLink aria-hidden className="size-3" />
          </a>
        ) : null}
        {own?.help?.template ? <CopyField {...own.help.template} /> : null}
        {fields.map(({ name, label, placeholder }) => (
          <div key={name} className="space-y-1.5">
            <Label htmlFor={`${prefix}${name}`} className="text-[13px]">{label}</Label>
            <Input id={`${prefix}${name}`} type="password" autoComplete="off" spellCheck={false} placeholder={placeholder} value={values[name] ?? ''}
              onChange={(event) => { const { value } = event.target; setValues((before) => ({ ...before, [name]: value })); }} />
          </div>
        ))}
      </>
    ),
  };
}

export function ConnectDialog({ screens, api, mode, agents, onClose, onConnected }: {
  screens: MessagingScreens; api: MessagingApi; mode: 'own' | 'official'; agents: readonly AgentChoice[]; onClose: () => void; onConnected: (connection: ConnectionView) => void;
}): ReactElement {
  const [chosen, setChosen] = useState('');
  const agent = chosen || (agents.length === 1 ? agents[0]!.name : '');
  const secrets = useSecretFields(screens);
  const { busy, run } = useGesture();
  const form = useId();
  const ready = agent !== '' && (mode === 'official' || secrets.complete);
  const submit = (event: FormEvent): void => {
    event.preventDefault();
    if (ready) void run(async () => { onConnected(await api.connect({ mode, agent, ...(mode === 'own' ? { secrets: secrets.values } : {}) })); });
  };
  return (
    <Window title={t('mode.title', { name: screens.name })} onClose={onClose} footer={(
      <>
        <Button type="button" variant="ghost" onClick={onClose}>{t('action.cancel')}</Button>
        <Button type="submit" form={form} disabled={!ready || busy}>{t('action.connect')}</Button>
      </>
    )}>
      <form id={form} className="space-y-4" onSubmit={submit}>
        <div className="space-y-1.5">
          <Label htmlFor={`${form}agent`} className="text-[13px]">{t('agent.row')}</Label>
          <AgentSelect id={`${form}agent`} agents={agents} value={agent} disabled={busy} onChange={setChosen} />
        </div>
        {mode === 'own' ? secrets.inputs : null}
        {mode === 'official' && screens.official?.notice ? (
          <div className="space-y-1 text-[13px] text-muted-foreground" data-official-notice="">
            {screens.official.notice.map((sentence) => <p key={sentence} className="m-0">{sentence}</p>)}
          </div>
        ) : null}
      </form>
    </Window>
  );
}

export function CredentialsDialog({ screens, api, connection, onClose }: { screens: MessagingScreens; api: MessagingApi; connection: ConnectionView; onClose: () => void }): ReactElement {
  const secrets = useSecretFields(screens);
  const { busy, run } = useGesture();
  const form = useId();
  const submit = (event: FormEvent): void => {
    event.preventDefault();
    if (secrets.complete) void run(async () => { await api.change(connection.id, { secrets: secrets.values }); onClose(); });
  };
  return (
    <Window title={t('key.row')} onClose={onClose} footer={(
      <>
        <Button type="button" variant="ghost" onClick={onClose}>{t('action.cancel')}</Button>
        <Button type="submit" form={form} disabled={!secrets.complete || busy}>{t('action.save')}</Button>
      </>
    )}>
      <form id={form} className="space-y-4" onSubmit={submit}>{secrets.inputs}</form>
    </Window>
  );
}

/** Whether a moment has passed, checked while the window is open. */
function useExpired(at: number | undefined): boolean {
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    setExpired(false);
    if (at === undefined) return;
    const timer = setTimeout(() => setExpired(true), Math.max(0, at - Date.now()));
    return () => clearTimeout(timer);
  }, [at]);
  return expired;
}

/** Runs once when the window opens, and again on demand; a failure closes the window with its sentence. */
function useOpening(work: () => Promise<void>, onClose: () => void): () => void {
  const { run } = useGesture();
  const started = useRef(false);
  const start = (): void => { void run(work).then((done) => { if (!done) onClose(); }); };
  useEffect(() => {
    // React runs an effect twice in development: a second code would cancel the first.
    if (started.current) return;
    started.current = true;
    start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return start;
}

/**
 * Links a chat through the relay. The person confirms on the platform, after
 * comparing the digits; the window waits for the route that makes. Whoever
 * opens the link becomes the owner when the platform tells who it is;
 * otherwise `onLinked` leads to the code.
 */
export function LinkDialog({ screens, api, timon, connection, known, onClose, onLinked }: {
  screens: MessagingScreens; api: MessagingApi; timon: Timon; connection: ConnectionView; known: TimonConnection | undefined; onClose: () => void; onLinked: () => void;
}): ReactElement {
  const { name, official } = screens;
  const Scan = official?.scan;
  const [link, setLink] = useState<LinkView>();
  const [before] = useState(() => new Set(connection.relay?.routes.map(({ id }) => id)));
  const owned = Boolean(known?.access.owner);
  const start = useOpening(async () => {
    // Waited for before the link is shown: it counts only from then on.
    if (!owned) await timon.startClaim(connection.id);
    setLink(await api.link(connection.id));
  }, onClose);
  const expired = useExpired(link?.expiresAt);
  const made = connection.relay?.routes.find(({ id }) => !before.has(id));

  // The screen is read again meanwhile: only the route itself starts the wait, not each reading of it.
  const next = useRef({ onClose, onLinked });
  next.current = { onClose, onLinked };
  const route = made?.id;
  useEffect(() => {
    if (route === undefined) return;
    if (owned) { next.current.onClose(); return; }
    // The owner is named a moment after the route, or not at all.
    const timer = setTimeout(() => next.current.onLinked(), 2 * WATCH_MS);
    return () => clearTimeout(timer);
  }, [route, owned]);

  return (
    <Window title={t('link.title', { name })} onClose={onClose} footer={expired && !made
      ? <Button type="button" onClick={() => { setLink(undefined); start(); }}>{t('action.again')}</Button>
      : link && !made ? (
        <>
          {link.groupUrl ? <OpenLink href={link.groupUrl} variant="outline">{t('action.openGroup')}</OpenLink> : null}
          <OpenLink href={link.url}>{t('action.open', { name })}</OpenLink>
        </>
      ) : null}>
      {made ? <p role="status" className="m-0 text-[13px]">{t('link.done', { label: made.label })}</p>
        : expired ? <p role="status" className="m-0 text-[13px]">{t('link.expired')}</p>
          : link ? (
            <>
              <div className="space-y-1 rounded-xl bg-muted px-4 py-3 text-center" data-link-check="">
                <div className="text-2xl font-semibold tabular-nums tracking-[0.2em]">{link.check.slice(0, 3)} {link.check.slice(3)}</div>
                <div className="text-[13px]">{t('link.check', { name })}</div>
                <div className="text-xs text-muted-foreground">{t('link.asked')}</div>
              </div>
              {Scan ? <Scan url={link.url} /> : null}
              {link.directUrl && link.code ? (
                <div className="space-y-2">
                  <CopyField label={t('link.code')} value={link.code} />
                  <OpenLink href={link.directUrl} variant="outline">{t('action.openDirect')}</OpenLink>
                </div>
              ) : null}
              <Waiting>{t('link.waiting', { name })}</Waiting>
              {official?.silent ? <p className="m-0 text-xs text-muted-foreground">{official.silent}</p> : null}
            </>
          ) : <Waiting>{t('mode.checking')}</Waiting>}
    </Window>
  );
}

/** Whoever sends the code to the bot becomes the owner. */
export function ClaimDialog({ screens, timon, connection, known, onClose }: {
  screens: MessagingScreens; timon: Timon; connection: ConnectionView; known: TimonConnection | undefined; onClose: () => void;
}): ReactElement {
  const [claim, setClaim] = useState<{ code: string; expiresAt: number }>();
  const start = useOpening(async () => { setClaim(await timon.startClaim(connection.id)); }, onClose);
  const expired = useExpired(claim?.expiresAt);
  useWatch(timon.refresh, WATCH_MS, claim !== undefined && !expired);

  // Timon stops waiting for the code when somebody used it.
  const waited = useRef(false);
  const pending = known?.claimExpiresAt ?? null;
  const owner = known?.access.owner;
  if (claim && pending !== null) waited.current = true;
  const done = waited.current && pending === null && !expired && Boolean(owner);

  const bot = connection.bot?.name;
  const url = connection.bot?.url;
  return (
    <Window title={t('claim.title')} onClose={onClose} footer={done || !claim
      ? <Button type="button" onClick={onClose}>{t('action.close')}</Button>
      : expired ? <Button type="button" onClick={() => { waited.current = false; setClaim(undefined); start(); }}>{t('action.again')}</Button>
        : url ? <OpenLink href={url.replace('{code}', encodeURIComponent(claim.code))}>{screens.botLink ?? t('action.open', { name: screens.name })}</OpenLink> : null}>
      {done ? <p role="status" className="m-0 text-[13px]">{t('claim.done', { name: owner?.name ?? owner?.id ?? '' })}</p>
        : expired ? <p role="status" className="m-0 text-[13px]">{t('claim.expired')}</p>
          : claim ? (
            <>
              <CopyField label={bot ? t('claim.sendTo', { bot }) : t('claim.send')} value={claim.code} />
              <Waiting>{t('claim.waiting')}</Waiting>
            </>
          ) : <Waiting>{t('mode.checking')}</Waiting>}
    </Window>
  );
}

type Found = { id: string; name?: string; kind: 'direct' | 'group' };

/** Opens a place to the agent, or changes one. `place`: the one to change; otherwise the person picks among those the bot sees. */
export function PlaceDialog({ timon, connection, place, onClose }: { timon: Timon; connection: TimonConnection; place?: OpenPlace; onClose: () => void }): ReactElement {
  const [draft, setDraft] = useState<OpenPlace | undefined>(place);
  const [found, setFound] = useState<{ places: Found[]; cursor?: string }>();
  const { busy, run } = useGesture();
  const id = useId();
  const read = async (cursor?: string): Promise<void> => {
    const page = await timon.availablePlaces(connection.id, cursor);
    setFound((before) => ({ places: [...before?.places ?? [], ...page.places.filter(({ kind }) => kind === 'group')], ...(page.cursor ? { cursor: page.cursor } : {}) }));
  };
  useOpening(async () => { if (!place) await read(); }, onClose);
  const open = new Set(connection.access.places.map((one) => one.id));
  const choices = found?.places.filter((one) => !open.has(one.id)) ?? [];
  const save = (): void => { if (draft) void run(async () => { await timon.setPlace(connection.id, draft); onClose(); }); };
  const remove = (): void => { if (place) void run(async () => { await timon.removePlace(connection.id, place.id); onClose(); }); };

  return (
    <Window title={draft ? draft.name || draft.id : t('places.pick')} onClose={onClose} footer={draft ? (
      <>
        {place ? <Button type="button" variant="ghost" className="text-destructive sm:mr-auto" disabled={busy} onClick={remove}>{t('action.remove')}</Button> : null}
        <Button type="button" disabled={busy} onClick={save}>{t(place ? 'action.save' : 'action.add')}</Button>
      </>
    ) : found?.cursor ? <Button type="button" variant="outline" disabled={busy} onClick={() => void run(() => read(found.cursor))}>{t('action.more')}</Button> : null}>
      {draft ? (
        <>
          <div className="space-y-1.5">
            <Label htmlFor={`${id}members`} className="text-[13px]">{t('places.members')}</Label>
            <Select value={draft.members} onValueChange={(members) => setDraft({ ...draft, members: members === 'everyone' ? 'everyone' : 'listed' })}>
              <SelectTrigger id={`${id}members`}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="listed">{t('places.listed')}</SelectItem>
                <SelectItem value="everyone">{t('places.everyone')}</SelectItem>
              </SelectContent>
            </Select>
            {draft.members === 'everyone' ? <p role="note" className="m-0 text-[13px] text-destructive">{t('places.warning')}</p> : null}
          </div>
          {connection.offers.posts ? (
            <label className="flex cursor-pointer items-center justify-between gap-3 text-[13px]">
              <span className="min-w-0">{t('places.post')}</span>
              <Switch checked={draft.post} aria-label={t('places.post')} onCheckedChange={(post) => setDraft({ ...draft, post })} />
            </label>
          ) : null}
        </>
      ) : !found ? <Waiting>{t('mode.checking')}</Waiting>
        : choices.length === 0 && !found.cursor ? <p className="m-0 text-[13px] text-muted-foreground">{t('places.empty')}</p> : (
          <div className="flex max-h-80 flex-col gap-0.5 overflow-auto rounded-xl bg-muted p-1">
            {choices.map((one) => (
              <button key={one.id} type="button" className="truncate rounded-lg px-3 py-2 text-left text-[13px] font-medium hover:bg-background/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                onClick={() => setDraft({ ...one, members: 'listed', post: false })}>
                {one.name || one.id}
              </button>
            ))}
          </div>
        )}
    </Window>
  );
}
