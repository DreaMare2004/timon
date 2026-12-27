/**
 * The cockpit's agent chats: one card per configured agent.
 *
 * Unlike most widgets, this package does not know its cards at mount: they are
 * its config, stored by the daemon, and read asynchronously. It therefore
 * registers as the list arrives and re-registers whenever it changes.
 *
 * A registration is keyed by the instance id, so the host persists each card's
 * placement under `plugin:agent-chat:<id>`: two cards of the same widget keep
 * their own rail, their own height, and their own spot in the palette.
 */
import { createElement, lazy, Suspense, useSyncExternalStore, type ComponentType, type ReactNode } from 'react';
import { Tile } from '@timon/ui';
import { AGENTS_CHANGED_EVENT, installPackageStyles, scopedToPackage, type AgentRename, type ClientContext, type WidgetProps } from '@timon/system';
import css from 'timon:styles';
import {
  currentInstances, deleteInstance, instanceTitle, loadInstances, renameInstanceAgents, saveInstance, subscribeInstances, type AgentChatInstance,
} from './instances.js';
import { PLUGIN } from './scope.js';
import { t } from './strings.js';

const PICTO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H9l-3 2.5V13h-.5a2 2 0 0 1-2-2z"/><path d="M15.5 8.5h3a2 2 0 0 1 2 2V15a2 2 0 0 1-2 2h-.5v2.5L15 17h-3a2 2 0 0 1-2-2v-.5"/></svg>';
const PICTO_NEW = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-4 3.5V17H6a2 2 0 0 1-2-2z"/><path d="M12 7.5v6M9 10.5h6"/></svg>';

const AgentChatCard = lazy(() => import('./agent-chat-card.js').then((m) => ({ default: m.AgentChatCard })));
const InstanceConfig = lazy(() => import('./instance-config.js').then((m) => ({ default: m.InstanceConfig })));

/** Registration key of the card that creates the others. Not a UUID, so it can
 *  never collide with an instance id and keeps a stable placement of its own. */
const CLE_NOUVELLE_CARTE = 'new';

/** The place a person gave a card while the chats were a module. */
const formerId = (key: string): string => `plugin:@timon/agent-chat:${key}`;

/** A chat needs room: a 260 px default would show the composer and two lines. */
const HAUTEUR_DEFAUT = 520;
const HAUTEUR_MIN = 280;

function useInstances(): readonly AgentChatInstance[] {
  return useSyncExternalStore(subscribeInstances, currentInstances, currentInstances);
}

/**
 * The card of one instance. It reads the store rather than closing over the
 * instance: editing the config must repaint the card, not wait for a
 * re-registration that would only happen if its title changed too.
 */
function carteDeLInstance(id: string): (props: WidgetProps) => ReactNode {
  return function CarteAgentChat(props: WidgetProps) {
    const instance = useInstances().find((i) => i.id === id);
    // Deleted between the store publishing and the host repainting.
    if (!instance) return null;
    return (
      <Suspense fallback={null}>
        <AgentChatCard
          {...props}
          instance={instance}
          onSave={(suivante) => void saveInstance(suivante)}
          onDelete={() => void deleteInstance(id)}
        />
      </Suspense>
    );
  };
}

/**
 * The creation card, always registered.
 *
 * It is the only entry point for a *second* instance: the host owns placing,
 * moving and removing cards, but it has no notion of "add another one of
 * those" — a widget is normally a singleton. A blank card sitting in the
 * palette gives that gesture without inventing host UI for it.
 */
function NouvelleCarte({ handle, className, onReplace }: WidgetProps) {
  return (
    <Tile title={t('agentChat.newCard')} className={className} bodyClassName="p-0" actions={handle}>
      <p className="px-3 pt-3 text-[11px] leading-snug text-muted-foreground/70">
        {t('agentChat.newCardHint')}
      </p>
      <Suspense fallback={null}>
        <InstanceConfig
          instance={null}
          onSave={async (instance) => {
            if (!await saveInstance(instance)) return false;
            onReplace?.(`plugin:${PLUGIN}:${instance.id}`);
            return true;
          }}
          onCancel={() => {}}
        />
      </Suspense>
    </Tile>
  );
}

export function apply(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles(PLUGIN, css));
  ctx.effect(() => ctx.slots.register(
    {
      slot: 'cockpit.widget',
      key: CLE_NOUVELLE_CARTE,
      widget: {
        title: t('widgetCatalog.newAgentChat.title'), icon: PICTO_NEW, description: t('widgetCatalog.newAgentChat.description'),
        height: HAUTEUR_DEFAUT,
        heightMode: 'fill',
        minHeight: HAUTEUR_MIN,
        frame: 'none',
        formerIds: [formerId(CLE_NOUVELLE_CARTE)],
      },
    },
    // The slot registry only types propless components — the ordinary case,
    // where the host frames the card. `frame: 'none'` hands `WidgetProps` to
    // the widget instead; `registerWidget` casts the same way, once.
    scopedToPackage(PLUGIN, NouvelleCarte) as ComponentType,
  ));

  // Registered cards, by instance id. The title is kept beside the disposer:
  // it is baked into the registration (the host reads it for the header, the
  // drag preview and the palette), so renaming a card means re-registering it
  // — under the same key, hence at the same place.
  const cartes = new Map<string, { titre: string; dispose: () => void }>();
  let vivant = true;
  ctx.effect(() => () => {
    vivant = false;
    for (const carte of cartes.values()) carte.dispose();
    cartes.clear();
  });

  const synchroniser = (): void => {
    if (!vivant) return;
    const liste = currentInstances();
    for (const instance of liste) {
      const titre = instanceTitle(instance);
      const carte = cartes.get(instance.id);
      if (carte?.titre === titre) continue;
      carte?.dispose();
      cartes.set(instance.id, {
        titre,
        dispose: ctx.slots.register(
          {
            slot: 'cockpit.widget',
            key: instance.id,
            widget: {
              title: titre,
              catalogTitle: t('widgetCatalog.agentChat.title'),
              icon: PICTO,
              description: t('widgetCatalog.agentChat.description', { agent: instance.agent }),
              height: HAUTEUR_DEFAUT,
              heightMode: 'fill',
              minHeight: HAUTEUR_MIN,
              frame: 'none',
              formerIds: [formerId(instance.id)],
              // A first-placement preference only: it only serves the seeded
              // card, which must open in the centre of the cockpit.
              ...(instance.zone ? { zone: instance.zone } : {}),
            },
          },
          scopedToPackage(PLUGIN, carteDeLInstance(instance.id)) as ComponentType,
        ),
      });
    }
    for (const [id, carte] of [...cartes]) {
      if (liste.some((i) => i.id === id)) continue;
      carte.dispose();
      cartes.delete(id);
    }
  };

  ctx.effect(() => subscribeInstances(synchroniser));
  ctx.effect(() => {
    const onAgentsChanged = (event: Event) => {
      const rename = (event as CustomEvent<AgentRename | undefined>).detail;
      if (rename) renameInstanceAgents(rename);
    };
    window.addEventListener(AGENTS_CHANGED_EVENT, onAgentsChanged);
    return () => window.removeEventListener(AGENTS_CHANGED_EVENT, onAgentsChanged);
  });
  synchroniser();
  void loadInstances();
}
