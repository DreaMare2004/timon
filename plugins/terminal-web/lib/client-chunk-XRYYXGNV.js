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

// ../../app/node_modules/lucide-react/dist/esm/icons/picture-in-picture-2.js
var PictureInPicture2 = createLucideIcon("PictureInPicture2", [
  ["path", { d: "M21 9V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v10c0 1.1.9 2 2 2h4", key: "daa4of" }],
  ["rect", { width: "10", height: "7", x: "12", y: "13", rx: "2", key: "1nb8gs" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/square-terminal.js
var SquareTerminal = createLucideIcon("SquareTerminal", [
  ["path", { d: "m7 11 2-2-2-2", key: "1lz0vl" }],
  ["path", { d: "M11 13h4", key: "1p7l4v" }],
  ["rect", { width: "18", height: "18", x: "3", y: "3", rx: "2", ry: "2", key: "1m3agn" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/arrow-down.js
var ArrowDown = createLucideIcon("ArrowDown", [
  ["path", { d: "M12 5v14", key: "s699le" }],
  ["path", { d: "m19 12-7 7-7-7", key: "1idqje" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/arrow-left.js
var ArrowLeft = createLucideIcon("ArrowLeft", [
  ["path", { d: "m12 19-7-7 7-7", key: "1l729n" }],
  ["path", { d: "M19 12H5", key: "x3x0zl" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/arrow-right.js
var ArrowRight = createLucideIcon("ArrowRight", [
  ["path", { d: "M5 12h14", key: "1ays0h" }],
  ["path", { d: "m12 5 7 7-7 7", key: "xquz4c" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/arrow-up.js
var ArrowUp = createLucideIcon("ArrowUp", [
  ["path", { d: "m5 12 7-7 7 7", key: "hav0vg" }],
  ["path", { d: "M12 19V5", key: "x0mq9r" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/clipboard-paste.js
var ClipboardPaste = createLucideIcon("ClipboardPaste", [
  [
    "path",
    { d: "M15 2H9a1 1 0 0 0-1 1v2c0 .6.4 1 1 1h6c.6 0 1-.4 1-1V3c0-.6-.4-1-1-1Z", key: "1pp7kr" }
  ],
  [
    "path",
    {
      d: "M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2M16 4h2a2 2 0 0 1 2 2v2M11 14h10",
      key: "2ik1ml"
    }
  ],
  ["path", { d: "m17 10 4 4-4 4", key: "vp2hj1" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/columns-2.js
var Columns2 = createLucideIcon("Columns2", [
  ["rect", { width: "18", height: "18", x: "3", y: "3", rx: "2", key: "afitv7" }],
  ["path", { d: "M12 3v18", key: "108xh3" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/copy.js
var Copy = createLucideIcon("Copy", [
  ["rect", { width: "14", height: "14", x: "8", y: "8", rx: "2", ry: "2", key: "17jyea" }],
  ["path", { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2", key: "zix9uf" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/loader-circle.js
var LoaderCircle = createLucideIcon("LoaderCircle", [
  ["path", { d: "M21 12a9 9 0 1 1-6.219-8.56", key: "13zald" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/panels-top-left.js
var PanelsTopLeft = createLucideIcon("PanelsTopLeft", [
  ["rect", { width: "18", height: "18", x: "3", y: "3", rx: "2", key: "afitv7" }],
  ["path", { d: "M3 9h18", key: "1pudct" }],
  ["path", { d: "M9 21V9", key: "1oto5p" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/plus.js
var Plus = createLucideIcon("Plus", [
  ["path", { d: "M5 12h14", key: "1ays0h" }],
  ["path", { d: "M12 5v14", key: "s699le" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/rotate-cw.js
var RotateCw = createLucideIcon("RotateCw", [
  ["path", { d: "M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8", key: "1p45f6" }],
  ["path", { d: "M21 3v5h-5", key: "1q7to0" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/x.js
var X = createLucideIcon("X", [
  ["path", { d: "M18 6 6 18", key: "1bl5f8" }],
  ["path", { d: "m6 6 12 12", key: "d8bk6v" }]
]);

// src/sessions.ts
import { apiErrorMessage } from "@timon/system";
async function createTerminalSession(input) {
  const r = await fetch("/api/ui/terminal/web/sessions", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...input, scope: input.scope ?? void 0 })
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.session) throw new Error(apiErrorMessage(j, { status: r.status }));
  return j.session;
}
async function killTerminalSession(id) {
  const r = await fetch(`/api/ui/terminal/web/sessions/${encodeURIComponent(id)}`, { method: "DELETE" });
  if (!r.ok && r.status !== 404) throw new Error(`HTTP ${r.status}`);
}
function terminalStreamUrl(id, location = window.location) {
  const scheme = location.protocol === "https:" ? "wss:" : "ws:";
  return `${scheme}//${location.host}/api/ui/terminal/web/sessions/${encodeURIComponent(id)}/ws`;
}
function cwdLabel(cwd) {
  const parts = cwd.split(/[\\/]+/).filter(Boolean);
  return parts.at(-1) ?? cwd;
}
function ctrlSequence(char) {
  if (char.length !== 1) return null;
  const code = char.toUpperCase().charCodeAt(0);
  if (code >= 64 && code <= 95) return String.fromCharCode(code - 64);
  if (char === " ") return "\0";
  if (char === "?") return "";
  return null;
}
var KEY_SEQUENCES = {
  esc: "\x1B",
  tab: "	",
  up: "\x1B[A",
  down: "\x1B[B",
  right: "\x1B[C",
  left: "\x1B[D",
  home: "\x1B[H",
  end: "\x1B[F"
};
function clearLineSequence(shell) {
  const name = (shell ?? "").split(/[\\/]/).pop()?.toLowerCase() ?? "";
  if (/^(pwsh|powershell)(\.exe)?$/.test(name)) return "\x1B[1;5H";
  if (name.endsWith(".exe") || name === "cmd") return "";
  return "";
}
function typedAtPrompt(shell, text) {
  return clearLineSequence(shell) + text;
}
function insertStep(sessions, activeId, creating) {
  if (creating) return { kind: "wait" };
  if (activeId && sessions.some((s) => s.id === activeId)) return { kind: "type", sessionId: activeId };
  const latest = sessions.at(-1);
  return latest ? { kind: "type", sessionId: latest.id } : { kind: "create" };
}

// src/island-params.ts
import { scopeFromKey } from "@timon/system";
var SESSION_ID = /^[A-Za-z0-9_.:-]{1,128}$/;
var SCOPE = /^(project|agent):.{1,200}$/;
function parseTerminalIslandParams(raw) {
  if (typeof raw !== "object" || raw === null) return null;
  const { sessionId, scope, fresh } = raw;
  if (scope !== null && scope !== void 0 && (typeof scope !== "string" || !SCOPE.test(scope))) return null;
  const scopeKey = typeof scope === "string" ? scope : null;
  if (sessionId === void 0 && fresh === true) return { scope: scopeKey, fresh: true };
  if (typeof sessionId !== "string" || !SESSION_ID.test(sessionId)) return null;
  return { scope: scopeKey, sessionId };
}
var TERMINAL_ISLAND_KEY = "session";
var TERMINAL_ISLAND_TYPE = `@timon/terminal-web:${TERMINAL_ISLAND_KEY}`;
async function newTerminalTab(params) {
  const scope = typeof params.scope === "string" ? params.scope : null;
  try {
    const session = await createTerminalSession({ scope: scopeFromKey(scope) });
    return { scope, sessionId: session.id };
  } catch {
    return null;
  }
}
function killTerminalOfTab(params) {
  if (typeof params.sessionId === "string") void killTerminalSession(params.sessionId).catch(() => {
  });
}

// src/strings.ts
import { createTranslator } from "@timon/ui";

// locales/de.json
var de_default = {
  nav: {
    terminal: "Terminal"
  },
  terminal: {
    title: "Terminal",
    tabs: "Terminalsitzungen",
    state: {
      connecting: "Wird verbunden…",
      retrying: "Verbindung verloren, neue Verbindung…",
      unauthorized: "Sitzung abgelaufen: Melde dich erneut an.",
      ended: "Sitzung beendet.",
      exited: "Shell beendet (Code {code})."
    },
    actions: {
      new: "Neues Terminal",
      kill: "{name} schließen (stoppt seine Shell)",
      reconnect: "Jetzt neu verbinden",
      popOut: "In einem schwebenden Fenster öffnen"
    },
    keys: {
      toolbar: "Zusatztasten",
      up: "Hoch",
      down: "Runter",
      left: "Links",
      right: "Rechts",
      copy: "Kopieren"
    },
    errors: {
      create: "Terminal konnte nicht gestartet werden: {error}",
      kill: "Terminal konnte nicht geschlossen werden: {error}",
      load: "Der Terminaldienst ist nicht erreichbar: {error}"
    },
    unavailable: {
      disabled: "Das eingebaute Terminal ist ausgeschaltet. Ein Administrator kann es unter {settingsPath} aktivieren.",
      forbidden: 'Dein Konto darf kein Terminal öffnen (Berechtigung "terminal:open").',
      session_required: "Melde dich im Browser an, um ein Terminal zu öffnen.",
      unauthorized: "Melde dich an, um ein Terminal zu öffnen.",
      pty_unavailable: "Dieser Rechner kann kein Terminal starten: Die Pseudoterminal-Komponente konnte nicht geladen werden. Sieh im Daemon-Log nach."
    },
    scopes: {
      none: "Kein Projekt",
      label: "Projekte"
    },
    clipboard: {
      menu: "Zwischenablage des Terminals",
      copy: "Kopieren",
      paste: "Einfügen",
      copied: "In die Zwischenablage kopiert.",
      copyFailed: "Kopieren nicht möglich: Der Browser hat den Zugriff auf die Zwischenablage verweigert.",
      pasteFailed: "Die Zwischenablage konnte nicht gelesen werden: Erlaube den Zugriff oder füge mit Strg+Umschalt+V ein (Cmd+V auf dem Mac)."
    },
    island: {
      marker: "Im Arbeitsbereich öffnen",
      openedThere: "Diese Sitzung ist im Arbeitsbereich geöffnet.",
      show: "Anzeigen"
    }
  },
  islands: {
    close: "Schließen",
    openIn: {
      menu: "In einer Teilung öffnen",
      narrow: "Im Arbeitsbereich öffnen",
      right: "Rechts",
      left: "Links",
      bottom: "Unten",
      top: "Oben",
      center: "In einem Tab",
      float: "Als Pop-up"
    }
  }
};

// locales/en.json
var en_default = {
  nav: {
    terminal: "Terminal"
  },
  terminal: {
    title: "Terminal",
    tabs: "Terminal sessions",
    state: {
      connecting: "Connecting…",
      retrying: "Connection lost, reconnecting…",
      unauthorized: "Session expired: sign in again.",
      ended: "Session ended.",
      exited: "Shell exited (code {code})."
    },
    actions: {
      new: "New terminal",
      kill: "Close {name} (stops its shell)",
      reconnect: "Reconnect now",
      popOut: "Open in a floating window"
    },
    keys: {
      toolbar: "Extra keys",
      up: "Up",
      down: "Down",
      left: "Left",
      right: "Right",
      copy: "Copy"
    },
    errors: {
      create: "Could not start a terminal: {error}",
      kill: "Could not close the terminal: {error}",
      load: "Could not reach the terminal service: {error}"
    },
    unavailable: {
      disabled: "The built-in terminal is turned off. An administrator can enable it in {settingsPath}.",
      forbidden: 'Your account is not allowed to open a terminal (permission "terminal:open").',
      session_required: "Sign in from the browser to open a terminal.",
      unauthorized: "Sign in to open a terminal.",
      pty_unavailable: "This machine cannot start a terminal: the pseudo-terminal component failed to load. Check the daemon log."
    },
    scopes: {
      none: "No project",
      label: "Projects"
    },
    clipboard: {
      menu: "Terminal clipboard",
      copy: "Copy",
      paste: "Paste",
      copied: "Copied to the clipboard.",
      copyFailed: "Could not copy: the browser refused access to the clipboard.",
      pasteFailed: "Could not read the clipboard: allow access to it, or paste with Ctrl+Shift+V (Cmd+V on a Mac)."
    },
    island: {
      marker: "Open in the workspace",
      openedThere: "This session is open in the workspace.",
      show: "Show it"
    }
  },
  islands: {
    close: "Close",
    openIn: {
      menu: "Open in a split",
      narrow: "Open in the workspace",
      right: "To the right",
      left: "To the left",
      bottom: "Below",
      top: "Above",
      center: "In a tab",
      float: "As a popup"
    }
  }
};

// locales/es.json
var es_default = {
  nav: {
    terminal: "Terminal"
  },
  terminal: {
    title: "Terminal",
    tabs: "Sesiones de terminal",
    state: {
      connecting: "Conectando…",
      retrying: "Conexión perdida, reconectando…",
      unauthorized: "Sesión caducada: inicia sesión de nuevo.",
      ended: "Sesión terminada.",
      exited: "El shell terminó (código {code})."
    },
    actions: {
      new: "Nuevo terminal",
      kill: "Cerrar {name} (detiene su shell)",
      reconnect: "Reconectar ahora",
      popOut: "Abrir en una ventana flotante"
    },
    keys: {
      toolbar: "Teclas adicionales",
      up: "Arriba",
      down: "Abajo",
      left: "Izquierda",
      right: "Derecha",
      copy: "Copiar"
    },
    errors: {
      create: "No se pudo iniciar un terminal: {error}",
      kill: "No se pudo cerrar el terminal: {error}",
      load: "No se pudo contactar con el servicio de terminal: {error}"
    },
    unavailable: {
      disabled: "El terminal integrado está desactivado. Un administrador puede activarlo en {settingsPath}.",
      forbidden: 'Tu cuenta no tiene permiso para abrir un terminal (permiso "terminal:open").',
      session_required: "Inicia sesión desde el navegador para abrir un terminal.",
      unauthorized: "Inicia sesión para abrir un terminal.",
      pty_unavailable: "Esta máquina no puede iniciar un terminal: falló la carga del componente de pseudoterminal. Consulta el registro del daemon."
    },
    scopes: {
      none: "Sin proyecto",
      label: "Proyectos"
    },
    clipboard: {
      menu: "Portapapeles del terminal",
      copy: "Copiar",
      paste: "Pegar",
      copied: "Copiado al portapapeles.",
      copyFailed: "No se pudo copiar: el navegador denegó el acceso al portapapeles.",
      pasteFailed: "No se pudo leer el portapapeles: permite el acceso o pega con Ctrl+Shift+V (Cmd+V en Mac)."
    },
    island: {
      marker: "Abrir en el espacio de trabajo",
      openedThere: "Esta sesión está abierta en el espacio de trabajo.",
      show: "Mostrar"
    }
  },
  islands: {
    close: "Cerrar",
    openIn: {
      menu: "Abrir en una división",
      narrow: "Abrir en el espacio de trabajo",
      right: "A la derecha",
      left: "A la izquierda",
      bottom: "Debajo",
      top: "Encima",
      center: "En una pestaña",
      float: "Como ventana emergente"
    }
  }
};

// locales/fr.json
var fr_default = {
  nav: {
    terminal: "Terminal"
  },
  terminal: {
    title: "Terminal",
    tabs: "Sessions du terminal",
    state: {
      connecting: "Connexion…",
      retrying: "Connexion perdue, reconnexion…",
      unauthorized: "Session expirée : reconnectez-vous.",
      ended: "Session terminée.",
      exited: "Le shell s'est arrêté (code {code})."
    },
    actions: {
      new: "Nouveau terminal",
      kill: "Fermer {name} (arrête son shell)",
      reconnect: "Se reconnecter",
      popOut: "Ouvrir dans une fenêtre flottante"
    },
    keys: {
      toolbar: "Touches supplémentaires",
      up: "Haut",
      down: "Bas",
      left: "Gauche",
      right: "Droite",
      copy: "Copier"
    },
    errors: {
      create: "Impossible de démarrer un terminal : {error}",
      kill: "Impossible de fermer le terminal : {error}",
      load: "Service du terminal injoignable : {error}"
    },
    unavailable: {
      disabled: "Le terminal intégré est désactivé. Un administrateur peut l'activer dans {settingsPath}.",
      forbidden: "Votre compte n'est pas autorisé à ouvrir un terminal (permission « terminal:open »).",
      session_required: "Connectez-vous depuis le navigateur pour ouvrir un terminal.",
      unauthorized: "Connectez-vous pour ouvrir un terminal.",
      pty_unavailable: "Cette machine ne peut pas démarrer de terminal : le composant pseudo-terminal n'a pas pu être chargé. Consultez le journal du daemon."
    },
    scopes: {
      none: "Sans projet",
      label: "Projets"
    },
    clipboard: {
      menu: "Presse-papiers du terminal",
      copy: "Copier",
      paste: "Coller",
      copied: "Copié dans le presse-papiers.",
      copyFailed: "Impossible de copier : le navigateur a refusé l'accès au presse-papiers.",
      pasteFailed: "Impossible de lire le presse-papiers : autorisez-en l'accès, ou collez avec Ctrl+Maj+V (Cmd+V sur Mac)."
    },
    island: {
      marker: "Ouverte dans l'espace",
      openedThere: "Cette session est ouverte dans l'espace.",
      show: "L'afficher"
    }
  },
  islands: {
    close: "Fermer",
    openIn: {
      menu: "Ouvrir dans un split",
      narrow: "Ouvrir dans l'espace",
      right: "À droite",
      left: "À gauche",
      bottom: "En dessous",
      top: "Au-dessus",
      center: "Dans un onglet",
      float: "En popup"
    }
  }
};

// locales/it.json
var it_default = {
  nav: {
    terminal: "Terminale"
  },
  terminal: {
    title: "Terminale",
    tabs: "Sessioni del terminale",
    state: {
      connecting: "Connessione…",
      retrying: "Connessione persa, riconnessione…",
      unauthorized: "Sessione scaduta: accedi di nuovo.",
      ended: "Sessione terminata.",
      exited: "Shell terminata (codice {code})."
    },
    actions: {
      new: "Nuovo terminale",
      kill: "Chiudi {name} (ferma la sua shell)",
      reconnect: "Riconnetti ora",
      popOut: "Apri in una finestra flottante"
    },
    keys: {
      toolbar: "Tasti aggiuntivi",
      up: "Su",
      down: "Giù",
      left: "Sinistra",
      right: "Destra",
      copy: "Copia"
    },
    errors: {
      create: "Impossibile avviare un terminale: {error}",
      kill: "Impossibile chiudere il terminale: {error}",
      load: "Impossibile raggiungere il servizio del terminale: {error}"
    },
    unavailable: {
      disabled: "Il terminale integrato è disattivato. Un amministratore può attivarlo in {settingsPath}.",
      forbidden: 'Il tuo account non può aprire un terminale (permesso "terminal:open").',
      session_required: "Accedi dal browser per aprire un terminale.",
      unauthorized: "Accedi per aprire un terminale.",
      pty_unavailable: "Questa macchina non può avviare un terminale: il componente di pseudo-terminale non si è caricato. Controlla il log del daemon."
    },
    scopes: {
      none: "Nessun progetto",
      label: "Progetti"
    },
    clipboard: {
      menu: "Appunti del terminale",
      copy: "Copia",
      paste: "Incolla",
      copied: "Copiato negli appunti.",
      copyFailed: "Impossibile copiare: il browser ha negato l’accesso agli appunti.",
      pasteFailed: "Impossibile leggere gli appunti: consenti l’accesso, oppure incolla con Ctrl+Shift+V (Cmd+V su Mac)."
    },
    island: {
      marker: "Apri nell’area di lavoro",
      openedThere: "Questa sessione è aperta nell’area di lavoro.",
      show: "Mostrala"
    }
  },
  islands: {
    close: "Chiudi",
    openIn: {
      menu: "Apri in una divisione",
      narrow: "Apri nell’area di lavoro",
      right: "A destra",
      left: "A sinistra",
      bottom: "Sotto",
      top: "Sopra",
      center: "In una scheda",
      float: "Come popup"
    }
  }
};

// locales/ja.json
var ja_default = {
  nav: {
    terminal: "ターミナル"
  },
  terminal: {
    title: "ターミナル",
    tabs: "ターミナルのセッション",
    state: {
      connecting: "接続中…",
      retrying: "接続が切れました。再接続中…",
      unauthorized: "セッションの有効期限が切れました: もう一度サインインしてください。",
      ended: "セッションが終了しました。",
      exited: "シェルが終了しました (コード {code})。"
    },
    actions: {
      new: "新しいターミナル",
      kill: "{name} を閉じる (シェルを停止)",
      reconnect: "今すぐ再接続",
      popOut: "フローティングウィンドウで開く"
    },
    keys: {
      toolbar: "追加キー",
      up: "上",
      down: "下",
      left: "左",
      right: "右",
      copy: "コピー"
    },
    errors: {
      create: "ターミナルを起動できませんでした: {error}",
      kill: "ターミナルを閉じられませんでした: {error}",
      load: "ターミナルサービスに接続できませんでした: {error}"
    },
    unavailable: {
      disabled: "組み込みターミナルはオフです。管理者が {settingsPath} で有効にできます。",
      forbidden: "あなたのアカウントではターミナルを開けません (権限「terminal:open」)。",
      session_required: "ターミナルを開くにはブラウザーからサインインしてください。",
      unauthorized: "ターミナルを開くにはサインインしてください。",
      pty_unavailable: "このマシンではターミナルを起動できません: 疑似端末コンポーネントの読み込みに失敗しました。デーモンのログを確認してください。"
    },
    scopes: {
      none: "プロジェクトなし",
      label: "プロジェクト"
    },
    clipboard: {
      menu: "ターミナルのクリップボード",
      copy: "コピー",
      paste: "貼り付け",
      copied: "クリップボードにコピーしました。",
      copyFailed: "コピーできませんでした: ブラウザーがクリップボードへのアクセスを拒否しました。",
      pasteFailed: "クリップボードを読み取れませんでした: アクセスを許可するか、Ctrl+Shift+V (Mac では Cmd+V) で貼り付けてください。"
    },
    island: {
      marker: "ワークスペースで開く",
      openedThere: "このセッションはワークスペースで開いています。",
      show: "表示する"
    }
  },
  islands: {
    close: "閉じる",
    openIn: {
      menu: "分割して開く",
      narrow: "ワークスペースで開く",
      right: "右に",
      left: "左に",
      bottom: "下に",
      top: "上に",
      center: "タブで",
      float: "ポップアップで"
    }
  }
};

// locales/ko.json
var ko_default = {
  nav: {
    terminal: "터미널"
  },
  terminal: {
    title: "터미널",
    tabs: "터미널 세션",
    state: {
      connecting: "연결 중…",
      retrying: "연결이 끊어졌습니다. 다시 연결 중…",
      unauthorized: "세션이 만료되었습니다: 다시 로그인하세요.",
      ended: "세션이 끝났습니다.",
      exited: "셸이 종료되었습니다 (코드 {code})."
    },
    actions: {
      new: "새 터미널",
      kill: "{name} 닫기 (셸 중지)",
      reconnect: "지금 다시 연결",
      popOut: "플로팅 창에서 열기"
    },
    keys: {
      toolbar: "추가 키",
      up: "위",
      down: "아래",
      left: "왼쪽",
      right: "오른쪽",
      copy: "복사"
    },
    errors: {
      create: "터미널을 시작할 수 없습니다: {error}",
      kill: "터미널을 닫을 수 없습니다: {error}",
      load: "터미널 서비스에 연결할 수 없습니다: {error}"
    },
    unavailable: {
      disabled: "내장 터미널이 꺼져 있습니다. 관리자가 {settingsPath}에서 켤 수 있습니다.",
      forbidden: '계정으로 터미널을 열 수 없습니다 (권한 "terminal:open").',
      session_required: "터미널을 열려면 브라우저에서 로그인하세요.",
      unauthorized: "터미널을 열려면 로그인하세요.",
      pty_unavailable: "이 컴퓨터에서 터미널을 시작할 수 없습니다: 의사 터미널 구성 요소를 불러오지 못했습니다. 데몬 로그를 확인하세요."
    },
    scopes: {
      none: "프로젝트 없음",
      label: "프로젝트"
    },
    clipboard: {
      menu: "터미널 클립보드",
      copy: "복사",
      paste: "붙여넣기",
      copied: "클립보드에 복사했습니다.",
      copyFailed: "복사할 수 없음: 브라우저가 클립보드 접근을 거부했습니다.",
      pasteFailed: "클립보드를 읽을 수 없음: 접근을 허용하거나 Ctrl+Shift+V(Mac에서는 Cmd+V)로 붙여넣으세요."
    },
    island: {
      marker: "워크스페이스에서 열기",
      openedThere: "이 세션은 워크스페이스에 열려 있습니다.",
      show: "보기"
    }
  },
  islands: {
    close: "닫기",
    openIn: {
      menu: "분할해서 열기",
      narrow: "워크스페이스에서 열기",
      right: "오른쪽에",
      left: "왼쪽에",
      bottom: "아래에",
      top: "위에",
      center: "탭으로",
      float: "팝업으로"
    }
  }
};

// locales/nl.json
var nl_default = {
  nav: {
    terminal: "Terminal"
  },
  terminal: {
    title: "Terminal",
    tabs: "Terminalsessies",
    state: {
      connecting: "Verbinden…",
      retrying: "Verbinding verloren, opnieuw verbinden…",
      unauthorized: "Sessie verlopen: meld je opnieuw aan.",
      ended: "Sessie beëindigd.",
      exited: "Shell afgesloten (code {code})."
    },
    actions: {
      new: "Nieuwe terminal",
      kill: "{name} sluiten (stopt zijn shell)",
      reconnect: "Nu opnieuw verbinden",
      popOut: "In een zwevend venster openen"
    },
    keys: {
      toolbar: "Extra toetsen",
      up: "Omhoog",
      down: "Omlaag",
      left: "Links",
      right: "Rechts",
      copy: "Kopiëren"
    },
    errors: {
      create: "Kan geen terminal starten: {error}",
      kill: "Kan de terminal niet sluiten: {error}",
      load: "De terminaldienst is niet bereikbaar: {error}"
    },
    unavailable: {
      disabled: "De ingebouwde terminal staat uit. Een beheerder kan hem inschakelen in {settingsPath}.",
      forbidden: 'Je account mag geen terminal openen (toestemming "terminal:open").',
      session_required: "Meld je aan in de browser om een terminal te openen.",
      unauthorized: "Meld je aan om een terminal te openen.",
      pty_unavailable: "Deze machine kan geen terminal starten: het pseudoterminalonderdeel kon niet worden geladen. Bekijk het daemonlog."
    },
    scopes: {
      none: "Geen project",
      label: "Projecten"
    },
    clipboard: {
      menu: "Klembord van de terminal",
      copy: "Kopiëren",
      paste: "Plakken",
      copied: "Naar het klembord gekopieerd.",
      copyFailed: "Kopiëren mislukt: de browser weigerde toegang tot het klembord.",
      pasteFailed: "Kan het klembord niet lezen: sta toegang toe, of plak met Ctrl+Shift+V (Cmd+V op een Mac)."
    },
    island: {
      marker: "In de werkruimte openen",
      openedThere: "Deze sessie is in de werkruimte geopend.",
      show: "Tonen"
    }
  },
  islands: {
    close: "Sluiten",
    openIn: {
      menu: "In een splitsing openen",
      narrow: "In de werkruimte openen",
      right: "Rechts",
      left: "Links",
      bottom: "Onder",
      top: "Boven",
      center: "In een tabblad",
      float: "Als pop-up"
    }
  }
};

// locales/pl.json
var pl_default = {
  nav: {
    terminal: "Terminal"
  },
  terminal: {
    title: "Terminal",
    tabs: "Sesje terminala",
    state: {
      connecting: "Łączenie…",
      retrying: "Połączenie utracone, ponowne łączenie…",
      unauthorized: "Sesja wygasła: zaloguj się ponownie.",
      ended: "Sesja zakończona.",
      exited: "Powłoka zakończyła działanie (kod {code})."
    },
    actions: {
      new: "Nowy terminal",
      kill: "Zamknij {name} (zatrzymuje powłokę)",
      reconnect: "Połącz ponownie teraz",
      popOut: "Otwórz w pływającym oknie"
    },
    keys: {
      toolbar: "Dodatkowe klawisze",
      up: "W górę",
      down: "W dół",
      left: "W lewo",
      right: "W prawo",
      copy: "Kopiuj"
    },
    errors: {
      create: "Nie udało się uruchomić terminala: {error}",
      kill: "Nie udało się zamknąć terminala: {error}",
      load: "Nie można połączyć się z usługą terminala: {error}"
    },
    unavailable: {
      disabled: "Wbudowany terminal jest wyłączony. Administrator może go włączyć w {settingsPath}.",
      forbidden: "Twoje konto nie może otwierać terminala (uprawnienie „terminal:open”).",
      session_required: "Zaloguj się w przeglądarce, aby otworzyć terminal.",
      unauthorized: "Zaloguj się, aby otworzyć terminal.",
      pty_unavailable: "Ta maszyna nie może uruchomić terminala: nie udało się wczytać komponentu pseudoterminala. Sprawdź dziennik demona."
    },
    scopes: {
      none: "Bez projektu",
      label: "Projekty"
    },
    clipboard: {
      menu: "Schowek terminala",
      copy: "Kopiuj",
      paste: "Wklej",
      copied: "Skopiowano do schowka.",
      copyFailed: "Nie udało się skopiować: przeglądarka odmówiła dostępu do schowka.",
      pasteFailed: "Nie udało się odczytać schowka: zezwól na dostęp do niego lub wklej przez Ctrl+Shift+V (Cmd+V na Macu)."
    },
    island: {
      marker: "Otwórz w obszarze roboczym",
      openedThere: "Ta sesja jest otwarta w obszarze roboczym.",
      show: "Pokaż ją"
    }
  },
  islands: {
    close: "Zamknij",
    openIn: {
      menu: "Otwórz w podziale",
      narrow: "Otwórz w obszarze roboczym",
      right: "Na prawo",
      left: "Na lewo",
      bottom: "Poniżej",
      top: "Powyżej",
      center: "W karcie",
      float: "Jako okno wyskakujące"
    }
  }
};

// locales/pt-BR.json
var pt_BR_default = {
  nav: {
    terminal: "Terminal"
  },
  terminal: {
    title: "Terminal",
    tabs: "Sessões de terminal",
    state: {
      connecting: "Conectando…",
      retrying: "Conexão perdida, reconectando…",
      unauthorized: "Sessão expirada: entre novamente.",
      ended: "Sessão encerrada.",
      exited: "O shell foi encerrado (código {code})."
    },
    actions: {
      new: "Novo terminal",
      kill: "Fechar {name} (encerra o shell dele)",
      reconnect: "Reconectar agora",
      popOut: "Abrir em uma janela flutuante"
    },
    keys: {
      toolbar: "Teclas extras",
      up: "Cima",
      down: "Baixo",
      left: "Esquerda",
      right: "Direita",
      copy: "Copiar"
    },
    errors: {
      create: "Não foi possível iniciar um terminal: {error}",
      kill: "Não foi possível fechar o terminal: {error}",
      load: "Não foi possível alcançar o serviço de terminal: {error}"
    },
    unavailable: {
      disabled: "O terminal integrado está desativado. Um administrador pode ativá-lo em {settingsPath}.",
      forbidden: 'Sua conta não tem permissão para abrir um terminal (permissão "terminal:open").',
      session_required: "Entre pelo navegador para abrir um terminal.",
      unauthorized: "Entre para abrir um terminal.",
      pty_unavailable: "Este computador não consegue iniciar um terminal: o componente de pseudo-terminal falhou ao carregar. Confira o log do daemon."
    },
    scopes: {
      none: "Nenhum projeto",
      label: "Projetos"
    },
    clipboard: {
      menu: "Área de transferência do terminal",
      copy: "Copiar",
      paste: "Colar",
      copied: "Copiado para a área de transferência.",
      copyFailed: "Não foi possível copiar: o navegador recusou o acesso à área de transferência.",
      pasteFailed: "Não foi possível ler a área de transferência: permita o acesso a ela ou cole com Ctrl+Shift+V (Cmd+V em um Mac)."
    },
    island: {
      marker: "Abrir no espaço de trabalho",
      openedThere: "Esta sessão está aberta no espaço de trabalho.",
      show: "Mostrar"
    }
  },
  islands: {
    close: "Fechar",
    openIn: {
      menu: "Abrir em uma divisão",
      narrow: "Abrir no espaço de trabalho",
      right: "À direita",
      left: "À esquerda",
      bottom: "Abaixo",
      top: "Acima",
      center: "Em uma aba",
      float: "Como pop-up"
    }
  }
};

// locales/zh-CN.json
var zh_CN_default = {
  nav: {
    terminal: "终端"
  },
  terminal: {
    title: "终端",
    tabs: "终端会话",
    state: {
      connecting: "正在连接…",
      retrying: "连接已断开，正在重新连接…",
      unauthorized: "会话已过期，请重新登录。",
      ended: "会话已结束。",
      exited: "Shell 已退出（退出码 {code}）。"
    },
    actions: {
      new: "新建终端",
      kill: "关闭 {name}（将停止其 Shell）",
      reconnect: "立即重新连接",
      popOut: "在浮动窗口中打开"
    },
    keys: {
      toolbar: "扩展按键",
      up: "上",
      down: "下",
      left: "左",
      right: "右",
      copy: "复制"
    },
    errors: {
      create: "无法启动终端：{error}",
      kill: "无法关闭终端：{error}",
      load: "无法连接终端服务：{error}"
    },
    unavailable: {
      disabled: "内置终端已关闭。管理员可在 {settingsPath} 中启用。",
      forbidden: "你的账号没有打开终端的权限（terminal:open）。",
      session_required: "请在浏览器中登录后打开终端。",
      unauthorized: "请登录后打开终端。",
      pty_unavailable: "此设备无法启动终端：伪终端组件加载失败。请查看守护进程日志。"
    },
    scopes: {
      none: "无项目",
      label: "项目"
    },
    clipboard: {
      menu: "终端剪贴板",
      copy: "复制",
      paste: "粘贴",
      copied: "已复制到剪贴板。",
      copyFailed: "无法复制：浏览器拒绝访问剪贴板。",
      pasteFailed: "无法读取剪贴板：请允许访问剪贴板，或按 Ctrl+Shift+V（Mac 上为 Cmd+V）粘贴。"
    },
    island: {
      marker: "在工作区中打开",
      openedThere: "此会话已在工作区中打开。",
      show: "查看会话"
    }
  },
  islands: {
    close: "关闭",
    openIn: {
      menu: "拆分打开",
      narrow: "在工作区中打开",
      right: "右侧",
      left: "左侧",
      bottom: "下方",
      top: "上方",
      center: "标签页",
      float: "浮窗"
    }
  }
};

// src/strings.ts
var t = createTranslator({ de: de_default, en: en_default, es: es_default, fr: fr_default, it: it_default, ja: ja_default, ko: ko_default, nl: nl_default, pl: pl_default, "pt-BR": pt_BR_default, "zh-CN": zh_CN_default });

export {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ClipboardPaste,
  Columns2,
  Copy,
  LoaderCircle,
  PanelsTopLeft,
  PictureInPicture2,
  Plus,
  RotateCw,
  SquareTerminal,
  X,
  createTerminalSession,
  killTerminalSession,
  terminalStreamUrl,
  cwdLabel,
  ctrlSequence,
  KEY_SEQUENCES,
  typedAtPrompt,
  insertStep,
  parseTerminalIslandParams,
  TERMINAL_ISLAND_KEY,
  TERMINAL_ISLAND_TYPE,
  newTerminalTab,
  killTerminalOfTab,
  t
};
