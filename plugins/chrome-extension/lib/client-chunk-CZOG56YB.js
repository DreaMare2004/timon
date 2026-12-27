// src/strings.ts
import { createTranslator } from "@timon/ui";

// locales/de.json
var de_default = {
  description: "Sprich in der Chrome-Seitenleiste mit deinen Agenten. Autorisiere die Erweiterung einmal: Diese Seite gibt ihr ein eigenes Token, das du jederzeit widerrufen kannst.",
  authorize: {
    title: "Chrome-Erweiterung autorisieren",
    notChrome: "Dieser Browser kann die Erweiterung nicht erreichen. Öffne diese Seite in Chrome oder nutze unten einen Einmalcode.",
    idLabel: "Erweiterungs-ID (32 Buchstaben, a bis p)",
    nameLabel: "Name (optional)",
    namePlaceholder: "Chrome auf meinem Laptop",
    submit: "Autorisieren",
    working: "Wird autorisiert…",
    success: "Die Erweiterung ist autorisiert.",
    errors: {
      invalid_id: "Eine Erweiterungs-ID besteht aus 32 Buchstaben von a bis p.",
      unavailable: "Dieser Browser kann keine Nachrichten an Erweiterungen senden. Öffne diese Seite in Chrome oder nutze einen Einmalcode.",
      no_extension: "Die Erweiterung hat nicht geantwortet. Prüfe ihre ID und ob sie installiert und aktiviert ist, und versuche es dann erneut.",
      rejected: "Die Erweiterung hat die Kopplung abgelehnt. Prüfe, ob sie von diesem Timon stammt.",
      rejected_origin: "Die Erweiterung hat die Kopplung abgelehnt: Diese Seite ist keine lokale Timon-Seite.",
      rejected_verify: "Die Erweiterung konnte das Token nicht beim Timon-Daemon bestätigen. Versuche es erneut oder nutze einen Einmalcode.",
      rejected_unreachable: "Die Erweiterung konnte den Timon-Daemon nicht erreichen. Prüfe, ob er läuft, und versuche es dann erneut.",
      rejected_existing: "Die Erweiterung ist bereits mit einem anderen Timon verbunden. Trenne sie zuerst in der Erweiterung und autorisiere sie dann erneut.",
      request: "Timon konnte die Erweiterung nicht autorisieren. Versuche es erneut."
    }
  },
  code: {
    title: "Einmalcode",
    hint: "Falls die Schaltfläche oben nicht funktioniert, erzeuge einen Code und gib ihn in der Erweiterung ein. Er ist 5 Minuten gültig und funktioniert einmal.",
    generate: "Code erzeugen",
    error: "Der Code konnte nicht erzeugt werden. Höchstens 5 können gleichzeitig ausstehen.",
    address: "Adresse zur Eingabe in der Erweiterung:",
    expires: "Läuft ab: {date}",
    remoteAddress: "Ein Chrome auf einem anderen Computer verwendet stattdessen diese Adresse:",
    remoteHint: "Öffne in jenem Chrome die Timon-Erweiterung, wähle „Timon auf einem anderen Computer“ und gib diese HTTPS-Adresse und den Code ein. Ein Timon auf diesem Computer kann dann gemäß deinen Einstellungen in jenem Chrome lesen und handeln: Schalte die Autonomie nur für ein Chrome ein, dem du vertraust."
  },
  list: {
    title: "Gekoppelte Erweiterungen",
    empty: "Keine Erweiterung ist gekoppelt.",
    loadError: "Die gekoppelten Erweiterungen konnten nicht geladen werden.",
    extensionId: "ID {id}",
    lastSeen: "Letzte Aktivität {date}",
    neverSeen: "Noch keine Aktivität",
    revoke: "Widerrufen",
    revoked: "Erweiterung widerrufen.",
    revokeError: "Die Erweiterung konnte nicht widerrufen werden.",
    remote: "Chrome auf einem anderen Computer · {origin}"
  },
  all: {
    requestsTitle: "Ein Chrome-Profil möchte sich verbinden",
    requestText: "Das Chrome-Profil „{label}“ möchte sich mit Timon auf diesem Computer verbinden.",
    allow: "Erlauben",
    deny: "Ablehnen",
    requestGone: "Über diese Anfrage wurde bereits entschieden oder sie ist abgelaufen."
  },
  connect: {
    title: "Chrome verbinden",
    intro: "Timon arbeitet in deinem Chrome über eine kleine Erweiterung. Füge sie jedem Profil hinzu, das du nutzt: ein Klick pro Profil, nichts einzutippen.",
    none: "Auf diesem Computer wurde kein Chrome-Profil gefunden. Installiere Chrome, öffne es einmal und komm dann zurück.",
    loadError: "Timon konnte deine Chrome-Profile nicht lesen.",
    refresh: "Aktualisieren",
    state: {
      connected: "Verbunden",
      paired: "Verbunden (Fenster geschlossen)",
      installed: "Erweiterung installiert, nicht verbunden",
      not_installed: "Erweiterung nicht hinzugefügt",
      removed: "Erweiterung aus diesem Profil entfernt"
    },
    action: {
      add: "Zu diesem Profil hinzufügen",
      pair: "Dieses Profil verbinden",
      waiting: "Warten auf die Erweiterung…",
      retry: "Erneut versuchen"
    },
    waitingHint: "Füge die Erweiterung in jenem Profil hinzu (Chrome bittet dich, sie zu aktivieren): Diese Zeile wechselt von selbst zu „Verbunden“.",
    failedHint: "Die Erweiterung ist nicht rechtzeitig erschienen.",
    browserProfile: "{name} ({browser})",
    store: {
      title: "Aus dem Chrome Web Store",
      body: "„Zu diesem Profil hinzufügen“ öffnet in jenem Profil die Seite der Timon-Erweiterung."
    },
    provisional: {
      title: "Vorläufig: noch nicht im Chrome Web Store",
      body: "Bis die Erweiterung veröffentlicht ist, öffnet „Zu diesem Profil hinzufügen“ eine Hilfeseite für Mitwirkende (Entwicklermodus, Entpackte Erweiterung laden). Sie ist noch nicht für alle gedacht."
    },
    autonomy: {
      title: "Meine Agenten selbstständig surfen lassen",
      intro: "Ein Schalter für alle deine verbundenen Profile. Standardmäßig an; du kannst ihn jederzeit ausschalten.",
      on: "Agenten dürfen in jedem verbundenen Profil selbstständig surfen.",
      off: "Agenten können nicht selbstständig surfen.",
      applied: "{count} von {total} verbundenen Profilen wenden es an.",
      enable: "Einschalten…",
      disable: "Ausschalten",
      consentTitle: "Was Agenten tun können",
      consentBody: "Agenten, die Timon startet (Routinen, Aufgaben, andere Agenten), öffnen Websites in einem eigenen Fenster in deinen verbundenen Chrome-Profilen, mit den dort angemeldeten Konten, und klicken und tippen, ohne dass du am Bildschirm bist. Sie tippen nie in ein Passwortfeld und sehen nie deine anderen Tabs.",
      guardrails: "Deine Grenzen: Websites sperren, vor jeder neuen Website fragen lassen, JavaScript ausschalten, alles über die Erweiterung pausieren oder stoppen. Ein Agent kann dies nie selbst einschalten: nur du, hier oder in der Erweiterung.",
      agree: "Ich habe verstanden und stimme zu",
      confirm: "Einschalten",
      cancel: "Abbrechen",
      error: "Die Einstellung konnte nicht geändert werden."
    },
    advanced: {
      title: "Erweitert",
      hint: "Autorisierung über die Erweiterungs-ID und die gekoppelten Erweiterungen zum Widerrufen. Die meisten brauchen das nie."
    },
    card: {
      title: "Chrome verbinden",
      body: "Lass deine Agenten in deinem Browser arbeiten. Es dauert eine Minute, und du musst nichts eintippen.",
      action: "Chrome verbinden",
      pending: "Ein Chrome-Profil möchte sich verbinden. Erlaube es unten."
    },
    everywhere: {
      title: "Alle meine Profile auf einmal",
      intro: "Ein Klick bietet die Erweiterung jedem Profil der Chrome-basierten Browser auf diesem Computer an. Chrome bittet dich, die Erweiterung in jedem Profil zu aktivieren; jede Zeile unten wechselt dabei zu „Verbunden“.",
      unavailable: "Verfügbar, sobald die Erweiterung im Chrome Web Store veröffentlicht ist.",
      add: "Zu allen meinen Profilen hinzufügen",
      placed: "Fertig: Deine Browser bieten die Erweiterung jetzt in jedem Profil an.",
      waiting: "Warten, bis du sie aktivierst. Profile: {count}.",
      remove: "Aus allen meinen Profilen entfernen",
      removeHint: "Die Erweiterung wird dann nicht mehr angeboten. Eine bereits installierte Erweiterung bleibt, bis du sie aus Chrome entfernst (chrome://extensions).",
      error: "Die Browser konnten nicht aktualisiert werden."
    },
    remote: {
      label: "{name} · auf einem anderen Computer ({origin})",
      note: "Dieses Chrome ist auf einem anderen Computer: Nur seine verbundenen Profile lassen sich steuern. Timon kann dort keine Profile öffnen oder hinzufügen."
    }
  },
  pair: {
    title: "Browser verbinden",
    connected: "Ein Browser ist verbunden.",
    another: "Weiteren Browser verbinden",
    step1: "1. Erzeuge einen Code.",
    step2: "2. Gib in der Timon-Erweiterung diese Adresse und diesen Code ein.",
    step2Wait: "Adresse und Code erscheinen hier.",
    regenerate: "Neuer Code",
    addressLabel: "Adresse:",
    codeLabel: "Code:",
    copy: "Kopieren",
    copied: "Kopiert.",
    copyError: "Kopieren nicht möglich."
  }
};

// locales/en.json
var en_default = {
  description: "Talk to your agents from the Chrome side panel. Authorize the extension once: this page gives it a token of its own, which you can revoke at any time.",
  authorize: {
    title: "Authorize the Chrome extension",
    notChrome: "This browser cannot reach the extension. Open this page in Chrome, or use a one-time code below.",
    idLabel: "Extension ID (32 letters, a to p)",
    nameLabel: "Name (optional)",
    namePlaceholder: "Chrome on my laptop",
    submit: "Authorize",
    working: "Authorizing…",
    success: "The extension is authorized.",
    errors: {
      invalid_id: "An extension ID is 32 letters from a to p.",
      unavailable: "This browser cannot message extensions. Open this page in Chrome, or use a one-time code.",
      no_extension: "The extension did not answer. Check its ID, that it is installed and enabled, then try again.",
      rejected: "The extension refused the pairing. Check that it comes from this Timon.",
      rejected_origin: "The extension refused the pairing: this page is not a local Timon page.",
      rejected_verify: "The extension could not confirm the token with the Timon daemon. Try again, or use a one-time code.",
      rejected_unreachable: "The extension could not reach the Timon daemon. Check that it is running, then try again.",
      rejected_existing: "The extension is already connected to another Timon. Disconnect it in the extension first, then authorize again.",
      request: "Timon could not authorize the extension. Try again."
    }
  },
  code: {
    title: "One-time code",
    hint: "If the button above does not work, generate a code and type it in the extension. It is valid 5 minutes and works once.",
    generate: "Generate a code",
    error: "The code could not be generated. At most 5 can wait at a time.",
    address: "Address to enter in the extension:",
    expires: "Expires {date}",
    remoteAddress: "A Chrome on another computer uses this address instead:",
    remoteHint: "In that Chrome, open the Timon extension, choose “Timon on another computer”, enter this HTTPS address and the code. A Timon on this machine will then be able to read and act in that Chrome, according to your settings: switch autonomy on only for a Chrome you trust."
  },
  list: {
    title: "Paired extensions",
    empty: "No extension is paired.",
    loadError: "The paired extensions could not be loaded.",
    extensionId: "ID {id}",
    lastSeen: "Last activity {date}",
    neverSeen: "No activity yet",
    revoke: "Revoke",
    revoked: "Extension revoked.",
    revokeError: "The extension could not be revoked.",
    remote: "Chrome on another computer · {origin}"
  },
  all: {
    requestsTitle: "A Chrome profile asks to connect",
    requestText: "The Chrome profile “{label}” asks to connect to Timon on this computer.",
    allow: "Allow",
    deny: "Refuse",
    requestGone: "This request was already decided or has expired."
  },
  connect: {
    title: "Connect Chrome",
    intro: "Timon works in your Chrome through a small extension. Add it to each profile you use: one click per profile, nothing to type.",
    none: "No Chrome profile was found on this computer. Install Chrome, open it once, then come back.",
    loadError: "Timon could not read your Chrome profiles.",
    refresh: "Refresh",
    state: {
      connected: "Connected",
      paired: "Connected (window closed)",
      installed: "Extension installed, not connected",
      not_installed: "Extension not added",
      removed: "Extension removed from this profile"
    },
    action: {
      add: "Add to this profile",
      pair: "Connect this profile",
      waiting: "Waiting for the extension…",
      retry: "Try again"
    },
    waitingHint: "Add the extension in that profile (Chrome asks you to enable it): this row turns to “Connected” by itself.",
    failedHint: "The extension did not show up in time.",
    browserProfile: "{name} ({browser})",
    store: {
      title: "From the Chrome Web Store",
      body: "“Add to this profile” opens the Timon extension page in that profile."
    },
    provisional: {
      title: "Provisional: not on the Chrome Web Store yet",
      body: "Until the extension is published, “Add to this profile” opens a help page for contributors (Developer mode, Load unpacked). It is not meant for everyone yet."
    },
    autonomy: {
      title: "Let my agents browse on their own",
      intro: "One switch for all your connected profiles. On by default; switch it off at any time.",
      on: "Agents may browse on their own in every connected profile.",
      off: "Agents cannot browse on their own.",
      applied: "{count} of {total} connected profiles apply it.",
      enable: "Switch on…",
      disable: "Switch off",
      consentTitle: "What agents will be able to do",
      consentBody: "Agents Timon starts (routines, tasks, other agents) will open sites in a window of their own in your connected Chrome profiles, with the accounts you are signed in to there, and click and type without you being at the screen. They never type in a password field and never see your other tabs.",
      guardrails: "Your limits: block sites, ask before each new site, switch JavaScript off, pause or stop everything from the extension. An agent can never switch this on by itself: only you, here or in the extension.",
      agree: "I understand and I agree",
      confirm: "Switch on",
      cancel: "Cancel",
      error: "The setting could not be changed."
    },
    advanced: {
      title: "Advanced",
      hint: "Authorization by extension ID, and the paired extensions to revoke. Most people never need this."
    },
    card: {
      title: "Connect Chrome",
      body: "Let your agents work in your browser. It takes a minute and nothing to type.",
      action: "Connect Chrome",
      pending: "A Chrome profile asks to connect. Allow it below."
    },
    everywhere: {
      title: "All my profiles at once",
      intro: "One click offers the extension to every profile of the Chrome-based browsers on this computer. Chrome will ask you to enable the extension in each profile; each row below turns to “Connected” as you do.",
      unavailable: "Available as soon as the extension is published on the Chrome Web Store.",
      add: "Add to all my profiles",
      placed: "Done: your browsers now offer the extension in every profile.",
      waiting: "Waiting for you to enable it in {count} profile(s).",
      remove: "Remove from all my profiles",
      removeHint: "This stops offering the extension. An extension already installed stays until you remove it from Chrome (chrome://extensions).",
      error: "The browsers could not be updated."
    },
    remote: {
      label: "{name} · on another computer ({origin})",
      note: "This Chrome is on another computer: only its connected profiles can be driven. Timon cannot open or add profiles there."
    }
  },
  pair: {
    title: "Connect a browser",
    connected: "A browser is connected.",
    another: "Connect another browser",
    step1: "1. Generate a code.",
    step2: "2. In the Timon extension, enter this address and this code.",
    step2Wait: "The address and the code appear here.",
    regenerate: "New code",
    addressLabel: "Address:",
    codeLabel: "Code:",
    copy: "Copy",
    copied: "Copied.",
    copyError: "Could not copy."
  }
};

// locales/es.json
var es_default = {
  description: "Habla con tus agentes desde el panel lateral de Chrome. Autoriza la extensión una vez: esta página le da un token propio, que puedes revocar en cualquier momento.",
  authorize: {
    title: "Autorizar la extensión de Chrome",
    notChrome: "Este navegador no puede acceder a la extensión. Abre esta página en Chrome o usa un código de un solo uso más abajo.",
    idLabel: "ID de la extensión (32 letras, de la a a la p)",
    nameLabel: "Nombre (opcional)",
    namePlaceholder: "Chrome en mi portátil",
    submit: "Autorizar",
    working: "Autorizando…",
    success: "La extensión está autorizada.",
    errors: {
      invalid_id: "El ID de una extensión tiene 32 letras de la a a la p.",
      unavailable: "Este navegador no puede enviar mensajes a extensiones. Abre esta página en Chrome o usa un código de un solo uso.",
      no_extension: "La extensión no respondió. Comprueba su ID y que esté instalada y activada, y vuelve a intentarlo.",
      rejected: "La extensión rechazó la vinculación. Comprueba que proceda de este Timon.",
      rejected_origin: "La extensión rechazó la vinculación: esta página no es una página local de Timon.",
      rejected_verify: "La extensión no pudo confirmar el token con el daemon de Timon. Vuelve a intentarlo o usa un código de un solo uso.",
      rejected_unreachable: "La extensión no pudo conectar con el daemon de Timon. Comprueba que esté en marcha y vuelve a intentarlo.",
      rejected_existing: "La extensión ya está conectada a otro Timon. Desconéctala primero en la extensión y vuelve a autorizarla.",
      request: "Timon no pudo autorizar la extensión. Vuelve a intentarlo."
    }
  },
  code: {
    title: "Código de un solo uso",
    hint: "Si el botón de arriba no funciona, genera un código y escríbelo en la extensión. Es válido durante 5 minutos y funciona una sola vez.",
    generate: "Generar un código",
    error: "No se pudo generar el código. Puede haber como máximo 5 pendientes a la vez.",
    address: "Dirección que debes introducir en la extensión:",
    expires: "Caduca: {date}",
    remoteAddress: "Un Chrome en otro ordenador usa esta dirección en su lugar:",
    remoteHint: "En ese Chrome, abre la extensión de Timon, elige «Timon en otro ordenador» e introduce esta dirección HTTPS y el código. Un Timon en este equipo podrá entonces leer y actuar en ese Chrome, según tus ajustes: activa la autonomía solo para un Chrome en el que confíes."
  },
  list: {
    title: "Extensiones vinculadas",
    empty: "No hay ninguna extensión vinculada.",
    loadError: "No se pudieron cargar las extensiones vinculadas.",
    extensionId: "ID {id}",
    lastSeen: "Última actividad {date}",
    neverSeen: "Sin actividad todavía",
    revoke: "Revocar",
    revoked: "Extensión revocada.",
    revokeError: "No se pudo revocar la extensión.",
    remote: "Chrome en otro ordenador · {origin}"
  },
  all: {
    requestsTitle: "Un perfil de Chrome solicita conectarse",
    requestText: "El perfil de Chrome «{label}» solicita conectarse a Timon en este ordenador.",
    allow: "Permitir",
    deny: "Rechazar",
    requestGone: "Esta solicitud ya se resolvió o ha caducado."
  },
  connect: {
    title: "Conectar Chrome",
    intro: "Timon trabaja en tu Chrome mediante una pequeña extensión. Añádela a cada perfil que uses: un clic por perfil, nada que escribir.",
    none: "No se encontró ningún perfil de Chrome en este ordenador. Instala Chrome, ábrelo una vez y vuelve aquí.",
    loadError: "Timon no pudo leer tus perfiles de Chrome.",
    refresh: "Actualizar",
    state: {
      connected: "Conectado",
      paired: "Conectado (ventana cerrada)",
      installed: "Extensión instalada, sin conectar",
      not_installed: "Extensión no añadida",
      removed: "Extensión eliminada de este perfil"
    },
    action: {
      add: "Añadir a este perfil",
      pair: "Conectar este perfil",
      waiting: "Esperando a la extensión…",
      retry: "Reintentar"
    },
    waitingHint: "Añade la extensión en ese perfil (Chrome te pide que la actives): esta fila pasa a «Conectado» por sí sola.",
    failedHint: "La extensión no apareció a tiempo.",
    browserProfile: "{name} ({browser})",
    store: {
      title: "Desde Chrome Web Store",
      body: "«Añadir a este perfil» abre la página de la extensión de Timon en ese perfil."
    },
    provisional: {
      title: "Provisional: aún no está en Chrome Web Store",
      body: "Hasta que se publique la extensión, «Añadir a este perfil» abre una página de ayuda para colaboradores (modo de desarrollador, cargar descomprimida). Todavía no está pensada para todo el mundo."
    },
    autonomy: {
      title: "Dejar que mis agentes naveguen por su cuenta",
      intro: "Un solo interruptor para todos tus perfiles conectados. Activado de forma predeterminada; desactívalo cuando quieras.",
      on: "Los agentes pueden navegar por su cuenta en todos los perfiles conectados.",
      off: "Los agentes no pueden navegar por su cuenta.",
      applied: "{count} de {total} perfiles conectados lo aplican.",
      enable: "Activar…",
      disable: "Desactivar",
      consentTitle: "Qué podrán hacer los agentes",
      consentBody: "Los agentes que inicia Timon (rutinas, tareas, otros agentes) abrirán sitios en una ventana propia en tus perfiles de Chrome conectados, con las cuentas en las que has iniciado sesión allí, y harán clic y escribirán sin que estés ante la pantalla. Nunca escriben en un campo de contraseña y nunca ven tus otras pestañas.",
      guardrails: "Tus límites: bloquear sitios, preguntar antes de cada sitio nuevo, desactivar JavaScript, pausar o detener todo desde la extensión. Un agente nunca puede activar esto por sí mismo: solo tú, aquí o en la extensión.",
      agree: "Lo entiendo y acepto",
      confirm: "Activar",
      cancel: "Cancelar",
      error: "No se pudo cambiar el ajuste."
    },
    advanced: {
      title: "Avanzado",
      hint: "Autorización por ID de extensión y las extensiones vinculadas que puedes revocar. La mayoría no lo necesita nunca."
    },
    card: {
      title: "Conectar Chrome",
      body: "Deja que tus agentes trabajen en tu navegador. Lleva un minuto y no hay nada que escribir.",
      action: "Conectar Chrome",
      pending: "Un perfil de Chrome solicita conectarse. Permítelo más abajo."
    },
    everywhere: {
      title: "Todos mis perfiles a la vez",
      intro: "Un clic ofrece la extensión a todos los perfiles de los navegadores basados en Chrome de este ordenador. Chrome te pedirá que actives la extensión en cada perfil; cada fila de abajo pasa a «Conectado» a medida que lo haces.",
      unavailable: "Disponible en cuanto la extensión se publique en Chrome Web Store.",
      add: "Añadir a todos mis perfiles",
      placed: "Listo: tus navegadores ofrecen ahora la extensión en todos los perfiles.",
      waiting: "Esperando a que la actives. Perfiles: {count}.",
      remove: "Quitar de todos mis perfiles",
      removeHint: "Esto deja de ofrecer la extensión. Una extensión ya instalada permanece hasta que la quites de Chrome (chrome://extensions).",
      error: "No se pudieron actualizar los navegadores."
    },
    remote: {
      label: "{name} · en otro ordenador ({origin})",
      note: "Este Chrome está en otro ordenador: solo se pueden controlar sus perfiles conectados. Timon no puede abrir ni añadir perfiles allí."
    }
  },
  pair: {
    title: "Conectar un navegador",
    connected: "Hay un navegador conectado.",
    another: "Conectar otro navegador",
    step1: "1. Genera un código.",
    step2: "2. En la extensión de Timon, introduce esta dirección y este código.",
    step2Wait: "La dirección y el código aparecen aquí.",
    regenerate: "Nuevo código",
    addressLabel: "Dirección:",
    codeLabel: "Código:",
    copy: "Copiar",
    copied: "Copiado.",
    copyError: "No se pudo copiar."
  }
};

// locales/fr.json
var fr_default = {
  description: "Parlez à vos agents depuis le panneau latéral de Chrome. Autorisez l'extension une fois : cette page lui remet un jeton qui lui est propre, que vous pouvez révoquer à tout moment.",
  authorize: {
    title: "Autoriser l'extension Chrome",
    notChrome: "Ce navigateur ne peut pas joindre l'extension. Ouvrez cette page dans Chrome, ou utilisez un code à usage unique ci-dessous.",
    idLabel: "Identifiant de l'extension (32 lettres, de a à p)",
    nameLabel: "Nom (facultatif)",
    namePlaceholder: "Chrome sur mon portable",
    submit: "Autoriser",
    working: "Autorisation…",
    success: "L'extension est autorisée.",
    errors: {
      invalid_id: "Un identifiant d'extension compte 32 lettres de a à p.",
      unavailable: "Ce navigateur ne peut pas écrire aux extensions. Ouvrez cette page dans Chrome, ou utilisez un code à usage unique.",
      no_extension: "L'extension n'a pas répondu. Vérifiez son identifiant, qu'elle est installée et activée, puis réessayez.",
      rejected: "L'extension a refusé l'appairage. Vérifiez qu'elle vient de ce Timon.",
      rejected_origin: "L'extension a refusé l'appairage : cette page n'est pas une page Timon locale.",
      rejected_verify: "L'extension n'a pas pu faire confirmer le jeton par le daemon Timon. Réessayez, ou utilisez un code à usage unique.",
      rejected_unreachable: "L'extension n'a pas pu joindre le daemon Timon. Vérifiez qu'il tourne, puis réessayez.",
      rejected_existing: "L'extension est déjà connectée à un autre Timon. Déconnectez-la d'abord dans l'extension, puis autorisez à nouveau.",
      request: "Timon n'a pas pu autoriser l'extension. Réessayez."
    }
  },
  code: {
    title: "Code à usage unique",
    hint: "Si le bouton ci-dessus ne marche pas, générez un code et saisissez-le dans l'extension. Il est valable 5 minutes et ne sert qu'une fois.",
    generate: "Générer un code",
    error: "Le code n'a pas pu être généré. Au plus 5 peuvent attendre en même temps.",
    address: "Adresse à saisir dans l'extension :",
    expires: "Expire le {date}",
    remoteAddress: "Un Chrome sur un autre ordinateur utilise plutôt cette adresse :",
    remoteHint: "Dans ce Chrome, ouvrez l’extension Timon, choisissez « Timon sur un autre ordinateur », saisissez cette adresse HTTPS et le code. Un Timon sur cette machine pourra alors lire et agir dans ce Chrome selon vos réglages : n’activez l’autonomie que pour un Chrome de confiance."
  },
  list: {
    title: "Extensions appairées",
    empty: "Aucune extension n'est appairée.",
    loadError: "Les extensions appairées n'ont pas pu être chargées.",
    extensionId: "ID {id}",
    lastSeen: "Dernière activité {date}",
    neverSeen: "Aucune activité pour l'instant",
    revoke: "Révoquer",
    revoked: "Extension révoquée.",
    revokeError: "L'extension n'a pas pu être révoquée.",
    remote: "Chrome sur un autre ordinateur · {origin}"
  },
  all: {
    requestsTitle: "Un profil Chrome demande à se connecter",
    requestText: "Le profil Chrome « {label} » demande à se connecter à Timon sur cet ordinateur.",
    allow: "Autoriser",
    deny: "Refuser",
    requestGone: "Cette demande a déjà été traitée ou a expiré."
  },
  connect: {
    title: "Connecter Chrome",
    intro: "Timon travaille dans votre Chrome grâce à une petite extension. Ajoutez-la à chaque profil que vous utilisez : un clic par profil, rien à saisir.",
    none: "Aucun profil Chrome trouvé sur cet ordinateur. Installez Chrome, ouvrez-le une fois, puis revenez.",
    loadError: "Timon n’a pas pu lire vos profils Chrome.",
    refresh: "Actualiser",
    state: {
      connected: "Connecté",
      paired: "Connecté (fenêtre fermée)",
      installed: "Extension installée, pas connectée",
      not_installed: "Extension non ajoutée",
      removed: "Extension retirée de ce profil"
    },
    action: {
      add: "Ajouter à ce profil",
      pair: "Connecter ce profil",
      waiting: "En attente de l’extension…",
      retry: "Réessayer"
    },
    waitingHint: "Ajoutez l’extension dans ce profil (Chrome vous demande de l’activer) : cette ligne passe à « Connecté » toute seule.",
    failedHint: "L’extension n’est pas apparue à temps.",
    browserProfile: "{name} ({browser})",
    store: {
      title: "Depuis le Chrome Web Store",
      body: "« Ajouter à ce profil » ouvre la page de l’extension Timon dans ce profil."
    },
    provisional: {
      title: "Provisoire : pas encore sur le Chrome Web Store",
      body: "Tant que l’extension n’est pas publiée, « Ajouter à ce profil » ouvre une page d’aide pour les contributeurs (mode développeur, charger l’extension non empaquetée). Elle n’est pas encore destinée à tout le monde."
    },
    autonomy: {
      title: "Laisser mes agents naviguer seuls",
      intro: "Un seul interrupteur pour tous vos profils connectés. Activé par défaut ; désactivez-le à tout moment.",
      on: "Les agents peuvent naviguer seuls dans tous les profils connectés.",
      off: "Les agents ne peuvent pas naviguer seuls.",
      applied: "{count} profils connectés sur {total} l’appliquent.",
      enable: "Activer…",
      disable: "Désactiver",
      consentTitle: "Ce que les agents pourront faire",
      consentBody: "Les agents lancés par Timon (routines, tâches, autres agents) ouvriront des sites dans une fenêtre à eux, dans vos profils Chrome connectés, avec les comptes où vous êtes connecté, et cliqueront et saisiront sans que vous soyez devant l’écran. Ils ne saisissent jamais dans un champ de mot de passe et ne voient jamais vos autres onglets.",
      guardrails: "Vos limites : bloquer des sites, demander avant chaque nouveau site, désactiver JavaScript, mettre en pause ou tout arrêter depuis l’extension. Un agent ne peut jamais l’activer lui-même : vous seul, ici ou dans l’extension.",
      agree: "J’ai compris et j’accepte",
      confirm: "Activer",
      cancel: "Annuler",
      error: "Le réglage n’a pas pu être modifié."
    },
    advanced: {
      title: "Avancé",
      hint: "Autorisation par identifiant d’extension, et extensions appairées à révoquer. La plupart des gens n’en ont jamais besoin."
    },
    card: {
      title: "Connecter Chrome",
      body: "Laissez vos agents travailler dans votre navigateur. Une minute, rien à saisir.",
      action: "Connecter Chrome",
      pending: "Un profil Chrome demande à se connecter. Autorisez-le ci-dessous."
    },
    everywhere: {
      title: "Tous mes profils d’un coup",
      intro: "Un clic propose l’extension à chaque profil des navigateurs basés sur Chrome de cet ordinateur. Chrome vous demandera d’activer l’extension dans chaque profil ; chaque ligne ci-dessous passe à « Connecté » au fur et à mesure.",
      unavailable: "Disponible dès la publication sur le Chrome Web Store.",
      add: "Ajouter à tous mes profils",
      placed: "C’est fait : vos navigateurs proposent maintenant l’extension dans chaque profil.",
      waiting: "En attente de votre activation dans {count} profil(s).",
      remove: "Retirer de tous mes profils",
      removeHint: "Cela arrête de proposer l’extension. Une extension déjà installée reste en place tant que vous ne la retirez pas depuis Chrome (chrome://extensions).",
      error: "Les navigateurs n’ont pas pu être mis à jour."
    },
    remote: {
      label: "{name} · sur un autre ordinateur ({origin})",
      note: "Ce Chrome est sur un autre ordinateur : seuls ses profils connectés sont pilotables. Timon ne peut pas y ouvrir ni y ajouter de profil."
    }
  },
  pair: {
    title: "Connecter un navigateur",
    connected: "Un navigateur est connecté.",
    another: "Connecter un autre navigateur",
    step1: "1. Générez un code.",
    step2: "2. Dans l’extension Timon, saisissez cette adresse et ce code.",
    step2Wait: "L’adresse et le code s’affichent ici.",
    regenerate: "Nouveau code",
    addressLabel: "Adresse :",
    codeLabel: "Code :",
    copy: "Copier",
    copied: "Copié.",
    copyError: "Copie impossible."
  }
};

// locales/it.json
var it_default = {
  description: "Parla con i tuoi agenti dal pannello laterale di Chrome. Autorizza l’estensione una volta: questa pagina le assegna un token tutto suo, che puoi revocare in qualsiasi momento.",
  authorize: {
    title: "Autorizza l’estensione Chrome",
    notChrome: "Questo browser non può raggiungere l’estensione. Apri questa pagina in Chrome o usa un codice monouso qui sotto.",
    idLabel: "ID dell’estensione (32 lettere, dalla a alla p)",
    nameLabel: "Nome (facoltativo)",
    namePlaceholder: "Chrome sul mio portatile",
    submit: "Autorizza",
    working: "Autorizzazione in corso…",
    success: "L’estensione è autorizzata.",
    errors: {
      invalid_id: "L’ID di un’estensione è composto da 32 lettere dalla a alla p.",
      unavailable: "Questo browser non può inviare messaggi alle estensioni. Apri questa pagina in Chrome o usa un codice monouso.",
      no_extension: "L’estensione non ha risposto. Controlla il suo ID e che sia installata e attivata, poi riprova.",
      rejected: "L’estensione ha rifiutato l’abbinamento. Controlla che provenga da questo Timon.",
      rejected_origin: "L’estensione ha rifiutato l’abbinamento: questa pagina non è una pagina locale di Timon.",
      rejected_verify: "L’estensione non ha potuto confermare il token con il daemon di Timon. Riprova o usa un codice monouso.",
      rejected_unreachable: "L’estensione non ha potuto raggiungere il daemon di Timon. Controlla che sia in esecuzione, poi riprova.",
      rejected_existing: "L’estensione è già connessa a un altro Timon. Disconnettila prima nell’estensione, poi autorizzala di nuovo.",
      request: "Timon non ha potuto autorizzare l’estensione. Riprova."
    }
  },
  code: {
    title: "Codice monouso",
    hint: "Se il pulsante qui sopra non funziona, genera un codice e digitalo nell’estensione. È valido 5 minuti e funziona una sola volta.",
    generate: "Genera un codice",
    error: "Impossibile generare il codice. Possono essercene al massimo 5 in attesa.",
    address: "Indirizzo da inserire nell’estensione:",
    expires: "Scade: {date}",
    remoteAddress: "Un Chrome su un altro computer usa invece questo indirizzo:",
    remoteHint: "In quel Chrome, apri l’estensione Timon, scegli «Timon su un altro computer» e inserisci questo indirizzo HTTPS e il codice. Un Timon su questo computer potrà allora leggere e agire in quel Chrome, secondo le tue impostazioni: attiva l’autonomia solo per un Chrome di cui ti fidi."
  },
  list: {
    title: "Estensioni abbinate",
    empty: "Nessuna estensione abbinata.",
    loadError: "Impossibile caricare le estensioni abbinate.",
    extensionId: "ID {id}",
    lastSeen: "Ultima attività {date}",
    neverSeen: "Ancora nessuna attività",
    revoke: "Revoca",
    revoked: "Estensione revocata.",
    revokeError: "Impossibile revocare l’estensione.",
    remote: "Chrome su un altro computer · {origin}"
  },
  all: {
    requestsTitle: "Un profilo Chrome chiede di connettersi",
    requestText: "Il profilo Chrome «{label}» chiede di connettersi a Timon su questo computer.",
    allow: "Consenti",
    deny: "Rifiuta",
    requestGone: "Questa richiesta è già stata decisa o è scaduta."
  },
  connect: {
    title: "Connetti Chrome",
    intro: "Timon lavora nel tuo Chrome tramite una piccola estensione. Aggiungila a ogni profilo che usi: un clic per profilo, niente da digitare.",
    none: "Nessun profilo Chrome trovato su questo computer. Installa Chrome, aprilo una volta, poi torna qui.",
    loadError: "Timon non ha potuto leggere i tuoi profili Chrome.",
    refresh: "Aggiorna",
    state: {
      connected: "Connesso",
      paired: "Connesso (finestra chiusa)",
      installed: "Estensione installata, non connessa",
      not_installed: "Estensione non aggiunta",
      removed: "Estensione rimossa da questo profilo"
    },
    action: {
      add: "Aggiungi a questo profilo",
      pair: "Connetti questo profilo",
      waiting: "In attesa dell’estensione…",
      retry: "Riprova"
    },
    waitingHint: "Aggiungi l’estensione in quel profilo (Chrome ti chiede di attivarla): questa riga passa da sola a «Connesso».",
    failedHint: "L’estensione non è comparsa in tempo.",
    browserProfile: "{name} ({browser})",
    store: {
      title: "Dal Chrome Web Store",
      body: "«Aggiungi a questo profilo» apre la pagina dell’estensione Timon in quel profilo."
    },
    provisional: {
      title: "Provvisorio: non ancora sul Chrome Web Store",
      body: "Finché l’estensione non è pubblicata, «Aggiungi a questo profilo» apre una pagina di aiuto per i collaboratori (Modalità sviluppatore, Carica estensione non pacchettizzata). Non è ancora pensata per tutti."
    },
    autonomy: {
      title: "Lascia che i miei agenti navighino da soli",
      intro: "Un solo interruttore per tutti i tuoi profili connessi. Attivo per impostazione predefinita; disattivalo quando vuoi.",
      on: "Gli agenti possono navigare da soli in ogni profilo connesso.",
      off: "Gli agenti non possono navigare da soli.",
      applied: "{count} profili connessi su {total} lo applicano.",
      enable: "Attiva…",
      disable: "Disattiva",
      consentTitle: "Che cosa potranno fare gli agenti",
      consentBody: "Gli agenti avviati da Timon (routine, attività, altri agenti) apriranno siti in una finestra propria nei tuoi profili Chrome connessi, con gli account a cui hai effettuato l’accesso lì, e faranno clic e scriveranno senza che tu sia davanti allo schermo. Non scrivono mai in un campo password e non vedono mai le tue altre schede.",
      guardrails: "I tuoi limiti: bloccare siti, chiedere prima di ogni nuovo sito, disattivare JavaScript, sospendere o fermare tutto dall’estensione. Un agente non può mai attivarlo da solo: solo tu, qui o nell’estensione.",
      agree: "Ho capito e accetto",
      confirm: "Attiva",
      cancel: "Annulla",
      error: "Impossibile modificare l’impostazione."
    },
    advanced: {
      title: "Avanzate",
      hint: "Autorizzazione tramite ID dell’estensione ed estensioni abbinate da revocare. La maggior parte delle persone non ne ha mai bisogno."
    },
    card: {
      title: "Connetti Chrome",
      body: "Lascia che i tuoi agenti lavorino nel tuo browser. Basta un minuto e non c’è niente da digitare.",
      action: "Connetti Chrome",
      pending: "Un profilo Chrome chiede di connettersi. Consentilo qui sotto."
    },
    everywhere: {
      title: "Tutti i miei profili insieme",
      intro: "Un clic propone l’estensione a ogni profilo dei browser basati su Chrome su questo computer. Chrome ti chiederà di attivare l’estensione in ogni profilo; man mano che lo fai, ogni riga qui sotto passa a «Connesso».",
      unavailable: "Disponibile non appena l’estensione sarà pubblicata sul Chrome Web Store.",
      add: "Aggiungi a tutti i miei profili",
      placed: "Fatto: ora i tuoi browser propongono l’estensione in ogni profilo.",
      waiting: "In attesa che tu la attivi. Profili: {count}.",
      remove: "Rimuovi da tutti i miei profili",
      removeHint: "L’estensione non verrà più proposta. Un’estensione già installata resta finché non la rimuovi da Chrome (chrome://extensions).",
      error: "Impossibile aggiornare i browser."
    },
    remote: {
      label: "{name} · su un altro computer ({origin})",
      note: "Questo Chrome è su un altro computer: si possono controllare solo i suoi profili connessi. Timon non può aprire o aggiungere profili lì."
    }
  },
  pair: {
    title: "Connetti un browser",
    connected: "Un browser è connesso.",
    another: "Connetti un altro browser",
    step1: "1. Genera un codice.",
    step2: "2. Nell’estensione Timon, inserisci questo indirizzo e questo codice.",
    step2Wait: "L’indirizzo e il codice compaiono qui.",
    regenerate: "Nuovo codice",
    addressLabel: "Indirizzo:",
    codeLabel: "Codice:",
    copy: "Copia",
    copied: "Copiato.",
    copyError: "Impossibile copiare."
  }
};

// locales/ja.json
var ja_default = {
  description: "Chromeのサイドパネルからエージェントと話せます。拡張機能の認可は一度だけです。このページが専用のトークンを渡し、いつでも取り消せます。",
  authorize: {
    title: "Chrome拡張機能を認可",
    notChrome: "このブラウザーからは拡張機能に接続できません。Chromeでこのページを開くか、下のワンタイムコードを使ってください。",
    idLabel: "拡張機能のID(aからpまでの32文字)",
    nameLabel: "名前(任意)",
    namePlaceholder: "ノートPCのChrome",
    submit: "認可",
    working: "認可中…",
    success: "拡張機能を認可しました。",
    errors: {
      invalid_id: "拡張機能のIDは、aからpまでの32文字です。",
      unavailable: "このブラウザーは拡張機能にメッセージを送れません。Chromeでこのページを開くか、ワンタイムコードを使ってください。",
      no_extension: "拡張機能から応答がありませんでした。IDと、インストール済みで有効になっていることを確認してから、もう一度お試しください。",
      rejected: "拡張機能がペアリングを拒否しました。このTimonの拡張機能であることを確認してください。",
      rejected_origin: "拡張機能がペアリングを拒否しました。このページはTimonのローカルページではありません。",
      rejected_verify: "拡張機能がTimonデーモンでトークンを確認できませんでした。もう一度試すか、ワンタイムコードを使ってください。",
      rejected_unreachable: "拡張機能がTimonデーモンに接続できませんでした。デーモンが動作していることを確認してから、もう一度お試しください。",
      rejected_existing: "拡張機能はすでに別のTimonに接続されています。先に拡張機能で接続を解除してから、もう一度認可してください。",
      request: "Timonは拡張機能を認可できませんでした。もう一度お試しください。"
    }
  },
  code: {
    title: "ワンタイムコード",
    hint: "上のボタンが使えない場合は、コードを生成して拡張機能に入力してください。有効期間は5分で、使えるのは1回だけです。",
    generate: "コードを生成",
    error: "コードを生成できませんでした。同時に待機できるのは5件までです。",
    address: "拡張機能に入力するアドレス:",
    expires: "有効期限: {date}",
    remoteAddress: "別のコンピューターのChromeでは、代わりにこのアドレスを使います:",
    remoteHint: "そのChromeでTimon拡張機能を開き、「別のコンピューターのTimon」を選んで、このHTTPSアドレスとコードを入力してください。すると、このマシンのTimonが、設定に従ってそのChromeの内容を読み取り、操作できるようになります。自律操作は、信頼できるChromeでのみオンにしてください。"
  },
  list: {
    title: "ペアリング済みの拡張機能",
    empty: "ペアリング済みの拡張機能はありません。",
    loadError: "ペアリング済みの拡張機能を読み込めませんでした。",
    extensionId: "ID {id}",
    lastSeen: "最後のアクティビティ {date}",
    neverSeen: "アクティビティはまだありません",
    revoke: "取り消す",
    revoked: "拡張機能の認可を取り消しました。",
    revokeError: "拡張機能の認可を取り消せませんでした。",
    remote: "別のコンピューターのChrome · {origin}"
  },
  all: {
    requestsTitle: "Chromeプロファイルが接続を求めています",
    requestText: "Chromeプロファイル「{label}」が、このコンピューターのTimonへの接続を求めています。",
    allow: "許可",
    deny: "拒否",
    requestGone: "このリクエストはすでに処理されたか、期限が切れています。"
  },
  connect: {
    title: "Chromeを接続",
    intro: "Timonは小さな拡張機能を通してChromeで作業します。使用する各プロファイルに追加してください。プロファイルごとに1クリックで、入力は不要です。",
    none: "このコンピューターにChromeプロファイルが見つかりませんでした。Chromeをインストールし、一度開いてから戻ってきてください。",
    loadError: "TimonはChromeプロファイルを読み取れませんでした。",
    refresh: "更新",
    state: {
      connected: "接続済み",
      paired: "接続済み(ウィンドウは閉じています)",
      installed: "拡張機能はインストール済み、未接続",
      not_installed: "拡張機能は未追加",
      removed: "このプロファイルから拡張機能が削除されました"
    },
    action: {
      add: "このプロファイルに追加",
      pair: "このプロファイルを接続",
      waiting: "拡張機能を待っています…",
      retry: "もう一度試す"
    },
    waitingHint: "そのプロファイルで拡張機能を追加してください(Chromeが有効化を求めます)。この行は自動的に「接続済み」に変わります。",
    failedHint: "時間内に拡張機能が見つかりませんでした。",
    browserProfile: "{name}({browser})",
    store: {
      title: "Chromeウェブストアから",
      body: "「このプロファイルに追加」を押すと、そのプロファイルでTimon拡張機能のページが開きます。"
    },
    provisional: {
      title: "暫定: Chromeウェブストアでは未公開です",
      body: "拡張機能が公開されるまで、「このプロファイルに追加」は貢献者向けのヘルプページを開きます(デベロッパーモード、パッケージ化されていない拡張機能の読み込み)。まだ一般向けではありません。"
    },
    autonomy: {
      title: "エージェントに自律的なブラウジングを許可",
      intro: "接続済みのすべてのプロファイルに共通のスイッチです。初期設定はオンで、いつでもオフにできます。",
      on: "エージェントは、接続済みのすべてのプロファイルで自律的にブラウジングできます。",
      off: "エージェントは自律的にブラウジングできません。",
      applied: "接続済みプロファイル{total}件中{count}件に適用されています。",
      enable: "オンにする…",
      disable: "オフにする",
      consentTitle: "エージェントができるようになること",
      consentBody: "Timonが起動するエージェント(ルーティン、タスク、他のエージェント)は、接続済みのChromeプロファイルで専用のウィンドウを開き、そこでサインイン中のアカウントを使ってサイトを表示し、あなたが画面の前にいなくてもクリックや入力を行います。パスワード欄に入力することはなく、ほかのタブを見ることもありません。",
      guardrails: "設定できる制限: サイトのブロック、新しいサイトごとの確認、JavaScriptの無効化、拡張機能からのすべての一時停止または停止。エージェントが自分でこれをオンにすることはできません。オンにできるのは、ここまたは拡張機能で操作するあなただけです。",
      agree: "理解し、同意します",
      confirm: "オンにする",
      cancel: "キャンセル",
      error: "設定を変更できませんでした。"
    },
    advanced: {
      title: "詳細設定",
      hint: "拡張機能IDによる認可と、取り消し可能なペアリング済みの拡張機能です。ほとんどの人には必要ありません。"
    },
    card: {
      title: "Chromeを接続",
      body: "エージェントがあなたのブラウザーで作業できるようにします。1分で終わり、入力は不要です。",
      action: "Chromeを接続",
      pending: "Chromeプロファイルが接続を求めています。下で許可してください。"
    },
    everywhere: {
      title: "すべてのプロファイルをまとめて",
      intro: "1クリックで、このコンピューターにあるChromeベースのブラウザーの全プロファイルに拡張機能を提示します。Chromeが各プロファイルで拡張機能の有効化を求めます。有効にすると、下の各行が「接続済み」に変わります。",
      unavailable: "拡張機能がChromeウェブストアで公開されると利用できます。",
      add: "すべてのプロファイルに追加",
      placed: "完了しました。ブラウザーの全プロファイルに拡張機能が提示されます。",
      waiting: "{count}件のプロファイルで有効化を待っています。",
      remove: "すべてのプロファイルから削除",
      removeHint: "拡張機能の提示を停止します。インストール済みの拡張機能は、Chrome(chrome://extensions)から削除するまで残ります。",
      error: "ブラウザーを更新できませんでした。"
    },
    remote: {
      label: "{name} · 別のコンピューター({origin})",
      note: "このChromeは別のコンピューターにあります。操作できるのは接続済みのプロファイルだけです。Timonがそこでプロファイルを開いたり追加したりすることはできません。"
    }
  },
  pair: {
    title: "ブラウザーを接続",
    connected: "ブラウザーが接続されています。",
    another: "別のブラウザーを接続",
    step1: "1. コードを生成します。",
    step2: "2. Timon拡張機能で、このアドレスとコードを入力します。",
    step2Wait: "アドレスとコードはここに表示されます。",
    regenerate: "新しいコード",
    addressLabel: "アドレス:",
    codeLabel: "コード:",
    copy: "コピー",
    copied: "コピーしました。",
    copyError: "コピーできませんでした。"
  }
};

// locales/ko.json
var ko_default = {
  description: "Chrome 측면 패널에서 에이전트와 대화하세요. 확장 프로그램은 한 번만 승인하면 됩니다. 이 페이지가 전용 토큰을 부여하며, 언제든지 취소할 수 있습니다.",
  authorize: {
    title: "Chrome 확장 프로그램 승인",
    notChrome: "이 브라우저에서는 확장 프로그램에 연결할 수 없습니다. Chrome에서 이 페이지를 열거나 아래의 일회용 코드를 사용하세요.",
    idLabel: "확장 프로그램 ID(a~p 사이의 문자 32개)",
    nameLabel: "이름(선택 사항)",
    namePlaceholder: "내 노트북의 Chrome",
    submit: "승인",
    working: "승인하는 중…",
    success: "확장 프로그램이 승인되었습니다.",
    errors: {
      invalid_id: "확장 프로그램 ID는 a~p 사이의 문자 32개입니다.",
      unavailable: "이 브라우저는 확장 프로그램에 메시지를 보낼 수 없습니다. Chrome에서 이 페이지를 열거나 일회용 코드를 사용하세요.",
      no_extension: "확장 프로그램이 응답하지 않았습니다. ID가 맞는지, 설치되어 사용 설정되어 있는지 확인한 후 다시 시도하세요.",
      rejected: "확장 프로그램이 페어링을 거부했습니다. 이 Timon에서 제공한 것인지 확인하세요.",
      rejected_origin: "확장 프로그램이 페어링을 거부했습니다. 이 페이지는 로컬 Timon 페이지가 아닙니다.",
      rejected_verify: "확장 프로그램이 Timon 데몬에서 토큰을 확인하지 못했습니다. 다시 시도하거나 일회용 코드를 사용하세요.",
      rejected_unreachable: "확장 프로그램이 Timon 데몬에 연결하지 못했습니다. 데몬이 실행 중인지 확인한 후 다시 시도하세요.",
      rejected_existing: "확장 프로그램이 이미 다른 Timon에 연결되어 있습니다. 먼저 확장 프로그램에서 연결을 해제한 후 다시 승인하세요.",
      request: "Timon이 확장 프로그램을 승인하지 못했습니다. 다시 시도하세요."
    }
  },
  code: {
    title: "일회용 코드",
    hint: "위 버튼이 작동하지 않으면 코드를 생성해 확장 프로그램에 입력하세요. 5분 동안 유효하며 한 번만 사용할 수 있습니다.",
    generate: "코드 생성",
    error: "코드를 생성할 수 없습니다. 동시에 최대 5개까지만 대기할 수 있습니다.",
    address: "확장 프로그램에 입력할 주소:",
    expires: "만료: {date}",
    remoteAddress: "다른 컴퓨터의 Chrome은 대신 이 주소를 사용합니다:",
    remoteHint: "해당 Chrome에서 Timon 확장 프로그램을 열고 “다른 컴퓨터의 Timon”을 선택한 다음 이 HTTPS 주소와 코드를 입력하세요. 그러면 이 컴퓨터의 Timon이 설정에 따라 해당 Chrome에서 읽고 작업할 수 있습니다. 자율 작업은 신뢰하는 Chrome에서만 켜세요."
  },
  list: {
    title: "페어링된 확장 프로그램",
    empty: "페어링된 확장 프로그램이 없습니다.",
    loadError: "페어링된 확장 프로그램을 불러올 수 없습니다.",
    extensionId: "ID {id}",
    lastSeen: "마지막 활동 {date}",
    neverSeen: "아직 활동 없음",
    revoke: "승인 취소",
    revoked: "확장 프로그램 승인이 취소되었습니다.",
    revokeError: "확장 프로그램 승인을 취소할 수 없습니다.",
    remote: "다른 컴퓨터의 Chrome · {origin}"
  },
  all: {
    requestsTitle: "Chrome 프로필이 연결을 요청합니다",
    requestText: "Chrome 프로필 “{label}”이(가) 이 컴퓨터의 Timon에 연결을 요청합니다.",
    allow: "허용",
    deny: "거부",
    requestGone: "이미 처리되었거나 만료된 요청입니다."
  },
  connect: {
    title: "Chrome 연결",
    intro: "Timon은 작은 확장 프로그램을 통해 Chrome에서 작업합니다. 사용하는 각 프로필에 추가하세요. 프로필당 한 번만 클릭하면 되고 입력할 것은 없습니다.",
    none: "이 컴퓨터에서 Chrome 프로필을 찾을 수 없습니다. Chrome을 설치하고 한 번 연 다음 돌아오세요.",
    loadError: "Timon이 Chrome 프로필을 읽지 못했습니다.",
    refresh: "새로 고침",
    state: {
      connected: "연결됨",
      paired: "연결됨(창 닫힘)",
      installed: "확장 프로그램 설치됨, 연결되지 않음",
      not_installed: "확장 프로그램이 추가되지 않음",
      removed: "이 프로필에서 확장 프로그램이 제거됨"
    },
    action: {
      add: "이 프로필에 추가",
      pair: "이 프로필 연결",
      waiting: "확장 프로그램을 기다리는 중…",
      retry: "다시 시도"
    },
    waitingHint: "해당 프로필에서 확장 프로그램을 추가하세요(Chrome이 사용 설정을 요청합니다). 이 행은 자동으로 “연결됨”으로 바뀝니다.",
    failedHint: "확장 프로그램이 제시간에 나타나지 않았습니다.",
    browserProfile: "{name}({browser})",
    store: {
      title: "Chrome 웹 스토어에서",
      body: "“이 프로필에 추가”를 누르면 해당 프로필에서 Timon 확장 프로그램 페이지가 열립니다."
    },
    provisional: {
      title: "임시: 아직 Chrome 웹 스토어에 없음",
      body: "확장 프로그램이 게시될 때까지 “이 프로필에 추가”는 기여자용 도움말 페이지를 엽니다(개발자 모드, 압축해제된 확장 프로그램 로드). 아직 모든 사용자를 위한 것은 아닙니다."
    },
    autonomy: {
      title: "에이전트가 스스로 브라우징하도록 허용",
      intro: "연결된 모든 프로필에 적용되는 스위치입니다. 기본적으로 켜져 있으며 언제든지 끌 수 있습니다.",
      on: "에이전트가 연결된 모든 프로필에서 스스로 브라우징할 수 있습니다.",
      off: "에이전트가 스스로 브라우징할 수 없습니다.",
      applied: "연결된 프로필 {total}개 중 {count}개에 적용되었습니다.",
      enable: "켜기…",
      disable: "끄기",
      consentTitle: "에이전트가 할 수 있게 되는 일",
      consentBody: "Timon이 시작하는 에이전트(루틴, 작업, 다른 에이전트)는 연결된 Chrome 프로필에서 별도의 창으로 사이트를 열고, 그곳에 로그인된 계정을 사용하며, 사용자가 화면 앞에 없어도 클릭하고 입력합니다. 비밀번호 입력란에는 절대 입력하지 않으며 다른 탭은 절대 보지 않습니다.",
      guardrails: "설정할 수 있는 제한: 사이트 차단, 새 사이트마다 먼저 묻기, JavaScript 끄기, 확장 프로그램에서 모두 일시중지하거나 중지하기. 에이전트는 이 기능을 절대 스스로 켤 수 없습니다. 여기 또는 확장 프로그램에서 사용자만 켤 수 있습니다.",
      agree: "이해했으며 동의합니다",
      confirm: "켜기",
      cancel: "취소",
      error: "설정을 변경할 수 없습니다."
    },
    advanced: {
      title: "고급",
      hint: "확장 프로그램 ID를 통한 승인과 취소할 수 있는 페어링된 확장 프로그램입니다. 대부분의 사용자에게는 필요하지 않습니다."
    },
    card: {
      title: "Chrome 연결",
      body: "에이전트가 내 브라우저에서 작업하게 하세요. 1분이면 되고 입력할 것은 없습니다.",
      action: "Chrome 연결",
      pending: "Chrome 프로필이 연결을 요청합니다. 아래에서 허용하세요."
    },
    everywhere: {
      title: "내 모든 프로필을 한 번에",
      intro: "한 번의 클릭으로 이 컴퓨터에 있는 Chrome 기반 브라우저의 모든 프로필에 확장 프로그램을 제안합니다. Chrome이 각 프로필에서 확장 프로그램을 사용 설정하라고 요청하며, 설정할 때마다 아래의 각 행이 “연결됨”으로 바뀝니다.",
      unavailable: "확장 프로그램이 Chrome 웹 스토어에 게시되면 사용할 수 있습니다.",
      add: "내 모든 프로필에 추가",
      placed: "완료되었습니다. 이제 브라우저가 모든 프로필에 확장 프로그램을 제안합니다.",
      waiting: "프로필 {count}개에서 사용 설정을 기다리는 중입니다.",
      remove: "내 모든 프로필에서 제거",
      removeHint: "확장 프로그램 제안을 중지합니다. 이미 설치된 확장 프로그램은 Chrome(chrome://extensions)에서 제거할 때까지 남아 있습니다.",
      error: "브라우저를 업데이트할 수 없습니다."
    },
    remote: {
      label: "{name} · 다른 컴퓨터({origin})",
      note: "이 Chrome은 다른 컴퓨터에 있습니다. 연결된 프로필만 제어할 수 있으며, Timon이 그곳에서 프로필을 열거나 추가할 수는 없습니다."
    }
  },
  pair: {
    title: "브라우저 연결",
    connected: "브라우저가 연결되어 있습니다.",
    another: "다른 브라우저 연결",
    step1: "1. 코드를 생성하세요.",
    step2: "2. Timon 확장 프로그램에 이 주소와 코드를 입력하세요.",
    step2Wait: "주소와 코드가 여기에 표시됩니다.",
    regenerate: "새 코드",
    addressLabel: "주소:",
    codeLabel: "코드:",
    copy: "복사",
    copied: "복사되었습니다.",
    copyError: "복사할 수 없습니다."
  }
};

// locales/nl.json
var nl_default = {
  description: "Praat met je agents vanuit het zijpaneel van Chrome. Autoriseer de extensie één keer: deze pagina geeft haar een eigen token, dat je op elk moment kunt intrekken.",
  authorize: {
    title: "De Chrome-extensie autoriseren",
    notChrome: "Deze browser kan de extensie niet bereiken. Open deze pagina in Chrome of gebruik hieronder een eenmalige code.",
    idLabel: "Extensie-ID (32 letters, a tot en met p)",
    nameLabel: "Naam (optioneel)",
    namePlaceholder: "Chrome op mijn laptop",
    submit: "Autoriseren",
    working: "Bezig met autoriseren…",
    success: "De extensie is geautoriseerd.",
    errors: {
      invalid_id: "Een extensie-ID bestaat uit 32 letters van a tot en met p.",
      unavailable: "Deze browser kan geen berichten naar extensies sturen. Open deze pagina in Chrome of gebruik een eenmalige code.",
      no_extension: "De extensie heeft niet geantwoord. Controleer de ID en of ze is geïnstalleerd en ingeschakeld, en probeer het opnieuw.",
      rejected: "De extensie heeft de koppeling geweigerd. Controleer of ze van deze Timon afkomstig is.",
      rejected_origin: "De extensie heeft de koppeling geweigerd: deze pagina is geen lokale Timon-pagina.",
      rejected_verify: "De extensie kon het token niet bevestigen bij de Timon-daemon. Probeer het opnieuw of gebruik een eenmalige code.",
      rejected_unreachable: "De extensie kon de Timon-daemon niet bereiken. Controleer of die draait en probeer het opnieuw.",
      rejected_existing: "De extensie is al verbonden met een andere Timon. Verbreek eerst de verbinding in de extensie en autoriseer haar daarna opnieuw.",
      request: "Timon kon de extensie niet autoriseren. Probeer het opnieuw."
    }
  },
  code: {
    title: "Eenmalige code",
    hint: "Werkt de knop hierboven niet, genereer dan een code en typ die in de extensie. De code is 5 minuten geldig en werkt één keer.",
    generate: "Een code genereren",
    error: "De code kon niet worden gegenereerd. Er kunnen er hoogstens 5 tegelijk openstaan.",
    address: "Adres om in de extensie in te voeren:",
    expires: "Verloopt: {date}",
    remoteAddress: "Een Chrome op een andere computer gebruikt in plaats daarvan dit adres:",
    remoteHint: "Open in die Chrome de Timon-extensie, kies ‘Timon op een andere computer’ en voer dit HTTPS-adres en de code in. Een Timon op deze computer kan dan in die Chrome lezen en handelen, volgens jouw instellingen: schakel autonomie alleen in voor een Chrome die je vertrouwt."
  },
  list: {
    title: "Gekoppelde extensies",
    empty: "Er is geen extensie gekoppeld.",
    loadError: "De gekoppelde extensies konden niet worden geladen.",
    extensionId: "ID {id}",
    lastSeen: "Laatste activiteit {date}",
    neverSeen: "Nog geen activiteit",
    revoke: "Intrekken",
    revoked: "Extensie ingetrokken.",
    revokeError: "De extensie kon niet worden ingetrokken.",
    remote: "Chrome op een andere computer · {origin}"
  },
  all: {
    requestsTitle: "Een Chrome-profiel vraagt om verbinding",
    requestText: "Het Chrome-profiel ‘{label}’ vraagt om verbinding met Timon op deze computer.",
    allow: "Toestaan",
    deny: "Weigeren",
    requestGone: "Over dit verzoek is al beslist of het is verlopen."
  },
  connect: {
    title: "Chrome verbinden",
    intro: "Timon werkt in jouw Chrome via een kleine extensie. Voeg haar toe aan elk profiel dat je gebruikt: één klik per profiel, niets te typen.",
    none: "Er is geen Chrome-profiel gevonden op deze computer. Installeer Chrome, open het één keer en kom dan terug.",
    loadError: "Timon kon je Chrome-profielen niet lezen.",
    refresh: "Vernieuwen",
    state: {
      connected: "Verbonden",
      paired: "Verbonden (venster gesloten)",
      installed: "Extensie geïnstalleerd, niet verbonden",
      not_installed: "Extensie niet toegevoegd",
      removed: "Extensie verwijderd uit dit profiel"
    },
    action: {
      add: "Aan dit profiel toevoegen",
      pair: "Dit profiel verbinden",
      waiting: "Wachten op de extensie…",
      retry: "Opnieuw proberen"
    },
    waitingHint: "Voeg de extensie toe in dat profiel (Chrome vraagt je haar in te schakelen): deze rij springt vanzelf op ‘Verbonden’.",
    failedHint: "De extensie verscheen niet op tijd.",
    browserProfile: "{name} ({browser})",
    store: {
      title: "Uit de Chrome Web Store",
      body: "‘Aan dit profiel toevoegen’ opent de pagina van de Timon-extensie in dat profiel."
    },
    provisional: {
      title: "Voorlopig: nog niet in de Chrome Web Store",
      body: "Tot de extensie is gepubliceerd, opent ‘Aan dit profiel toevoegen’ een hulppagina voor bijdragers (ontwikkelaarsmodus, uitgepakte extensie laden). Ze is nog niet voor iedereen bedoeld."
    },
    autonomy: {
      title: "Mijn agents zelfstandig laten browsen",
      intro: "Eén schakelaar voor al je verbonden profielen. Standaard aan; je kunt hem op elk moment uitzetten.",
      on: "Agents mogen zelfstandig browsen in elk verbonden profiel.",
      off: "Agents kunnen niet zelfstandig browsen.",
      applied: "{count} van {total} verbonden profielen passen het toe.",
      enable: "Inschakelen…",
      disable: "Uitschakelen",
      consentTitle: "Wat agents kunnen doen",
      consentBody: "Agents die Timon start (routines, taken, andere agents) openen sites in een eigen venster in je verbonden Chrome-profielen, met de accounts waarmee je daar bent aangemeld, en klikken en typen zonder dat jij achter het scherm zit. Ze typen nooit in een wachtwoordveld en zien nooit je andere tabbladen.",
      guardrails: "Jouw grenzen: sites blokkeren, laten vragen vóór elke nieuwe site, JavaScript uitschakelen, alles pauzeren of stoppen vanuit de extensie. Een agent kan dit nooit zelf inschakelen: alleen jij, hier of in de extensie.",
      agree: "Ik begrijp het en ga akkoord",
      confirm: "Inschakelen",
      cancel: "Annuleren",
      error: "De instelling kon niet worden gewijzigd."
    },
    advanced: {
      title: "Geavanceerd",
      hint: "Autorisatie via extensie-ID en de gekoppelde extensies om in te trekken. De meeste mensen hebben dit nooit nodig."
    },
    card: {
      title: "Chrome verbinden",
      body: "Laat je agents in jouw browser werken. Het kost een minuut en je hoeft niets te typen.",
      action: "Chrome verbinden",
      pending: "Een Chrome-profiel vraagt om verbinding. Sta het hieronder toe."
    },
    everywhere: {
      title: "Al mijn profielen tegelijk",
      intro: "Eén klik biedt de extensie aan in elk profiel van de op Chrome gebaseerde browsers op deze computer. Chrome vraagt je de extensie in elk profiel in te schakelen; elke rij hieronder springt dan op ‘Verbonden’.",
      unavailable: "Beschikbaar zodra de extensie in de Chrome Web Store is gepubliceerd.",
      add: "Aan al mijn profielen toevoegen",
      placed: "Klaar: je browsers bieden de extensie nu in elk profiel aan.",
      waiting: "Wachten tot je haar inschakelt. Profielen: {count}.",
      remove: "Uit al mijn profielen verwijderen",
      removeHint: "De extensie wordt dan niet meer aangeboden. Een al geïnstalleerde extensie blijft staan tot je haar uit Chrome verwijdert (chrome://extensions).",
      error: "De browsers konden niet worden bijgewerkt."
    },
    remote: {
      label: "{name} · op een andere computer ({origin})",
      note: "Deze Chrome staat op een andere computer: alleen de verbonden profielen kunnen worden bestuurd. Timon kan daar geen profielen openen of toevoegen."
    }
  },
  pair: {
    title: "Een browser verbinden",
    connected: "Er is een browser verbonden.",
    another: "Nog een browser verbinden",
    step1: "1. Genereer een code.",
    step2: "2. Voer in de Timon-extensie dit adres en deze code in.",
    step2Wait: "Het adres en de code verschijnen hier.",
    regenerate: "Nieuwe code",
    addressLabel: "Adres:",
    codeLabel: "Code:",
    copy: "Kopiëren",
    copied: "Gekopieerd.",
    copyError: "Kopiëren is niet gelukt."
  }
};

// locales/pl.json
var pl_default = {
  description: "Rozmawiaj ze swoimi agentami w panelu bocznym Chrome. Autoryzuj rozszerzenie raz: ta strona nada mu własny token, który możesz w każdej chwili unieważnić.",
  authorize: {
    title: "Autoryzuj rozszerzenie Chrome",
    notChrome: "Ta przeglądarka nie może połączyć się z rozszerzeniem. Otwórz tę stronę w Chrome lub użyj poniżej jednorazowego kodu.",
    idLabel: "Identyfikator rozszerzenia (32 litery, od a do p)",
    nameLabel: "Nazwa (opcjonalnie)",
    namePlaceholder: "Chrome na moim laptopie",
    submit: "Autoryzuj",
    working: "Autoryzowanie…",
    success: "Rozszerzenie jest autoryzowane.",
    errors: {
      invalid_id: "Identyfikator rozszerzenia to 32 litery od a do p.",
      unavailable: "Ta przeglądarka nie może wysyłać wiadomości do rozszerzeń. Otwórz tę stronę w Chrome lub użyj jednorazowego kodu.",
      no_extension: "Rozszerzenie nie odpowiedziało. Sprawdź jego identyfikator oraz to, czy jest zainstalowane i włączone, a potem spróbuj ponownie.",
      rejected: "Rozszerzenie odrzuciło parowanie. Sprawdź, czy pochodzi z tego Timona.",
      rejected_origin: "Rozszerzenie odrzuciło parowanie: ta strona nie jest lokalną stroną Timona.",
      rejected_verify: "Rozszerzenie nie mogło potwierdzić tokenu w demonie Timona. Spróbuj ponownie lub użyj jednorazowego kodu.",
      rejected_unreachable: "Rozszerzenie nie mogło połączyć się z demonem Timona. Sprawdź, czy działa, a potem spróbuj ponownie.",
      rejected_existing: "Rozszerzenie jest już połączone z innym Timonem. Najpierw rozłącz je w rozszerzeniu, a potem autoryzuj ponownie.",
      request: "Timon nie mógł autoryzować rozszerzenia. Spróbuj ponownie."
    }
  },
  code: {
    title: "Jednorazowy kod",
    hint: "Jeśli przycisk powyżej nie działa, wygeneruj kod i wpisz go w rozszerzeniu. Jest ważny 5 minut i działa tylko raz.",
    generate: "Wygeneruj kod",
    error: "Nie udało się wygenerować kodu. Jednocześnie może oczekiwać najwyżej 5.",
    address: "Adres do wpisania w rozszerzeniu:",
    expires: "Wygasa: {date}",
    remoteAddress: "Chrome na innym komputerze używa zamiast tego tego adresu:",
    remoteHint: "W tamtym Chrome otwórz rozszerzenie Timon, wybierz „Timon na innym komputerze”, wpisz ten adres HTTPS i kod. Timon na tym komputerze będzie mógł wtedy czytać i działać w tamtym Chrome, zgodnie z twoimi ustawieniami: włączaj autonomię tylko dla Chrome, któremu ufasz."
  },
  list: {
    title: "Sparowane rozszerzenia",
    empty: "Brak sparowanych rozszerzeń.",
    loadError: "Nie udało się wczytać sparowanych rozszerzeń.",
    extensionId: "ID {id}",
    lastSeen: "Ostatnia aktywność {date}",
    neverSeen: "Brak aktywności",
    revoke: "Unieważnij",
    revoked: "Rozszerzenie unieważnione.",
    revokeError: "Nie udało się unieważnić rozszerzenia.",
    remote: "Chrome na innym komputerze · {origin}"
  },
  all: {
    requestsTitle: "Profil Chrome prosi o połączenie",
    requestText: "Profil Chrome „{label}” prosi o połączenie z Timonem na tym komputerze.",
    allow: "Zezwól",
    deny: "Odmów",
    requestGone: "Ta prośba została już rozpatrzona lub wygasła."
  },
  connect: {
    title: "Połącz Chrome",
    intro: "Timon pracuje w twoim Chrome dzięki małemu rozszerzeniu. Dodaj je do każdego używanego profilu: jedno kliknięcie na profil, nic do wpisywania.",
    none: "Na tym komputerze nie znaleziono żadnego profilu Chrome. Zainstaluj Chrome, otwórz go raz, a potem wróć tutaj.",
    loadError: "Timon nie mógł odczytać twoich profili Chrome.",
    refresh: "Odśwież",
    state: {
      connected: "Połączony",
      paired: "Połączony (okno zamknięte)",
      installed: "Rozszerzenie zainstalowane, niepołączone",
      not_installed: "Rozszerzenie niedodane",
      removed: "Rozszerzenie usunięte z tego profilu"
    },
    action: {
      add: "Dodaj do tego profilu",
      pair: "Połącz ten profil",
      waiting: "Oczekiwanie na rozszerzenie…",
      retry: "Spróbuj ponownie"
    },
    waitingHint: "Dodaj rozszerzenie w tamtym profilu (Chrome poprosi o jego włączenie): ten wiersz sam zmieni się na „Połączony”.",
    failedHint: "Rozszerzenie nie pojawiło się na czas.",
    browserProfile: "{name} ({browser})",
    store: {
      title: "Z Chrome Web Store",
      body: "„Dodaj do tego profilu” otwiera stronę rozszerzenia Timon w tamtym profilu."
    },
    provisional: {
      title: "Tymczasowo: jeszcze nie ma w Chrome Web Store",
      body: "Do czasu opublikowania rozszerzenia „Dodaj do tego profilu” otwiera stronę pomocy dla współtwórców (tryb programisty, ładowanie rozpakowanego rozszerzenia). Nie jest ona jeszcze przeznaczona dla wszystkich."
    },
    autonomy: {
      title: "Pozwól moim agentom samodzielnie przeglądać sieć",
      intro: "Jeden przełącznik dla wszystkich połączonych profili. Domyślnie włączony; możesz go wyłączyć w każdej chwili.",
      on: "Agenci mogą samodzielnie przeglądać sieć w każdym połączonym profilu.",
      off: "Agenci nie mogą samodzielnie przeglądać sieci.",
      applied: "Stosuje to {count} z {total} połączonych profili.",
      enable: "Włącz…",
      disable: "Wyłącz",
      consentTitle: "Co będą mogli robić agenci",
      consentBody: "Agenci uruchamiani przez Timona (rutyny, zadania, inni agenci) będą otwierać strony we własnym oknie w twoich połączonych profilach Chrome, z zalogowanymi tam kontami, oraz klikać i pisać, gdy nie ma cię przy ekranie. Nigdy nie piszą w polu hasła i nigdy nie widzą twoich innych kart.",
      guardrails: "Twoje ograniczenia: blokowanie stron, pytanie przed każdą nową stroną, wyłączenie JavaScriptu, wstrzymanie lub zatrzymanie wszystkiego z poziomu rozszerzenia. Agent nigdy nie może sam tego włączyć: możesz to zrobić tylko ty, tutaj lub w rozszerzeniu.",
      agree: "Rozumiem i zgadzam się",
      confirm: "Włącz",
      cancel: "Anuluj",
      error: "Nie udało się zmienić ustawienia."
    },
    advanced: {
      title: "Zaawansowane",
      hint: "Autoryzacja za pomocą identyfikatora rozszerzenia oraz sparowane rozszerzenia do unieważnienia. Większość osób nigdy tego nie potrzebuje."
    },
    card: {
      title: "Połącz Chrome",
      body: "Pozwól swoim agentom pracować w twojej przeglądarce. Zajmie to minutę i nie trzeba nic wpisywać.",
      action: "Połącz Chrome",
      pending: "Profil Chrome prosi o połączenie. Zezwól na nie poniżej."
    },
    everywhere: {
      title: "Wszystkie moje profile naraz",
      intro: "Jedno kliknięcie proponuje rozszerzenie każdemu profilowi przeglądarek opartych na Chrome na tym komputerze. Chrome poprosi o włączenie rozszerzenia w każdym profilu; każdy wiersz poniżej zmieni się wtedy na „Połączony”.",
      unavailable: "Dostępne, gdy tylko rozszerzenie zostanie opublikowane w Chrome Web Store.",
      add: "Dodaj do wszystkich moich profili",
      placed: "Gotowe: twoje przeglądarki proponują teraz rozszerzenie w każdym profilu.",
      waiting: "Oczekiwanie, aż je włączysz. Profile: {count}.",
      remove: "Usuń ze wszystkich moich profili",
      removeHint: "Rozszerzenie przestanie być proponowane. Już zainstalowane pozostanie, dopóki nie usuniesz go z Chrome (chrome://extensions).",
      error: "Nie udało się zaktualizować przeglądarek."
    },
    remote: {
      label: "{name} · na innym komputerze ({origin})",
      note: "Ten Chrome jest na innym komputerze: można sterować tylko jego połączonymi profilami. Timon nie może tam otwierać ani dodawać profili."
    }
  },
  pair: {
    title: "Połącz przeglądarkę",
    connected: "Przeglądarka jest połączona.",
    another: "Połącz inną przeglądarkę",
    step1: "1. Wygeneruj kod.",
    step2: "2. W rozszerzeniu Timon wpisz ten adres i ten kod.",
    step2Wait: "Adres i kod pojawią się tutaj.",
    regenerate: "Nowy kod",
    addressLabel: "Adres:",
    codeLabel: "Kod:",
    copy: "Kopiuj",
    copied: "Skopiowano.",
    copyError: "Nie udało się skopiować."
  }
};

// locales/pt-BR.json
var pt_BR_default = {
  description: "Converse com seus agentes pelo painel lateral do Chrome. Autorize a extensão uma vez: esta página dá a ela um token próprio, que você pode revogar a qualquer momento.",
  authorize: {
    title: "Autorizar a extensão do Chrome",
    notChrome: "Este navegador não consegue acessar a extensão. Abra esta página no Chrome ou use um código de uso único abaixo.",
    idLabel: "ID da extensão (32 letras, de a até p)",
    nameLabel: "Nome (opcional)",
    namePlaceholder: "Chrome no meu notebook",
    submit: "Autorizar",
    working: "Autorizando…",
    success: "A extensão está autorizada.",
    errors: {
      invalid_id: "O ID de uma extensão tem 32 letras de a até p.",
      unavailable: "Este navegador não consegue enviar mensagens a extensões. Abra esta página no Chrome ou use um código de uso único.",
      no_extension: "A extensão não respondeu. Verifique o ID e se ela está instalada e ativada, depois tente novamente.",
      rejected: "A extensão recusou o pareamento. Verifique se ela vem deste Timon.",
      rejected_origin: "A extensão recusou o pareamento: esta página não é uma página local do Timon.",
      rejected_verify: "A extensão não conseguiu confirmar o token com o daemon do Timon. Tente novamente ou use um código de uso único.",
      rejected_unreachable: "A extensão não conseguiu acessar o daemon do Timon. Verifique se ele está em execução e tente novamente.",
      rejected_existing: "A extensão já está conectada a outro Timon. Desconecte-a primeiro na extensão e autorize novamente.",
      request: "O Timon não conseguiu autorizar a extensão. Tente novamente."
    }
  },
  code: {
    title: "Código de uso único",
    hint: "Se o botão acima não funcionar, gere um código e digite-o na extensão. Ele vale por 5 minutos e funciona uma única vez.",
    generate: "Gerar um código",
    error: "Não foi possível gerar o código. No máximo 5 podem ficar pendentes ao mesmo tempo.",
    address: "Endereço a informar na extensão:",
    expires: "Expira: {date}",
    remoteAddress: "Um Chrome em outro computador usa este endereço:",
    remoteHint: "Nesse Chrome, abra a extensão do Timon, escolha “Timon em outro computador” e informe este endereço HTTPS e o código. Um Timon nesta máquina poderá então ler e agir nesse Chrome, conforme suas configurações: ative a autonomia somente para um Chrome em que você confia."
  },
  list: {
    title: "Extensões pareadas",
    empty: "Nenhuma extensão pareada.",
    loadError: "Não foi possível carregar as extensões pareadas.",
    extensionId: "ID {id}",
    lastSeen: "Última atividade {date}",
    neverSeen: "Nenhuma atividade ainda",
    revoke: "Revogar",
    revoked: "Extensão revogada.",
    revokeError: "Não foi possível revogar a extensão.",
    remote: "Chrome em outro computador · {origin}"
  },
  all: {
    requestsTitle: "Um perfil do Chrome pede para se conectar",
    requestText: "O perfil do Chrome “{label}” pede para se conectar ao Timon neste computador.",
    allow: "Permitir",
    deny: "Recusar",
    requestGone: "Esta solicitação já foi decidida ou expirou."
  },
  connect: {
    title: "Conectar o Chrome",
    intro: "O Timon trabalha no seu Chrome por meio de uma pequena extensão. Adicione-a a cada perfil que você usa: um clique por perfil, nada para digitar.",
    none: "Nenhum perfil do Chrome foi encontrado neste computador. Instale o Chrome, abra-o uma vez e volte aqui.",
    loadError: "O Timon não conseguiu ler seus perfis do Chrome.",
    refresh: "Atualizar",
    state: {
      connected: "Conectado",
      paired: "Conectado (janela fechada)",
      installed: "Extensão instalada, não conectada",
      not_installed: "Extensão não adicionada",
      removed: "Extensão removida deste perfil"
    },
    action: {
      add: "Adicionar a este perfil",
      pair: "Conectar este perfil",
      waiting: "Aguardando a extensão…",
      retry: "Tentar novamente"
    },
    waitingHint: "Adicione a extensão nesse perfil (o Chrome pede que você a ative): esta linha muda sozinha para “Conectado”.",
    failedHint: "A extensão não apareceu a tempo.",
    browserProfile: "{name} ({browser})",
    store: {
      title: "Pela Chrome Web Store",
      body: "“Adicionar a este perfil” abre a página da extensão do Timon nesse perfil."
    },
    provisional: {
      title: "Provisório: ainda não está na Chrome Web Store",
      body: "Até a extensão ser publicada, “Adicionar a este perfil” abre uma página de ajuda para colaboradores (Modo do desenvolvedor, Carregar sem compactação). Ela ainda não é destinada a todos."
    },
    autonomy: {
      title: "Deixar meus agentes navegarem sozinhos",
      intro: "Um único controle para todos os seus perfis conectados. Ativado por padrão; desative quando quiser.",
      on: "Os agentes podem navegar sozinhos em todos os perfis conectados.",
      off: "Os agentes não podem navegar sozinhos.",
      applied: "{count} de {total} perfis conectados aplicam esta opção.",
      enable: "Ativar…",
      disable: "Desativar",
      consentTitle: "O que os agentes poderão fazer",
      consentBody: "Os agentes iniciados pelo Timon (rotinas, tarefas, outros agentes) abrirão sites em uma janela própria nos seus perfis conectados do Chrome, com as contas em que você está conectado neles, e vão clicar e digitar sem você estar diante da tela. Eles nunca digitam em um campo de senha e nunca veem suas outras abas.",
      guardrails: "Seus limites: bloquear sites, perguntar antes de cada site novo, desativar o JavaScript, pausar ou parar tudo pela extensão. Um agente nunca pode ativar isto sozinho: só você, aqui ou na extensão.",
      agree: "Entendo e concordo",
      confirm: "Ativar",
      cancel: "Cancelar",
      error: "Não foi possível alterar a configuração."
    },
    advanced: {
      title: "Avançado",
      hint: "Autorização pelo ID da extensão e as extensões pareadas que podem ser revogadas. A maioria das pessoas nunca precisa disso."
    },
    card: {
      title: "Conectar o Chrome",
      body: "Deixe seus agentes trabalharem no seu navegador. Leva um minuto e não há nada para digitar.",
      action: "Conectar o Chrome",
      pending: "Um perfil do Chrome pede para se conectar. Permita abaixo."
    },
    everywhere: {
      title: "Todos os meus perfis de uma vez",
      intro: "Um clique oferece a extensão a todos os perfis dos navegadores baseados no Chrome neste computador. O Chrome pedirá que você ative a extensão em cada perfil; cada linha abaixo muda para “Conectado” conforme você faz isso.",
      unavailable: "Disponível assim que a extensão for publicada na Chrome Web Store.",
      add: "Adicionar a todos os meus perfis",
      placed: "Pronto: seus navegadores agora oferecem a extensão em todos os perfis.",
      waiting: "Aguardando você ativá-la. Perfis: {count}.",
      remove: "Remover de todos os meus perfis",
      removeHint: "Isso deixa de oferecer a extensão. Uma extensão já instalada permanece até você removê-la do Chrome (chrome://extensions).",
      error: "Não foi possível atualizar os navegadores."
    },
    remote: {
      label: "{name} · em outro computador ({origin})",
      note: "Este Chrome está em outro computador: só os perfis conectados dele podem ser controlados. O Timon não pode abrir nem adicionar perfis lá."
    }
  },
  pair: {
    title: "Conectar um navegador",
    connected: "Um navegador está conectado.",
    another: "Conectar outro navegador",
    step1: "1. Gere um código.",
    step2: "2. Na extensão do Timon, informe este endereço e este código.",
    step2Wait: "O endereço e o código aparecem aqui.",
    regenerate: "Novo código",
    addressLabel: "Endereço:",
    codeLabel: "Código:",
    copy: "Copiar",
    copied: "Copiado.",
    copyError: "Não foi possível copiar."
  }
};

// locales/zh-CN.json
var zh_CN_default = {
  description: "在 Chrome 侧边栏中与你的智能体对话。只需授权扩展程序一次：此页面会为它提供专用令牌，你可以随时撤销。",
  authorize: {
    title: "授权 Chrome 扩展程序",
    notChrome: "此浏览器无法访问该扩展程序。请在 Chrome 中打开此页面，或使用下方的一次性代码。",
    idLabel: "扩展程序 ID（32 个字母，a 到 p）",
    nameLabel: "名称（可选）",
    namePlaceholder: "我笔记本电脑上的 Chrome",
    submit: "授权",
    working: "正在授权…",
    success: "扩展程序已授权。",
    errors: {
      invalid_id: "扩展程序 ID 由 a 到 p 之间的 32 个字母组成。",
      unavailable: "此浏览器无法向扩展程序发送消息。请在 Chrome 中打开此页面，或使用一次性代码。",
      no_extension: "扩展程序没有响应。请检查其 ID，并确认它已安装且已启用，然后重试。",
      rejected: "扩展程序拒绝了配对。请确认它来自此 Timon。",
      rejected_origin: "扩展程序拒绝了配对：此页面不是本地 Timon 页面。",
      rejected_verify: "扩展程序无法向 Timon 守护进程确认令牌。请重试，或使用一次性代码。",
      rejected_unreachable: "扩展程序无法连接到 Timon 守护进程。请确认它正在运行，然后重试。",
      rejected_existing: "扩展程序已连接到另一个 Timon。请先在扩展程序中断开连接，然后重新授权。",
      request: "Timon 无法授权该扩展程序。请重试。"
    }
  },
  code: {
    title: "一次性代码",
    hint: "如果上方按钮无效，请生成代码并在扩展程序中输入。代码有效期为 5 分钟，只能使用一次。",
    generate: "生成代码",
    error: "无法生成代码。最多只能同时有 5 个代码等待使用。",
    address: "在扩展程序中输入的地址：",
    expires: "过期时间：{date}",
    remoteAddress: "另一台计算机上的 Chrome 请改用此地址：",
    remoteHint: "在那个 Chrome 中，打开 Timon 扩展程序，选择“另一台计算机上的 Timon”，输入此 HTTPS 地址和代码。之后，此计算机上的 Timon 将能够根据你的设置在那个 Chrome 中读取内容和执行操作：请仅为你信任的 Chrome 开启自主操作。"
  },
  list: {
    title: "已配对的扩展程序",
    empty: "没有已配对的扩展程序。",
    loadError: "无法加载已配对的扩展程序。",
    extensionId: "ID {id}",
    lastSeen: "上次活动 {date}",
    neverSeen: "尚无活动",
    revoke: "撤销",
    revoked: "已撤销扩展程序的授权。",
    revokeError: "无法撤销扩展程序的授权。",
    remote: "另一台计算机上的 Chrome · {origin}"
  },
  all: {
    requestsTitle: "有 Chrome 配置文件请求连接",
    requestText: "Chrome 配置文件“{label}”请求连接到此计算机上的 Timon。",
    allow: "允许",
    deny: "拒绝",
    requestGone: "此请求已处理或已过期。"
  },
  connect: {
    title: "连接 Chrome",
    intro: "Timon 通过一个小型扩展程序在你的 Chrome 中工作。请将它添加到你使用的每个配置文件：每个配置文件只需点击一次，无需输入任何内容。",
    none: "在此计算机上未找到 Chrome 配置文件。请安装 Chrome 并打开一次，然后返回此处。",
    loadError: "Timon 无法读取你的 Chrome 配置文件。",
    refresh: "刷新",
    state: {
      connected: "已连接",
      paired: "已连接（窗口已关闭）",
      installed: "扩展程序已安装，未连接",
      not_installed: "未添加扩展程序",
      removed: "扩展程序已从此配置文件中移除"
    },
    action: {
      add: "添加到此配置文件",
      pair: "连接此配置文件",
      waiting: "正在等待扩展程序…",
      retry: "重试"
    },
    waitingHint: "在该配置文件中添加扩展程序（Chrome 会请你启用它）：此行会自动变为“已连接”。",
    failedHint: "扩展程序未及时出现。",
    browserProfile: "{name}（{browser}）",
    store: {
      title: "来自 Chrome 应用商店",
      body: "“添加到此配置文件”会在该配置文件中打开 Timon 扩展程序页面。"
    },
    provisional: {
      title: "临时方案：尚未在 Chrome 应用商店上架",
      body: "在扩展程序发布之前，“添加到此配置文件”会打开面向贡献者的帮助页面（开发者模式、加载已解压的扩展程序）。目前尚不适合所有人使用。"
    },
    autonomy: {
      title: "允许我的智能体自主浏览",
      intro: "一个开关控制所有已连接的配置文件。默认开启，可随时关闭。",
      on: "智能体可以在每个已连接的配置文件中自主浏览。",
      off: "智能体无法自主浏览。",
      applied: "{total} 个已连接的配置文件中有 {count} 个已应用。",
      enable: "开启…",
      disable: "关闭",
      consentTitle: "智能体将能够做什么",
      consentBody: "由 Timon 启动的智能体（例行任务、任务、其他智能体）将在你已连接的 Chrome 配置文件中用自己的窗口打开网站，使用你在其中登录的账户，并在你不在屏幕前时点击和输入。它们绝不会在密码字段中输入内容，也绝不会看到你的其他标签页。",
      guardrails: "你的限制：屏蔽网站、在访问每个新网站前询问、关闭 JavaScript、通过扩展程序暂停或停止一切。智能体绝不能自行开启此功能：只有你可以，在此处或在扩展程序中开启。",
      agree: "我已了解并同意",
      confirm: "开启",
      cancel: "取消",
      error: "无法更改此设置。"
    },
    advanced: {
      title: "高级",
      hint: "通过扩展程序 ID 授权，以及可撤销的已配对扩展程序。大多数人永远不需要这些。"
    },
    card: {
      title: "连接 Chrome",
      body: "让你的智能体在你的浏览器中工作。只需一分钟，无需输入任何内容。",
      action: "连接 Chrome",
      pending: "有 Chrome 配置文件请求连接。请在下方允许。"
    },
    everywhere: {
      title: "一次处理我的所有配置文件",
      intro: "点击一次，即可向此计算机上所有基于 Chrome 的浏览器的每个配置文件提供该扩展程序。Chrome 会请你在每个配置文件中启用它；启用后，下方对应的行会变为“已连接”。",
      unavailable: "扩展程序在 Chrome 应用商店发布后即可使用。",
      add: "添加到我的所有配置文件",
      placed: "完成：你的浏览器现在会在每个配置文件中提供该扩展程序。",
      waiting: "正在等待你在 {count} 个配置文件中启用它。",
      remove: "从我的所有配置文件中移除",
      removeHint: "这会停止提供该扩展程序。已安装的扩展程序会保留，直到你从 Chrome 中将其移除（chrome://extensions）。",
      error: "无法更新浏览器。"
    },
    remote: {
      label: "{name} · 在另一台计算机上（{origin}）",
      note: "此 Chrome 位于另一台计算机上：只能控制其已连接的配置文件。Timon 无法在那里打开或添加配置文件。"
    }
  },
  pair: {
    title: "连接浏览器",
    connected: "已连接一个浏览器。",
    another: "连接另一个浏览器",
    step1: "1. 生成代码。",
    step2: "2. 在 Timon 扩展程序中，输入此地址和此代码。",
    step2Wait: "地址和代码将显示在此处。",
    regenerate: "新代码",
    addressLabel: "地址：",
    codeLabel: "代码：",
    copy: "复制",
    copied: "已复制。",
    copyError: "无法复制。"
  }
};

// src/strings.ts
var t = createTranslator({ de: de_default, en: en_default, es: es_default, fr: fr_default, it: it_default, ja: ja_default, ko: ko_default, nl: nl_default, pl: pl_default, "pt-BR": pt_BR_default, "zh-CN": zh_CN_default });

export {
  t
};
