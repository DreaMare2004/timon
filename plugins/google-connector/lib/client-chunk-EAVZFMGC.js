import {
  GOOGLE_CONNECTOR_ROUTE,
  levelKey,
  serviceLevels,
  shownLevel
} from "/api/ui/plugin-bundles/google-connector/client-chunk-HRLPETO7.js";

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

// ../../app/node_modules/lucide-react/dist/esm/icons/chevron-right.js
var ChevronRight = createLucideIcon("ChevronRight", [
  ["path", { d: "m9 18 6-6-6-6", key: "mthhwq" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/calendar-days.js
var CalendarDays = createLucideIcon("CalendarDays", [
  ["path", { d: "M8 2v4", key: "1cmpym" }],
  ["path", { d: "M16 2v4", key: "4m81vk" }],
  ["rect", { width: "18", height: "18", x: "3", y: "4", rx: "2", key: "1hopcy" }],
  ["path", { d: "M3 10h18", key: "8toen8" }],
  ["path", { d: "M8 14h.01", key: "6423bh" }],
  ["path", { d: "M12 14h.01", key: "1etili" }],
  ["path", { d: "M16 14h.01", key: "1gbofw" }],
  ["path", { d: "M8 18h.01", key: "lrp35t" }],
  ["path", { d: "M12 18h.01", key: "mhygvu" }],
  ["path", { d: "M16 18h.01", key: "kzsmim" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/check.js
var Check = createLucideIcon("Check", [["path", { d: "M20 6 9 17l-5-5", key: "1gmf2c" }]]);

// ../../app/node_modules/lucide-react/dist/esm/icons/chevron-down.js
var ChevronDown = createLucideIcon("ChevronDown", [
  ["path", { d: "m6 9 6 6 6-6", key: "qrunsl" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/hard-drive.js
var HardDrive = createLucideIcon("HardDrive", [
  ["line", { x1: "22", x2: "2", y1: "12", y2: "12", key: "1y58io" }],
  [
    "path",
    {
      d: "M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z",
      key: "oot6mr"
    }
  ],
  ["line", { x1: "6", x2: "6.01", y1: "16", y2: "16", key: "sgf278" }],
  ["line", { x1: "10", x2: "10.01", y1: "16", y2: "16", key: "1l4acy" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/mail.js
var Mail = createLucideIcon("Mail", [
  ["rect", { width: "20", height: "16", x: "2", y: "4", rx: "2", key: "18n3k1" }],
  ["path", { d: "m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7", key: "1ocrg3" }]
]);

// src/strings.ts
import { createTranslator } from "@timon/ui";

// locales/de.json
var de_default = {
  name: "Google",
  title: "Google für Agenten",
  rowTitle: "Gmail, Kalender und Drive",
  breadcrumb: "Ort",
  breadcrumbRoot: "Konnektoren",
  levelFor: "Zugriff auf {service}",
  service: {
    gmail: "Gmail",
    calendar: "Kalender",
    drive: "Drive"
  },
  level: {
    none: "Aus",
    read: "Lesen",
    draft: "Entwürfe",
    organize: "Organisieren",
    edit: "Bearbeiten"
  },
  levelHint: {
    gmail: {
      none: "Kein Zugriff",
      read: "E-Mails suchen und lesen",
      draft: "Auch Entwürfe schreiben",
      organize: "Auch Labels vergeben, archivieren und in den Papierkorb legen"
    },
    calendar: {
      none: "Kein Zugriff",
      read: "Termine und freie Zeiten lesen",
      draft: "Auch Termine erstellen und ändern"
    },
    drive: {
      none: "Kein Zugriff",
      read: "Dateien suchen und lesen",
      draft: "Auch Dateien erstellen und ändern"
    }
  },
  status: {
    misconfigured: "Google-Client falsch konfiguriert",
    vaultOff: "Benötigt den Tresor für Geheimnisse",
    reconnect: "{count, plural, one {# Konto neu zu verbinden} other {# Konten neu zu verbinden}}",
    none: "Kein Konto verbunden",
    accounts: "{count, plural, one {# Konto verbunden} other {# Konten verbunden}}",
    testing: "Google verlangt alle 7 Tage eine neue Verbindung, solange der Zugriff von Timon geprüft wird"
  },
  section: {
    accounts: "Konten",
    access: "Zugriff",
    agents: "Agents",
    plugins: "Plugins",
    account: "Konto"
  },
  account: {
    connected: "Verbunden",
    partial: "Verbunden, mit weniger Zugriff als angefragt",
    noService: "Kein Dienst",
    gone: "Dieses Konto ist nicht mehr verbunden."
  },
  reconnect: {
    invalid_grant: "Neu verbinden nötig: Google hat den Zugriff beendet",
    no_refresh_token: "Neu verbinden nötig: Google hat keinen dauerhaften Zugriff gewährt",
    unauthorized: "Neu verbinden nötig: Google hat den Zugriff verweigert",
    client_changed: "Neu verbinden nötig: von einem anderen Timon-Build aus verbunden",
    generic: "Neu verbinden nötig"
  },
  state: {
    off: "Aus",
    notGranted: "Von Google nicht gewährt",
    partial: "Nur {level}, {asked} wurde nicht gewährt"
  },
  agents: {
    none: "Kein Agent",
    unavailable: "Von Google nicht gewährt",
    title: "Agenten mit {service} von {email}",
    noAgent: "Noch kein Agent, dem du es geben kannst."
  },
  plugins: {
    none: "Kein Plugin hat Zugriff",
    withdrawTitle: "{plugin} den Zugriff auf {email} entziehen?"
  },
  disconnect: {
    row: "Dieses Konto trennen",
    status: "Widerruft den Zugriff von Timon bei Google",
    title: "{email} trennen?",
    detail: "Google widerruft den Zugriff von Timon. Agenten verlieren Gmail, Kalender und Drive sofort, und was sie aus diesem Konto gelesen haben, wird aus Timon gelöscht. Zuvor daraus geschriebene Erinnerungen lassen sich nicht zurückverfolgen."
  },
  connect: {
    first: "Google-Konto verbinden",
    another: "Weiteres Konto verbinden",
    services: "Gmail, Kalender und Drive für deine Agenten",
    misconfigured: "Prüfe {setting}: Es enthält keinen gültigen Google-Client",
    vaultOff: "Schalte zuerst den Tresor für Geheimnisse ein",
    remote: "Google kehrt zu 127.0.0.1 zurück: Schließe den Vorgang auf dem Computer ab, auf dem Timon läuft."
  },
  consent: {
    title: "{plugin} bittet um ein Google-Konto",
    waiting: "Wartet auf deine Antwort",
    request: "Anfrage",
    plugin: "Plugin",
    account: "Konto",
    anyAccount: "Das Konto, das du bei Google wählst",
    gone: "Diese Anfrage ist abgelaufen oder wurde bereits beantwortet.",
    back: "Zurück zu den Konten",
    crumb: "Plugin-Anfrage"
  },
  action: {
    connect: "Verbinden",
    reconnect: "Neu verbinden",
    disconnect: "Trennen",
    choose: "Auswählen",
    withdraw: "Entziehen",
    authorize: "Autorisieren",
    decline: "Ablehnen",
    cancel: "Abbrechen",
    save: "Speichern"
  },
  toast: {
    connected: "Google-Konto verbunden",
    consentFailed: "Google wurde nicht verbunden: {error}",
    consentOpened: "Schließe den Vorgang bei Google im geöffneten Fenster ab",
    levelsSaved: "Zugriff aktualisiert",
    disconnected: "{email} getrennt",
    revocationPending: "{email} getrennt. Google war nicht erreichbar: Timon wird erneut versuchen, den Zugriff zu widerrufen.",
    agentsSaved: "Agenten mit {service} aktualisiert",
    agentsFailed: "Einige Agenten wurden nicht aktualisiert: {error}",
    withdrawn: "{plugin} hat keinen Zugriff mehr auf {email}",
    declined: "Anfrage von {plugin} abgelehnt",
    granted: "{plugin} hat jetzt Zugriff"
  },
  loading: "Wird geladen…",
  page: {
    unknown: "Für {path} ist keine Seite registriert.",
    loading: "Plugins werden geladen…"
  },
  unknownError: "Etwas ist schiefgelaufen."
};

// locales/en.json
var en_default = {
  name: "Google",
  title: "Google for agents",
  rowTitle: "Gmail, Calendar and Drive",
  breadcrumb: "Location",
  breadcrumbRoot: "Connectors",
  levelFor: "Access to {service}",
  service: {
    gmail: "Gmail",
    calendar: "Calendar",
    drive: "Drive"
  },
  level: {
    none: "Off",
    read: "Read",
    draft: "Draft",
    organize: "Organize",
    edit: "Edit"
  },
  levelHint: {
    gmail: {
      none: "No access",
      read: "Search and read mail",
      draft: "Also write drafts",
      organize: "Also label, archive and trash"
    },
    calendar: {
      none: "No access",
      read: "Read events and free time",
      draft: "Also create and change events"
    },
    drive: {
      none: "No access",
      read: "Search and read files",
      draft: "Also create files and change them"
    }
  },
  status: {
    misconfigured: "Google client misconfigured",
    vaultOff: "Needs the secrets vault",
    reconnect: "{count, plural, one {# account to reconnect} other {# accounts to reconnect}}",
    none: "No account connected",
    accounts: "{count, plural, one {# account connected} other {# accounts connected}}",
    testing: "Google asks to reconnect every 7 days while Timon's access is in review"
  },
  section: {
    accounts: "Accounts",
    access: "Access",
    agents: "Agents",
    plugins: "Plugins",
    account: "Account"
  },
  account: {
    connected: "Connected",
    partial: "Connected, with less access than asked",
    noService: "No service",
    gone: "This account is not connected anymore."
  },
  reconnect: {
    invalid_grant: "Reconnect required: Google ended the access",
    no_refresh_token: "Reconnect required: Google gave no lasting access",
    unauthorized: "Reconnect required: Google refused the access",
    client_changed: "Reconnect required: connected from another Timon build",
    generic: "Reconnect required"
  },
  state: {
    off: "Off",
    notGranted: "Not granted by Google",
    partial: "{level} only, {asked} was not granted"
  },
  agents: {
    none: "No agent",
    unavailable: "Not granted by Google",
    title: "Agents with {service} of {email}",
    noAgent: "No agent to give it to yet."
  },
  plugins: {
    none: "No plugin has access",
    withdrawTitle: "Withdraw {email} from {plugin}?"
  },
  disconnect: {
    row: "Disconnect this account",
    status: "Revokes Timon's access at Google",
    title: "Disconnect {email}?",
    detail: "Google revokes Timon's access. Agents lose Gmail, Calendar and Drive at once, and what they read from this account is erased from Timon. Memory written from it before cannot be traced."
  },
  connect: {
    first: "Connect a Google account",
    another: "Connect another account",
    services: "Gmail, Calendar and Drive for your agents",
    misconfigured: "Check {setting}: it does not hold a valid Google client",
    vaultOff: "Turn the secrets vault on first",
    remote: "Google comes back to 127.0.0.1: finish on the computer that runs Timon."
  },
  consent: {
    title: "{plugin} asks for a Google account",
    waiting: "Waiting for your answer",
    request: "Request",
    plugin: "Plugin",
    account: "Account",
    anyAccount: "The account you choose at Google",
    gone: "This request has expired or was already answered.",
    back: "Back to the accounts",
    crumb: "Plugin request"
  },
  action: {
    connect: "Connect",
    reconnect: "Reconnect",
    disconnect: "Disconnect",
    choose: "Choose",
    withdraw: "Withdraw",
    authorize: "Authorize",
    decline: "Decline",
    cancel: "Cancel",
    save: "Save"
  },
  toast: {
    connected: "Google account connected",
    consentFailed: "Google did not connect: {error}",
    consentOpened: "Finish at Google, in the window that opened",
    levelsSaved: "Access updated",
    disconnected: "{email} disconnected",
    revocationPending: "{email} disconnected. Google could not be reached: Timon will revoke the access again.",
    agentsSaved: "Agents with {service} updated",
    agentsFailed: "Some agents were not updated: {error}",
    withdrawn: "{plugin} no longer has {email}",
    declined: "Request of {plugin} declined",
    granted: "{plugin} now has access"
  },
  loading: "Loading…",
  page: {
    unknown: "No page is registered for {path}.",
    loading: "Loading plugins…"
  },
  unknownError: "Something went wrong."
};

// locales/es.json
var es_default = {
  name: "Google",
  title: "Google para agentes",
  rowTitle: "Gmail, Calendar y Drive",
  breadcrumb: "Ubicación",
  breadcrumbRoot: "Conectores",
  levelFor: "Acceso a {service}",
  service: {
    gmail: "Gmail",
    calendar: "Calendar",
    drive: "Drive"
  },
  level: {
    none: "Desactivado",
    read: "Lectura",
    draft: "Borradores",
    organize: "Organización",
    edit: "Edición"
  },
  levelHint: {
    gmail: {
      none: "Sin acceso",
      read: "Buscar y leer correos",
      draft: "Además, escribir borradores",
      organize: "Además, etiquetar, archivar y enviar a la papelera"
    },
    calendar: {
      none: "Sin acceso",
      read: "Leer eventos y horas libres",
      draft: "Además, crear y modificar eventos"
    },
    drive: {
      none: "Sin acceso",
      read: "Buscar y leer archivos",
      draft: "Además, crear archivos y modificarlos"
    }
  },
  status: {
    misconfigured: "Cliente de Google mal configurado",
    vaultOff: "Necesita la bóveda de secretos",
    reconnect: "{count, plural, one {# cuenta por reconectar} other {# cuentas por reconectar}}",
    none: "Ninguna cuenta conectada",
    accounts: "{count, plural, one {# cuenta conectada} other {# cuentas conectadas}}",
    testing: "Google pide reconectar cada 7 días mientras se revisa el acceso de Timon"
  },
  section: {
    accounts: "Cuentas",
    access: "Acceso",
    agents: "Agents",
    plugins: "Plugins",
    account: "Cuenta"
  },
  account: {
    connected: "Conectada",
    partial: "Conectada, con menos acceso del solicitado",
    noService: "Ningún servicio",
    gone: "Esta cuenta ya no está conectada."
  },
  reconnect: {
    invalid_grant: "Hay que reconectar: Google puso fin al acceso",
    no_refresh_token: "Hay que reconectar: Google no concedió un acceso duradero",
    unauthorized: "Hay que reconectar: Google rechazó el acceso",
    client_changed: "Hay que reconectar: se conectó desde otra compilación de Timon",
    generic: "Hay que reconectar"
  },
  state: {
    off: "Desactivado",
    notGranted: "No concedido por Google",
    partial: "Solo {level}, no se concedió {asked}"
  },
  agents: {
    none: "Ningún agente",
    unavailable: "No concedido por Google",
    title: "Agentes con {service} de {email}",
    noAgent: "Aún no hay ningún agente a quien dárselo."
  },
  plugins: {
    none: "Ningún complemento tiene acceso",
    withdrawTitle: "¿Retirar {email} a {plugin}?"
  },
  disconnect: {
    row: "Desconectar esta cuenta",
    status: "Revoca el acceso de Timon en Google",
    title: "¿Desconectar {email}?",
    detail: "Google revoca el acceso de Timon. Los agentes pierden Gmail, Calendar y Drive de inmediato, y lo que leyeron de esta cuenta se borra de Timon. Las memorias escritas antes a partir de ella no se pueden rastrear."
  },
  connect: {
    first: "Conectar una cuenta de Google",
    another: "Conectar otra cuenta",
    services: "Gmail, Calendar y Drive para tus agentes",
    misconfigured: "Revisa {setting}: no contiene un cliente de Google válido",
    vaultOff: "Activa primero la bóveda de secretos",
    remote: "Google vuelve a 127.0.0.1: termina en el ordenador que ejecuta Timon."
  },
  consent: {
    title: "{plugin} solicita una cuenta de Google",
    waiting: "A la espera de tu respuesta",
    request: "Solicitud",
    plugin: "Plugin",
    account: "Cuenta",
    anyAccount: "La cuenta que elijas en Google",
    gone: "Esta solicitud ha caducado o ya se respondió.",
    back: "Volver a las cuentas",
    crumb: "Solicitud de un complemento"
  },
  action: {
    connect: "Conectar",
    reconnect: "Reconectar",
    disconnect: "Desconectar",
    choose: "Elegir",
    withdraw: "Retirar",
    authorize: "Autorizar",
    decline: "Rechazar",
    cancel: "Cancelar",
    save: "Guardar"
  },
  toast: {
    connected: "Cuenta de Google conectada",
    consentFailed: "Google no se conectó: {error}",
    consentOpened: "Termina en Google, en la ventana que se ha abierto",
    levelsSaved: "Acceso actualizado",
    disconnected: "{email} desconectada",
    revocationPending: "{email} desconectada. No se pudo contactar con Google: Timon volverá a intentar revocar el acceso.",
    agentsSaved: "Agentes con {service} actualizados",
    agentsFailed: "Algunos agentes no se actualizaron: {error}",
    withdrawn: "{plugin} ya no tiene {email}",
    declined: "Solicitud de {plugin} rechazada",
    granted: "{plugin} ya tiene acceso"
  },
  loading: "Cargando…",
  page: {
    unknown: "No hay ninguna página registrada para {path}.",
    loading: "Cargando plugins…"
  },
  unknownError: "Algo salió mal."
};

// locales/fr.json
var fr_default = {
  name: "Google",
  title: "Google pour les agents",
  rowTitle: "Gmail, Agenda et Drive",
  breadcrumb: "Emplacement",
  breadcrumbRoot: "Connecteurs",
  levelFor: "Accès à {service}",
  service: {
    gmail: "Gmail",
    calendar: "Agenda",
    drive: "Drive"
  },
  level: {
    none: "Désactivé",
    read: "Lecture",
    draft: "Rédaction",
    organize: "Organisation",
    edit: "Modification"
  },
  levelHint: {
    gmail: {
      none: "Aucun accès",
      read: "Chercher et lire les e-mails",
      draft: "Écrire aussi des brouillons",
      organize: "Libeller, archiver et mettre à la corbeille aussi"
    },
    calendar: {
      none: "Aucun accès",
      read: "Lire les événements et les disponibilités",
      draft: "Créer et modifier aussi des événements"
    },
    drive: {
      none: "Aucun accès",
      read: "Chercher et lire les fichiers",
      draft: "Créer aussi des fichiers et les modifier"
    }
  },
  status: {
    misconfigured: "Client Google mal configuré",
    vaultOff: "Nécessite le coffre de secrets",
    reconnect: "{count, plural, one {# compte à reconnecter} other {# comptes à reconnecter}}",
    none: "Aucun compte connecté",
    accounts: "{count, plural, one {# compte connecté} other {# comptes connectés}}",
    testing: "Google demande de se reconnecter tous les 7 jours tant que l'accès de Timon est en cours d'examen"
  },
  section: {
    accounts: "Comptes",
    access: "Accès",
    agents: "Agents",
    plugins: "Plugins",
    account: "Compte"
  },
  account: {
    connected: "Connecté",
    partial: "Connecté, avec moins d'accès que demandé",
    noService: "Aucun service",
    gone: "Ce compte n'est plus connecté."
  },
  reconnect: {
    invalid_grant: "Reconnexion requise : Google a mis fin à l'accès",
    no_refresh_token: "Reconnexion requise : Google n'a pas donné d'accès durable",
    unauthorized: "Reconnexion requise : Google a refusé l'accès",
    client_changed: "Reconnexion requise : connecté depuis un autre build de Timon",
    generic: "Reconnexion requise"
  },
  state: {
    off: "Désactivé",
    notGranted: "Non accordé par Google",
    partial: "{level} seulement, {asked} n'a pas été accordé"
  },
  agents: {
    none: "Aucun agent",
    unavailable: "Non accordé par Google",
    title: "Agents avec {service} de {email}",
    noAgent: "Aucun agent à qui le donner pour l'instant."
  },
  plugins: {
    none: "Aucun plugin n'y a accès",
    withdrawTitle: "Retirer {email} à {plugin} ?"
  },
  disconnect: {
    row: "Déconnecter ce compte",
    status: "Révoque l'accès de Timon chez Google",
    title: "Déconnecter {email} ?",
    detail: "Google révoque l'accès de Timon. Les agents perdent aussitôt Gmail, Agenda et Drive, et ce qu'ils ont lu de ce compte est effacé de Timon. Les souvenirs écrits avant à partir de ce compte ne peuvent pas être retrouvés."
  },
  connect: {
    first: "Connecter un compte Google",
    another: "Connecter un autre compte",
    services: "Gmail, Agenda et Drive pour vos agents",
    misconfigured: "Vérifiez {setting} : ce n'est pas un client Google valide",
    vaultOff: "Activez d'abord le coffre de secrets",
    remote: "Google revient sur 127.0.0.1 : terminez sur l'ordinateur qui fait tourner Timon."
  },
  consent: {
    title: "{plugin} demande un compte Google",
    waiting: "En attente de votre réponse",
    request: "Demande",
    plugin: "Plugin",
    account: "Compte",
    anyAccount: "Le compte que vous choisirez chez Google",
    gone: "Cette demande a expiré ou a déjà reçu une réponse.",
    back: "Retour aux comptes",
    crumb: "Demande d'un plugin"
  },
  action: {
    connect: "Connecter",
    reconnect: "Reconnecter",
    disconnect: "Déconnecter",
    choose: "Choisir",
    withdraw: "Retirer",
    authorize: "Autoriser",
    decline: "Refuser",
    cancel: "Annuler",
    save: "Enregistrer"
  },
  toast: {
    connected: "Compte Google connecté",
    consentFailed: "Google n'a pas connecté le compte : {error}",
    consentOpened: "Terminez chez Google, dans la fenêtre ouverte",
    levelsSaved: "Accès mis à jour",
    disconnected: "{email} déconnecté",
    revocationPending: "{email} déconnecté. Google était injoignable : Timon révoquera l'accès de nouveau.",
    agentsSaved: "Agents avec {service} mis à jour",
    agentsFailed: "Certains agents n'ont pas été mis à jour : {error}",
    withdrawn: "{plugin} n'a plus {email}",
    declined: "Demande de {plugin} refusée",
    granted: "{plugin} a maintenant accès"
  },
  loading: "Chargement…",
  page: {
    unknown: "Aucune page n'est enregistrée pour {path}.",
    loading: "Chargement des plugins…"
  },
  unknownError: "Une erreur est survenue."
};

// locales/it.json
var it_default = {
  name: "Google",
  title: "Google per gli agenti",
  rowTitle: "Gmail, Calendar e Drive",
  breadcrumb: "Posizione",
  breadcrumbRoot: "Connettori",
  levelFor: "Accesso a {service}",
  service: {
    gmail: "Gmail",
    calendar: "Calendar",
    drive: "Drive"
  },
  level: {
    none: "Disattivato",
    read: "Lettura",
    draft: "Bozze",
    organize: "Organizzazione",
    edit: "Modifica"
  },
  levelHint: {
    gmail: {
      none: "Nessun accesso",
      read: "Cercare e leggere la posta",
      draft: "Anche scrivere bozze",
      organize: "Anche etichettare, archiviare e cestinare"
    },
    calendar: {
      none: "Nessun accesso",
      read: "Leggere eventi e orari liberi",
      draft: "Anche creare e modificare eventi"
    },
    drive: {
      none: "Nessun accesso",
      read: "Cercare e leggere file",
      draft: "Anche creare file e modificarli"
    }
  },
  status: {
    misconfigured: "Client Google configurato male",
    vaultOff: "Richiede la cassaforte dei segreti",
    reconnect: "{count, plural, one {# account da ricollegare} other {# account da ricollegare}}",
    none: "Nessun account collegato",
    accounts: "{count, plural, one {# account collegato} other {# account collegati}}",
    testing: "Google chiede di ricollegarsi ogni 7 giorni finché l’accesso di Timon è in revisione"
  },
  section: {
    accounts: "Account",
    access: "Accesso",
    agents: "Agents",
    plugins: "Plugins",
    account: "Account"
  },
  account: {
    connected: "Collegato",
    partial: "Collegato, con meno accesso di quello richiesto",
    noService: "Nessun servizio",
    gone: "Questo account non è più collegato."
  },
  reconnect: {
    invalid_grant: "Da ricollegare: Google ha interrotto l’accesso",
    no_refresh_token: "Da ricollegare: Google non ha concesso un accesso duraturo",
    unauthorized: "Da ricollegare: Google ha rifiutato l’accesso",
    client_changed: "Da ricollegare: collegato da un’altra build di Timon",
    generic: "Da ricollegare"
  },
  state: {
    off: "Disattivato",
    notGranted: "Non concesso da Google",
    partial: "Solo {level}, {asked} non è stato concesso"
  },
  agents: {
    none: "Nessun agente",
    unavailable: "Non concesso da Google",
    title: "Agenti con {service} di {email}",
    noAgent: "Ancora nessun agente a cui darlo."
  },
  plugins: {
    none: "Nessun plugin ha accesso",
    withdrawTitle: "Revocare {email} a {plugin}?"
  },
  disconnect: {
    row: "Scollega questo account",
    status: "Revoca l’accesso di Timon presso Google",
    title: "Scollegare {email}?",
    detail: "Google revoca l’accesso di Timon. Gli agenti perdono subito Gmail, Calendar e Drive, e ciò che hanno letto da questo account viene cancellato da Timon. Le memorie scritte prima a partire da esso non sono rintracciabili."
  },
  connect: {
    first: "Collega un account Google",
    another: "Collega un altro account",
    services: "Gmail, Calendar e Drive per i tuoi agenti",
    misconfigured: "Controlla {setting}: non contiene un client Google valido",
    vaultOff: "Attiva prima la cassaforte dei segreti",
    remote: "Google torna a 127.0.0.1: completa sul computer che esegue Timon."
  },
  consent: {
    title: "{plugin} chiede un account Google",
    waiting: "In attesa della tua risposta",
    request: "Richiesta",
    plugin: "Plugin",
    account: "Account",
    anyAccount: "L’account che scegli su Google",
    gone: "Questa richiesta è scaduta o ha già ricevuto risposta.",
    back: "Torna agli account",
    crumb: "Richiesta di un plugin"
  },
  action: {
    connect: "Collega",
    reconnect: "Ricollega",
    disconnect: "Scollega",
    choose: "Scegli",
    withdraw: "Revoca",
    authorize: "Autorizza",
    decline: "Rifiuta",
    cancel: "Annulla",
    save: "Salva"
  },
  toast: {
    connected: "Account Google collegato",
    consentFailed: "Google non si è collegato: {error}",
    consentOpened: "Completa su Google, nella finestra che si è aperta",
    levelsSaved: "Accesso aggiornato",
    disconnected: "{email} scollegato",
    revocationPending: "{email} scollegato. Impossibile raggiungere Google: Timon proverà di nuovo a revocare l’accesso.",
    agentsSaved: "Agenti con {service} aggiornati",
    agentsFailed: "Alcuni agenti non sono stati aggiornati: {error}",
    withdrawn: "{plugin} non ha più {email}",
    declined: "Richiesta di {plugin} rifiutata",
    granted: "{plugin} ora ha accesso"
  },
  loading: "Caricamento…",
  page: {
    unknown: "Nessuna pagina è registrata per {path}.",
    loading: "Caricamento dei plugin…"
  },
  unknownError: "Qualcosa è andato storto."
};

// locales/ja.json
var ja_default = {
  name: "Google",
  title: "エージェント用のGoogle",
  rowTitle: "Gmail、カレンダー、ドライブ",
  breadcrumb: "場所",
  breadcrumbRoot: "コネクター",
  levelFor: "{service}へのアクセス",
  service: {
    gmail: "Gmail",
    calendar: "カレンダー",
    drive: "Drive"
  },
  level: {
    none: "オフ",
    read: "読み取り",
    draft: "下書き",
    organize: "整理",
    edit: "編集"
  },
  levelHint: {
    gmail: {
      none: "アクセスなし",
      read: "メールの検索と閲覧",
      draft: "下書きの作成も可能",
      organize: "ラベル付け、アーカイブ、ゴミ箱への移動も可能"
    },
    calendar: {
      none: "アクセスなし",
      read: "予定と空き時間の閲覧",
      draft: "予定の作成と変更も可能"
    },
    drive: {
      none: "アクセスなし",
      read: "ファイルの検索と閲覧",
      draft: "ファイルの作成と変更も可能"
    }
  },
  status: {
    misconfigured: "Googleクライアントの設定に誤りがあります",
    vaultOff: "シークレットの保管庫が必要です",
    reconnect: "{count, plural, other {再接続が必要なアカウント #件}}",
    none: "接続済みのアカウントはありません",
    accounts: "{count, plural, other {接続済みのアカウント #件}}",
    testing: "Timonのアクセスが審査中の間、Googleは7日ごとに再接続を求めます"
  },
  section: {
    accounts: "アカウント",
    access: "アクセス",
    agents: "Agents",
    plugins: "Plugins",
    account: "アカウント"
  },
  account: {
    connected: "接続済み",
    partial: "接続済み(要求より少ないアクセス)",
    noService: "サービスなし",
    gone: "このアカウントはもう接続されていません。"
  },
  reconnect: {
    invalid_grant: "再接続が必要: Googleがアクセスを終了しました",
    no_refresh_token: "再接続が必要: Googleから継続的なアクセスを得られませんでした",
    unauthorized: "再接続が必要: Googleがアクセスを拒否しました",
    client_changed: "再接続が必要: 別のTimonビルドから接続されています",
    generic: "再接続が必要"
  },
  state: {
    off: "オフ",
    notGranted: "Googleが許可していません",
    partial: "{level}のみ、{asked}は許可されませんでした"
  },
  agents: {
    none: "エージェントなし",
    unavailable: "Googleが許可していません",
    title: "{email}の{service}を使えるエージェント",
    noAgent: "割り当てられるエージェントがまだありません。"
  },
  plugins: {
    none: "アクセスできるプラグインはありません",
    withdrawTitle: "{plugin}から{email}を取り消しますか?"
  },
  disconnect: {
    row: "このアカウントの接続を解除",
    status: "GoogleでTimonのアクセスを取り消します",
    title: "{email}の接続を解除しますか?",
    detail: "GoogleがTimonのアクセスを取り消します。エージェントはGmail、カレンダー、ドライブをすぐに使えなくなり、このアカウントから読み取った内容はTimonから消去されます。それ以前にこのアカウントをもとに書かれたメモリは追跡できません。"
  },
  connect: {
    first: "Googleアカウントを接続",
    another: "別のアカウントを接続",
    services: "エージェント用のGmail、カレンダー、ドライブ",
    misconfigured: "{setting}を確認してください: 有効なGoogleクライアントが設定されていません",
    vaultOff: "先にシークレットの保管庫をオンにしてください",
    remote: "Googleは127.0.0.1に戻ります。Timonを実行しているコンピューターで完了してください。"
  },
  consent: {
    title: "{plugin}がGoogleアカウントを求めています",
    waiting: "回答を待っています",
    request: "リクエスト",
    plugin: "Plugin",
    account: "アカウント",
    anyAccount: "Googleで選択するアカウント",
    gone: "このリクエストは期限切れか、すでに回答済みです。",
    back: "アカウントに戻る",
    crumb: "プラグインのリクエスト"
  },
  action: {
    connect: "接続",
    reconnect: "再接続",
    disconnect: "接続を解除",
    choose: "選択",
    withdraw: "取り消す",
    authorize: "承認",
    decline: "拒否",
    cancel: "キャンセル",
    save: "保存"
  },
  toast: {
    connected: "Googleアカウントを接続しました",
    consentFailed: "Googleに接続できませんでした: {error}",
    consentOpened: "開いたウィンドウで、Google側の操作を完了してください",
    levelsSaved: "アクセスを更新しました",
    disconnected: "{email}の接続を解除しました",
    revocationPending: "{email}の接続を解除しました。Googleに接続できなかったため、Timonがアクセスの取り消しを再試行します。",
    agentsSaved: "{service}を使えるエージェントを更新しました",
    agentsFailed: "一部のエージェントを更新できませんでした: {error}",
    withdrawn: "{plugin}は{email}を使えなくなりました",
    declined: "{plugin}のリクエストを拒否しました",
    granted: "{plugin}がアクセスできるようになりました"
  },
  loading: "読み込み中…",
  page: {
    unknown: "{path} に登録されたページはありません。",
    loading: "プラグインを読み込み中…"
  },
  unknownError: "問題が発生しました。"
};

// locales/ko.json
var ko_default = {
  name: "Google",
  title: "에이전트용 Google",
  rowTitle: "Gmail, Calendar, Drive",
  breadcrumb: "위치",
  breadcrumbRoot: "커넥터",
  levelFor: "{service} 액세스",
  service: {
    gmail: "Gmail",
    calendar: "Calendar",
    drive: "Drive"
  },
  level: {
    none: "꺼짐",
    read: "읽기",
    draft: "초안",
    organize: "정리",
    edit: "편집"
  },
  levelHint: {
    gmail: {
      none: "액세스 없음",
      read: "메일 검색 및 읽기",
      draft: "초안 작성도 가능",
      organize: "라벨 지정, 보관, 휴지통 이동도 가능"
    },
    calendar: {
      none: "액세스 없음",
      read: "일정과 빈 시간 읽기",
      draft: "일정 만들기와 변경도 가능"
    },
    drive: {
      none: "액세스 없음",
      read: "파일 검색 및 읽기",
      draft: "파일 만들기와 변경도 가능"
    }
  },
  status: {
    misconfigured: "Google 클라이언트 설정이 잘못됨",
    vaultOff: "시크릿 보관소가 필요합니다",
    reconnect: "{count, plural, other {다시 연결할 계정 #개}}",
    none: "연결된 계정 없음",
    accounts: "{count, plural, other {연결된 계정 #개}}",
    testing: "Timon의 액세스가 검토되는 동안 Google이 7일마다 다시 연결하도록 요청합니다"
  },
  section: {
    accounts: "계정",
    access: "액세스",
    agents: "Agents",
    plugins: "Plugins",
    account: "계정"
  },
  account: {
    connected: "연결됨",
    partial: "연결됨, 요청보다 적은 액세스",
    noService: "서비스 없음",
    gone: "이 계정은 더 이상 연결되어 있지 않습니다."
  },
  reconnect: {
    invalid_grant: "다시 연결 필요: Google이 액세스를 종료했습니다",
    no_refresh_token: "다시 연결 필요: Google이 지속적인 액세스를 부여하지 않았습니다",
    unauthorized: "다시 연결 필요: Google이 액세스를 거부했습니다",
    client_changed: "다시 연결 필요: 다른 Timon 빌드에서 연결되었습니다",
    generic: "다시 연결 필요"
  },
  state: {
    off: "꺼짐",
    notGranted: "Google이 허용하지 않음",
    partial: "{level}만 가능, {asked}은(는) 허용되지 않음"
  },
  agents: {
    none: "에이전트 없음",
    unavailable: "Google이 허용하지 않음",
    title: "{email}의 {service}을(를) 쓰는 에이전트",
    noAgent: "아직 권한을 줄 에이전트가 없습니다."
  },
  plugins: {
    none: "액세스할 수 있는 플러그인 없음",
    withdrawTitle: "{plugin}에서 {email}을(를) 회수할까요?"
  },
  disconnect: {
    row: "이 계정 연결 해제",
    status: "Google에서 Timon의 액세스를 취소합니다",
    title: "{email} 연결을 해제할까요?",
    detail: "Google이 Timon의 액세스를 취소합니다. 에이전트는 Gmail, Calendar, Drive를 즉시 잃고, 이 계정에서 읽은 내용은 Timon에서 지워집니다. 이전에 이 계정을 바탕으로 작성된 메모리는 추적할 수 없습니다."
  },
  connect: {
    first: "Google 계정 연결",
    another: "다른 계정 연결",
    services: "내 에이전트를 위한 Gmail, Calendar, Drive",
    misconfigured: "{setting}을(를) 확인하세요: 유효한 Google 클라이언트가 없습니다",
    vaultOff: "먼저 시크릿 보관소를 켜세요",
    remote: "Google은 127.0.0.1로 돌아옵니다. Timon을 실행하는 컴퓨터에서 완료하세요."
  },
  consent: {
    title: "{plugin}이(가) Google 계정을 요청합니다",
    waiting: "응답을 기다리는 중",
    request: "요청",
    plugin: "Plugin",
    account: "계정",
    anyAccount: "Google에서 선택하는 계정",
    gone: "이 요청은 만료되었거나 이미 응답되었습니다.",
    back: "계정으로 돌아가기",
    crumb: "플러그인 요청"
  },
  action: {
    connect: "연결",
    reconnect: "다시 연결",
    disconnect: "연결 해제",
    choose: "선택",
    withdraw: "회수",
    authorize: "승인",
    decline: "거절",
    cancel: "취소",
    save: "저장"
  },
  toast: {
    connected: "Google 계정을 연결했습니다",
    consentFailed: "Google이 연결되지 않았습니다: {error}",
    consentOpened: "열린 창에서 Google 절차를 완료하세요",
    levelsSaved: "액세스를 업데이트했습니다",
    disconnected: "{email} 연결을 해제했습니다",
    revocationPending: "{email} 연결을 해제했습니다. Google에 연결할 수 없어 Timon이 액세스 취소를 다시 시도합니다.",
    agentsSaved: "{service}을(를) 쓰는 에이전트를 업데이트했습니다",
    agentsFailed: "일부 에이전트가 업데이트되지 않았습니다: {error}",
    withdrawn: "{plugin}은(는) 더 이상 {email}을(를) 쓸 수 없습니다",
    declined: "{plugin}의 요청을 거절했습니다",
    granted: "이제 {plugin}이(가) 액세스할 수 있습니다"
  },
  loading: "불러오는 중…",
  page: {
    unknown: "{path}에 등록된 페이지가 없습니다.",
    loading: "플러그인 불러오는 중…"
  },
  unknownError: "문제가 발생했습니다."
};

// locales/nl.json
var nl_default = {
  name: "Google",
  title: "Google voor agents",
  rowTitle: "Gmail, Agenda en Drive",
  breadcrumb: "Locatie",
  breadcrumbRoot: "Connectoren",
  levelFor: "Toegang tot {service}",
  service: {
    gmail: "Gmail",
    calendar: "Agenda",
    drive: "Drive"
  },
  level: {
    none: "Uit",
    read: "Lezen",
    draft: "Concepten",
    organize: "Ordenen",
    edit: "Bewerken"
  },
  levelHint: {
    gmail: {
      none: "Geen toegang",
      read: "E-mail zoeken en lezen",
      draft: "Ook concepten schrijven",
      organize: "Ook labelen, archiveren en naar de prullenbak verplaatsen"
    },
    calendar: {
      none: "Geen toegang",
      read: "Afspraken en vrije tijd lezen",
      draft: "Ook afspraken maken en wijzigen"
    },
    drive: {
      none: "Geen toegang",
      read: "Bestanden zoeken en lezen",
      draft: "Ook bestanden maken en wijzigen"
    }
  },
  status: {
    misconfigured: "Google-client verkeerd ingesteld",
    vaultOff: "Heeft de geheimenkluis nodig",
    reconnect: "{count, plural, one {# account opnieuw te verbinden} other {# accounts opnieuw te verbinden}}",
    none: "Geen account verbonden",
    accounts: "{count, plural, one {# account verbonden} other {# accounts verbonden}}",
    testing: "Google vraagt elke 7 dagen om opnieuw te verbinden zolang de toegang van Timon wordt beoordeeld"
  },
  section: {
    accounts: "Accounts",
    access: "Toegang",
    agents: "Agents",
    plugins: "Plugins",
    account: "Account"
  },
  account: {
    connected: "Verbonden",
    partial: "Verbonden, met minder toegang dan gevraagd",
    noService: "Geen dienst",
    gone: "Dit account is niet meer verbonden."
  },
  reconnect: {
    invalid_grant: "Opnieuw verbinden nodig: Google heeft de toegang beëindigd",
    no_refresh_token: "Opnieuw verbinden nodig: Google gaf geen blijvende toegang",
    unauthorized: "Opnieuw verbinden nodig: Google heeft de toegang geweigerd",
    client_changed: "Opnieuw verbinden nodig: verbonden vanuit een andere Timon-build",
    generic: "Opnieuw verbinden nodig"
  },
  state: {
    off: "Uit",
    notGranted: "Niet verleend door Google",
    partial: "Alleen {level}, {asked} is niet verleend"
  },
  agents: {
    none: "Geen agent",
    unavailable: "Niet verleend door Google",
    title: "Agents met {service} van {email}",
    noAgent: "Nog geen agent om het aan te geven."
  },
  plugins: {
    none: "Geen plug-in heeft toegang",
    withdrawTitle: "Toegang tot {email} van {plugin} intrekken?"
  },
  disconnect: {
    row: "Dit account loskoppelen",
    status: "Trekt de toegang van Timon bij Google in",
    title: "{email} loskoppelen?",
    detail: "Google trekt de toegang van Timon in. Agents verliezen Gmail, Agenda en Drive meteen, en wat ze uit dit account hebben gelezen, wordt uit Timon gewist. Herinneringen die er eerder uit zijn geschreven, zijn niet te herleiden."
  },
  connect: {
    first: "Google-account verbinden",
    another: "Nog een account verbinden",
    services: "Gmail, Agenda en Drive voor je agents",
    misconfigured: "Controleer {setting}: er staat geen geldige Google-client in",
    vaultOff: "Zet eerst de geheimenkluis aan",
    remote: "Google keert terug naar 127.0.0.1: rond het af op de computer waarop Timon draait."
  },
  consent: {
    title: "{plugin} vraagt om een Google-account",
    waiting: "Wacht op je antwoord",
    request: "Verzoek",
    plugin: "Plugin",
    account: "Account",
    anyAccount: "Het account dat je bij Google kiest",
    gone: "Dit verzoek is verlopen of al beantwoord.",
    back: "Terug naar de accounts",
    crumb: "Verzoek van een plug-in"
  },
  action: {
    connect: "Verbinden",
    reconnect: "Opnieuw verbinden",
    disconnect: "Loskoppelen",
    choose: "Kiezen",
    withdraw: "Intrekken",
    authorize: "Autoriseren",
    decline: "Weigeren",
    cancel: "Annuleren",
    save: "Opslaan"
  },
  toast: {
    connected: "Google-account verbonden",
    consentFailed: "Google is niet verbonden: {error}",
    consentOpened: "Rond het af bij Google, in het venster dat is geopend",
    levelsSaved: "Toegang bijgewerkt",
    disconnected: "{email} losgekoppeld",
    revocationPending: "{email} losgekoppeld. Google was niet bereikbaar: Timon probeert de toegang later opnieuw in te trekken.",
    agentsSaved: "Agents met {service} bijgewerkt",
    agentsFailed: "Sommige agents zijn niet bijgewerkt: {error}",
    withdrawn: "{plugin} heeft {email} niet meer",
    declined: "Verzoek van {plugin} geweigerd",
    granted: "{plugin} heeft nu toegang"
  },
  loading: "Laden…",
  page: {
    unknown: "Er is geen pagina geregistreerd voor {path}.",
    loading: "Plug-ins laden…"
  },
  unknownError: "Er ging iets mis."
};

// locales/pl.json
var pl_default = {
  name: "Google",
  title: "Google dla agentów",
  rowTitle: "Gmail, Kalendarz i Dysk",
  breadcrumb: "Lokalizacja",
  breadcrumbRoot: "Konektory",
  levelFor: "Dostęp do {service}",
  service: {
    gmail: "Gmail",
    calendar: "Kalendarz",
    drive: "Drive"
  },
  level: {
    none: "Wyłączony",
    read: "Odczyt",
    draft: "Wersje robocze",
    organize: "Porządkowanie",
    edit: "Edycja"
  },
  levelHint: {
    gmail: {
      none: "Brak dostępu",
      read: "Wyszukiwanie i czytanie poczty",
      draft: "Także pisanie wersji roboczych",
      organize: "Także etykiety, archiwizacja i przenoszenie do kosza"
    },
    calendar: {
      none: "Brak dostępu",
      read: "Odczyt wydarzeń i wolnych terminów",
      draft: "Także tworzenie i zmiana wydarzeń"
    },
    drive: {
      none: "Brak dostępu",
      read: "Wyszukiwanie i czytanie plików",
      draft: "Także tworzenie i zmiana plików"
    }
  },
  status: {
    misconfigured: "Klient Google jest źle skonfigurowany",
    vaultOff: "Wymaga sejfu na sekrety",
    reconnect: "{count, plural, one {# konto do ponownego połączenia} few {# konta do ponownego połączenia} many {# kont do ponownego połączenia} other {# konta do ponownego połączenia}}",
    none: "Brak połączonego konta",
    accounts: "{count, plural, one {# połączone konto} few {# połączone konta} many {# połączonych kont} other {# połączonego konta}}",
    testing: "Google prosi o ponowne połączenie co 7 dni, dopóki trwa weryfikacja dostępu Timona"
  },
  section: {
    accounts: "Konta",
    access: "Dostęp",
    agents: "Agents",
    plugins: "Plugins",
    account: "Konto"
  },
  account: {
    connected: "Połączono",
    partial: "Połączono, z mniejszym dostępem niż żądany",
    noService: "Brak usługi",
    gone: "To konto nie jest już połączone."
  },
  reconnect: {
    invalid_grant: "Wymagane ponowne połączenie: Google zakończył dostęp",
    no_refresh_token: "Wymagane ponowne połączenie: Google nie udzielił trwałego dostępu",
    unauthorized: "Wymagane ponowne połączenie: Google odmówił dostępu",
    client_changed: "Wymagane ponowne połączenie: połączono z innej kompilacji Timona",
    generic: "Wymagane ponowne połączenie"
  },
  state: {
    off: "Wyłączony",
    notGranted: "Nieprzyznane przez Google",
    partial: "Tylko {level}, nie przyznano: {asked}"
  },
  agents: {
    none: "Brak agenta",
    unavailable: "Nieprzyznane przez Google",
    title: "Agenci z {service} konta {email}",
    noAgent: "Nie ma jeszcze agenta, któremu można to dać."
  },
  plugins: {
    none: "Żadna wtyczka nie ma dostępu",
    withdrawTitle: "Odebrać {email} wtyczce {plugin}?"
  },
  disconnect: {
    row: "Odłącz to konto",
    status: "Cofa dostęp Timona w Google",
    title: "Odłączyć {email}?",
    detail: "Google cofa dostęp Timona. Agenci natychmiast tracą Gmail, Kalendarz i Dysk, a to, co odczytali z tego konta, jest usuwane z Timona. Wspomnień zapisanych wcześniej na jego podstawie nie da się prześledzić."
  },
  connect: {
    first: "Połącz konto Google",
    another: "Połącz kolejne konto",
    services: "Gmail, Kalendarz i Dysk dla twoich agentów",
    misconfigured: "Sprawdź {setting}: nie zawiera prawidłowego klienta Google",
    vaultOff: "Najpierw włącz sejf na sekrety",
    remote: "Google wraca pod adres 127.0.0.1: dokończ na komputerze, na którym działa Timon."
  },
  consent: {
    title: "{plugin} prosi o konto Google",
    waiting: "Czeka na twoją odpowiedź",
    request: "Prośba",
    plugin: "Plugin",
    account: "Konto",
    anyAccount: "Konto, które wybierzesz w Google",
    gone: "Ta prośba wygasła lub już na nią odpowiedziano.",
    back: "Wróć do kont",
    crumb: "Prośba wtyczki"
  },
  action: {
    connect: "Połącz",
    reconnect: "Połącz ponownie",
    disconnect: "Odłącz",
    choose: "Wybierz",
    withdraw: "Odbierz",
    authorize: "Autoryzuj",
    decline: "Odrzuć",
    cancel: "Anuluj",
    save: "Zapisz"
  },
  toast: {
    connected: "Połączono konto Google",
    consentFailed: "Google nie zostało połączone: {error}",
    consentOpened: "Dokończ w Google, w otwartym oknie",
    levelsSaved: "Zaktualizowano dostęp",
    disconnected: "Odłączono {email}",
    revocationPending: "Odłączono {email}. Nie udało się połączyć z Google: Timon ponowi próbę cofnięcia dostępu.",
    agentsSaved: "Zaktualizowano agentów z {service}",
    agentsFailed: "Nie zaktualizowano niektórych agentów: {error}",
    withdrawn: "{plugin} nie ma już dostępu do {email}",
    declined: "Odrzucono prośbę wtyczki {plugin}",
    granted: "{plugin} ma teraz dostęp"
  },
  loading: "Wczytywanie…",
  page: {
    unknown: "Dla {path} nie zarejestrowano żadnej strony.",
    loading: "Wczytywanie wtyczek…"
  },
  unknownError: "Coś poszło nie tak."
};

// locales/pt-BR.json
var pt_BR_default = {
  name: "Google",
  title: "Google para agentes",
  rowTitle: "Gmail, Agenda e Drive",
  breadcrumb: "Local",
  breadcrumbRoot: "Conectores",
  levelFor: "Acesso a {service}",
  service: {
    gmail: "Gmail",
    calendar: "Agenda",
    drive: "Drive"
  },
  level: {
    none: "Desativado",
    read: "Leitura",
    draft: "Rascunhos",
    organize: "Organização",
    edit: "Edição"
  },
  levelHint: {
    gmail: {
      none: "Sem acesso",
      read: "Buscar e ler e-mails",
      draft: "Também escrever rascunhos",
      organize: "Também etiquetar, arquivar e enviar para a lixeira"
    },
    calendar: {
      none: "Sem acesso",
      read: "Ler eventos e horários livres",
      draft: "Também criar e alterar eventos"
    },
    drive: {
      none: "Sem acesso",
      read: "Buscar e ler arquivos",
      draft: "Também criar arquivos e alterá-los"
    }
  },
  status: {
    misconfigured: "Cliente do Google mal configurado",
    vaultOff: "Precisa do cofre de segredos",
    reconnect: "{count, plural, one {# conta para reconectar} other {# contas para reconectar}}",
    none: "Nenhuma conta conectada",
    accounts: "{count, plural, one {# conta conectada} other {# contas conectadas}}",
    testing: "O Google pede para reconectar a cada 7 dias enquanto o acesso do Timon está em análise"
  },
  section: {
    accounts: "Contas",
    access: "Acesso",
    agents: "Agents",
    plugins: "Plugins",
    account: "Conta"
  },
  account: {
    connected: "Conectada",
    partial: "Conectada, com menos acesso do que o solicitado",
    noService: "Nenhum serviço",
    gone: "Esta conta não está mais conectada."
  },
  reconnect: {
    invalid_grant: "É preciso reconectar: o Google encerrou o acesso",
    no_refresh_token: "É preciso reconectar: o Google não concedeu acesso duradouro",
    unauthorized: "É preciso reconectar: o Google recusou o acesso",
    client_changed: "É preciso reconectar: conectada a partir de outra compilação do Timon",
    generic: "É preciso reconectar"
  },
  state: {
    off: "Desativado",
    notGranted: "Não concedido pelo Google",
    partial: "Só {level}, {asked} não foi concedido"
  },
  agents: {
    none: "Nenhum agente",
    unavailable: "Não concedido pelo Google",
    title: "Agentes com {service} de {email}",
    noAgent: "Ainda não há agente para receber o acesso."
  },
  plugins: {
    none: "Nenhum plugin tem acesso",
    withdrawTitle: "Retirar {email} de {plugin}?"
  },
  disconnect: {
    row: "Desconectar esta conta",
    status: "Revoga o acesso do Timon no Google",
    title: "Desconectar {email}?",
    detail: "O Google revoga o acesso do Timon. Os agentes perdem Gmail, Agenda e Drive imediatamente, e o que leram desta conta é apagado do Timon. Memórias escritas antes a partir dela não podem ser rastreadas."
  },
  connect: {
    first: "Conectar uma conta do Google",
    another: "Conectar outra conta",
    services: "Gmail, Agenda e Drive para seus agentes",
    misconfigured: "Verifique {setting}: não contém um cliente do Google válido",
    vaultOff: "Ative primeiro o cofre de segredos",
    remote: "O Google volta para 127.0.0.1: conclua no computador que executa o Timon."
  },
  consent: {
    title: "{plugin} pede uma conta do Google",
    waiting: "Aguardando sua resposta",
    request: "Solicitação",
    plugin: "Plugin",
    account: "Conta",
    anyAccount: "A conta que você escolher no Google",
    gone: "Esta solicitação expirou ou já foi respondida.",
    back: "Voltar às contas",
    crumb: "Solicitação de plugin"
  },
  action: {
    connect: "Conectar",
    reconnect: "Reconectar",
    disconnect: "Desconectar",
    choose: "Escolher",
    withdraw: "Retirar",
    authorize: "Autorizar",
    decline: "Recusar",
    cancel: "Cancelar",
    save: "Salvar"
  },
  toast: {
    connected: "Conta do Google conectada",
    consentFailed: "O Google não foi conectado: {error}",
    consentOpened: "Conclua no Google, na janela que se abriu",
    levelsSaved: "Acesso atualizado",
    disconnected: "{email} desconectada",
    revocationPending: "{email} desconectada. Não foi possível contatar o Google: o Timon tentará revogar o acesso novamente.",
    agentsSaved: "Agentes com {service} atualizados",
    agentsFailed: "Alguns agentes não foram atualizados: {error}",
    withdrawn: "{plugin} não tem mais {email}",
    declined: "Solicitação de {plugin} recusada",
    granted: "{plugin} agora tem acesso"
  },
  loading: "Carregando…",
  page: {
    unknown: "Nenhuma página está registrada para {path}.",
    loading: "Carregando plugins…"
  },
  unknownError: "Algo deu errado."
};

// locales/zh-CN.json
var zh_CN_default = {
  name: "Google",
  title: "供智能体使用的 Google",
  rowTitle: "Gmail、日历和云端硬盘",
  breadcrumb: "位置",
  breadcrumbRoot: "连接器",
  levelFor: "{service} 的访问权限",
  service: {
    gmail: "Gmail",
    calendar: "日历",
    drive: "Drive"
  },
  level: {
    none: "关闭",
    read: "读取",
    draft: "草稿",
    organize: "整理",
    edit: "编辑"
  },
  levelHint: {
    gmail: {
      none: "无访问权限",
      read: "搜索和阅读邮件",
      draft: "还可撰写草稿",
      organize: "还可添加标签、归档和移至回收站"
    },
    calendar: {
      none: "无访问权限",
      read: "读取日程和空闲时间",
      draft: "还可创建和更改日程"
    },
    drive: {
      none: "无访问权限",
      read: "搜索和读取文件",
      draft: "还可创建和更改文件"
    }
  },
  status: {
    misconfigured: "Google 客户端配置有误",
    vaultOff: "需要密钥保管库",
    reconnect: "{count, plural, other {# 个账户需要重新连接}}",
    none: "未连接账户",
    accounts: "{count, plural, other {已连接 # 个账户}}",
    testing: "Timon 的访问权限审核期间，Google 要求每 7 天重新连接一次"
  },
  section: {
    accounts: "账户",
    access: "访问权限",
    agents: "Agents",
    plugins: "Plugins",
    account: "账户"
  },
  account: {
    connected: "已连接",
    partial: "已连接，但权限少于所请求的",
    noService: "无服务",
    gone: "此账户已不再连接。"
  },
  reconnect: {
    invalid_grant: "需要重新连接：Google 已终止访问",
    no_refresh_token: "需要重新连接：Google 未授予长期访问权限",
    unauthorized: "需要重新连接：Google 拒绝了访问",
    client_changed: "需要重新连接：该账户由另一个 Timon 构建版本连接",
    generic: "需要重新连接"
  },
  state: {
    off: "关闭",
    notGranted: "Google 未授权",
    partial: "仅{level}，未授予{asked}"
  },
  agents: {
    none: "无智能体",
    unavailable: "Google 未授权",
    title: "可使用 {email} 的 {service} 的智能体",
    noAgent: "暂无可授权的智能体。"
  },
  plugins: {
    none: "没有插件拥有访问权限",
    withdrawTitle: "从 {plugin} 撤回 {email}？"
  },
  disconnect: {
    row: "断开此账户",
    status: "在 Google 处撤销 Timon 的访问权限",
    title: "断开 {email}？",
    detail: "Google 将撤销 Timon 的访问权限。智能体会立即失去 Gmail、日历和云端硬盘，它们从此账户读取的内容将从 Timon 中清除。此前据此写入的记忆无法追溯。"
  },
  connect: {
    first: "连接 Google 账户",
    another: "连接其他账户",
    services: "供你的智能体使用 Gmail、日历和云端硬盘",
    misconfigured: "请检查 {setting}：其中没有有效的 Google 客户端",
    vaultOff: "请先开启密钥保管库",
    remote: "Google 会返回到 127.0.0.1：请在运行 Timon 的计算机上完成。"
  },
  consent: {
    title: "{plugin} 请求使用 Google 账户",
    waiting: "等待你的答复",
    request: "请求",
    plugin: "Plugin",
    account: "账户",
    anyAccount: "你在 Google 选择的账户",
    gone: "此请求已过期或已答复。",
    back: "返回账户",
    crumb: "插件请求"
  },
  action: {
    connect: "连接",
    reconnect: "重新连接",
    disconnect: "断开连接",
    choose: "选择",
    withdraw: "撤回",
    authorize: "授权",
    decline: "拒绝",
    cancel: "取消",
    save: "保存"
  },
  toast: {
    connected: "已连接 Google 账户",
    consentFailed: "Google 未能连接：{error}",
    consentOpened: "请在打开的 Google 窗口中完成操作",
    levelsSaved: "访问权限已更新",
    disconnected: "已断开 {email}",
    revocationPending: "已断开 {email}。无法连接到 Google：Timon 将再次尝试撤销访问权限。",
    agentsSaved: "已更新可使用 {service} 的智能体",
    agentsFailed: "部分智能体未更新：{error}",
    withdrawn: "{plugin} 已不能再使用 {email}",
    declined: "已拒绝 {plugin} 的请求",
    granted: "{plugin} 现已拥有访问权限"
  },
  loading: "正在加载…",
  page: {
    unknown: "没有为 {path} 注册页面。",
    loading: "正在加载插件…"
  },
  unknownError: "出现了问题。"
};

// src/strings.ts
var t = createTranslator({ de: de_default, en: en_default, es: es_default, fr: fr_default, it: it_default, ja: ja_default, ko: ko_default, nl: nl_default, pl: pl_default, "pt-BR": pt_BR_default, "zh-CN": zh_CN_default });

// src/api.ts
import { useCallback, useEffect, useRef, useState } from "react";
import { apiErrorMessage } from "@timon/system";
var GoogleCallError = class extends Error {
  constructor(message, status, code) {
    super(message);
    this.status = status;
    this.code = code;
    this.name = "GoogleCallError";
  }
  status;
  code;
};
async function call(method, path, body) {
  const init = { method, cache: "no-store" };
  if (body !== void 0) {
    init.headers = { "content-type": "application/json" };
    init.body = JSON.stringify(body);
  }
  const r = await fetch(path, init);
  const json = await r.json().catch(() => null);
  if (!r.ok) {
    const code = json && typeof json === "object" && typeof json.code === "string" ? json.code : null;
    throw new GoogleCallError(apiErrorMessage(json, { status: r.status }).slice(0, 200), r.status, code);
  }
  return json;
}
var ACCOUNTS = "/api/ui/google/accounts";
function accountPath(id) {
  return `${ACCOUNTS}/${encodeURIComponent(id)}`;
}
var googleApi = {
  accounts: () => call("GET", ACCOUNTS),
  /** Every service at its highest level: the account keeps what the person leaves ticked at Google. */
  connect: () => call("POST", ACCOUNTS, { return_path: GOOGLE_CONNECTOR_ROUTE }),
  /** Without `levels`: the account's current ones, i.e. a reconnect. */
  setLevels: (id, levels) => call(
    "POST",
    `${accountPath(id)}/scopes`,
    levels ? { levels, return_path: GOOGLE_CONNECTOR_ROUTE } : { return_path: GOOGLE_CONNECTOR_ROUTE }
  ),
  disconnect: (id) => call("DELETE", accountPath(id)),
  plugins: (id) => call("GET", `${accountPath(id)}/plugins`),
  withdraw: (id, plugin) => call("DELETE", `${accountPath(id)}/plugins/${encodeURIComponent(plugin)}`),
  consent: (id) => call("GET", `/api/ui/google/consents/${encodeURIComponent(id)}`),
  /** `authorize_url: null`: Google had already granted these scopes, the plugin is granted at once. */
  authorize: (id) => call("POST", `/api/ui/google/consents/${encodeURIComponent(id)}`, { return_path: GOOGLE_CONNECTOR_ROUTE }),
  decline: (id) => call("DELETE", `/api/ui/google/consents/${encodeURIComponent(id)}`),
  agents: async () => (await call("GET", "/api/ui/agents")).agents ?? [],
  setAgentServers: (name, servers) => call("PATCH", `/api/ui/agents/${encodeURIComponent(name)}/config`, { mcp_servers: servers })
};
function openConsent(url) {
  window.open(url, "_blank", "noopener,noreferrer");
}
var POLL_MS = 1e4;
function useGoogleAccounts() {
  const [state, setState] = useState({ kind: "loading" });
  const mounted = useRef(true);
  const refresh = useCallback(async () => {
    try {
      const answer = await googleApi.accounts();
      if (mounted.current) setState({ kind: "ready", answer });
    } catch (err) {
      if (mounted.current) setState((prev) => prev.kind === "ready" ? prev : { kind: "failed", message: err.message });
    }
  }, []);
  useEffect(() => {
    mounted.current = true;
    void refresh();
    const timer = setInterval(() => {
      void refresh();
    }, POLL_MS);
    let channel = null;
    try {
      channel = new BroadcastChannel("timon-mcp-oauth");
      channel.onmessage = () => {
        void refresh();
      };
    } catch {
    }
    return () => {
      mounted.current = false;
      clearInterval(timer);
      channel?.close();
    };
  }, [refresh]);
  return { state, refresh };
}

// src/status.ts
function connectorStatus(answer) {
  const { connector, accounts } = answer;
  if (!connector.available) return { tone: "action", text: t("status.misconfigured") };
  if (!connector.vault) return { tone: "action", text: t("status.vaultOff") };
  const reconnect = accounts.filter((a) => a.state === "reconnect_required").length;
  if (reconnect > 0) return { tone: "action", text: t("status.reconnect", { count: reconnect }) };
  if (accounts.length === 0) return { tone: "off", text: t("status.none") };
  return { tone: "ready", text: t("status.accounts", { count: accounts.length }) };
}

// src/parts.tsx
import { createElement as createElement4 } from "react";
import { Button, cn, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@timon/ui";

// src/portal-scope.tsx
import { Fragment, createElement as createElement3 } from "react";
import { scopedToPackage } from "@timon/system";
var PortalScope = scopedToPackage("google-connector", ({ children }) => /* @__PURE__ */ createElement3(Fragment, null, children));

// src/parts.tsx
function GoogleMark({ className }) {
  return /* @__PURE__ */ createElement4("svg", { viewBox: "0 0 48 48", "aria-hidden": true, className }, /* @__PURE__ */ createElement4("path", { fill: "#EA4335", d: "M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" }), /* @__PURE__ */ createElement4("path", { fill: "#4285F4", d: "M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" }), /* @__PURE__ */ createElement4("path", { fill: "#FBBC05", d: "M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" }), /* @__PURE__ */ createElement4("path", { fill: "#34A853", d: "M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" }));
}
var SERVICE_ICONS = { gmail: Mail, calendar: CalendarDays, drive: HardDrive };
function ServiceIcon({ service, className }) {
  const Icon2 = SERVICE_ICONS[service];
  return /* @__PURE__ */ createElement4(Icon2, { "aria-hidden": true, className: cn("size-4", className) });
}
function serviceName(service) {
  return t(`service.${service}`);
}
function levelName(service, level) {
  return t(levelKey(service, level));
}
function levelHint(service, level) {
  const shown = shownLevel(service, level);
  return t(`levelHint.${service}.${shown}`);
}
function LevelMenu({ service, value, disabled, onChoose }) {
  const current = shownLevel(service, value);
  const label = t("levelFor", { service: serviceName(service) });
  return /* @__PURE__ */ createElement4(DropdownMenu, { modal: false }, /* @__PURE__ */ createElement4(DropdownMenuTrigger, { asChild: true }, /* @__PURE__ */ createElement4(
    Button,
    {
      type: "button",
      variant: "outline",
      size: "sm",
      disabled,
      "aria-label": label,
      title: label,
      "data-level-menu": service,
      className: "h-8 gap-1.5"
    },
    levelName(service, current),
    /* @__PURE__ */ createElement4(ChevronDown, { "aria-hidden": true, className: "size-3.5" })
  )), /* @__PURE__ */ createElement4(DropdownMenuContent, { align: "end", style: { minWidth: "14rem" } }, /* @__PURE__ */ createElement4(PortalScope, null, serviceLevels(service).map((level) => /* @__PURE__ */ createElement4(
    DropdownMenuItem,
    {
      key: level,
      "data-level": level,
      onSelect: () => {
        if (level !== current) onChoose(level);
      },
      className: "items-start"
    },
    /* @__PURE__ */ createElement4(Check, { "aria-hidden": true, className: cn("mt-0.5", level === current ? "opacity-100" : "opacity-0") }),
    /* @__PURE__ */ createElement4("span", { className: "flex min-w-0 flex-col" }, /* @__PURE__ */ createElement4("span", null, levelName(service, level)), /* @__PURE__ */ createElement4("span", { className: "text-xs opacity-70" }, levelHint(service, level)))
  )))));
}
function GoogleBreadcrumb({ trail }) {
  return /* @__PURE__ */ createElement4("nav", { "aria-label": t("breadcrumb"), className: "flex min-w-0 items-center gap-1 text-[13px]" }, trail.map((step, i) => {
    const last = i === trail.length - 1;
    return /* @__PURE__ */ createElement4("span", { key: `${i}:${step.label}`, className: "flex min-w-0 items-center gap-1" }, i > 0 ? /* @__PURE__ */ createElement4(ChevronRight, { "aria-hidden": true, className: "size-3.5 shrink-0 text-muted-foreground" }) : null, last || !step.onClick ? /* @__PURE__ */ createElement4("span", { "aria-current": last ? "page" : void 0, className: cn("min-w-0 truncate", last && "font-medium") }, step.label) : /* @__PURE__ */ createElement4(
      "button",
      {
        type: "button",
        onClick: step.onClick,
        className: "rounded px-1 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
      },
      step.label
    ));
  }));
}
function GoogleHeader({ mark, title, status, action }) {
  return /* @__PURE__ */ createElement4("header", { className: "flex items-center gap-4" }, /* @__PURE__ */ createElement4("span", { className: "flex size-12 shrink-0 items-center justify-center rounded-xl bg-muted" }, mark), /* @__PURE__ */ createElement4("div", { className: "min-w-0 flex-1 space-y-1" }, /* @__PURE__ */ createElement4("h3", { className: "m-0 truncate text-lg font-semibold" }, title), /* @__PURE__ */ createElement4("div", { className: "flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1" }, status)), action ? /* @__PURE__ */ createElement4("div", { className: "shrink-0" }, action) : null);
}
function AccountInitial({ email }) {
  return /* @__PURE__ */ createElement4("span", { "aria-hidden": true, className: "flex size-8 items-center justify-center rounded-full bg-background text-[13px] font-semibold uppercase" }, email.slice(0, 1));
}

export {
  ChevronRight,
  t,
  GoogleCallError,
  googleApi,
  openConsent,
  useGoogleAccounts,
  connectorStatus,
  PortalScope,
  GoogleMark,
  ServiceIcon,
  serviceName,
  levelName,
  LevelMenu,
  GoogleBreadcrumb,
  GoogleHeader,
  AccountInitial
};
