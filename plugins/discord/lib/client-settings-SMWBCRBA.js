// ../../packages/messaging-kit/src/client/settings.tsx
import { Fragment as Fragment2, createElement as createElement5, useCallback as useCallback2, useEffect as useEffect3, useMemo, useState as useState4 } from "react";

// ../../app/node_modules/lucide-react/dist/esm/createLucideIcon.js
import { forwardRef as forwardRef2, createElement as createElement2 } from "react";

// ../../app/node_modules/lucide-react/dist/esm/shared/src/utils.js
var toKebabCase = (string) => string.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
var mergeClasses = (...classes) => classes.filter((className, index, array) => {
  return Boolean(className) && className.trim() !== "" && array.indexOf(className) === index;
}).join(" ").trim();

// ../../app/node_modules/lucide-react/dist/esm/Icon.js
import { forwardRef, createElement } from "react";

// ../../app/node_modules/lucide-react/dist/esm/defaultAttributes.js
var defaultAttributes = {
  xmlns: "http://www.w3.org/2000/svg",
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round"
};

// ../../app/node_modules/lucide-react/dist/esm/Icon.js
var Icon = forwardRef(
  ({
    color = "currentColor",
    size = 24,
    strokeWidth = 2,
    absoluteStrokeWidth,
    className = "",
    children,
    iconNode,
    ...rest
  }, ref) => {
    return createElement(
      "svg",
      {
        ref,
        ...defaultAttributes,
        width: size,
        height: size,
        stroke: color,
        strokeWidth: absoluteStrokeWidth ? Number(strokeWidth) * 24 / Number(size) : strokeWidth,
        className: mergeClasses("lucide", className),
        ...rest
      },
      [
        ...iconNode.map(([tag, attrs]) => createElement(tag, attrs)),
        ...Array.isArray(children) ? children : [children]
      ]
    );
  }
);

// ../../app/node_modules/lucide-react/dist/esm/createLucideIcon.js
var createLucideIcon = (iconName, iconNode) => {
  const Component = forwardRef2(
    ({ className, ...props }, ref) => createElement2(Icon, {
      ref,
      iconNode,
      className: mergeClasses(`lucide-${toKebabCase(iconName)}`, className),
      ...props
    })
  );
  Component.displayName = `${iconName}`;
  return Component;
};

// ../../app/node_modules/lucide-react/dist/esm/icons/check.js
var Check = createLucideIcon("Check", [["path", { d: "M20 6 9 17l-5-5", key: "1gmf2c" }]]);

// ../../app/node_modules/lucide-react/dist/esm/icons/copy.js
var Copy = createLucideIcon("Copy", [
  ["rect", { width: "14", height: "14", x: "8", y: "8", rx: "2", ry: "2", key: "17jyea" }],
  ["path", { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2", key: "zix9uf" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/external-link.js
var ExternalLink = createLucideIcon("ExternalLink", [
  ["path", { d: "M15 3h6v6", key: "1q9fwt" }],
  ["path", { d: "M10 14 21 3", key: "gplh6r" }],
  ["path", { d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6", key: "a6xqqp" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/loader-circle.js
var LoaderCircle = createLucideIcon("LoaderCircle", [
  ["path", { d: "M21 12a9 9 0 1 1-6.219-8.56", key: "13zald" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/pencil.js
var Pencil = createLucideIcon("Pencil", [
  [
    "path",
    {
      d: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",
      key: "1a8usu"
    }
  ],
  ["path", { d: "m15 5 4 4", key: "1mk7zo" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/plus.js
var Plus = createLucideIcon("Plus", [
  ["path", { d: "M5 12h14", key: "1ays0h" }],
  ["path", { d: "M12 5v14", key: "s699le" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/unlink.js
var Unlink = createLucideIcon("Unlink", [
  [
    "path",
    {
      d: "m18.84 12.25 1.72-1.71h-.02a5.004 5.004 0 0 0-.12-7.07 5.006 5.006 0 0 0-6.95 0l-1.72 1.71",
      key: "yqzxt4"
    }
  ],
  [
    "path",
    {
      d: "m5.17 11.75-1.71 1.71a5.004 5.004 0 0 0 .12 7.07 5.006 5.006 0 0 0 6.95 0l1.71-1.71",
      key: "4qinb0"
    }
  ],
  ["line", { x1: "8", x2: "8", y1: "2", y2: "5", key: "1041cp" }],
  ["line", { x1: "2", x2: "5", y1: "8", y2: "8", key: "14m1p5" }],
  ["line", { x1: "16", x2: "16", y1: "19", y2: "22", key: "rzdirn" }],
  ["line", { x1: "19", x2: "22", y1: "16", y2: "16", key: "ox905f" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/x.js
var X = createLucideIcon("X", [
  ["path", { d: "M18 6 6 18", key: "1bl5f8" }],
  ["path", { d: "m6 6 12 12", key: "d8bk6v" }]
]);

// ../../packages/messaging-kit/src/client/settings.tsx
import { Button as Button3, confirmAction, ProviderSection, ProviderSettingRow, Switch as Switch2, useMessagingConnections } from "@timon/ui";
import { TonePill } from "@timon/system";

// ../../packages/messaging-kit/src/client/api.ts
import { useCallback, useEffect, useRef, useState } from "react";
import { sharedGet } from "@timon/system";
import { getLocale } from "@timon/ui";

// ../../packages/messaging-kit/src/client/strings.ts
import { createTranslator } from "@timon/ui";

// ../../packages/messaging-kit/locales/de.json
var de_default = {
  chat: {
    claimed: "Diese Verbindung gehört jetzt dir. Schreib mir, wann immer du willst.",
    requested: "Deine Anfrage wurde weitergeleitet. Du kannst hier schreiben, sobald sie in Timon angenommen ist.",
    nothingToStop: "Hier läuft gerade nichts.",
    needsTimon: "Der Agent wartet auf eine Antwort in Timon.",
    settled: "Bereits in Timon erledigt.",
    closed: "Diese Frage ist geschlossen.",
    notYours: "Diese Entscheidung liegt nicht bei dir.",
    typeNumber: "Antworte mit der Nummer deiner Wahl.",
    typeNumbers: "Antworte mit den Nummern deiner Wahl, zum Beispiel 1, 3.",
    ownWords: "Du kannst auch in eigenen Worten antworten.",
    done: "Bestätigen",
    allow: "Einmal erlauben",
    deny: "Ablehnen",
    filesSkipped: "Nicht gelesen: {names}. Eine Nachricht kann 10 Dateien und 18 MB enthalten.",
    failed: "Der Agent konnte nicht antworten. Die Details stehen in Timon."
  },
  mode: {
    title: "{name} verbinden",
    another: "Verbindung hinzufügen",
    official: "Timon-App",
    officialHint: "Ein Klick, über das Relay von Timon",
    own: "Dein eigener Bot",
    ownHint: "Direkt, ohne unsere Server",
    checking: "Wird geprüft…",
    off: "Die Timon-App ist für {name} noch nicht verfügbar.",
    unreachable: "Das Relay von Timon ist gerade nicht erreichbar."
  },
  state: {
    row: "Nachrichten empfangen",
    connecting: "Verbindung wird hergestellt…",
    online: "Verbunden",
    error: "Verbindung nicht möglich",
    off: "Aus"
  },
  agent: {
    row: "Agent, der antwortet",
    choose: "Agent auswählen"
  },
  owner: {
    row: "Eigentümer",
    none: "Noch niemand"
  },
  chats: {
    section: "Verknüpft mit",
    none: "Noch nichts",
    offline: "Das Relay antwortet nicht"
  },
  key: {
    row: "Zugangsdaten des Bots",
    kept: "Im Tresor"
  },
  leave: {
    row: "{name} trennen",
    title: "{name} trennen?",
    detail: "Der Agent antwortet dort nicht mehr. Seine Personen und Orte werden vergessen."
  },
  requests: {
    section: "Anfragen"
  },
  people: {
    section: "Personen",
    direct: "Direktchat",
    refused: "Abgelehnt"
  },
  places: {
    section: "Kanäle und Gruppen",
    none: "Keine geöffnet",
    members: "Wer mit dem Agenten sprechen darf",
    listed: "Personen, die du erlaubst",
    everyone: "Alle dort",
    warning: "Wer dort schreiben kann, lässt den Agenten auf diesem Computer arbeiten.",
    post: "Der Agent darf dort von sich aus schreiben",
    posts: "Schreibt von sich aus",
    pick: "Kanal oder Gruppe auswählen",
    empty: "Der Bot sieht noch keinen Kanal und keine Gruppe."
  },
  link: {
    title: "{name} verknüpfen",
    check: "Bestätige nur, wenn {name} dieselben Ziffern zeigt",
    asked: "Öffne nur einen Link, den du selbst angefordert hast.",
    code: "Oder sende diesen Code an den Bot",
    waiting: "Warten auf deine Bestätigung in {name}…",
    done: "Verknüpft: {label}",
    expired: "Dieser Link ist abgelaufen."
  },
  claim: {
    title: "Eigentümer werden",
    send: "Sende diesen Code an den Bot",
    sendTo: "Sende diesen Code an {bot}",
    waiting: "Warten auf den Code…",
    done: "{name} ist Eigentümer",
    expired: "Dieser Code ist abgelaufen."
  },
  action: {
    connect: "Verbinden",
    cancel: "Abbrechen",
    close: "Schließen",
    save: "Speichern",
    open: "{name} öffnen",
    openGroup: "Gruppe verknüpfen",
    openDirect: "Direktchat öffnen",
    link: "Verknüpfen",
    unlink: "Verknüpfung mit {name} lösen",
    claim: "Code anzeigen",
    change: "Ändern",
    replace: "Ersetzen",
    disconnect: "Trennen",
    allow: "{name} erlauben",
    refuse: "{name} ablehnen",
    forget: "{name} entfernen",
    edit: "{name} ändern",
    add: "Hinzufügen",
    remove: "Entfernen",
    more: "Mehr anzeigen",
    again: "Neu beginnen",
    copy: "Kopieren",
    copied: "Kopiert"
  },
  error: {
    person_required: "Melde dich dafür an.",
    not_found: "Diese Verbindung gibt es nicht mehr.",
    invalid: "Etwas fehlt oder stimmt in deinen Angaben nicht.",
    bot_refused: "Diese Zugangsdaten wurden abgelehnt. Prüfe, ob du sie vollständig kopiert hast.",
    bot_unreachable: "{name} ist gerade nicht erreichbar.",
    host_closed: "Timon lässt dieses Plugin {name} noch nicht erreichen. Erlaube es auf der Seite des Plugins und versuche es erneut.",
    bot_taken: "Eine andere Verbindung nutzt diesen Bot bereits.",
    bot_other: "Diese Zugangsdaten gehören zu einem anderen Bot. Füge für ihn eine Verbindung hinzu.",
    official_off: "Die Timon-App ist für {name} noch nicht verfügbar.",
    relay_unreachable: "Das Relay von Timon ist gerade nicht erreichbar.",
    relay_busy: "Zu viele Anfragen. Warte einen Moment.",
    failed: "Das hat nicht funktioniert. Die Details stehen im Protokoll von Timon."
  }
};

// ../../packages/messaging-kit/locales/en.json
var en_default = {
  chat: {
    claimed: "You are now the owner of this connection. Write to me whenever you like.",
    requested: "Your request was passed on. You can write here once it is accepted in Timon.",
    nothingToStop: "Nothing is running here.",
    needsTimon: "The agent is waiting for an answer in Timon.",
    settled: "Already settled in Timon.",
    closed: "This question is closed.",
    notYours: "This choice is not yours to make.",
    typeNumber: "Reply with the number of your choice.",
    typeNumbers: "Reply with the numbers of your choices, for example 1, 3.",
    ownWords: "You can also reply in your own words.",
    done: "Confirm",
    allow: "Allow once",
    deny: "Deny",
    filesSkipped: "Not read: {names}. A message can carry 10 files and 18 MB.",
    failed: "The agent could not answer. The details are in Timon."
  },
  mode: {
    title: "Connect {name}",
    another: "Add a connection",
    official: "Timon app",
    officialHint: "One click, through Timon's relay",
    own: "Your own bot",
    ownHint: "Direct, without our servers",
    checking: "Checking…",
    off: "The Timon app is not available for {name} yet.",
    unreachable: "Timon's relay cannot be reached right now."
  },
  state: {
    row: "Receive messages",
    connecting: "Connecting…",
    online: "Connected",
    error: "Cannot connect",
    off: "Off"
  },
  agent: {
    row: "Agent that answers",
    choose: "Choose an agent"
  },
  owner: {
    row: "Owner",
    none: "Nobody yet"
  },
  chats: {
    section: "Linked to",
    none: "Nothing yet",
    offline: "The relay is not answering"
  },
  key: {
    row: "Bot credentials",
    kept: "In the vault"
  },
  leave: {
    row: "Disconnect {name}",
    title: "Disconnect {name}?",
    detail: "The agent stops answering there. Its people and places are forgotten."
  },
  requests: {
    section: "Requests"
  },
  people: {
    section: "People",
    direct: "Direct chat",
    refused: "Refused"
  },
  places: {
    section: "Channels and groups",
    none: "None opened",
    members: "Who can talk to the agent",
    listed: "People you allow",
    everyone: "Everyone there",
    warning: "Anyone who can write there will put the agent to work on this computer.",
    post: "The agent may write there on its own",
    posts: "Writes on its own",
    pick: "Choose a channel or a group",
    empty: "The bot sees no channel or group yet."
  },
  link: {
    title: "Link {name}",
    check: "Confirm only if {name} shows these same digits",
    asked: "Only open a link you asked for.",
    code: "Or send this code to the bot",
    waiting: "Waiting for you to confirm in {name}…",
    done: "Linked: {label}",
    expired: "This link has expired."
  },
  claim: {
    title: "Become the owner",
    send: "Send this code to the bot",
    sendTo: "Send this code to {bot}",
    waiting: "Waiting for the code…",
    done: "{name} is the owner",
    expired: "This code has expired."
  },
  action: {
    connect: "Connect",
    cancel: "Cancel",
    close: "Close",
    save: "Save",
    open: "Open {name}",
    openGroup: "Link a group",
    openDirect: "Open the direct chat",
    link: "Link",
    unlink: "Unlink {name}",
    claim: "Show the code",
    change: "Change",
    replace: "Replace",
    disconnect: "Disconnect",
    allow: "Allow {name}",
    refuse: "Refuse {name}",
    forget: "Remove {name}",
    edit: "Change {name}",
    add: "Add",
    remove: "Remove",
    more: "Show more",
    again: "Start again",
    copy: "Copy",
    copied: "Copied"
  },
  error: {
    person_required: "Sign in to do this.",
    not_found: "This connection no longer exists.",
    invalid: "Something is missing or wrong in what you entered.",
    bot_refused: "These credentials were refused. Check that you copied them whole.",
    bot_unreachable: "{name} cannot be reached right now.",
    host_closed: "Timon does not let this plugin reach {name} yet. Allow it on the plugin's page, then try again.",
    bot_taken: "Another connection already uses this bot.",
    bot_other: "These credentials belong to another bot. Add a connection for it.",
    official_off: "The Timon app is not available for {name} yet.",
    relay_unreachable: "Timon's relay cannot be reached right now.",
    relay_busy: "Too many requests. Wait a moment.",
    failed: "This did not work. The details are in Timon's log."
  }
};

// ../../packages/messaging-kit/locales/es.json
var es_default = {
  chat: {
    claimed: "Ahora eres el propietario de esta conexión. Escríbeme cuando quieras.",
    requested: "Tu solicitud se ha transmitido. Podrás escribir aquí cuando se acepte en Timon.",
    nothingToStop: "No hay nada en curso aquí.",
    needsTimon: "El agente espera una respuesta en Timon.",
    settled: "Ya resuelto en Timon.",
    closed: "Esta pregunta está cerrada.",
    notYours: "Esta decisión no te corresponde.",
    typeNumber: "Responde con el número de tu opción.",
    typeNumbers: "Responde con los números de tus opciones, por ejemplo 1, 3.",
    ownWords: "También puedes responder con tus palabras.",
    done: "Confirmar",
    allow: "Permitir una vez",
    deny: "Denegar",
    filesSkipped: "Sin leer: {names}. Un mensaje admite 10 archivos y 18 MB.",
    failed: "El agente no pudo responder. Los detalles están en Timon."
  },
  mode: {
    title: "Conectar {name}",
    another: "Añadir una conexión",
    official: "App de Timon",
    officialHint: "Con un clic, a través del relé de Timon",
    own: "Tu propio bot",
    ownHint: "Directo, sin nuestros servidores",
    checking: "Comprobando…",
    off: "La app de Timon aún no está disponible para {name}.",
    unreachable: "No se puede contactar con el relé de Timon ahora mismo."
  },
  state: {
    row: "Recibir mensajes",
    connecting: "Conectando…",
    online: "Conectado",
    error: "No se puede conectar",
    off: "Desactivado"
  },
  agent: {
    row: "Agente que responde",
    choose: "Elegir un agente"
  },
  owner: {
    row: "Propietario",
    none: "Nadie por ahora"
  },
  chats: {
    section: "Vinculado a",
    none: "Nada por ahora",
    offline: "El relé no responde"
  },
  key: {
    row: "Credenciales del bot",
    kept: "En la caja fuerte"
  },
  leave: {
    row: "Desconectar {name}",
    title: "¿Desconectar {name}?",
    detail: "El agente deja de responder allí. Se olvidan sus personas y lugares."
  },
  requests: {
    section: "Solicitudes"
  },
  people: {
    section: "Personas",
    direct: "Chat directo",
    refused: "Rechazado"
  },
  places: {
    section: "Canales y grupos",
    none: "Ninguno abierto",
    members: "Quién puede hablar con el agente",
    listed: "Las personas que permitas",
    everyone: "Todos los miembros",
    warning: "Cualquiera que pueda escribir allí hará trabajar al agente en este ordenador.",
    post: "El agente puede escribir allí por su cuenta",
    posts: "Escribe por su cuenta",
    pick: "Elegir un canal o un grupo",
    empty: "El bot aún no ve ningún canal ni grupo."
  },
  link: {
    title: "Vincular {name}",
    check: "Confirma solo si {name} muestra estas mismas cifras",
    asked: "Abre solo un enlace que hayas pedido tú.",
    code: "O envía este código al bot",
    waiting: "Esperando tu confirmación en {name}…",
    done: "Vinculado: {label}",
    expired: "Este enlace ha caducado."
  },
  claim: {
    title: "Ser el propietario",
    send: "Envía este código al bot",
    sendTo: "Envía este código a {bot}",
    waiting: "Esperando el código…",
    done: "{name} es el propietario",
    expired: "Este código ha caducado."
  },
  action: {
    connect: "Conectar",
    cancel: "Cancelar",
    close: "Cerrar",
    save: "Guardar",
    open: "Abrir {name}",
    openGroup: "Vincular un grupo",
    openDirect: "Abrir el chat directo",
    link: "Vincular",
    unlink: "Desvincular {name}",
    claim: "Mostrar el código",
    change: "Cambiar",
    replace: "Reemplazar",
    disconnect: "Desconectar",
    allow: "Permitir a {name}",
    refuse: "Rechazar a {name}",
    forget: "Quitar {name}",
    edit: "Modificar {name}",
    add: "Añadir",
    remove: "Quitar",
    more: "Mostrar más",
    again: "Empezar de nuevo",
    copy: "Copiar",
    copied: "Copiado"
  },
  error: {
    person_required: "Inicia sesión para hacer esto.",
    not_found: "Esta conexión ya no existe.",
    invalid: "Falta algo o hay un dato incorrecto.",
    bot_refused: "Se han rechazado estas credenciales. Comprueba que las copiaste enteras.",
    bot_unreachable: "No se puede contactar con {name} ahora mismo.",
    host_closed: "Timon aún no permite que este plugin acceda a {name}. Autorízalo en la página del plugin y vuelve a intentarlo.",
    bot_taken: "Otra conexión ya usa este bot.",
    bot_other: "Estas credenciales son de otro bot. Añade una conexión para él.",
    official_off: "La app de Timon aún no está disponible para {name}.",
    relay_unreachable: "No se puede contactar con el relé de Timon ahora mismo.",
    relay_busy: "Demasiadas solicitudes. Espera un momento.",
    failed: "No ha funcionado. Los detalles están en el registro de Timon."
  }
};

// ../../packages/messaging-kit/locales/fr.json
var fr_default = {
  chat: {
    claimed: "Vous êtes maintenant propriétaire de cette connexion. Écrivez-moi quand vous voulez.",
    requested: "Votre demande est transmise. Vous pourrez écrire ici dès qu'elle sera acceptée dans Timon.",
    nothingToStop: "Rien n'est en cours ici.",
    needsTimon: "L'agent attend une réponse dans Timon.",
    settled: "Déjà réglé dans Timon.",
    closed: "Cette question est close.",
    notYours: "Ce choix ne vous revient pas.",
    typeNumber: "Répondez par le numéro de votre choix.",
    typeNumbers: "Répondez par les numéros de vos choix, par exemple 1, 3.",
    ownWords: "Vous pouvez aussi répondre avec vos mots.",
    done: "Confirmer",
    allow: "Autoriser une fois",
    deny: "Refuser",
    filesSkipped: "Non lu : {names}. Un message peut porter 10 fichiers et 18 Mo.",
    failed: "L'agent n'a pas pu répondre. Le détail est dans Timon."
  },
  mode: {
    title: "Connecter {name}",
    another: "Ajouter une connexion",
    official: "App Timon",
    officialHint: "En un clic, par le relais de Timon",
    own: "Votre propre bot",
    ownHint: "En direct, sans passer par nos serveurs",
    checking: "Vérification…",
    off: "L'app Timon n'est pas encore disponible pour {name}.",
    unreachable: "Le relais de Timon est injoignable pour le moment."
  },
  state: {
    row: "Recevoir les messages",
    connecting: "Connexion…",
    online: "Connecté",
    error: "Connexion impossible",
    off: "Désactivé"
  },
  agent: {
    row: "Agent qui répond",
    choose: "Choisir un agent"
  },
  owner: {
    row: "Propriétaire",
    none: "Personne pour l'instant"
  },
  chats: {
    section: "Relié à",
    none: "Rien pour l'instant",
    offline: "Le relais ne répond pas"
  },
  key: {
    row: "Identifiants du bot",
    kept: "Dans le coffre"
  },
  leave: {
    row: "Déconnecter {name}",
    title: "Déconnecter {name} ?",
    detail: "L'agent cesse d'y répondre. Ses personnes et ses lieux sont oubliés."
  },
  requests: {
    section: "Demandes"
  },
  people: {
    section: "Personnes",
    direct: "Conversation directe",
    refused: "Refusé"
  },
  places: {
    section: "Salons et groupes",
    none: "Aucun ouvert",
    members: "Qui peut parler à l'agent",
    listed: "Les personnes autorisées",
    everyone: "Tous les membres",
    warning: "Toute personne qui peut y écrire fera travailler l'agent sur cet ordinateur.",
    post: "L'agent peut y écrire de lui-même",
    posts: "Écrit de lui-même",
    pick: "Choisir un salon ou un groupe",
    empty: "Le bot ne voit encore aucun salon ni groupe."
  },
  link: {
    title: "Relier {name}",
    check: "Ne confirmez que si {name} montre ces mêmes chiffres",
    asked: "N'ouvrez qu'un lien que vous avez demandé.",
    code: "Ou envoyez ce code au bot",
    waiting: "En attente de votre confirmation dans {name}…",
    done: "Relié : {label}",
    expired: "Ce lien a expiré."
  },
  claim: {
    title: "Devenir propriétaire",
    send: "Envoyez ce code au bot",
    sendTo: "Envoyez ce code à {bot}",
    waiting: "En attente du code…",
    done: "{name} est propriétaire",
    expired: "Ce code a expiré."
  },
  action: {
    connect: "Connecter",
    cancel: "Annuler",
    close: "Fermer",
    save: "Enregistrer",
    open: "Ouvrir {name}",
    openGroup: "Relier un groupe",
    openDirect: "Ouvrir la conversation directe",
    link: "Relier",
    unlink: "Délier {name}",
    claim: "Afficher le code",
    change: "Changer",
    replace: "Remplacer",
    disconnect: "Déconnecter",
    allow: "Autoriser {name}",
    refuse: "Refuser {name}",
    forget: "Retirer {name}",
    edit: "Modifier {name}",
    add: "Ajouter",
    remove: "Retirer",
    more: "Afficher la suite",
    again: "Recommencer",
    copy: "Copier",
    copied: "Copié"
  },
  error: {
    person_required: "Connectez-vous pour faire cela.",
    not_found: "Cette connexion n'existe plus.",
    invalid: "Il manque quelque chose, ou une valeur est incorrecte.",
    bot_refused: "Ces identifiants sont refusés. Vérifiez que vous les avez copiés en entier.",
    bot_unreachable: "{name} est injoignable pour le moment.",
    host_closed: "Timon ne laisse pas encore ce plugin joindre {name}. Autorisez-le sur la page du plugin, puis réessayez.",
    bot_taken: "Une autre connexion utilise déjà ce bot.",
    bot_other: "Ces identifiants sont ceux d'un autre bot. Ajoutez une connexion pour lui.",
    official_off: "L'app Timon n'est pas encore disponible pour {name}.",
    relay_unreachable: "Le relais de Timon est injoignable pour le moment.",
    relay_busy: "Trop de demandes. Patientez un instant.",
    failed: "Cela n'a pas marché. Le détail est dans le journal de Timon."
  }
};

// ../../packages/messaging-kit/locales/it.json
var it_default = {
  chat: {
    claimed: "Ora questa connessione è tua. Scrivimi quando vuoi.",
    requested: "La tua richiesta è stata inoltrata. Potrai scrivere qui quando sarà accettata in Timon.",
    nothingToStop: "Qui non c'è nulla in corso.",
    needsTimon: "L'agente attende una risposta in Timon.",
    settled: "Già risolto in Timon.",
    closed: "Questa domanda è chiusa.",
    notYours: "Questa scelta non spetta a te.",
    typeNumber: "Rispondi con il numero della tua scelta.",
    typeNumbers: "Rispondi con i numeri delle tue scelte, per esempio 1, 3.",
    ownWords: "Puoi anche rispondere con parole tue.",
    done: "Conferma",
    allow: "Consenti una volta",
    deny: "Nega",
    filesSkipped: "Non letti: {names}. Un messaggio può contenere 10 file e 18 MB.",
    failed: "L'agente non ha potuto rispondere. I dettagli sono in Timon."
  },
  mode: {
    title: "Collega {name}",
    another: "Aggiungi una connessione",
    official: "App Timon",
    officialHint: "Con un clic, tramite il relay di Timon",
    own: "Il tuo bot",
    ownHint: "Diretto, senza i nostri server",
    checking: "Verifica in corso…",
    off: "L'app Timon non è ancora disponibile per {name}.",
    unreachable: "Il relay di Timon non è raggiungibile al momento."
  },
  state: {
    row: "Ricevi messaggi",
    connecting: "Connessione…",
    online: "Connesso",
    error: "Connessione impossibile",
    off: "Disattivato"
  },
  agent: {
    row: "Agente che risponde",
    choose: "Scegli un agente"
  },
  owner: {
    row: "Proprietario",
    none: "Ancora nessuno"
  },
  chats: {
    section: "Collegato a",
    none: "Ancora niente",
    offline: "Il relay non risponde"
  },
  key: {
    row: "Credenziali del bot",
    kept: "Nella cassaforte"
  },
  leave: {
    row: "Scollega {name}",
    title: "Scollegare {name}?",
    detail: "L'agente smette di rispondere lì. Le sue persone e i suoi luoghi vengono dimenticati."
  },
  requests: {
    section: "Richieste"
  },
  people: {
    section: "Persone",
    direct: "Chat diretta",
    refused: "Rifiutato"
  },
  places: {
    section: "Canali e gruppi",
    none: "Nessuno aperto",
    members: "Chi può parlare con l'agente",
    listed: "Le persone che autorizzi",
    everyone: "Tutti i membri",
    warning: "Chiunque possa scrivere lì farà lavorare l'agente su questo computer.",
    post: "L'agente può scrivere lì di sua iniziativa",
    posts: "Scrive di sua iniziativa",
    pick: "Scegli un canale o un gruppo",
    empty: "Il bot non vede ancora nessun canale o gruppo."
  },
  link: {
    title: "Collega {name}",
    check: "Conferma solo se {name} mostra queste stesse cifre",
    asked: "Apri solo un link che hai chiesto tu.",
    code: "Oppure invia questo codice al bot",
    waiting: "In attesa della tua conferma in {name}…",
    done: "Collegato: {label}",
    expired: "Questo link è scaduto."
  },
  claim: {
    title: "Diventa proprietario",
    send: "Invia questo codice al bot",
    sendTo: "Invia questo codice a {bot}",
    waiting: "In attesa del codice…",
    done: "{name} è il proprietario",
    expired: "Questo codice è scaduto."
  },
  action: {
    connect: "Collega",
    cancel: "Annulla",
    close: "Chiudi",
    save: "Salva",
    open: "Apri {name}",
    openGroup: "Collega un gruppo",
    openDirect: "Apri la chat diretta",
    link: "Collega",
    unlink: "Scollega {name}",
    claim: "Mostra il codice",
    change: "Cambia",
    replace: "Sostituisci",
    disconnect: "Scollega",
    allow: "Autorizza {name}",
    refuse: "Rifiuta {name}",
    forget: "Rimuovi {name}",
    edit: "Modifica {name}",
    add: "Aggiungi",
    remove: "Rimuovi",
    more: "Mostra altri",
    again: "Ricomincia",
    copy: "Copia",
    copied: "Copiato"
  },
  error: {
    person_required: "Accedi per farlo.",
    not_found: "Questa connessione non esiste più.",
    invalid: "Manca qualcosa o un valore non è corretto.",
    bot_refused: "Queste credenziali sono state rifiutate. Controlla di averle copiate per intero.",
    bot_unreachable: "{name} non è raggiungibile al momento.",
    host_closed: "Timon non permette ancora a questo plugin di raggiungere {name}. Autorizzalo nella pagina del plugin, poi riprova.",
    bot_taken: "Un'altra connessione usa già questo bot.",
    bot_other: "Queste credenziali sono di un altro bot. Aggiungi una connessione per quello.",
    official_off: "L'app Timon non è ancora disponibile per {name}.",
    relay_unreachable: "Il relay di Timon non è raggiungibile al momento.",
    relay_busy: "Troppe richieste. Attendi un momento.",
    failed: "Non ha funzionato. I dettagli sono nel registro di Timon."
  }
};

// ../../packages/messaging-kit/locales/ja.json
var ja_default = {
  chat: {
    claimed: "あなたがこの接続のオーナーになりました。いつでもメッセージを送ってください。",
    requested: "リクエストを伝えました。Timon で承認されると、ここに書き込めるようになります。",
    nothingToStop: "ここでは何も実行されていません。",
    needsTimon: "エージェントは Timon での回答を待っています。",
    settled: "すでに Timon で対応済みです。",
    closed: "この質問は終了しました。",
    notYours: "この選択はあなたには行えません。",
    typeNumber: "選択肢の番号で返信してください。",
    typeNumbers: "選択肢の番号で返信してください（例: 1, 3）。",
    ownWords: "自分の言葉で返信することもできます。",
    done: "確定",
    allow: "今回のみ許可",
    deny: "拒否",
    filesSkipped: "読み取れませんでした: {names}。1 件のメッセージに添付できるのは 10 ファイル、18 MB までです。",
    failed: "エージェントは回答できませんでした。詳細は Timon にあります。"
  },
  mode: {
    title: "{name} を接続",
    another: "接続を追加",
    official: "Timon アプリ",
    officialHint: "Timon のリレー経由でワンクリック",
    own: "自分のボット",
    ownHint: "当社のサーバーを介さず直接接続",
    checking: "確認中…",
    off: "Timon アプリは {name} ではまだ利用できません。",
    unreachable: "現在 Timon のリレーに接続できません。"
  },
  state: {
    row: "メッセージを受信",
    connecting: "接続中…",
    online: "接続済み",
    error: "接続できません",
    off: "オフ"
  },
  agent: {
    row: "応答するエージェント",
    choose: "エージェントを選択"
  },
  owner: {
    row: "オーナー",
    none: "まだいません"
  },
  chats: {
    section: "連携先",
    none: "まだありません",
    offline: "リレーが応答しません"
  },
  key: {
    row: "ボットの認証情報",
    kept: "保管庫に保存済み"
  },
  leave: {
    row: "{name} を切断",
    title: "{name} を切断しますか？",
    detail: "エージェントはそこでの応答を停止します。許可した人と場所の情報は削除されます。"
  },
  requests: {
    section: "リクエスト"
  },
  people: {
    section: "メンバー",
    direct: "ダイレクトチャット",
    refused: "拒否済み"
  },
  places: {
    section: "チャンネルとグループ",
    none: "開放中の場所はありません",
    members: "エージェントと話せる人",
    listed: "許可した人のみ",
    everyone: "参加者全員",
    warning: "そこに書き込める人は誰でも、このコンピューター上でエージェントを動かせます。",
    post: "エージェントが自発的に書き込める",
    posts: "自発的に書き込み",
    pick: "チャンネルまたはグループを選択",
    empty: "ボットが参加しているチャンネルやグループはまだありません。"
  },
  link: {
    title: "{name} を連携",
    check: "{name} に同じ数字が表示された場合のみ確認してください",
    asked: "自分で発行したリンクだけを開いてください。",
    code: "または、このコードをボットに送信",
    waiting: "{name} での確認を待っています…",
    done: "連携しました: {label}",
    expired: "このリンクは期限切れです。"
  },
  claim: {
    title: "オーナーになる",
    send: "このコードをボットに送信してください",
    sendTo: "このコードを {bot} に送信してください",
    waiting: "コードを待っています…",
    done: "{name} さんがオーナーです",
    expired: "このコードは期限切れです。"
  },
  action: {
    connect: "接続",
    cancel: "キャンセル",
    close: "閉じる",
    save: "保存",
    open: "{name} を開く",
    openGroup: "グループを連携",
    openDirect: "ダイレクトチャットを開く",
    link: "連携",
    unlink: "{name} の連携を解除",
    claim: "コードを表示",
    change: "変更",
    replace: "置き換え",
    disconnect: "切断",
    allow: "{name} を許可",
    refuse: "{name} を拒否",
    forget: "{name} を削除",
    edit: "{name} を変更",
    add: "追加",
    remove: "削除",
    more: "さらに表示",
    again: "やり直す",
    copy: "コピー",
    copied: "コピーしました"
  },
  error: {
    person_required: "この操作にはサインインが必要です。",
    not_found: "この接続はもう存在しません。",
    invalid: "入力内容に不足または誤りがあります。",
    bot_refused: "この認証情報は拒否されました。すべてコピーされているか確認してください。",
    bot_unreachable: "現在 {name} に接続できません。",
    host_closed: "このプラグインはまだ {name} への接続を許可されていません。プラグインのページで許可してから、もう一度お試しください。",
    bot_taken: "このボットは別の接続で使用中です。",
    bot_other: "この認証情報は別のボットのものです。そのボット用の接続を追加してください。",
    official_off: "Timon アプリは {name} ではまだ利用できません。",
    relay_unreachable: "現在 Timon のリレーに接続できません。",
    relay_busy: "リクエストが多すぎます。少しお待ちください。",
    failed: "うまくいきませんでした。詳細は Timon のログにあります。"
  }
};

// ../../packages/messaging-kit/locales/ko.json
var ko_default = {
  chat: {
    claimed: "이제 이 연결의 소유자입니다. 언제든지 메시지를 보내 주세요.",
    requested: "요청을 전달했습니다. Timon에서 승인되면 여기에 메시지를 쓸 수 있습니다.",
    nothingToStop: "여기서 진행 중인 작업이 없습니다.",
    needsTimon: "에이전트가 Timon에서 답변을 기다리고 있습니다.",
    settled: "이미 Timon에서 처리되었습니다.",
    closed: "이 질문은 종료되었습니다.",
    notYours: "이 선택은 할 수 없습니다.",
    typeNumber: "선택할 번호로 답장하세요.",
    typeNumbers: "선택할 번호들로 답장하세요. 예: 1, 3.",
    ownWords: "직접 작성해서 답장할 수도 있습니다.",
    done: "확인",
    allow: "한 번 허용",
    deny: "거부",
    filesSkipped: "읽지 못함: {names}. 메시지 하나에 파일 10개, 18MB까지 첨부할 수 있습니다.",
    failed: "에이전트가 답변하지 못했습니다. 자세한 내용은 Timon에 있습니다."
  },
  mode: {
    title: "{name} 연결",
    another: "연결 추가",
    official: "Timon 앱",
    officialHint: "Timon 릴레이를 통해 클릭 한 번으로",
    own: "내 봇",
    ownHint: "당사 서버를 거치지 않는 직접 연결",
    checking: "확인 중…",
    off: "Timon 앱은 아직 {name}에서 사용할 수 없습니다.",
    unreachable: "지금은 Timon 릴레이에 연결할 수 없습니다."
  },
  state: {
    row: "메시지 받기",
    connecting: "연결 중…",
    online: "연결됨",
    error: "연결할 수 없음",
    off: "꺼짐"
  },
  agent: {
    row: "답변하는 에이전트",
    choose: "에이전트 선택"
  },
  owner: {
    row: "소유자",
    none: "아직 없음"
  },
  chats: {
    section: "연동된 곳",
    none: "아직 없음",
    offline: "릴레이가 응답하지 않음"
  },
  key: {
    row: "봇 인증 정보",
    kept: "보관함에 저장됨"
  },
  leave: {
    row: "{name} 연결 해제",
    title: "{name} 연결을 해제할까요?",
    detail: "에이전트가 더 이상 그곳에서 답변하지 않습니다. 허용한 사람과 장소 정보도 삭제됩니다."
  },
  requests: {
    section: "요청"
  },
  people: {
    section: "사람",
    direct: "개인 채팅",
    refused: "거절됨"
  },
  places: {
    section: "채널 및 그룹",
    none: "열린 곳 없음",
    members: "에이전트와 대화할 수 있는 사람",
    listed: "내가 허용한 사람",
    everyone: "모든 구성원",
    warning: "그곳에 글을 쓸 수 있는 사람은 누구나 이 컴퓨터에서 에이전트를 작동시키게 됩니다.",
    post: "에이전트가 스스로 글을 쓸 수 있음",
    posts: "스스로 글을 씀",
    pick: "채널 또는 그룹 선택",
    empty: "아직 봇에게 보이는 채널이나 그룹이 없습니다."
  },
  link: {
    title: "{name} 연동",
    check: "{name}에 같은 숫자가 표시될 때만 확인하세요",
    asked: "직접 요청한 링크만 여세요.",
    code: "또는 이 코드를 봇에게 보내기",
    waiting: "{name}에서 확인을 기다리는 중…",
    done: "연동됨: {label}",
    expired: "만료된 링크입니다."
  },
  claim: {
    title: "소유자 되기",
    send: "이 코드를 봇에게 보내세요",
    sendTo: "이 코드를 {bot}에게 보내세요",
    waiting: "코드를 기다리는 중…",
    done: "{name} 님이 소유자입니다",
    expired: "만료된 코드입니다."
  },
  action: {
    connect: "연결",
    cancel: "취소",
    close: "닫기",
    save: "저장",
    open: "{name} 열기",
    openGroup: "그룹 연동",
    openDirect: "개인 채팅 열기",
    link: "연동",
    unlink: "{name} 연동 해제",
    claim: "코드 보기",
    change: "변경",
    replace: "교체",
    disconnect: "연결 해제",
    allow: "{name} 허용",
    refuse: "{name} 거절",
    forget: "{name} 제거",
    edit: "{name} 변경",
    add: "추가",
    remove: "제거",
    more: "더 보기",
    again: "다시 시작",
    copy: "복사",
    copied: "복사됨"
  },
  error: {
    person_required: "이 작업을 하려면 로그인하세요.",
    not_found: "더 이상 존재하지 않는 연결입니다.",
    invalid: "입력한 내용에 빠졌거나 잘못된 것이 있습니다.",
    bot_refused: "인증 정보가 거부되었습니다. 전체를 복사했는지 확인하세요.",
    bot_unreachable: "지금은 {name}에 연결할 수 없습니다.",
    host_closed: "이 플러그인은 아직 {name}에 연결할 수 없습니다. 플러그인 페이지에서 허용한 뒤 다시 시도하세요.",
    bot_taken: "다른 연결에서 이미 이 봇을 사용하고 있습니다.",
    bot_other: "다른 봇의 인증 정보입니다. 그 봇을 위한 연결을 추가하세요.",
    official_off: "Timon 앱은 아직 {name}에서 사용할 수 없습니다.",
    relay_unreachable: "지금은 Timon 릴레이에 연결할 수 없습니다.",
    relay_busy: "요청이 너무 많습니다. 잠시 기다려 주세요.",
    failed: "실패했습니다. 자세한 내용은 Timon 로그에 있습니다."
  }
};

// ../../packages/messaging-kit/locales/nl.json
var nl_default = {
  chat: {
    claimed: "Je bent nu eigenaar van deze verbinding. Schrijf me wanneer je wilt.",
    requested: "Je verzoek is doorgegeven. Je kunt hier schrijven zodra het in Timon is geaccepteerd.",
    nothingToStop: "Er loopt hier niets.",
    needsTimon: "De agent wacht op een antwoord in Timon.",
    settled: "Al afgehandeld in Timon.",
    closed: "Deze vraag is gesloten.",
    notYours: "Deze keuze is niet aan jou.",
    typeNumber: "Antwoord met het nummer van je keuze.",
    typeNumbers: "Antwoord met de nummers van je keuzes, bijvoorbeeld 1, 3.",
    ownWords: "Je kunt ook in je eigen woorden antwoorden.",
    done: "Bevestigen",
    allow: "Eén keer toestaan",
    deny: "Weigeren",
    filesSkipped: "Niet gelezen: {names}. Een bericht kan 10 bestanden en 18 MB bevatten.",
    failed: "De agent kon niet antwoorden. De details staan in Timon."
  },
  mode: {
    title: "{name} verbinden",
    another: "Verbinding toevoegen",
    official: "Timon-app",
    officialHint: "Eén klik, via de relay van Timon",
    own: "Je eigen bot",
    ownHint: "Rechtstreeks, zonder onze servers",
    checking: "Controleren…",
    off: "De Timon-app is nog niet beschikbaar voor {name}.",
    unreachable: "De relay van Timon is op dit moment niet bereikbaar."
  },
  state: {
    row: "Berichten ontvangen",
    connecting: "Verbinden…",
    online: "Verbonden",
    error: "Kan geen verbinding maken",
    off: "Uit"
  },
  agent: {
    row: "Agent die antwoordt",
    choose: "Kies een agent"
  },
  owner: {
    row: "Eigenaar",
    none: "Nog niemand"
  },
  chats: {
    section: "Gekoppeld aan",
    none: "Nog niets",
    offline: "De relay antwoordt niet"
  },
  key: {
    row: "Inloggegevens van de bot",
    kept: "In de kluis"
  },
  leave: {
    row: "{name} loskoppelen",
    title: "{name} loskoppelen?",
    detail: "De agent antwoordt daar niet meer. De personen en plaatsen worden vergeten."
  },
  requests: {
    section: "Verzoeken"
  },
  people: {
    section: "Personen",
    direct: "Privéchat",
    refused: "Geweigerd"
  },
  places: {
    section: "Kanalen en groepen",
    none: "Geen geopend",
    members: "Wie met de agent mag praten",
    listed: "Personen die je toestaat",
    everyone: "Iedereen daar",
    warning: "Iedereen die daar kan schrijven, zet de agent op deze computer aan het werk.",
    post: "De agent mag daar uit zichzelf schrijven",
    posts: "Schrijft uit zichzelf",
    pick: "Kies een kanaal of groep",
    empty: "De bot ziet nog geen kanaal of groep."
  },
  link: {
    title: "{name} koppelen",
    check: "Bevestig alleen als {name} dezelfde cijfers toont",
    asked: "Open alleen een link die je zelf hebt aangevraagd.",
    code: "Of stuur deze code naar de bot",
    waiting: "Wachten op je bevestiging in {name}…",
    done: "Gekoppeld: {label}",
    expired: "Deze link is verlopen."
  },
  claim: {
    title: "Eigenaar worden",
    send: "Stuur deze code naar de bot",
    sendTo: "Stuur deze code naar {bot}",
    waiting: "Wachten op de code…",
    done: "{name} is de eigenaar",
    expired: "Deze code is verlopen."
  },
  action: {
    connect: "Verbinden",
    cancel: "Annuleren",
    close: "Sluiten",
    save: "Opslaan",
    open: "{name} openen",
    openGroup: "Groep koppelen",
    openDirect: "Privéchat openen",
    link: "Koppelen",
    unlink: "{name} ontkoppelen",
    claim: "Code tonen",
    change: "Wijzigen",
    replace: "Vervangen",
    disconnect: "Loskoppelen",
    allow: "{name} toestaan",
    refuse: "{name} weigeren",
    forget: "{name} verwijderen",
    edit: "{name} wijzigen",
    add: "Toevoegen",
    remove: "Verwijderen",
    more: "Meer tonen",
    again: "Opnieuw beginnen",
    copy: "Kopiëren",
    copied: "Gekopieerd"
  },
  error: {
    person_required: "Log in om dit te doen.",
    not_found: "Deze verbinding bestaat niet meer.",
    invalid: "Er ontbreekt iets of er klopt iets niet in wat je hebt ingevuld.",
    bot_refused: "Deze gegevens zijn geweigerd. Controleer of je ze volledig hebt gekopieerd.",
    bot_unreachable: "{name} is op dit moment niet bereikbaar.",
    host_closed: "Timon laat deze plugin {name} nog niet bereiken. Sta het toe op de pagina van de plugin en probeer het opnieuw.",
    bot_taken: "Een andere verbinding gebruikt deze bot al.",
    bot_other: "Deze gegevens horen bij een andere bot. Voeg daarvoor een verbinding toe.",
    official_off: "De Timon-app is nog niet beschikbaar voor {name}.",
    relay_unreachable: "De relay van Timon is op dit moment niet bereikbaar.",
    relay_busy: "Te veel verzoeken. Wacht even.",
    failed: "Dit is niet gelukt. De details staan in het logboek van Timon."
  }
};

// ../../packages/messaging-kit/locales/pl.json
var pl_default = {
  chat: {
    claimed: "To połączenie należy teraz do Ciebie. Pisz do mnie, kiedy chcesz.",
    requested: "Twoja prośba została przekazana. Możesz tu pisać, gdy zostanie przyjęta w Timon.",
    nothingToStop: "Nic tu teraz nie działa.",
    needsTimon: "Agent czeka na odpowiedź w Timon.",
    settled: "Już rozstrzygnięte w Timon.",
    closed: "To pytanie jest zamknięte.",
    notYours: "Ta decyzja nie należy do Ciebie.",
    typeNumber: "Odpowiedz numerem wybranej opcji.",
    typeNumbers: "Odpowiedz numerami wybranych opcji, na przykład 1, 3.",
    ownWords: "Możesz też odpowiedzieć własnymi słowami.",
    done: "Potwierdź",
    allow: "Zezwól raz",
    deny: "Odmów",
    filesSkipped: "Nie odczytano: {names}. Wiadomość może zawierać 10 plików i 18 MB.",
    failed: "Agent nie mógł odpowiedzieć. Szczegóły są w Timon."
  },
  mode: {
    title: "Połącz {name}",
    another: "Dodaj połączenie",
    official: "Aplikacja Timon",
    officialHint: "Jednym kliknięciem, przez przekaźnik Timon",
    own: "Twój własny bot",
    ownHint: "Bezpośrednio, bez naszych serwerów",
    checking: "Sprawdzanie…",
    off: "Aplikacja Timon nie jest jeszcze dostępna dla {name}.",
    unreachable: "Przekaźnik Timon jest teraz nieosiągalny."
  },
  state: {
    row: "Odbieraj wiadomości",
    connecting: "Łączenie…",
    online: "Połączono",
    error: "Nie można połączyć",
    off: "Wyłączone"
  },
  agent: {
    row: "Agent, który odpowiada",
    choose: "Wybierz agenta"
  },
  owner: {
    row: "Właściciel",
    none: "Jeszcze nikt"
  },
  chats: {
    section: "Powiązano z",
    none: "Jeszcze nic",
    offline: "Przekaźnik nie odpowiada"
  },
  key: {
    row: "Dane dostępowe bota",
    kept: "W sejfie"
  },
  leave: {
    row: "Rozłącz {name}",
    title: "Rozłączyć {name}?",
    detail: "Agent przestanie tam odpowiadać. Jego osoby i miejsca zostaną zapomniane."
  },
  requests: {
    section: "Prośby"
  },
  people: {
    section: "Osoby",
    direct: "Czat bezpośredni",
    refused: "Odrzucono"
  },
  places: {
    section: "Kanały i grupy",
    none: "Brak otwartych",
    members: "Kto może rozmawiać z agentem",
    listed: "Osoby, którym zezwolisz",
    everyone: "Wszyscy członkowie",
    warning: "Każdy, kto może tam pisać, uruchomi pracę agenta na tym komputerze.",
    post: "Agent może tam pisać z własnej inicjatywy",
    posts: "Pisze z własnej inicjatywy",
    pick: "Wybierz kanał lub grupę",
    empty: "Bot nie widzi jeszcze żadnego kanału ani grupy."
  },
  link: {
    title: "Powiąż {name}",
    check: "Potwierdź tylko wtedy, gdy {name} pokazuje te same cyfry",
    asked: "Otwieraj tylko link, który pochodzi z Twojej prośby.",
    code: "Albo wyślij ten kod do bota",
    waiting: "Oczekiwanie na Twoje potwierdzenie w {name}…",
    done: "Powiązano: {label}",
    expired: "Ten link wygasł."
  },
  claim: {
    title: "Zostań właścicielem",
    send: "Wyślij ten kod do bota",
    sendTo: "Wyślij ten kod do {bot}",
    waiting: "Oczekiwanie na kod…",
    done: "Właściciel: {name}",
    expired: "Ten kod wygasł."
  },
  action: {
    connect: "Połącz",
    cancel: "Anuluj",
    close: "Zamknij",
    save: "Zapisz",
    open: "Otwórz {name}",
    openGroup: "Powiąż grupę",
    openDirect: "Otwórz czat bezpośredni",
    link: "Powiąż",
    unlink: "Usuń powiązanie z {name}",
    claim: "Pokaż kod",
    change: "Zmień",
    replace: "Zastąp",
    disconnect: "Rozłącz",
    allow: "Zezwól: {name}",
    refuse: "Odrzuć: {name}",
    forget: "Usuń: {name}",
    edit: "Zmień: {name}",
    add: "Dodaj",
    remove: "Usuń",
    more: "Pokaż więcej",
    again: "Zacznij od nowa",
    copy: "Kopiuj",
    copied: "Skopiowano"
  },
  error: {
    person_required: "Zaloguj się, aby to zrobić.",
    not_found: "To połączenie już nie istnieje.",
    invalid: "Czegoś brakuje lub wpisana wartość jest błędna.",
    bot_refused: "Te dane zostały odrzucone. Sprawdź, czy skopiowano je w całości.",
    bot_unreachable: "{name} jest teraz nieosiągalny.",
    host_closed: "Timon nie pozwala jeszcze tej wtyczce łączyć się z {name}. Zezwól na to na stronie wtyczki i spróbuj ponownie.",
    bot_taken: "Inne połączenie już używa tego bota.",
    bot_other: "Te dane należą do innego bota. Dodaj dla niego połączenie.",
    official_off: "Aplikacja Timon nie jest jeszcze dostępna dla {name}.",
    relay_unreachable: "Przekaźnik Timon jest teraz nieosiągalny.",
    relay_busy: "Zbyt wiele żądań. Poczekaj chwilę.",
    failed: "Nie udało się. Szczegóły są w dzienniku Timon."
  }
};

// ../../packages/messaging-kit/locales/pt-BR.json
var pt_BR_default = {
  chat: {
    claimed: "Agora esta conexão é sua. Escreva para mim quando quiser.",
    requested: "Seu pedido foi encaminhado. Você poderá escrever aqui assim que ele for aceito no Timon.",
    nothingToStop: "Não há nada em andamento aqui.",
    needsTimon: "O agente aguarda uma resposta no Timon.",
    settled: "Já resolvido no Timon.",
    closed: "Esta pergunta está encerrada.",
    notYours: "Esta escolha não cabe a você.",
    typeNumber: "Responda com o número da sua escolha.",
    typeNumbers: "Responda com os números das suas escolhas, por exemplo 1, 3.",
    ownWords: "Você também pode responder com suas palavras.",
    done: "Confirmar",
    allow: "Permitir uma vez",
    deny: "Negar",
    filesSkipped: "Não lidos: {names}. Uma mensagem pode ter 10 arquivos e 18 MB.",
    failed: "O agente não conseguiu responder. Os detalhes estão no Timon."
  },
  mode: {
    title: "Conectar {name}",
    another: "Adicionar uma conexão",
    official: "App do Timon",
    officialHint: "Em um clique, pelo relay do Timon",
    own: "Seu próprio bot",
    ownHint: "Direto, sem passar pelos nossos servidores",
    checking: "Verificando…",
    off: "O app do Timon ainda não está disponível para {name}.",
    unreachable: "O relay do Timon está inacessível no momento."
  },
  state: {
    row: "Receber mensagens",
    connecting: "Conectando…",
    online: "Conectado",
    error: "Não foi possível conectar",
    off: "Desativado"
  },
  agent: {
    row: "Agente que responde",
    choose: "Escolher um agente"
  },
  owner: {
    row: "Proprietário",
    none: "Ninguém ainda"
  },
  chats: {
    section: "Vinculado a",
    none: "Nada ainda",
    offline: "O relay não está respondendo"
  },
  key: {
    row: "Credenciais do bot",
    kept: "No cofre"
  },
  leave: {
    row: "Desconectar {name}",
    title: "Desconectar {name}?",
    detail: "O agente deixa de responder lá. As pessoas e os lugares dele são esquecidos."
  },
  requests: {
    section: "Pedidos"
  },
  people: {
    section: "Pessoas",
    direct: "Conversa direta",
    refused: "Recusado"
  },
  places: {
    section: "Canais e grupos",
    none: "Nenhum aberto",
    members: "Quem pode falar com o agente",
    listed: "As pessoas que você permitir",
    everyone: "Todos os membros",
    warning: "Qualquer pessoa que possa escrever lá fará o agente trabalhar neste computador.",
    post: "O agente pode escrever lá por conta própria",
    posts: "Escreve por conta própria",
    pick: "Escolher um canal ou grupo",
    empty: "O bot ainda não vê nenhum canal ou grupo."
  },
  link: {
    title: "Vincular {name}",
    check: "Confirme somente se {name} mostrar estes mesmos dígitos",
    asked: "Abra somente um link que você pediu.",
    code: "Ou envie este código ao bot",
    waiting: "Aguardando sua confirmação em {name}…",
    done: "Vinculado: {label}",
    expired: "Este link expirou."
  },
  claim: {
    title: "Tornar-se proprietário",
    send: "Envie este código ao bot",
    sendTo: "Envie este código para {bot}",
    waiting: "Aguardando o código…",
    done: "{name} é o proprietário",
    expired: "Este código expirou."
  },
  action: {
    connect: "Conectar",
    cancel: "Cancelar",
    close: "Fechar",
    save: "Salvar",
    open: "Abrir {name}",
    openGroup: "Vincular um grupo",
    openDirect: "Abrir a conversa direta",
    link: "Vincular",
    unlink: "Desvincular {name}",
    claim: "Mostrar o código",
    change: "Alterar",
    replace: "Substituir",
    disconnect: "Desconectar",
    allow: "Permitir {name}",
    refuse: "Recusar {name}",
    forget: "Remover {name}",
    edit: "Alterar {name}",
    add: "Adicionar",
    remove: "Remover",
    more: "Mostrar mais",
    again: "Recomeçar",
    copy: "Copiar",
    copied: "Copiado"
  },
  error: {
    person_required: "Entre na sua conta para fazer isso.",
    not_found: "Esta conexão não existe mais.",
    invalid: "Falta algo ou há um valor incorreto.",
    bot_refused: "Estas credenciais foram recusadas. Verifique se você as copiou por inteiro.",
    bot_unreachable: "{name} está inacessível no momento.",
    host_closed: "O Timon ainda não permite que este plugin acesse {name}. Autorize na página do plugin e tente de novo.",
    bot_taken: "Outra conexão já usa este bot.",
    bot_other: "Estas credenciais são de outro bot. Adicione uma conexão para ele.",
    official_off: "O app do Timon ainda não está disponível para {name}.",
    relay_unreachable: "O relay do Timon está inacessível no momento.",
    relay_busy: "Pedidos demais. Aguarde um momento.",
    failed: "Não funcionou. Os detalhes estão no registro do Timon."
  }
};

// ../../packages/messaging-kit/locales/zh-CN.json
var zh_CN_default = {
  chat: {
    claimed: "你现在是此连接的所有者。随时可以给我发消息。",
    requested: "你的请求已转达。在 Timon 中获准后，你就可以在这里发消息。",
    nothingToStop: "这里没有正在进行的任务。",
    needsTimon: "智能体正在 Timon 中等待答复。",
    settled: "已在 Timon 中处理。",
    closed: "此问题已关闭。",
    notYours: "你无权做出此选择。",
    typeNumber: "请回复所选项的编号。",
    typeNumbers: "请回复所选项的编号，例如 1, 3。",
    ownWords: "你也可以用自己的话回复。",
    done: "确认",
    allow: "允许一次",
    deny: "拒绝",
    filesSkipped: "未读取：{names}。每条消息最多可附带 10 个文件，共 18 MB。",
    failed: "智能体未能答复。详情请见 Timon。"
  },
  mode: {
    title: "连接 {name}",
    another: "添加连接",
    official: "Timon 应用",
    officialHint: "通过 Timon 中继一键连接",
    own: "你自己的机器人",
    ownHint: "直接连接，不经过我们的服务器",
    checking: "正在检查…",
    off: "Timon 应用暂不支持 {name}。",
    unreachable: "目前无法连接 Timon 中继。"
  },
  state: {
    row: "接收消息",
    connecting: "正在连接…",
    online: "已连接",
    error: "无法连接",
    off: "已关闭"
  },
  agent: {
    row: "负责答复的智能体",
    choose: "选择智能体"
  },
  owner: {
    row: "所有者",
    none: "暂无"
  },
  chats: {
    section: "已关联",
    none: "暂无",
    offline: "中继没有响应"
  },
  key: {
    row: "机器人凭据",
    kept: "已存入保险库"
  },
  leave: {
    row: "断开 {name}",
    title: "断开 {name}？",
    detail: "智能体将不再在那里答复，已允许的人员和位置也会被清除。"
  },
  requests: {
    section: "请求"
  },
  people: {
    section: "人员",
    direct: "私聊",
    refused: "已拒绝"
  },
  places: {
    section: "频道和群组",
    none: "尚未开放",
    members: "谁可以与智能体对话",
    listed: "你允许的人",
    everyone: "所有成员",
    warning: "任何能在那里发言的人都可以让智能体在这台电脑上工作。",
    post: "智能体可以主动在那里发言",
    posts: "主动发言",
    pick: "选择频道或群组",
    empty: "机器人还看不到任何频道或群组。"
  },
  link: {
    title: "关联 {name}",
    check: "仅当 {name} 显示相同数字时才确认",
    asked: "只打开你自己请求的链接。",
    code: "或将此代码发送给机器人",
    waiting: "正在等待你在 {name} 中确认…",
    done: "已关联：{label}",
    expired: "此链接已过期。"
  },
  claim: {
    title: "成为所有者",
    send: "将此代码发送给机器人",
    sendTo: "将此代码发送给 {bot}",
    waiting: "正在等待代码…",
    done: "{name} 是所有者",
    expired: "此代码已过期。"
  },
  action: {
    connect: "连接",
    cancel: "取消",
    close: "关闭",
    save: "保存",
    open: "打开 {name}",
    openGroup: "关联群组",
    openDirect: "打开私聊",
    link: "关联",
    unlink: "取消关联 {name}",
    claim: "显示代码",
    change: "更改",
    replace: "替换",
    disconnect: "断开",
    allow: "允许 {name}",
    refuse: "拒绝 {name}",
    forget: "移除 {name}",
    edit: "更改 {name}",
    add: "添加",
    remove: "移除",
    more: "显示更多",
    again: "重新开始",
    copy: "复制",
    copied: "已复制"
  },
  error: {
    person_required: "请先登录再执行此操作。",
    not_found: "此连接已不存在。",
    invalid: "你输入的内容有缺失或错误。",
    bot_refused: "凭据被拒绝。请检查是否已完整复制。",
    bot_unreachable: "目前无法连接 {name}。",
    host_closed: "Timon 尚未允许此插件访问 {name}。请在插件页面中允许，然后重试。",
    bot_taken: "另一个连接已在使用此机器人。",
    bot_other: "这些凭据属于另一个机器人。请为它添加一个连接。",
    official_off: "Timon 应用暂不支持 {name}。",
    relay_unreachable: "目前无法连接 Timon 中继。",
    relay_busy: "请求过多，请稍候。",
    failed: "操作失败。详情请见 Timon 日志。"
  }
};

// ../../packages/messaging-kit/src/client/strings.ts
var t = createTranslator({ de: de_default, en: en_default, es: es_default, fr: fr_default, it: it_default, ja: ja_default, ko: ko_default, nl: nl_default, pl: pl_default, "pt-BR": pt_BR_default, "zh-CN": zh_CN_default });

// ../../packages/messaging-kit/src/client/api.ts
var REASONS = [
  "person_required",
  "not_found",
  "invalid",
  "bot_refused",
  "bot_unreachable",
  "host_closed",
  "bot_taken",
  "bot_other",
  "official_off",
  "relay_unreachable",
  "relay_busy",
  "failed"
];
var sentence = (reason, name) => t(`error.${REASONS.find((known) => known === reason) ?? "failed"}`, { name });
function messagingApi({ pluginId, name, credentialError }) {
  const call = async (method, path, body) => {
    let response;
    try {
      response = await fetch(`/api/ui/plugins/${encodeURIComponent(pluginId)}${path}`, {
        method,
        cache: "no-store",
        ...body === void 0 ? {} : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }
      });
    } catch {
      throw new Error(sentence("failed", name));
    }
    const answer = await response.json().catch(() => null);
    if (!response.ok) {
      const { reason, error } = answer ?? {};
      const detail = reason === "bot_refused" && typeof error === "string" ? credentialError?.(error) : void 0;
      throw new Error(detail ?? sentence(reason, name));
    }
    return answer;
  };
  const one = (id) => `/connections/${encodeURIComponent(id)}`;
  return {
    list: () => call("GET", "/connections"),
    official: async () => (await call("GET", "/official")).availability,
    connect: async (input) => (await call("POST", "/connections", { ...input, language: getLocale() })).connection,
    change: async (id, patch) => {
      await call("PATCH", one(id), patch);
    },
    disconnect: async (id) => {
      await call("DELETE", one(id));
    },
    link: (id) => call("POST", `${one(id)}/link`, {}),
    unlink: async (id, route) => {
      await call("DELETE", `${one(id)}/routes/${encodeURIComponent(route)}`);
    }
  };
}
var POLL_MS = 5e3;
function useMessagingView(api) {
  const [state, setState] = useState({ error: null });
  const latest = useRef(0);
  const refresh = useCallback(async () => {
    const turn = ++latest.current;
    let view;
    let error = null;
    try {
      view = await api.list();
    } catch (cause) {
      error = cause.message;
    }
    if (turn === latest.current) setState((before) => ({ view: view ?? before.view, error }));
  }, [api]);
  useEffect(() => {
    void refresh();
    const timer = setInterval(() => {
      if (document.visibilityState !== "hidden") void refresh();
    }, POLL_MS);
    return () => {
      clearInterval(timer);
      latest.current++;
    };
  }, [refresh]);
  return { view: state.view, error: state.error, refresh };
}
function useAgentChoices() {
  const [agents, setAgents] = useState([]);
  useEffect(() => {
    let gone = false;
    void (async () => {
      try {
        const response = await sharedGet("/api/ui/agents");
        const { agents: rows } = await response.json();
        if (gone || !response.ok || !Array.isArray(rows)) return;
        setAgents(rows.flatMap(({ name, display_name: shown, ephemeral }) => typeof name === "string" && ephemeral !== true ? [{ name, label: typeof shown === "string" && shown.trim() ? shown.trim() : name }] : []));
      } catch {
      }
    })();
    return () => {
      gone = true;
    };
  }, []);
  return agents;
}
function useWatch(work, everyMs, active) {
  const latest = useRef(work);
  latest.current = work;
  useEffect(() => {
    if (!active) return;
    let gone = false;
    let timer;
    const turn = async () => {
      await latest.current().catch(() => void 0);
      if (!gone) timer = setTimeout(() => void turn(), everyMs);
    };
    timer = setTimeout(() => void turn(), everyMs);
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, [everyMs, active]);
}

// ../../packages/messaging-kit/src/client/dialogs.tsx
import { Fragment, createElement as createElement4, useEffect as useEffect2, useId, useRef as useRef3, useState as useState3 } from "react";
import { Button as Button2, Input as Input2, Label as Label2, Select as Select2, SelectContent as SelectContent2, SelectItem as SelectItem2, SelectTrigger as SelectTrigger2, SelectValue as SelectValue2, Switch } from "@timon/ui";

// ../../packages/messaging-kit/src/client/parts.tsx
import { createElement as createElement3, useRef as useRef2, useState as useState2 } from "react";
import { Button, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@timon/ui";
import { copyToClipboard, toast } from "@timon/system";
function useGesture() {
  const [busy, setBusy] = useState2(false);
  const running = useRef2(false);
  const run = async (work) => {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    try {
      await work();
      return true;
    } catch (error) {
      toast.error(error.message);
      return false;
    } finally {
      running.current = false;
      setBusy(false);
    }
  };
  return { busy, run };
}
function AgentSelect({ id, agents, value, disabled, onChange, className }) {
  const all = value && !agents.some(({ name }) => name === value) ? [...agents, { name: value, label: value }] : agents;
  return /* @__PURE__ */ createElement3(Select, { value, onValueChange: onChange, disabled }, /* @__PURE__ */ createElement3(SelectTrigger, { id, className, "aria-label": t("agent.row") }, /* @__PURE__ */ createElement3(SelectValue, { placeholder: t("agent.choose") })), /* @__PURE__ */ createElement3(SelectContent, null, all.map(({ name, label }) => /* @__PURE__ */ createElement3(SelectItem, { key: name, value: name }, label))));
}
function CopyField({ label, value }) {
  const [copied, setCopied] = useState2(false);
  const copy = async () => {
    if (!await copyToClipboard(value)) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const Icon2 = copied ? Check : Copy;
  const action = t(copied ? "action.copied" : "action.copy");
  return /* @__PURE__ */ createElement3("div", { className: "space-y-1.5" }, /* @__PURE__ */ createElement3(Label, { className: "text-[13px]" }, label), /* @__PURE__ */ createElement3("div", { className: "relative" }, /* @__PURE__ */ createElement3(Input, { readOnly: true, value, "aria-label": label, className: "pr-10 font-medium tabular-nums", onFocus: (event) => event.target.select() }), /* @__PURE__ */ createElement3(
    "button",
    {
      type: "button",
      className: "absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
      "aria-label": action,
      title: action,
      onClick: () => void copy()
    },
    /* @__PURE__ */ createElement3(Icon2, { "aria-hidden": true, className: "size-4" })
  )));
}
function Waiting({ children }) {
  return /* @__PURE__ */ createElement3("p", { role: "status", className: "m-0 flex items-center gap-2 text-[13px] text-muted-foreground" }, /* @__PURE__ */ createElement3(LoaderCircle, { "aria-hidden": true, className: "size-4 shrink-0 animate-spin motion-reduce:animate-none" }), /* @__PURE__ */ createElement3("span", { className: "min-w-0" }, children));
}
function Window({ title, onClose, children, footer }) {
  return /* @__PURE__ */ createElement3(Dialog, { open: true, onOpenChange: (open) => {
    if (!open) onClose();
  } }, /* @__PURE__ */ createElement3(DialogContent, { "aria-describedby": void 0, className: "outline-none", style: { maxWidth: "26rem" } }, /* @__PURE__ */ createElement3(DialogHeader, null, /* @__PURE__ */ createElement3(DialogTitle, { className: "break-words pr-6" }, title)), /* @__PURE__ */ createElement3("div", { className: "min-w-0 space-y-4" }, children), /* @__PURE__ */ createElement3(DialogFooter, { className: "gap-2" }, footer)));
}
function OpenLink({ href, children, variant = "default" }) {
  return /* @__PURE__ */ createElement3(Button, { asChild: true, variant }, /* @__PURE__ */ createElement3("a", { href, target: "_blank", rel: "noopener noreferrer" }, children));
}
function RowIcon({ icon: Icon2, label, disabled, onClick }) {
  return /* @__PURE__ */ createElement3(Button, { type: "button", size: "icon", variant: "ghost", className: "size-8 text-muted-foreground", "aria-label": label, title: label, disabled, onClick }, /* @__PURE__ */ createElement3(Icon2, { "aria-hidden": true, className: "size-4" }));
}

// ../../packages/messaging-kit/src/client/dialogs.tsx
var WATCH_MS = 1500;
function useSecretFields({ own }) {
  const [values, setValues] = useState3({});
  const prefix = useId();
  const fields = own?.fields ?? [];
  return {
    values,
    complete: fields.every(({ name }) => values[name]?.trim()),
    inputs: /* @__PURE__ */ createElement4(Fragment, null, own?.help ? /* @__PURE__ */ createElement4("a", { href: own.help.url, target: "_blank", rel: "noopener noreferrer", className: "inline-flex items-center gap-1 text-[13px] text-primary underline-offset-4 hover:underline" }, own.help.label, /* @__PURE__ */ createElement4(ExternalLink, { "aria-hidden": true, className: "size-3" })) : null, own?.help?.template ? /* @__PURE__ */ createElement4(CopyField, { ...own.help.template }) : null, fields.map(({ name, label, placeholder }) => /* @__PURE__ */ createElement4("div", { key: name, className: "space-y-1.5" }, /* @__PURE__ */ createElement4(Label2, { htmlFor: `${prefix}${name}`, className: "text-[13px]" }, label), /* @__PURE__ */ createElement4(
      Input2,
      {
        id: `${prefix}${name}`,
        type: "password",
        autoComplete: "off",
        spellCheck: false,
        placeholder,
        value: values[name] ?? "",
        onChange: (event) => {
          const { value } = event.target;
          setValues((before) => ({ ...before, [name]: value }));
        }
      }
    ))))
  };
}
function ConnectDialog({ screens, api, mode, agents, onClose, onConnected }) {
  const [chosen, setChosen] = useState3("");
  const agent = chosen || (agents.length === 1 ? agents[0].name : "");
  const secrets = useSecretFields(screens);
  const { busy, run } = useGesture();
  const form = useId();
  const ready = agent !== "" && (mode === "official" || secrets.complete);
  const submit = (event) => {
    event.preventDefault();
    if (ready) void run(async () => {
      onConnected(await api.connect({ mode, agent, ...mode === "own" ? { secrets: secrets.values } : {} }));
    });
  };
  return /* @__PURE__ */ createElement4(Window, { title: t("mode.title", { name: screens.name }), onClose, footer: /* @__PURE__ */ createElement4(Fragment, null, /* @__PURE__ */ createElement4(Button2, { type: "button", variant: "ghost", onClick: onClose }, t("action.cancel")), /* @__PURE__ */ createElement4(Button2, { type: "submit", form, disabled: !ready || busy }, t("action.connect"))) }, /* @__PURE__ */ createElement4("form", { id: form, className: "space-y-4", onSubmit: submit }, /* @__PURE__ */ createElement4("div", { className: "space-y-1.5" }, /* @__PURE__ */ createElement4(Label2, { htmlFor: `${form}agent`, className: "text-[13px]" }, t("agent.row")), /* @__PURE__ */ createElement4(AgentSelect, { id: `${form}agent`, agents, value: agent, disabled: busy, onChange: setChosen })), mode === "own" ? secrets.inputs : null, mode === "official" && screens.official?.notice ? /* @__PURE__ */ createElement4("div", { className: "space-y-1 text-[13px] text-muted-foreground", "data-official-notice": "" }, screens.official.notice.map((sentence2) => /* @__PURE__ */ createElement4("p", { key: sentence2, className: "m-0" }, sentence2))) : null));
}
function CredentialsDialog({ screens, api, connection, onClose }) {
  const secrets = useSecretFields(screens);
  const { busy, run } = useGesture();
  const form = useId();
  const submit = (event) => {
    event.preventDefault();
    if (secrets.complete) void run(async () => {
      await api.change(connection.id, { secrets: secrets.values });
      onClose();
    });
  };
  return /* @__PURE__ */ createElement4(Window, { title: t("key.row"), onClose, footer: /* @__PURE__ */ createElement4(Fragment, null, /* @__PURE__ */ createElement4(Button2, { type: "button", variant: "ghost", onClick: onClose }, t("action.cancel")), /* @__PURE__ */ createElement4(Button2, { type: "submit", form, disabled: !secrets.complete || busy }, t("action.save"))) }, /* @__PURE__ */ createElement4("form", { id: form, className: "space-y-4", onSubmit: submit }, secrets.inputs));
}
function useExpired(at) {
  const [expired, setExpired] = useState3(false);
  useEffect2(() => {
    setExpired(false);
    if (at === void 0) return;
    const timer = setTimeout(() => setExpired(true), Math.max(0, at - Date.now()));
    return () => clearTimeout(timer);
  }, [at]);
  return expired;
}
function useOpening(work, onClose) {
  const { run } = useGesture();
  const started = useRef3(false);
  const start = () => {
    void run(work).then((done) => {
      if (!done) onClose();
    });
  };
  useEffect2(() => {
    if (started.current) return;
    started.current = true;
    start();
  }, []);
  return start;
}
function LinkDialog({ screens, api, timon, connection, known, onClose, onLinked }) {
  const { name, official } = screens;
  const Scan = official?.scan;
  const [link, setLink] = useState3();
  const [before] = useState3(() => new Set(connection.relay?.routes.map(({ id }) => id)));
  const owned = Boolean(known?.access.owner);
  const start = useOpening(async () => {
    if (!owned) await timon.startClaim(connection.id);
    setLink(await api.link(connection.id));
  }, onClose);
  const expired = useExpired(link?.expiresAt);
  const made = connection.relay?.routes.find(({ id }) => !before.has(id));
  const next = useRef3({ onClose, onLinked });
  next.current = { onClose, onLinked };
  const route = made?.id;
  useEffect2(() => {
    if (route === void 0) return;
    if (owned) {
      next.current.onClose();
      return;
    }
    const timer = setTimeout(() => next.current.onLinked(), 2 * WATCH_MS);
    return () => clearTimeout(timer);
  }, [route, owned]);
  return /* @__PURE__ */ createElement4(Window, { title: t("link.title", { name }), onClose, footer: expired && !made ? /* @__PURE__ */ createElement4(Button2, { type: "button", onClick: () => {
    setLink(void 0);
    start();
  } }, t("action.again")) : link && !made ? /* @__PURE__ */ createElement4(Fragment, null, link.groupUrl ? /* @__PURE__ */ createElement4(OpenLink, { href: link.groupUrl, variant: "outline" }, t("action.openGroup")) : null, /* @__PURE__ */ createElement4(OpenLink, { href: link.url }, t("action.open", { name }))) : null }, made ? /* @__PURE__ */ createElement4("p", { role: "status", className: "m-0 text-[13px]" }, t("link.done", { label: made.label })) : expired ? /* @__PURE__ */ createElement4("p", { role: "status", className: "m-0 text-[13px]" }, t("link.expired")) : link ? /* @__PURE__ */ createElement4(Fragment, null, /* @__PURE__ */ createElement4("div", { className: "space-y-1 rounded-xl bg-muted px-4 py-3 text-center", "data-link-check": "" }, /* @__PURE__ */ createElement4("div", { className: "text-2xl font-semibold tabular-nums tracking-[0.2em]" }, link.check.slice(0, 3), " ", link.check.slice(3)), /* @__PURE__ */ createElement4("div", { className: "text-[13px]" }, t("link.check", { name })), /* @__PURE__ */ createElement4("div", { className: "text-xs text-muted-foreground" }, t("link.asked"))), Scan ? /* @__PURE__ */ createElement4(Scan, { url: link.url }) : null, link.directUrl && link.code ? /* @__PURE__ */ createElement4("div", { className: "space-y-2" }, /* @__PURE__ */ createElement4(CopyField, { label: t("link.code"), value: link.code }), /* @__PURE__ */ createElement4(OpenLink, { href: link.directUrl, variant: "outline" }, t("action.openDirect"))) : null, /* @__PURE__ */ createElement4(Waiting, null, t("link.waiting", { name })), official?.silent ? /* @__PURE__ */ createElement4("p", { className: "m-0 text-xs text-muted-foreground" }, official.silent) : null) : /* @__PURE__ */ createElement4(Waiting, null, t("mode.checking")));
}
function ClaimDialog({ screens, timon, connection, known, onClose }) {
  const [claim, setClaim] = useState3();
  const start = useOpening(async () => {
    setClaim(await timon.startClaim(connection.id));
  }, onClose);
  const expired = useExpired(claim?.expiresAt);
  useWatch(timon.refresh, WATCH_MS, claim !== void 0 && !expired);
  const waited = useRef3(false);
  const pending = known?.claimExpiresAt ?? null;
  const owner = known?.access.owner;
  if (claim && pending !== null) waited.current = true;
  const done = waited.current && pending === null && !expired && Boolean(owner);
  const bot = connection.bot?.name;
  const url = connection.bot?.url;
  return /* @__PURE__ */ createElement4(Window, { title: t("claim.title"), onClose, footer: done || !claim ? /* @__PURE__ */ createElement4(Button2, { type: "button", onClick: onClose }, t("action.close")) : expired ? /* @__PURE__ */ createElement4(Button2, { type: "button", onClick: () => {
    waited.current = false;
    setClaim(void 0);
    start();
  } }, t("action.again")) : url ? /* @__PURE__ */ createElement4(OpenLink, { href: url.replace("{code}", encodeURIComponent(claim.code)) }, screens.botLink ?? t("action.open", { name: screens.name })) : null }, done ? /* @__PURE__ */ createElement4("p", { role: "status", className: "m-0 text-[13px]" }, t("claim.done", { name: owner?.name ?? owner?.id ?? "" })) : expired ? /* @__PURE__ */ createElement4("p", { role: "status", className: "m-0 text-[13px]" }, t("claim.expired")) : claim ? /* @__PURE__ */ createElement4(Fragment, null, /* @__PURE__ */ createElement4(CopyField, { label: bot ? t("claim.sendTo", { bot }) : t("claim.send"), value: claim.code }), /* @__PURE__ */ createElement4(Waiting, null, t("claim.waiting"))) : /* @__PURE__ */ createElement4(Waiting, null, t("mode.checking")));
}
function PlaceDialog({ timon, connection, place, onClose }) {
  const [draft, setDraft] = useState3(place);
  const [found, setFound] = useState3();
  const { busy, run } = useGesture();
  const id = useId();
  const read = async (cursor) => {
    const page = await timon.availablePlaces(connection.id, cursor);
    setFound((before) => ({ places: [...before?.places ?? [], ...page.places.filter(({ kind }) => kind === "group")], ...page.cursor ? { cursor: page.cursor } : {} }));
  };
  useOpening(async () => {
    if (!place) await read();
  }, onClose);
  const open = new Set(connection.access.places.map((one) => one.id));
  const choices = found?.places.filter((one) => !open.has(one.id)) ?? [];
  const save = () => {
    if (draft) void run(async () => {
      await timon.setPlace(connection.id, draft);
      onClose();
    });
  };
  const remove = () => {
    if (place) void run(async () => {
      await timon.removePlace(connection.id, place.id);
      onClose();
    });
  };
  return /* @__PURE__ */ createElement4(Window, { title: draft ? draft.name || draft.id : t("places.pick"), onClose, footer: draft ? /* @__PURE__ */ createElement4(Fragment, null, place ? /* @__PURE__ */ createElement4(Button2, { type: "button", variant: "ghost", className: "text-destructive sm:mr-auto", disabled: busy, onClick: remove }, t("action.remove")) : null, /* @__PURE__ */ createElement4(Button2, { type: "button", disabled: busy, onClick: save }, t(place ? "action.save" : "action.add"))) : found?.cursor ? /* @__PURE__ */ createElement4(Button2, { type: "button", variant: "outline", disabled: busy, onClick: () => void run(() => read(found.cursor)) }, t("action.more")) : null }, draft ? /* @__PURE__ */ createElement4(Fragment, null, /* @__PURE__ */ createElement4("div", { className: "space-y-1.5" }, /* @__PURE__ */ createElement4(Label2, { htmlFor: `${id}members`, className: "text-[13px]" }, t("places.members")), /* @__PURE__ */ createElement4(Select2, { value: draft.members, onValueChange: (members) => setDraft({ ...draft, members: members === "everyone" ? "everyone" : "listed" }) }, /* @__PURE__ */ createElement4(SelectTrigger2, { id: `${id}members` }, /* @__PURE__ */ createElement4(SelectValue2, null)), /* @__PURE__ */ createElement4(SelectContent2, null, /* @__PURE__ */ createElement4(SelectItem2, { value: "listed" }, t("places.listed")), /* @__PURE__ */ createElement4(SelectItem2, { value: "everyone" }, t("places.everyone")))), draft.members === "everyone" ? /* @__PURE__ */ createElement4("p", { role: "note", className: "m-0 text-[13px] text-destructive" }, t("places.warning")) : null), connection.offers.posts ? /* @__PURE__ */ createElement4("label", { className: "flex cursor-pointer items-center justify-between gap-3 text-[13px]" }, /* @__PURE__ */ createElement4("span", { className: "min-w-0" }, t("places.post")), /* @__PURE__ */ createElement4(Switch, { checked: draft.post, "aria-label": t("places.post"), onCheckedChange: (post) => setDraft({ ...draft, post }) })) : null) : !found ? /* @__PURE__ */ createElement4(Waiting, null, t("mode.checking")) : choices.length === 0 && !found.cursor ? /* @__PURE__ */ createElement4("p", { className: "m-0 text-[13px] text-muted-foreground" }, t("places.empty")) : /* @__PURE__ */ createElement4("div", { className: "flex max-h-80 flex-col gap-0.5 overflow-auto rounded-xl bg-muted p-1" }, choices.map((one) => /* @__PURE__ */ createElement4(
    "button",
    {
      key: one.id,
      type: "button",
      className: "truncate rounded-lg px-3 py-2 text-left text-[13px] font-medium hover:bg-background/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
      onClick: () => setDraft({ ...one, members: "listed", post: false })
    },
    one.name || one.id
  ))));
}

// ../../packages/messaging-kit/src/client/settings.tsx
var TONES = { online: "ready", connecting: "action", error: "blocked", off: "off" };
function MessagingSettings(screens) {
  const { pluginId, name, credentialError } = screens;
  const api = useMemo(() => messagingApi({ pluginId, name, credentialError }), [pluginId, name, credentialError]);
  const { view, error, refresh } = useMessagingView(api);
  const timon = useMessagingConnections(pluginId);
  const agents = useAgentChoices();
  const [opened, setOpened] = useState4(null);
  const [adding, setAdding] = useState4(false);
  const close = useCallback2(() => setOpened(null), []);
  const readAgain = async () => {
    await Promise.all([refresh(), timon.refresh()]);
  };
  useWatch(readAgain, 1500, opened?.what === "link");
  if (!view) return error ? /* @__PURE__ */ createElement5("p", { role: "alert", className: "m-0 text-[13px] text-destructive" }, error) : null;
  const current = opened && "id" in opened ? view.connections.find(({ id }) => id === opened.id) : void 0;
  const known = current && timon.connections.find(({ id }) => id === current.id);
  const connected = (made) => {
    setAdding(false);
    void readAgain().then(() => setOpened({ what: made.mode === "official" ? "link" : "claim", id: made.id }));
  };
  return /* @__PURE__ */ createElement5("div", { className: "max-w-2xl space-y-8", "data-messaging-settings": pluginId }, view.connections.map((connection) => /* @__PURE__ */ createElement5(
    Connection,
    {
      key: connection.id,
      screens,
      api,
      timon,
      agents,
      connection,
      known: timon.connections.find(({ id }) => id === connection.id),
      onOpen: setOpened,
      readAgain
    }
  )), view.connections.length === 0 || adding ? /* @__PURE__ */ createElement5(Modes, { screens, api, modes: view.modes, another: adding, onChoose: (mode) => setOpened({ what: "connect", mode }) }) : /* @__PURE__ */ createElement5(Button3, { type: "button", variant: "ghost", size: "sm", onClick: () => setAdding(true) }, /* @__PURE__ */ createElement5(Plus, { "aria-hidden": true }), t("mode.another")), opened?.what === "connect" ? /* @__PURE__ */ createElement5(ConnectDialog, { screens, api, mode: opened.mode, agents, onClose: close, onConnected: connected }) : null, opened?.what === "link" && current ? /* @__PURE__ */ createElement5(LinkDialog, { key: current.id, screens, api, timon, connection: current, known, onClose: close, onLinked: () => setOpened({ what: "claim", id: current.id }) }) : null, opened?.what === "claim" && current ? /* @__PURE__ */ createElement5(ClaimDialog, { key: current.id, screens, timon, connection: current, known, onClose: close }) : null, opened?.what === "credentials" && current ? /* @__PURE__ */ createElement5(CredentialsDialog, { screens, api, connection: current, onClose: close }) : null, opened?.what === "place" && known ? /* @__PURE__ */ createElement5(PlaceDialog, { timon, connection: known, place: opened.place, onClose: close }) : null);
}
function Modes({ screens, api, modes, another, onChoose }) {
  const [official, setOfficial] = useState4("checking");
  useEffect3(() => {
    if (!modes.official) return;
    let gone = false;
    api.official().then((found) => {
      if (!gone) setOfficial(found === "none" ? "off" : found);
    }, () => {
      if (!gone) setOfficial("unreachable");
    });
    return () => {
      gone = true;
    };
  }, [api, modes.official]);
  const connect = (mode) => /* @__PURE__ */ createElement5(Button3, { type: "button", size: "sm", variant: "outline", className: "h-8", onClick: () => onChoose(mode), "data-connect": mode }, t("action.connect"));
  const status = official === "available" ? "officialHint" : official;
  const closed = !modes.own && (official === "off" || official === "unreachable");
  return /* @__PURE__ */ createElement5(ProviderSection, { title: another ? t("mode.another") : closed ? screens.name : t("mode.title", { name: screens.name }) }, modes.official ? /* @__PURE__ */ createElement5(ProviderSettingRow, { title: t("mode.official"), status: t(`mode.${status}`, { name: screens.name }), action: official === "available" ? connect("official") : void 0 }) : null, modes.own ? /* @__PURE__ */ createElement5(ProviderSettingRow, { title: t("mode.own"), status: t("mode.ownHint"), action: connect("own") }) : null);
}
function Connection({ screens, api, timon, agents, connection, known, onOpen, readAgain }) {
  const { busy, run } = useGesture();
  if (!known) return null;
  const { id, relay } = connection;
  const { access, offers, status } = known;
  const change = (work) => {
    void run(async () => {
      try {
        await work();
      } finally {
        await readAgain();
      }
    });
  };
  const small = (label, onClick) => /* @__PURE__ */ createElement5(Button3, { type: "button", size: "sm", variant: "outline", className: "h-8", disabled: busy, onClick }, label);
  const people = access.people.filter((person) => person.id !== access.owner?.id);
  const nameOf = (one) => one.name || one.id;
  const placeOf = (person) => person.place.kind === "direct" ? t("people.direct") : person.place.name || person.place.id;
  const decide = (person, decision) => change(() => timon.decide(id, { place: person.place.id, sender: person.id }, decision));
  const disconnect = async () => {
    if (await confirmAction({ title: t("leave.title", { name: screens.name }), description: t("leave.detail"), confirmLabel: t("action.disconnect"), destructive: true })) change(() => api.disconnect(id));
  };
  const state = known.enabled ? status.state : "off";
  const closed = known.enabled && relay?.off === true;
  const reachable = state !== "off" && !closed && (!relay || relay.routes.length > 0);
  const { owner } = access;
  const direct = screens.directOnly && offers.posts ? [
    ...owner ? [{ id: owner.id, name: owner.name ?? void 0, post: access.places.some((place) => place.id === owner.id && place.post) }] : [],
    ...access.places.filter((place) => place.post && place.id !== owner?.id)
  ] : [];
  return /* @__PURE__ */ createElement5("div", { className: "space-y-5", "data-messaging-connection": id }, /* @__PURE__ */ createElement5(ProviderSection, { title: connection.bot?.name ?? t("mode.official") }, /* @__PURE__ */ createElement5(
    ProviderSettingRow,
    {
      title: t("state.row"),
      status: closed ? t("mode.off", { name: screens.name }) : /* @__PURE__ */ createElement5(Fragment2, null, /* @__PURE__ */ createElement5(TonePill, { tone: TONES[state] }, t(`state.${state}`)), (state === "error" || state === "connecting") && status.reason ? /* @__PURE__ */ createElement5("span", { className: "block [overflow-wrap:anywhere]" }, status.reason) : null),
      action: /* @__PURE__ */ createElement5(Switch2, { checked: known.enabled, disabled: busy, "aria-label": t("state.row"), onCheckedChange: (enabled) => change(() => api.change(id, { enabled })) })
    }
  ), /* @__PURE__ */ createElement5(
    ProviderSettingRow,
    {
      title: t("agent.row"),
      action: /* @__PURE__ */ createElement5(AgentSelect, { agents, value: known.agent, disabled: busy, className: "h-8 w-36 text-xs sm:w-48", onChange: (agent) => change(() => api.change(id, { agent })) })
    }
  ), /* @__PURE__ */ createElement5(
    ProviderSettingRow,
    {
      title: t("owner.row"),
      status: access.owner ? nameOf(access.owner) : t("owner.none"),
      action: reachable ? small(t(access.owner ? "action.change" : "action.claim"), () => onOpen({ what: "claim", id })) : void 0
    }
  ), direct.map(({ id: place, name, post }) => /* @__PURE__ */ createElement5(
    ProviderSettingRow,
    {
      key: place,
      title: t("places.post"),
      status: place === owner?.id ? screens.directOnly?.posts : name || place,
      action: /* @__PURE__ */ createElement5(
        Switch2,
        {
          checked: post,
          disabled: busy,
          "aria-label": t("places.post"),
          onCheckedChange: (on) => change(() => timon.setPlace(id, { id: place, ...name ? { name } : {}, kind: "direct", members: "listed", post: on }))
        }
      )
    }
  )), connection.mode === "own" ? /* @__PURE__ */ createElement5(ProviderSettingRow, { title: t("key.row"), status: t("key.kept"), action: small(t("action.replace"), () => onOpen({ what: "credentials", id })) }) : null, /* @__PURE__ */ createElement5(
    ProviderSettingRow,
    {
      title: t("leave.row", { name: screens.name }),
      action: /* @__PURE__ */ createElement5(Button3, { type: "button", size: "sm", variant: "ghost", className: "h-8 text-destructive", disabled: busy, onClick: () => void disconnect() }, t("action.disconnect"))
    }
  )), relay ? /* @__PURE__ */ createElement5(ProviderSection, { title: t("chats.section"), actions: relay.online ? /* @__PURE__ */ createElement5(Button3, { type: "button", size: "sm", variant: "ghost", className: "h-7", onClick: () => onOpen({ what: "link", id }) }, /* @__PURE__ */ createElement5(Plus, { "aria-hidden": true }), t("action.link")) : void 0 }, relay.routes.length === 0 ? /* @__PURE__ */ createElement5(ProviderSettingRow, { title: /* @__PURE__ */ createElement5("span", { className: "font-normal text-muted-foreground" }, t(relay.online || relay.off ? "chats.none" : "chats.offline")) }) : relay.routes.map((route) => /* @__PURE__ */ createElement5(
    ProviderSettingRow,
    {
      key: route.id,
      title: /* @__PURE__ */ createElement5("span", { className: "truncate" }, route.label),
      action: /* @__PURE__ */ createElement5(RowIcon, { icon: Unlink, label: t("action.unlink", { name: route.label }), disabled: busy, onClick: () => change(() => api.unlink(id, route.id)) })
    }
  ))) : null, access.requests.length ? /* @__PURE__ */ createElement5(ProviderSection, { title: t("requests.section") }, access.requests.map((person) => /* @__PURE__ */ createElement5(ProviderSettingRow, { key: `${person.place.id} ${person.id}`, title: /* @__PURE__ */ createElement5("span", { className: "truncate" }, nameOf(person)), status: placeOf(person), action: /* @__PURE__ */ createElement5(Fragment2, null, /* @__PURE__ */ createElement5(RowIcon, { icon: Check, label: t("action.allow", { name: nameOf(person) }), disabled: busy, onClick: () => decide(person, "allow") }), /* @__PURE__ */ createElement5(RowIcon, { icon: X, label: t("action.refuse", { name: nameOf(person) }), disabled: busy, onClick: () => decide(person, "refuse") })) }))) : null, people.length || access.refused.length ? /* @__PURE__ */ createElement5(ProviderSection, { title: t("people.section") }, [...people.map((person) => ({ person, refused: false })), ...access.refused.map((person) => ({ person, refused: true }))].map(({ person, refused }) => /* @__PURE__ */ createElement5(
    ProviderSettingRow,
    {
      key: `${person.place.id} ${person.id}`,
      title: /* @__PURE__ */ createElement5("span", { className: "truncate" }, nameOf(person)),
      status: refused ? `${t("people.refused")} · ${placeOf(person)}` : placeOf(person),
      action: /* @__PURE__ */ createElement5(RowIcon, { icon: X, label: t("action.forget", { name: nameOf(person) }), disabled: busy, onClick: () => decide(person, "forget") })
    }
  ))) : null, offers.choosesPlaces && (access.owner || access.places.length > 0) && !screens.directOnly ? /* @__PURE__ */ createElement5(ProviderSection, { title: t("places.section"), actions: state === "online" ? /* @__PURE__ */ createElement5(Button3, { type: "button", size: "sm", variant: "ghost", className: "h-7", onClick: () => onOpen({ what: "place", id }) }, /* @__PURE__ */ createElement5(Plus, { "aria-hidden": true }), t("action.add")) : void 0 }, access.places.length === 0 ? /* @__PURE__ */ createElement5(ProviderSettingRow, { title: /* @__PURE__ */ createElement5("span", { className: "font-normal text-muted-foreground" }, t("places.none")) }) : access.places.map((place) => /* @__PURE__ */ createElement5(
    ProviderSettingRow,
    {
      key: place.id,
      title: /* @__PURE__ */ createElement5("span", { className: "truncate" }, nameOf(place)),
      status: [t(`places.${place.members}`), ...place.post ? [t("places.posts")] : []].join(" · "),
      action: /* @__PURE__ */ createElement5(RowIcon, { icon: Pencil, label: t("action.edit", { name: nameOf(place) }), disabled: busy, onClick: () => onOpen({ what: "place", id, place }) })
    }
  ))) : null);
}
export {
  MessagingSettings
};
