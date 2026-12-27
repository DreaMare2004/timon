/**
 * The settings of a messaging plugin: choose a mode, then one line per setting
 * of each connection. Everything typed is typed in a window; a credential is
 * never shown again; who may talk is what Timon answers, nothing kept here.
 */
import { Fragment, createElement, useCallback, useEffect, useMemo, useState, type ReactElement } from 'react';
import { Check, Pencil, Plus, Unlink, X } from 'lucide-react';
import { Button, confirmAction, ProviderSection, ProviderSettingRow, Switch, useMessagingConnections } from '@timon/ui';
import { TonePill } from '@timon/system';
import { messagingApi, useAgentChoices, useMessagingView, useWatch, type AgentChoice, type ConnectionView, type MessagingApi, type MessagingScreens } from './api.js';
import { ClaimDialog, ConnectDialog, CredentialsDialog, LinkDialog, PlaceDialog, type OpenPlace, type Timon, type TimonConnection } from './dialogs.js';
import { AgentSelect, RowIcon, useGesture } from './parts.js';
import { t } from './strings.js';

type Opened =
  | { what: 'connect'; mode: 'own' | 'official' }
  | { what: 'link' | 'claim' | 'credentials'; id: string }
  | { what: 'place'; id: string; place?: OpenPlace };

const TONES = { online: 'ready', connecting: 'action', error: 'blocked', off: 'off' } as const;

export function MessagingSettings(screens: MessagingScreens): ReactElement | null {
  const { pluginId, name, credentialError } = screens;
  // The plugin gives the same description for as long as it is there.
  const api = useMemo(() => messagingApi({ pluginId, name, credentialError }), [pluginId, name, credentialError]);
  const { view, error, refresh } = useMessagingView(api);
  const timon = useMessagingConnections(pluginId);
  const agents = useAgentChoices();
  const [opened, setOpened] = useState<Opened | null>(null);
  const [adding, setAdding] = useState(false);
  const close = useCallback(() => setOpened(null), []);

  const readAgain = async (): Promise<void> => { await Promise.all([refresh(), timon.refresh()]); };
  // A chat being linked shows up in both at once.
  useWatch(readAgain, 1_500, opened?.what === 'link');

  if (!view) return error ? <p role="alert" className="m-0 text-[13px] text-destructive">{error}</p> : null;
  const current = opened && 'id' in opened ? view.connections.find(({ id }) => id === opened.id) : undefined;
  const known = current && timon.connections.find(({ id }) => id === current.id);
  const connected = (made: ConnectionView): void => {
    setAdding(false);
    // Read first: the next window needs the connection.
    void readAgain().then(() => setOpened({ what: made.mode === 'official' ? 'link' : 'claim', id: made.id }));
  };

  return (
    <div className="max-w-2xl space-y-8" data-messaging-settings={pluginId}>
      {view.connections.map((connection) => (
        <Connection key={connection.id} screens={screens} api={api} timon={timon} agents={agents} connection={connection}
          known={timon.connections.find(({ id }) => id === connection.id)} onOpen={setOpened} readAgain={readAgain} />
      ))}
      {view.connections.length === 0 || adding
        ? <Modes screens={screens} api={api} modes={view.modes} another={adding} onChoose={(mode) => setOpened({ what: 'connect', mode })} />
        : <Button type="button" variant="ghost" size="sm" onClick={() => setAdding(true)}><Plus aria-hidden />{t('mode.another')}</Button>}

      {opened?.what === 'connect' ? <ConnectDialog screens={screens} api={api} mode={opened.mode} agents={agents} onClose={close} onConnected={connected} /> : null}
      {opened?.what === 'link' && current ? (
        <LinkDialog key={current.id} screens={screens} api={api} timon={timon} connection={current} known={known} onClose={close} onLinked={() => setOpened({ what: 'claim', id: current.id })} />
      ) : null}
      {opened?.what === 'claim' && current ? <ClaimDialog key={current.id} screens={screens} timon={timon} connection={current} known={known} onClose={close} /> : null}
      {opened?.what === 'credentials' && current ? <CredentialsDialog screens={screens} api={api} connection={current} onClose={close} /> : null}
      {opened?.what === 'place' && known ? <PlaceDialog timon={timon} connection={known} place={opened.place} onClose={close} /> : null}
    </div>
  );
}

/** The two ways to connect. The Timon app that is not there is one sentence, without a button. */
function Modes({ screens, api, modes, another, onChoose }: {
  screens: MessagingScreens; api: MessagingApi; modes: { own: boolean; official: boolean }; another: boolean; onChoose: (mode: 'own' | 'official') => void;
}): ReactElement {
  const [official, setOfficial] = useState<'checking' | 'available' | 'off' | 'unreachable'>('checking');
  useEffect(() => {
    if (!modes.official) return;
    let gone = false;
    api.official().then((found) => { if (!gone) setOfficial(found === 'none' ? 'off' : found); }, () => { if (!gone) setOfficial('unreachable'); });
    return () => { gone = true; };
  }, [api, modes.official]);
  const connect = (mode: 'own' | 'official'): ReactElement => (
    <Button type="button" size="sm" variant="outline" className="h-8" onClick={() => onChoose(mode)} data-connect={mode}>{t('action.connect')}</Button>
  );
  const status = official === 'available' ? 'officialHint' : official;
  // Nothing to connect with: the title must not say so.
  const closed = !modes.own && (official === 'off' || official === 'unreachable');
  return (
    <ProviderSection title={another ? t('mode.another') : closed ? screens.name : t('mode.title', { name: screens.name })}>
      {modes.official ? <ProviderSettingRow title={t('mode.official')} status={t(`mode.${status}`, { name: screens.name })} action={official === 'available' ? connect('official') : undefined} /> : null}
      {modes.own ? <ProviderSettingRow title={t('mode.own')} status={t('mode.ownHint')} action={connect('own')} /> : null}
    </ProviderSection>
  );
}

function Connection({ screens, api, timon, agents, connection, known, onOpen, readAgain }: {
  screens: MessagingScreens; api: MessagingApi; timon: Timon; agents: readonly AgentChoice[]; connection: ConnectionView; known: TimonConnection | undefined;
  onOpen: (opened: Opened) => void; readAgain: () => Promise<void>;
}): ReactElement | null {
  const { busy, run } = useGesture();
  if (!known) return null;
  const { id, relay } = connection;
  const { access, offers, status } = known;
  const change = (work: () => Promise<void>): void => { void run(async () => { try { await work(); } finally { await readAgain(); } }); };
  const small = (label: string, onClick: () => void): ReactElement => <Button type="button" size="sm" variant="outline" className="h-8" disabled={busy} onClick={onClick}>{label}</Button>;
  const people = access.people.filter((person) => person.id !== access.owner?.id);
  const nameOf = (one: { id: string; name?: string | null }): string => one.name || one.id;
  const placeOf = (person: { place: { id: string; name?: string; kind: 'direct' | 'group' } }): string => (person.place.kind === 'direct' ? t('people.direct') : person.place.name || person.place.id);
  const decide = (person: { id: string; place: { id: string } }, decision: 'allow' | 'refuse' | 'forget'): void =>
    change(() => timon.decide(id, { place: person.place.id, sender: person.id }, decision));

  const disconnect = async (): Promise<void> => {
    if (await confirmAction({ title: t('leave.title', { name: screens.name }), description: t('leave.detail'), confirmLabel: t('action.disconnect'), destructive: true })) change(() => api.disconnect(id));
  };
  const state = known.enabled ? status.state : 'off';
  // The relay answers, without this platform: it is not a connection on its way.
  const closed = known.enabled && relay?.off === true;
  // The code of the owner travels by a chat: through the relay, one must be linked first.
  const reachable = state !== 'off' && !closed && (!relay || relay.routes.length > 0);
  const { owner } = access;
  /** Direct chats the agent may write to: the owner's, and any that was opened before the owner changed. */
  const direct = screens.directOnly && offers.posts
    ? [...(owner ? [{ id: owner.id, name: owner.name ?? undefined, post: access.places.some((place) => place.id === owner.id && place.post) }] : []),
      ...access.places.filter((place) => place.post && place.id !== owner?.id)]
    : [];

  return (
    <div className="space-y-5" data-messaging-connection={id}>
      <ProviderSection title={connection.bot?.name ?? t('mode.official')}>
        <ProviderSettingRow title={t('state.row')}
          status={closed ? t('mode.off', { name: screens.name }) : (
            <>
              <TonePill tone={TONES[state]}>{t(`state.${state}`)}</TonePill>
              {/* It says what to do: whole, however narrow the page. */}
              {(state === 'error' || state === 'connecting') && status.reason ? <span className="block [overflow-wrap:anywhere]">{status.reason}</span> : null}
            </>
          )}
          action={<Switch checked={known.enabled} disabled={busy} aria-label={t('state.row')} onCheckedChange={(enabled) => change(() => api.change(id, { enabled }))} />} />
        <ProviderSettingRow title={t('agent.row')}
          action={<AgentSelect agents={agents} value={known.agent} disabled={busy} className="h-8 w-36 text-xs sm:w-48" onChange={(agent) => change(() => api.change(id, { agent }))} />} />
        <ProviderSettingRow title={t('owner.row')} status={access.owner ? nameOf(access.owner) : t('owner.none')}
          action={reachable ? small(t(access.owner ? 'action.change' : 'action.claim'), () => onOpen({ what: 'claim', id })) : undefined} />
        {direct.map(({ id: place, name, post }) => (
          <ProviderSettingRow key={place} title={t('places.post')} status={place === owner?.id ? screens.directOnly?.posts : name || place}
            action={<Switch checked={post} disabled={busy} aria-label={t('places.post')}
              onCheckedChange={(on) => change(() => timon.setPlace(id, { id: place, ...(name ? { name } : {}), kind: 'direct', members: 'listed', post: on }))} />} />
        ))}
        {connection.mode === 'own' ? <ProviderSettingRow title={t('key.row')} status={t('key.kept')} action={small(t('action.replace'), () => onOpen({ what: 'credentials', id }))} /> : null}
        <ProviderSettingRow title={t('leave.row', { name: screens.name })}
          action={<Button type="button" size="sm" variant="ghost" className="h-8 text-destructive" disabled={busy} onClick={() => void disconnect()}>{t('action.disconnect')}</Button>} />
      </ProviderSection>

      {relay ? (
        <ProviderSection title={t('chats.section')} actions={relay.online
          ? <Button type="button" size="sm" variant="ghost" className="h-7" onClick={() => onOpen({ what: 'link', id })}><Plus aria-hidden />{t('action.link')}</Button> : undefined}>
          {relay.routes.length === 0 ? <ProviderSettingRow title={<span className="font-normal text-muted-foreground">{t(relay.online || relay.off ? 'chats.none' : 'chats.offline')}</span>} /> : relay.routes.map((route) => (
            <ProviderSettingRow key={route.id} title={<span className="truncate">{route.label}</span>}
              action={<RowIcon icon={Unlink} label={t('action.unlink', { name: route.label })} disabled={busy} onClick={() => change(() => api.unlink(id, route.id))} />} />
          ))}
        </ProviderSection>
      ) : null}

      {access.requests.length ? (
        <ProviderSection title={t('requests.section')}>
          {access.requests.map((person) => (
            <ProviderSettingRow key={`${person.place.id} ${person.id}`} title={<span className="truncate">{nameOf(person)}</span>} status={placeOf(person)} action={(
              <>
                <RowIcon icon={Check} label={t('action.allow', { name: nameOf(person) })} disabled={busy} onClick={() => decide(person, 'allow')} />
                <RowIcon icon={X} label={t('action.refuse', { name: nameOf(person) })} disabled={busy} onClick={() => decide(person, 'refuse')} />
              </>
            )} />
          ))}
        </ProviderSection>
      ) : null}

      {people.length || access.refused.length ? (
        <ProviderSection title={t('people.section')}>
          {[...people.map((person) => ({ person, refused: false })), ...access.refused.map((person) => ({ person, refused: true }))].map(({ person, refused }) => (
            <ProviderSettingRow key={`${person.place.id} ${person.id}`} title={<span className="truncate">{nameOf(person)}</span>}
              status={refused ? `${t('people.refused')} · ${placeOf(person)}` : placeOf(person)}
              action={<RowIcon icon={X} label={t('action.forget', { name: nameOf(person) })} disabled={busy} onClick={() => decide(person, 'forget')} />} />
          ))}
        </ProviderSection>
      ) : null}

      {offers.choosesPlaces && (access.owner || access.places.length > 0) && !screens.directOnly ? (
        <ProviderSection title={t('places.section')} actions={state === 'online'
          ? <Button type="button" size="sm" variant="ghost" className="h-7" onClick={() => onOpen({ what: 'place', id })}><Plus aria-hidden />{t('action.add')}</Button> : undefined}>
          {access.places.length === 0 ? <ProviderSettingRow title={<span className="font-normal text-muted-foreground">{t('places.none')}</span>} /> : access.places.map((place) => (
            <ProviderSettingRow key={place.id} title={<span className="truncate">{nameOf(place)}</span>}
              status={[t(`places.${place.members}`), ...(place.post ? [t('places.posts')] : [])].join(' · ')}
              action={<RowIcon icon={Pencil} label={t('action.edit', { name: nameOf(place) })} disabled={busy} onClick={() => onOpen({ what: 'place', id, place })} />} />
          ))}
        </ProviderSection>
      ) : null}
    </div>
  );
}
