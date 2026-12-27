// src/instances.ts
import { loadLayout, mainAgentOf, saveLayout, sharedGet } from "@timon/system";
var MAIN_AGENT_CARD_ID = "main";
var COCKPIT_CENTER = "centre";
var AGENT_CHAT_SCOPE = "agent-chat";
function seedForAgent(agent) {
  return { id: MAIN_AGENT_CARD_ID, agent, title: "", avatar: "", zone: COCKPIT_CENTER, subAgents: [] };
}
function str(value) {
  return typeof value === "string" ? value.trim() : "";
}
function normalizeSubAgents(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  for (const entry of raw) {
    if (typeof entry !== "object" || entry === null) continue;
    const item = entry;
    const agent = str(item.agent);
    if (!agent || seen.has(agent.toLowerCase())) continue;
    seen.add(agent.toLowerCase());
    const label = str(item.label);
    const avatar = str(item.avatar);
    out.push({ agent, ...label ? { label } : {}, ...avatar ? { avatar } : {} });
  }
  return out;
}
function normalizeInstances(raw) {
  const list = Array.isArray(raw) ? raw : typeof raw === "object" && raw !== null ? raw.instances : null;
  if (!Array.isArray(list)) return [];
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  for (const entry of list) {
    if (typeof entry !== "object" || entry === null) continue;
    const item = entry;
    const id = str(item.id);
    const agent = str(item.agent);
    if (!id || !agent || seen.has(id)) continue;
    seen.add(id);
    out.push({
      id,
      agent,
      title: str(item.title),
      avatar: str(item.avatar),
      zone: str(item.zone),
      subAgents: normalizeSubAgents(item.subAgents)
    });
  }
  return out;
}
function instanceTitle(instance) {
  return instance.title || instance.agent;
}
function instanceModes(instance) {
  const own = { value: instance.agent, label: instanceTitle(instance) };
  if (instance.avatar) own.avatar = instance.avatar;
  return [
    own,
    ...instance.subAgents.map((s) => ({
      value: s.agent,
      label: s.label || s.agent,
      ...s.avatar ? { avatar: s.avatar } : {}
    }))
  ];
}
function customizationOf(instance, agent) {
  if (agent === instance.agent) return { label: instance.title, avatar: instance.avatar };
  const sub = instance.subAgents.find((s) => s.agent === agent);
  return { label: sub?.label ?? "", avatar: sub?.avatar ?? "" };
}
function customizeAgent(instance, agent, { label, avatar }) {
  const trimmed = { label: label.trim(), avatar: avatar.trim() };
  if (agent === instance.agent) return { ...instance, title: trimmed.label, avatar: trimmed.avatar };
  return {
    ...instance,
    subAgents: instance.subAgents.map((s) => {
      if (s.agent !== agent) return s;
      return {
        agent: s.agent,
        ...trimmed.label ? { label: trimmed.label } : {},
        ...trimmed.avatar ? { avatar: trimmed.avatar } : {}
      };
    })
  };
}
function removeAgent(instance, agent) {
  if (agent !== instance.agent) {
    return { ...instance, subAgents: instance.subAgents.filter((s) => s.agent !== agent) };
  }
  const [first, ...rest] = instance.subAgents;
  if (!first) return null;
  return { ...instance, agent: first.agent, title: first.label ?? "", avatar: first.avatar ?? "", subAgents: rest };
}
function shownAgent(instance, selection) {
  return instanceModes(instance).some((m) => m.value === selection) ? selection : instance.agent;
}
var counter = 0;
function newInstanceId() {
  const crypto = globalThis.crypto;
  if (typeof crypto?.randomUUID === "function") return crypto.randomUUID();
  counter += 1;
  return `i${Date.now().toString(36)}${counter.toString(36)}`;
}
var instances = [];
var loaded = false;
var subscribers = /* @__PURE__ */ new Set();
function publish() {
  for (const subscriber of subscribers) subscriber();
}
function currentInstances() {
  return instances;
}
function subscribeInstances(listener) {
  subscribers.add(listener);
  return () => subscribers.delete(listener);
}
function renameInstanceAgents({ oldName, newName }) {
  const contains = (instance) => instance.agent === oldName || instance.subAgents.some((sub) => sub.agent === oldName);
  if (!instances.some(contains)) return;
  instances = instances.map((instance) => contains(instance) ? {
    ...instance,
    agent: instance.agent === oldName ? newName : instance.agent,
    subAgents: instance.subAgents.map((sub) => sub.agent === oldName ? { ...sub, agent: newName } : sub)
  } : instance);
  publish();
}
async function loadInstances() {
  if (loaded) return;
  const { raw, ok } = await loadLayout({ scope: AGENT_CHAT_SCOPE });
  if (!ok) return;
  const agents = raw === null ? await installedAgents() : void 0;
  if (raw === null && agents === void 0) return;
  loaded = true;
  instances = instancesOnLoad(raw, agents);
  publish();
}
async function installedAgents() {
  try {
    const r = await sharedGet("/api/ui/agents");
    if (!r.ok) return void 0;
    const j = await r.json();
    return j.agents ?? [];
  } catch {
    return void 0;
  }
}
function instancesOnLoad(raw, agents) {
  if (raw !== null) return normalizeInstances(raw);
  const main = mainAgentOf(agents ?? []);
  return main ? [seedForAgent(main)] : [];
}
async function write(next) {
  instances = next;
  loaded = true;
  publish();
  return saveLayout({ instances: next }, { scope: AGENT_CHAT_SCOPE });
}
function saveInstance(instance) {
  const index = instances.findIndex((i) => i.id === instance.id);
  const next = [...instances];
  if (index === -1) next.push(instance);
  else next[index] = instance;
  return write(next);
}
function deleteInstance(id) {
  return write(instances.filter((i) => i.id !== id));
}

// src/strings.ts
import { createTranslator } from "@timon/ui";

// locales/de.json
var de_default = {
  agentChat: {
    newCard: "Neuer Agenten-Chat",
    newCardHint: "Wähle den Agenten, den diese Karte zeigt. Weitere Karten fügst du nach dem Erstellen über die Widget-Palette hinzu.",
    shortcuts: "Agenten-Kürzel",
    shortcut: "Zu {name} wechseln",
    addAgent: "Agenten zu dieser Karte hinzufügen",
    picker: {
      label: "Agenten suchen",
      placeholder: "Agenten hinzufügen…",
      empty: "Kein passender Agent",
      onCard: "Auf der Karte"
    },
    config: {
      agent: "Agent",
      agentPlaceholder: "z. B. alice.main",
      title: "Kartentitel",
      titlePlaceholder: "Name des Agenten",
      subAgents: "Weitere Agenten auf der Karte",
      subAgentsHint: "Noch keine. Suche unten nach einem oder nutze das + am Ende der Avatarreihe.",
      removeSubAgent: "{name} von der Karte entfernen",
      moveUp: "{name} nach oben",
      moveDown: "{name} nach unten",
      save: "Speichern",
      create: "Karte erstellen",
      cancel: "Abbrechen",
      delete: "Diese Karte entfernen",
      saveError: "Das Layout konnte nicht gespeichert werden. Bitte versuche es erneut."
    },
    menu: {
      customize: "Agenten anpassen",
      changeAvatar: "Avatar ändern",
      edit: "Agenten bearbeiten",
      remove: "Entfernen",
      stop: "Alles stoppen",
      makeMain: "Als Hauptorchestrator festlegen",
      makeMainDone: "{name} ist jetzt der Hauptorchestrator: Weck-Zusammenfassungen und Benachrichtigungen gehen an ihn",
      makeMainFailed: "{name} konnte nicht als Hauptorchestrator festgelegt werden: {error}",
      stopConfirm: "{name} wirklich stoppen? Laufende Missionen werden beendet, der Posteingang geleert, offene Aufgaben blockiert, Trigger und die Workflows, die ihn wecken würden, abgeschaltet.",
      stopped: "{name} gestoppt: {missions, plural, one {# Mission} other {# Missionen}}, {messages, plural, one {# Nachricht} other {# Nachrichten}}, {tasks, plural, one {# Aufgabe} other {# Aufgaben}}, {triggers} Trigger, {runs, plural, one {# Workflow-Lauf} other {# Workflow-Läufe}}, {workflows, plural, one {# Workflow} other {# Workflows}} neutralisiert",
      stopFailed: "{name} konnte nicht gestoppt werden: {error}",
      duplicate: "Agenten duplizieren",
      stopNow: "Stoppen"
    },
    customize: {
      title: "Agenten anpassen",
      description: "Ein Spitzname und ein Foto für {name}, nur auf dieser Karte. Der Agent selbst bleibt unverändert.",
      nickname: "Spitzname",
      photo: "Foto",
      save: "Speichern",
      reset: "Zurücksetzen"
    }
  },
  widgetCatalog: {
    newAgentChat: {
      title: "Neuer Agenten-Chat",
      description: "Eine leere Karte, um eine Chatkarte für einen weiteren Agenten zu beginnen."
    },
    agentChat: {
      title: "Agenten-Chat",
      description: "Chatte mit {agent} aus dem Cockpit; füge oben Avatare anderer Agenten hinzu, um zwischen ihnen zu wechseln."
    }
  }
};

// locales/en.json
var en_default = {
  agentChat: {
    newCard: "New agent chat",
    newCardHint: "Pick the agent this card shows. Add another card from the widget palette once this one is created.",
    shortcuts: "Agent shortcuts",
    shortcut: "Switch to {name}",
    addAgent: "Add an agent to this card",
    picker: {
      label: "Search for an agent",
      placeholder: "Add an agent…",
      empty: "No agent matches",
      onCard: "On the card"
    },
    config: {
      agent: "Agent",
      agentPlaceholder: "e.g. alice.main",
      title: "Card title",
      titlePlaceholder: "Agent name",
      subAgents: "Other agents on the card",
      subAgentsHint: "None yet. Search for one below, or use the + at the end of the avatar row.",
      removeSubAgent: "Remove {name} from the card",
      moveUp: "Move {name} up",
      moveDown: "Move {name} down",
      save: "Save",
      create: "Create the card",
      cancel: "Cancel",
      delete: "Remove this card",
      saveError: "Could not save the layout. Please try again."
    },
    menu: {
      customize: "Customize agent",
      changeAvatar: "Change avatar",
      edit: "Edit agent",
      remove: "Remove",
      stop: "Stop everything",
      makeMain: "Set as main orchestrator",
      makeMainDone: "{name} is now the main orchestrator: wake recaps and notifications go to it",
      makeMainFailed: "Could not set {name} as main orchestrator: {error}",
      stopConfirm: "Stop {name} for real? Its running missions are terminated, its inbox emptied, its pending tasks blocked, its triggers and the workflows that would wake it switched off.",
      stopped: "{name} stopped: {missions, plural, one {# mission} other {# missions}}, {messages, plural, one {# message} other {# messages}}, {tasks, plural, one {# task} other {# tasks}}, {triggers, plural, one {# trigger} other {# triggers}}, {runs, plural, one {# workflow run} other {# workflow runs}}, {workflows, plural, one {# workflow} other {# workflows}} neutralised",
      stopFailed: "Could not stop {name}: {error}",
      duplicate: "Duplicate agent",
      stopNow: "Stop"
    },
    customize: {
      title: "Customize agent",
      description: "A nickname and a photo for {name}, on this card only. The agent itself does not change.",
      nickname: "Nickname",
      photo: "Photo",
      save: "Save",
      reset: "Reset"
    }
  },
  widgetCatalog: {
    newAgentChat: {
      title: "New agent chat",
      description: "A blank card to start a chat card for one more agent."
    },
    agentChat: {
      title: "Agent chat",
      description: "Chat with {agent} from the cockpit; add other agents' avatars along the top to switch between them."
    }
  }
};

// locales/es.json
var es_default = {
  agentChat: {
    newCard: "Nuevo chat con agente",
    newCardHint: "Elige el agente que muestra esta tarjeta. Cuando se cree, añade otra tarjeta desde la paleta de widgets.",
    shortcuts: "Atajos de agentes",
    shortcut: "Cambiar a {name}",
    addAgent: "Añadir un agente a esta tarjeta",
    picker: {
      label: "Buscar un agente",
      placeholder: "Añadir un agente…",
      empty: "Ningún agente coincide",
      onCard: "En la tarjeta"
    },
    config: {
      agent: "Agente",
      agentPlaceholder: "p. ej. alice.main",
      title: "Título de la tarjeta",
      titlePlaceholder: "Nombre del agente",
      subAgents: "Otros agentes de la tarjeta",
      subAgentsHint: "Ninguno por ahora. Busca uno más abajo o usa el + al final de la fila de avatares.",
      removeSubAgent: "Quitar a {name} de la tarjeta",
      moveUp: "Subir a {name}",
      moveDown: "Bajar a {name}",
      save: "Guardar",
      create: "Crear la tarjeta",
      cancel: "Cancelar",
      delete: "Quitar esta tarjeta",
      saveError: "No se pudo guardar la disposición. Vuelve a intentarlo."
    },
    menu: {
      customize: "Personalizar agente",
      changeAvatar: "Cambiar el avatar",
      edit: "Editar agente",
      remove: "Quitar",
      stop: "Detener todo",
      makeMain: "Establecer como orquestador principal",
      makeMainDone: "{name} es ahora el orquestador principal: los resúmenes de reactivación y las notificaciones le llegan a él",
      makeMainFailed: "No se pudo establecer a {name} como orquestador principal: {error}",
      stopConfirm: "¿Detener a {name} de verdad? Sus misiones en curso se terminan, su bandeja de entrada se vacía, sus tareas pendientes se bloquean y se desactivan sus disparadores y los workflows que lo despertarían.",
      stopped: "{name} detenido: {missions, plural, one {# misión} other {# misiones}}, {messages, plural, one {# mensaje} other {# mensajes}}, {tasks, plural, one {# tarea} other {# tareas}}, {triggers, plural, one {# disparador} other {# disparadores}}, {runs, plural, one {# ejecución de workflow} other {# ejecuciones de workflow}}, {workflows, plural, one {# workflow} other {# workflows}} neutralizados",
      stopFailed: "No se pudo detener a {name}: {error}",
      duplicate: "Duplicar agente",
      stopNow: "Detener"
    },
    customize: {
      title: "Personalizar agente",
      description: "Un apodo y una foto para {name}, solo en esta tarjeta. El agente en sí no cambia.",
      nickname: "Apodo",
      photo: "Foto",
      save: "Guardar",
      reset: "Restablecer"
    }
  },
  widgetCatalog: {
    newAgentChat: {
      title: "Chat con un agente nuevo",
      description: "Una tarjeta en blanco para iniciar una tarjeta de chat con un agente más."
    },
    agentChat: {
      title: "Chat con el agente",
      description: "Chatea con {agent} desde el cockpit; añade arriba los avatares de otros agentes para alternar entre ellos."
    }
  }
};

// locales/fr.json
var fr_default = {
  agentChat: {
    newCard: "Nouveau chat d'agent",
    newCardHint: "Choisissez l'agent affiché par cette carte. Une fois créée, la palette de widgets en propose une autre.",
    shortcuts: "Raccourcis d'agents",
    shortcut: "Basculer sur {name}",
    addAgent: "Ajouter un agent à cette carte",
    picker: {
      label: "Rechercher un agent",
      placeholder: "Ajouter un agent…",
      empty: "Aucun agent ne correspond",
      onCard: "Déjà sur la carte"
    },
    config: {
      agent: "Agent",
      agentPlaceholder: "ex. alice.main",
      title: "Titre de la carte",
      titlePlaceholder: "Nom de l'agent",
      subAgents: "Autres agents de la carte",
      subAgentsHint: "Aucun pour l'instant. Cherchez-en un ci-dessous, ou utilisez le + au bout de la ligne d'avatars.",
      removeSubAgent: "Retirer {name} de la carte",
      moveUp: "Monter {name}",
      moveDown: "Descendre {name}",
      save: "Enregistrer",
      create: "Créer la carte",
      cancel: "Annuler",
      delete: "Retirer cette carte",
      saveError: "La disposition n’a pas pu être enregistrée. Réessayez."
    },
    menu: {
      customize: "Personnaliser l'agent",
      changeAvatar: "Changer l'avatar",
      edit: "Modifier l'agent",
      remove: "Retirer",
      stop: "Tout arrêter",
      makeMain: "Définir comme orchestrateur principal",
      makeMainDone: "{name} est désormais l'orchestrateur principal : les réveils et notifications lui sont adressés",
      makeMainFailed: "Impossible de définir {name} comme orchestrateur principal : {error}",
      stopConfirm: "Arrêter vraiment {name} ? Ses missions en cours sont terminées, sa boîte de réception vidée, ses tasks en attente bloquées, ses déclencheurs et les workflows qui le réveilleraient coupés.",
      stopped: "{name} arrêté : {missions, plural, one {# mission} other {# missions}}, {messages, plural, one {# message} other {# messages}}, {tasks, plural, one {# task} other {# tasks}}, {triggers, plural, one {# déclencheur} other {# déclencheurs}}, {runs, plural, one {# run de workflow} other {# runs de workflow}}, {workflows, plural, one {# workflow} other {# workflows}} neutralisés",
      stopFailed: "Impossible d'arrêter {name} : {error}",
      duplicate: "Dupliquer l'agent",
      stopNow: "Arrêter"
    },
    customize: {
      title: "Personnaliser l'agent",
      description: "Un surnom et une photo pour {name}, sur cette carte uniquement. L'agent lui-même ne change pas.",
      nickname: "Surnom",
      photo: "Photo",
      save: "Enregistrer",
      reset: "Réinitialiser"
    }
  },
  widgetCatalog: {
    newAgentChat: {
      title: "Nouveau chat d'agent",
      description: "Une carte vierge pour créer la carte de chat d'un agent de plus."
    },
    agentChat: {
      title: "Chat d'agent",
      description: "Discutez avec {agent} depuis le cockpit ; ajoutez d'autres avatars d'agents en haut pour passer de l'un à l'autre."
    }
  }
};

// locales/it.json
var it_default = {
  agentChat: {
    newCard: "Nuova chat con un agente",
    newCardHint: "Scegli l’agente mostrato da questa scheda. Dopo averla creata, aggiungi un’altra scheda dalla palette dei widget.",
    shortcuts: "Scorciatoie degli agenti",
    shortcut: "Passa a {name}",
    addAgent: "Aggiungi un agente a questa scheda",
    picker: {
      label: "Cerca un agente",
      placeholder: "Aggiungi un agente…",
      empty: "Nessun agente corrispondente",
      onCard: "Sulla scheda"
    },
    config: {
      agent: "Agente",
      agentPlaceholder: "es. alice.main",
      title: "Titolo della scheda",
      titlePlaceholder: "Nome dell’agente",
      subAgents: "Altri agenti sulla scheda",
      subAgentsHint: "Ancora nessuno. Cercane uno qui sotto, oppure usa il + alla fine della riga degli avatar.",
      removeSubAgent: "Rimuovi {name} dalla scheda",
      moveUp: "Sposta {name} su",
      moveDown: "Sposta {name} giù",
      save: "Salva",
      create: "Crea la scheda",
      cancel: "Annulla",
      delete: "Rimuovi questa scheda",
      saveError: "Impossibile salvare il layout. Riprova."
    },
    menu: {
      customize: "Personalizza l’agente",
      changeAvatar: "Cambia avatar",
      edit: "Modifica l’agente",
      remove: "Rimuovi",
      stop: "Ferma tutto",
      makeMain: "Imposta come orchestratore principale",
      makeMainDone: "{name} è ora l’orchestratore principale: riepiloghi di risveglio e notifiche arrivano a lui",
      makeMainFailed: "Impossibile impostare {name} come orchestratore principale: {error}",
      stopConfirm: "Fermare davvero {name}? Le sue missioni in corso vengono terminate, la sua posta in arrivo svuotata, le attività in sospeso bloccate, i suoi trigger e i workflow che lo risveglierebbero disattivati.",
      stopped: "{name} fermato: {missions, plural, one {# missione} other {# missioni}}, {messages, plural, one {# messaggio} other {# messaggi}}, {tasks} attività, {triggers} trigger, {runs, plural, one {# esecuzione di workflow} other {# esecuzioni di workflow}}, {workflows} workflow neutralizzati",
      stopFailed: "Impossibile fermare {name}: {error}",
      duplicate: "Duplica l’agente",
      stopNow: "Ferma"
    },
    customize: {
      title: "Personalizza l’agente",
      description: "Un soprannome e una foto per {name}, solo su questa scheda. L’agente in sé non cambia.",
      nickname: "Soprannome",
      photo: "Foto",
      save: "Salva",
      reset: "Ripristina"
    }
  },
  widgetCatalog: {
    newAgentChat: {
      title: "Nuova chat con un agente",
      description: "Una scheda vuota per avviare una scheda di chat per un altro agente."
    },
    agentChat: {
      title: "Chat con l’agente",
      description: "Chatta con {agent} dal cockpit; aggiungi gli avatar di altri agenti in alto per passare da uno all’altro."
    }
  }
};

// locales/ja.json
var ja_default = {
  agentChat: {
    newCard: "新しいエージェントチャット",
    newCardHint: "このカードに表示するエージェントを選んでください。作成後は、ウィジェットパレットから別のカードを追加できます。",
    shortcuts: "エージェントのショートカット",
    shortcut: "{name} に切り替え",
    addAgent: "このカードにエージェントを追加",
    picker: {
      label: "エージェントを検索",
      placeholder: "エージェントを追加…",
      empty: "一致するエージェントはありません",
      onCard: "カード上"
    },
    config: {
      agent: "エージェント",
      agentPlaceholder: "例: alice.main",
      title: "カードのタイトル",
      titlePlaceholder: "エージェント名",
      subAgents: "カード上の他のエージェント",
      subAgentsHint: "まだありません。下で検索するか、アバター列の末尾にある + を使ってください。",
      removeSubAgent: "{name} をカードから外す",
      moveUp: "{name} を上へ移動",
      moveDown: "{name} を下へ移動",
      save: "保存",
      create: "カードを作成",
      cancel: "キャンセル",
      delete: "このカードを削除",
      saveError: "レイアウトを保存できませんでした。もう一度お試しください。"
    },
    menu: {
      customize: "エージェントをカスタマイズ",
      changeAvatar: "アバターを変更",
      edit: "エージェントを編集",
      remove: "削除",
      stop: "すべて停止",
      makeMain: "メインのオーケストレーターに設定",
      makeMainDone: "{name} がメインのオーケストレーターになりました。起動時の要約と通知はこのエージェントに届きます",
      makeMainFailed: "{name} をメインのオーケストレーターに設定できませんでした: {error}",
      stopConfirm: "{name} を本当に停止しますか？実行中のミッションは終了し、受信箱は空になり、保留中のタスクはブロックされ、このエージェントを起こすトリガーとワークフローは無効になります。",
      stopped: "{name} を停止しました: ミッション {missions} 件、メッセージ {messages} 件、タスク {tasks} 件、トリガー {triggers} 件、ワークフロー実行 {runs} 件、ワークフロー {workflows} 件を無効化",
      stopFailed: "{name} を停止できませんでした: {error}",
      duplicate: "エージェントを複製",
      stopNow: "停止"
    },
    customize: {
      title: "エージェントをカスタマイズ",
      description: "このカードだけで使う {name} のニックネームと写真です。エージェント自体は変わりません。",
      nickname: "ニックネーム",
      photo: "写真",
      save: "保存",
      reset: "リセット"
    }
  },
  widgetCatalog: {
    newAgentChat: {
      title: "新しいエージェントチャット",
      description: "別のエージェントのチャットカードを始めるための空白のカード。"
    },
    agentChat: {
      title: "エージェントチャット",
      description: "コックピットから {agent} とチャットします。上部に他のエージェントのアバターを追加すると切り替えられます。"
    }
  }
};

// locales/ko.json
var ko_default = {
  agentChat: {
    newCard: "새 에이전트 채팅",
    newCardHint: "이 카드에 표시할 에이전트를 선택하세요. 카드를 만든 뒤 위젯 팔레트에서 다른 카드를 추가할 수 있습니다.",
    shortcuts: "에이전트 바로가기",
    shortcut: "{name}(으)로 전환",
    addAgent: "이 카드에 에이전트 추가",
    picker: {
      label: "에이전트 검색",
      placeholder: "에이전트 추가…",
      empty: "일치하는 에이전트가 없습니다",
      onCard: "카드에 있음"
    },
    config: {
      agent: "에이전트",
      agentPlaceholder: "예: alice.main",
      title: "카드 제목",
      titlePlaceholder: "에이전트 이름",
      subAgents: "카드의 다른 에이전트",
      subAgentsHint: "아직 없습니다. 아래에서 검색하거나 아바타 줄 끝의 + 를 사용하세요.",
      removeSubAgent: "카드에서 {name} 제거",
      moveUp: "{name} 위로 이동",
      moveDown: "{name} 아래로 이동",
      save: "저장",
      create: "카드 만들기",
      cancel: "취소",
      delete: "이 카드 제거",
      saveError: "레이아웃을 저장할 수 없습니다. 다시 시도하세요."
    },
    menu: {
      customize: "에이전트 맞춤 설정",
      changeAvatar: "아바타 변경",
      edit: "에이전트 편집",
      remove: "제거",
      stop: "모두 중지",
      makeMain: "메인 오케스트레이터로 설정",
      makeMainDone: "{name}이(가) 이제 메인 오케스트레이터입니다. 깨우기 요약과 알림이 이 에이전트로 전달됩니다",
      makeMainFailed: "{name}을(를) 메인 오케스트레이터로 설정하지 못했습니다: {error}",
      stopConfirm: "{name}을(를) 정말 중지하시겠습니까? 실행 중인 미션이 종료되고, 받은편지함이 비워지고, 대기 중인 작업이 차단되며, 이 에이전트를 깨우는 트리거와 워크플로가 꺼집니다.",
      stopped: "{name} 중지됨: 미션 {missions}개, 메시지 {messages}개, 작업 {tasks}개, 트리거 {triggers}개, 워크플로 실행 {runs}개, 워크플로 {workflows}개 무력화",
      stopFailed: "{name}을(를) 중지하지 못했습니다: {error}",
      duplicate: "에이전트 복제",
      stopNow: "중지"
    },
    customize: {
      title: "에이전트 맞춤 설정",
      description: "이 카드에서만 쓰는 {name}의 별명과 사진입니다. 에이전트 자체는 바뀌지 않습니다.",
      nickname: "별명",
      photo: "사진",
      save: "저장",
      reset: "초기화"
    }
  },
  widgetCatalog: {
    newAgentChat: {
      title: "새 에이전트 채팅",
      description: "에이전트 하나를 더 위한 채팅 카드를 시작하는 빈 카드."
    },
    agentChat: {
      title: "에이전트 채팅",
      description: "콕핏에서 {agent}와(과) 채팅합니다. 위쪽에 다른 에이전트의 아바타를 추가해 전환할 수 있습니다."
    }
  }
};

// locales/nl.json
var nl_default = {
  agentChat: {
    newCard: "Nieuwe agentchat",
    newCardHint: "Kies de agent die deze kaart toont. Voeg na het aanmaken meer kaarten toe via het widgetpalet.",
    shortcuts: "Agentsnelkoppelingen",
    shortcut: "Naar {name} wisselen",
    addAgent: "Agent aan deze kaart toevoegen",
    picker: {
      label: "Agent zoeken",
      placeholder: "Agent toevoegen…",
      empty: "Geen agent gevonden",
      onCard: "Op de kaart"
    },
    config: {
      agent: "Agent",
      agentPlaceholder: "bijv. alice.main",
      title: "Kaarttitel",
      titlePlaceholder: "Naam van de agent",
      subAgents: "Andere agents op de kaart",
      subAgentsHint: "Nog geen. Zoek er hieronder een of gebruik de + aan het eind van de avatarrij.",
      removeSubAgent: "{name} van de kaart verwijderen",
      moveUp: "{name} omhoog",
      moveDown: "{name} omlaag",
      save: "Opslaan",
      create: "Kaart aanmaken",
      cancel: "Annuleren",
      delete: "Deze kaart verwijderen",
      saveError: "De indeling kon niet worden opgeslagen. Probeer het opnieuw."
    },
    menu: {
      customize: "Agent aanpassen",
      changeAvatar: "Avatar wijzigen",
      edit: "Agent bewerken",
      remove: "Verwijderen",
      stop: "Alles stoppen",
      makeMain: "Als hoofdorchestrator instellen",
      makeMainDone: "{name} is nu de hoofdorchestrator: wekoverzichten en meldingen gaan naar deze agent",
      makeMainFailed: "Kan {name} niet als hoofdorchestrator instellen: {error}",
      stopConfirm: "{name} echt stoppen? Lopende missies worden beëindigd, de inbox geleegd, openstaande taken geblokkeerd en de triggers en workflows die de agent zouden wekken uitgeschakeld.",
      stopped: "{name} gestopt: {missions, plural, one {# missie} other {# missies}}, {messages, plural, one {# bericht} other {# berichten}}, {tasks, plural, one {# taak} other {# taken}}, {triggers, plural, one {# trigger} other {# triggers}}, {runs, plural, one {# workflowrun} other {# workflowruns}}, {workflows, plural, one {# workflow} other {# workflows}} geneutraliseerd",
      stopFailed: "Kan {name} niet stoppen: {error}",
      duplicate: "Agent dupliceren",
      stopNow: "Stoppen"
    },
    customize: {
      title: "Agent aanpassen",
      description: "Een bijnaam en een foto voor {name}, alleen op deze kaart. De agent zelf verandert niet.",
      nickname: "Bijnaam",
      photo: "Foto",
      save: "Opslaan",
      reset: "Herstellen"
    }
  },
  widgetCatalog: {
    newAgentChat: {
      title: "Nieuwe agentchat",
      description: "Een lege kaart om een chatkaart voor nog een agent te beginnen."
    },
    agentChat: {
      title: "Agentchat",
      description: "Chat met {agent} vanuit de cockpit; voeg bovenaan avatars van andere agents toe om tussen hen te wisselen."
    }
  }
};

// locales/pl.json
var pl_default = {
  agentChat: {
    newCard: "Nowy czat z agentem",
    newCardHint: "Wybierz agenta, którego pokazuje ta karta. Kolejną kartę dodasz z palety widżetów, gdy ta zostanie utworzona.",
    shortcuts: "Skróty agentów",
    shortcut: "Przełącz na {name}",
    addAgent: "Dodaj agenta do tej karty",
    picker: {
      label: "Szukaj agenta",
      placeholder: "Dodaj agenta…",
      empty: "Brak pasującego agenta",
      onCard: "Na karcie"
    },
    config: {
      agent: "Agent",
      agentPlaceholder: "np. alice.main",
      title: "Tytuł karty",
      titlePlaceholder: "Nazwa agenta",
      subAgents: "Inni agenci na karcie",
      subAgentsHint: "Jeszcze brak. Wyszukaj poniżej lub użyj + na końcu rzędu awatarów.",
      removeSubAgent: "Usuń {name} z karty",
      moveUp: "Przesuń {name} w górę",
      moveDown: "Przesuń {name} w dół",
      save: "Zapisz",
      create: "Utwórz kartę",
      cancel: "Anuluj",
      delete: "Usuń tę kartę",
      saveError: "Nie udało się zapisać układu. Spróbuj ponownie."
    },
    menu: {
      customize: "Dostosuj agenta",
      changeAvatar: "Zmień awatar",
      edit: "Edytuj agenta",
      remove: "Usuń",
      stop: "Zatrzymaj wszystko",
      makeMain: "Ustaw jako głównego orkiestratora",
      makeMainDone: "{name} jest teraz głównym orkiestratorem: trafiają do niego podsumowania wybudzeń i powiadomienia",
      makeMainFailed: "Nie udało się ustawić {name} jako głównego orkiestratora: {error}",
      stopConfirm: "Naprawdę zatrzymać {name}? Jego trwające misje zostaną zakończone, skrzynka opróżniona, oczekujące zadania zablokowane, a wyzwalacze i przepływy, które by go wybudziły, wyłączone.",
      stopped: "Zatrzymano {name}. Zneutralizowano — misje: {missions}, wiadomości: {messages}, zadania: {tasks}, wyzwalacze: {triggers}, uruchomienia przepływów: {runs}, przepływy: {workflows}",
      stopFailed: "Nie udało się zatrzymać {name}: {error}",
      duplicate: "Duplikuj agenta",
      stopNow: "Zatrzymaj"
    },
    customize: {
      title: "Dostosuj agenta",
      description: "Pseudonim i zdjęcie dla {name}, tylko na tej karcie. Sam agent się nie zmienia.",
      nickname: "Pseudonim",
      photo: "Zdjęcie",
      save: "Zapisz",
      reset: "Przywróć"
    }
  },
  widgetCatalog: {
    newAgentChat: {
      title: "Nowy czat z agentem",
      description: "Pusta karta do utworzenia karty czatu dla kolejnego agenta."
    },
    agentChat: {
      title: "Czat z agentem",
      description: "Rozmawiaj z {agent} z kokpitu; dodaj awatary innych agentów u góry, aby przełączać się między nimi."
    }
  }
};

// locales/pt-BR.json
var pt_BR_default = {
  agentChat: {
    newCard: "Novo chat de agente",
    newCardHint: "Escolha o agente que este cartão mostra. Depois de criá-lo, adicione outro cartão pela paleta de widgets.",
    shortcuts: "Atalhos de agentes",
    shortcut: "Mudar para {name}",
    addAgent: "Adicionar um agente a este cartão",
    picker: {
      label: "Buscar um agente",
      placeholder: "Adicionar um agente…",
      empty: "Nenhum agente corresponde",
      onCard: "No cartão"
    },
    config: {
      agent: "Agente",
      agentPlaceholder: "ex.: alice.main",
      title: "Título do cartão",
      titlePlaceholder: "Nome do agente",
      subAgents: "Outros agentes no cartão",
      subAgentsHint: "Nenhum ainda. Busque um abaixo ou use o + no fim da linha de avatares.",
      removeSubAgent: "Remover {name} do cartão",
      moveUp: "Mover {name} para cima",
      moveDown: "Mover {name} para baixo",
      save: "Salvar",
      create: "Criar o cartão",
      cancel: "Cancelar",
      delete: "Remover este cartão",
      saveError: "Não foi possível salvar o layout. Tente novamente."
    },
    menu: {
      customize: "Personalizar o agente",
      changeAvatar: "Alterar avatar",
      edit: "Editar o agente",
      remove: "Remover",
      stop: "Parar tudo",
      makeMain: "Definir como orquestrador principal",
      makeMainDone: "{name} agora é o orquestrador principal: resumos de despertar e notificações vão para ele",
      makeMainFailed: "Não foi possível definir {name} como orquestrador principal: {error}",
      stopConfirm: "Parar {name} de verdade? Suas missões em andamento são encerradas, sua caixa de entrada é esvaziada, suas tarefas pendentes são bloqueadas e seus gatilhos e os workflows que o acordariam são desativados.",
      stopped: "{name} parado: {missions, plural, one {# missão} other {# missões}}, {messages, plural, one {# mensagem} other {# mensagens}}, {tasks, plural, one {# tarefa} other {# tarefas}}, {triggers, plural, one {# gatilho} other {# gatilhos}}, {runs, plural, one {# execução de workflow} other {# execuções de workflow}}, {workflows, plural, one {# workflow} other {# workflows}} neutralizados",
      stopFailed: "Não foi possível parar {name}: {error}",
      duplicate: "Duplicar o agente",
      stopNow: "Parar"
    },
    customize: {
      title: "Personalizar o agente",
      description: "Um apelido e uma foto para {name}, somente neste cartão. O agente em si não muda.",
      nickname: "Apelido",
      photo: "Foto",
      save: "Salvar",
      reset: "Redefinir"
    }
  },
  widgetCatalog: {
    newAgentChat: {
      title: "Novo chat de agente",
      description: "Um cartão em branco para iniciar um cartão de chat para mais um agente."
    },
    agentChat: {
      title: "Chat do agente",
      description: "Converse com {agent} pelo cockpit; adicione os avatares de outros agentes no topo para alternar entre eles."
    }
  }
};

// locales/zh-CN.json
var zh_CN_default = {
  agentChat: {
    newCard: "新建智能体聊天",
    newCardHint: "选择此卡片要显示的智能体。创建后，可从小组件面板添加另一张卡片。",
    shortcuts: "智能体快捷方式",
    shortcut: "切换到 {name}",
    addAgent: "向此卡片添加智能体",
    picker: {
      label: "搜索智能体",
      placeholder: "添加智能体…",
      empty: "没有匹配的智能体",
      onCard: "已在卡片上"
    },
    config: {
      agent: "智能体",
      agentPlaceholder: "例如 alice.main",
      title: "卡片标题",
      titlePlaceholder: "智能体名称",
      subAgents: "卡片上的其他智能体",
      subAgentsHint: "尚未添加。请在下方搜索，或点击头像行末尾的 +。",
      removeSubAgent: "从卡片中移除 {name}",
      moveUp: "上移 {name}",
      moveDown: "下移 {name}",
      save: "保存",
      create: "创建卡片",
      cancel: "取消",
      delete: "移除此卡片",
      saveError: "无法保存布局，请重试。"
    },
    menu: {
      customize: "自定义智能体",
      changeAvatar: "更换头像",
      edit: "编辑智能体",
      remove: "移除",
      stop: "全部停止",
      makeMain: "设为主协调器",
      makeMainDone: "{name} 现为主协调器，将接收唤醒摘要和通知",
      makeMainFailed: "无法将 {name} 设为主协调器：{error}",
      stopConfirm: "确定停止 {name}？正在运行的任务会话将终止，收件箱将清空，待处理任务将被阻塞，触发器和会唤醒它的工作流将被停用。",
      stopped: "已停止 {name}：已处理 {missions} 个任务会话、{messages} 条消息、{tasks} 项任务、{triggers} 个触发器、{runs} 次工作流运行和 {workflows} 个工作流",
      stopFailed: "无法停止 {name}：{error}",
      duplicate: "复制智能体",
      stopNow: "停止"
    },
    customize: {
      title: "自定义智能体",
      description: "为 {name} 设置仅在此卡片上显示的昵称和头像。智能体本身不会改变。",
      nickname: "昵称",
      photo: "头像",
      save: "保存",
      reset: "重置"
    }
  },
  widgetCatalog: {
    newAgentChat: {
      title: "新建智能体聊天",
      description: "用一张空白卡片为另一个智能体打开聊天。"
    },
    agentChat: {
      title: "智能体聊天",
      description: "在控制台与 {agent} 聊天；可在顶部添加其他智能体的头像，方便切换。"
    }
  }
};

// src/strings.ts
var t = createTranslator({ de: de_default, en: en_default, es: es_default, fr: fr_default, it: it_default, ja: ja_default, ko: ko_default, nl: nl_default, pl: pl_default, "pt-BR": pt_BR_default, "zh-CN": zh_CN_default });

export {
  instanceTitle,
  instanceModes,
  customizationOf,
  customizeAgent,
  removeAgent,
  shownAgent,
  newInstanceId,
  currentInstances,
  subscribeInstances,
  renameInstanceAgents,
  loadInstances,
  saveInstance,
  deleteInstance,
  t
};
