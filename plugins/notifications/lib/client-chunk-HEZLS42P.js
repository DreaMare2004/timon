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

// ../../app/node_modules/lucide-react/dist/esm/icons/bell.js
var Bell = createLucideIcon("Bell", [
  ["path", { d: "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9", key: "1qo2s2" }],
  ["path", { d: "M10.3 21a1.94 1.94 0 0 0 3.4 0", key: "qgo35s" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/folder-open.js
var FolderOpen = createLucideIcon("FolderOpen", [
  [
    "path",
    {
      d: "m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2",
      key: "usdka0"
    }
  ]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/play.js
var Play = createLucideIcon("Play", [
  ["polygon", { points: "6 3 20 12 6 21 6 3", key: "1oa8hb" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/x.js
var X = createLucideIcon("X", [
  ["path", { d: "M18 6 6 18", key: "1bl5f8" }],
  ["path", { d: "m6 6 12 12", key: "d8bk6v" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/check.js
var Check = createLucideIcon("Check", [["path", { d: "M20 6 9 17l-5-5", key: "1gmf2c" }]]);

// ../../app/node_modules/lucide-react/dist/esm/icons/zap.js
var Zap = createLucideIcon("Zap", [
  [
    "path",
    {
      d: "M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z",
      key: "1xq2db"
    }
  ]
]);

// src/strings.ts
import { createTranslator } from "@timon/ui";

// locales/de.json
var de_default = {
  notifications: {
    kind: {
      alert: "Warnung",
      action_required: "Braucht dich",
      report: "Bericht"
    },
    urgent: "Dringend",
    dismissed: "Verworfen",
    archiveTitle: "Benachrichtigungen — Archiv",
    loading: "Wird geladen…",
    empty: "Keine Benachrichtigungen.",
    emptyFiltered: "Keine Benachrichtigungen der hier angezeigten Arten.",
    prefs: {
      title: "Glockenmenü",
      hint: "Was das Glockenmenü und das Benachrichtigungs-Widget für dieses Konto auflisten.",
      types: "Angezeigte Arten",
      type: {
        action_required: "Brauchen dich",
        alert: "Warnungen",
        report: "Berichte"
      },
      lastType: "Mindestens eine Art bleibt sichtbar.",
      max: "Höchstens anzeigen",
      maxRange: "Benachrichtigungen ({min}–{max})"
    },
    sounds: {
      title: "Töne",
      hint: "Ein Ton, wenn etwas passiert, für dieses Konto. Ein geöffneter Tab oder ein Fenster spielt ihn ab, sobald du hineingeklickt hast.",
      volume: "Lautstärke",
      muted: "Stumm",
      sound: "Ton",
      listen: "{sound} anhören",
      enable: "Ton für „{event}“",
      event: {
        taskStarted: {
          label: "Aufgabe gestartet",
          description: "Eine deiner Kanban-Aufgaben beginnt zu laufen: einmal pro Aufgabe, nicht erneut bei einem neuen Versuch. Folgeschritte für Review, Merge und Doku bleiben stumm.",
          toast: "Auch eine Benachrichtigung zeigen",
          toastDescription: "Ein Hinweis auf dem Bildschirm mit dem Titel der Aufgabe, auch bei ausgeschaltetem Ton."
        },
        taskDone: {
          label: "Aufgabe erledigt",
          description: "Eine Kanban-Aufgabe wird als erledigt markiert."
        },
        taskBlocked: {
          label: "Aufgabe blockiert oder fehlgeschlagen",
          description: "Eine Kanban-Aufgabe hält an: blockiert, fehlgeschlagen oder ohne Kontingent."
        },
        missionDone: {
          label: "Mission beendet",
          description: "Ein Agent beendet seinen Turn in einer Unterhaltung, die du begonnen hast — nicht die Missionen von Kanban-Aufgaben, die eigene Töne haben."
        },
        approval: {
          label: "Freigabe nötig",
          description: "Ein Agent wartet auf dich: eine Berechtigungs- oder Fragekarte."
        }
      },
      toast: {
        taskStarted: "Aufgabe gestartet"
      },
      custom: {
        option: "Meine Datei",
        browse: "Tondatei für „{event}“ wählen",
        clear: "{name} entfernen",
        error: {
          too_large: "Diese Datei ist größer als {kib} KiB.",
          too_long: "Dieser Ton ist länger als {seconds} Sekunden.",
          unsupported: "Dieser Browser kann die Datei nicht abspielen. Versuche WAV, MP3, OGG, FLAC oder M4A.",
          no_audio: "Keine Audioausgabe verfügbar.",
          failed: "Der Ton konnte nicht gespeichert werden. Versuche es erneut."
        }
      },
      name: {
        chime: "Glockenspiel",
        bell: "Glocke",
        pop: "Plopp",
        ping: "Ping",
        rise: "Aufstieg",
        fall: "Abstieg"
      }
    },
    bell: {
      open: "Benachrichtigungen",
      unread: "Benachrichtigungen — {count} ungelesen"
    },
    ago: "her",
    feed: {
      markRead: "Als gelesen markieren",
      markAllRead: "Alle als gelesen markieren",
      seeAll: "Alle Benachrichtigungen ansehen",
      actionOnly: "Nur was dich braucht",
      actionOnlyHint: "Nur die Benachrichtigungen auflisten, die auf eine Aktion von dir warten",
      emptyActionOnly: "Nichts wartet auf dich."
    }
  },
  widgetCatalog: {
    bell: {
      title: "Benachrichtigungsglocke",
      description: "Eine Glocke mit der Zahl aktiver Benachrichtigungen; die Liste öffnet sich per Klick."
    }
  },
  widgets: {
    saveError: "Das Layout konnte nicht gespeichert werden. Bitte versuche es erneut."
  }
};

// locales/en.json
var en_default = {
  notifications: {
    kind: {
      alert: "Alert",
      action_required: "Needs you",
      report: "Report"
    },
    urgent: "Urgent",
    dismissed: "Dismissed",
    archiveTitle: "Notifications — Archive",
    loading: "Loading…",
    empty: "No notifications.",
    emptyFiltered: "No notifications of the kinds shown here.",
    prefs: {
      title: "Bell menu",
      hint: "What the bell's menu and the Notifications widget list, for this account.",
      types: "Kinds shown",
      type: {
        action_required: "Need you",
        alert: "Alerts",
        report: "Reports"
      },
      lastType: "At least one kind stays shown.",
      max: "Show at most",
      maxRange: "notifications ({min}–{max})"
    },
    sounds: {
      title: "Sounds",
      hint: "A sound when something happens, for this account. One open tab or window plays it, once you have clicked in it.",
      volume: "Volume",
      muted: "Muted",
      sound: "Sound",
      listen: "Listen to {sound}",
      enable: "Sound for “{event}”",
      event: {
        taskStarted: {
          label: "Task started",
          description: "A Kanban task of yours starts running: once per task, not again when it is retried. Review, merge and doc follow-ups stay silent.",
          toast: "Also show a notification",
          toastDescription: "An on-screen notice with the task's title, even with the sound off."
        },
        taskDone: {
          label: "Task done",
          description: "A Kanban task is marked done."
        },
        taskBlocked: {
          label: "Task blocked or failed",
          description: "A Kanban task stops: blocked, failed, or out of quota."
        },
        missionDone: {
          label: "Mission finished",
          description: "An agent ends its turn in a conversation you started — not the missions of Kanban tasks, which have their own sounds."
        },
        approval: {
          label: "Approval needed",
          description: "An agent waits on you: a permission or a question card."
        }
      },
      toast: {
        taskStarted: "Task started"
      },
      custom: {
        option: "My file",
        browse: "Choose a sound file for “{event}”",
        clear: "Remove {name}",
        error: {
          too_large: "That file is over {kib} KiB.",
          too_long: "That sound is longer than {seconds} seconds.",
          unsupported: "This browser cannot play that file. Try WAV, MP3, OGG, FLAC or M4A.",
          no_audio: "No audio output is available.",
          failed: "The sound could not be saved. Try again."
        }
      },
      name: {
        chime: "Chime",
        bell: "Bell",
        pop: "Pop",
        ping: "Ping",
        rise: "Rise",
        fall: "Fall"
      }
    },
    bell: {
      open: "Notifications",
      unread: "Notifications — {count} unread"
    },
    ago: "ago",
    feed: {
      markRead: "Mark as read",
      markAllRead: "Mark all as read",
      seeAll: "See all notifications",
      actionOnly: "Need you only",
      actionOnlyHint: "List only the notifications waiting for you to act",
      emptyActionOnly: "Nothing is waiting for you."
    }
  },
  widgetCatalog: {
    bell: {
      title: "Notification bell",
      description: "A bell with the number of active notifications; the list opens on click."
    }
  },
  widgets: {
    saveError: "Could not save the layout. Please try again."
  }
};

// locales/es.json
var es_default = {
  notifications: {
    kind: {
      alert: "Alerta",
      action_required: "Te necesita",
      report: "Informe"
    },
    urgent: "Urgente",
    dismissed: "Descartada",
    archiveTitle: "Notificaciones — Archivo",
    loading: "Cargando…",
    empty: "No hay notificaciones.",
    emptyFiltered: "No hay notificaciones de los tipos mostrados aquí.",
    prefs: {
      title: "Menú de la campana",
      hint: "Lo que lista el menú de la campana y el widget Notificaciones, para esta cuenta.",
      types: "Tipos mostrados",
      type: {
        action_required: "Te necesitan",
        alert: "Alertas",
        report: "Informes"
      },
      lastType: "Al menos un tipo debe seguir mostrándose.",
      max: "Mostrar como máximo",
      maxRange: "notificaciones ({min}–{max})"
    },
    sounds: {
      title: "Sonidos",
      hint: "Un sonido cuando ocurre algo, para esta cuenta. Lo reproduce una pestaña o ventana abierta, una vez que has hecho clic en ella.",
      volume: "Volumen",
      muted: "Silenciado",
      sound: "Sonido",
      listen: "Escuchar {sound}",
      enable: "Sonido para «{event}»",
      event: {
        taskStarted: {
          label: "Tarea iniciada",
          description: "Una tarea Kanban tuya empieza a ejecutarse: una vez por tarea, no de nuevo al reintentarla. Los seguimientos de revisión, merge y documentación permanecen en silencio.",
          toast: "Mostrar también una notificación",
          toastDescription: "Un aviso en pantalla con el título de la tarea, incluso con el sonido desactivado."
        },
        taskDone: {
          label: "Tarea terminada",
          description: "Una tarea Kanban se marca como terminada."
        },
        taskBlocked: {
          label: "Tarea bloqueada o fallida",
          description: "Una tarea Kanban se detiene: bloqueada, fallida o sin cuota."
        },
        missionDone: {
          label: "Misión terminada",
          description: "Un agente termina su turno en una conversación que iniciaste tú; no las misiones de las tareas Kanban, que tienen sus propios sonidos."
        },
        approval: {
          label: "Aprobación necesaria",
          description: "Un agente te espera: una tarjeta de permiso o de pregunta."
        }
      },
      toast: {
        taskStarted: "Tarea iniciada"
      },
      custom: {
        option: "Mi archivo",
        browse: "Elegir un archivo de sonido para «{event}»",
        clear: "Quitar {name}",
        error: {
          too_large: "Ese archivo supera {kib} KiB.",
          too_long: "Ese sonido dura más de {seconds} segundos.",
          unsupported: "Este navegador no puede reproducir ese archivo. Prueba con WAV, MP3, OGG, FLAC o M4A.",
          no_audio: "No hay ninguna salida de audio disponible.",
          failed: "No se pudo guardar el sonido. Vuelve a intentarlo."
        }
      },
      name: {
        chime: "Campanilla",
        bell: "Campana",
        pop: "Pop",
        ping: "Ping",
        rise: "Ascenso",
        fall: "Descenso"
      }
    },
    bell: {
      open: "Notificaciones",
      unread: "Notificaciones — {count} sin leer"
    },
    ago: "hace",
    feed: {
      markRead: "Marcar como leída",
      markAllRead: "Marcar todas como leídas",
      seeAll: "Ver todas las notificaciones",
      actionOnly: "Solo las que me esperan",
      actionOnlyHint: "Mostrar solo las notificaciones que esperan una acción tuya",
      emptyActionOnly: "Nada te está esperando."
    }
  },
  widgetCatalog: {
    bell: {
      title: "Campana de notificaciones",
      description: "Una campana con el número de notificaciones activas; la lista se abre al hacer clic."
    }
  },
  widgets: {
    saveError: "No se pudo guardar la disposición. Vuelve a intentarlo."
  }
};

// locales/fr.json
var fr_default = {
  notifications: {
    kind: {
      alert: "Alerte",
      action_required: "Besoin de toi",
      report: "Rapport"
    },
    urgent: "Urgent",
    dismissed: "Lue",
    archiveTitle: "Notifications — Archives",
    loading: "Chargement…",
    empty: "Aucune notification.",
    emptyFiltered: "Aucune notification des types affichés ici.",
    prefs: {
      title: "Menu de la cloche",
      hint: "Ce que listent le menu de la cloche et le widget Notifications, pour ce compte.",
      types: "Types affichés",
      type: {
        action_required: "Besoin de toi",
        alert: "Alertes",
        report: "Rapports"
      },
      lastType: "Au moins un type reste affiché.",
      max: "Afficher au plus",
      maxRange: "notifications ({min}–{max})"
    },
    sounds: {
      title: "Sons",
      hint: "Un son quand quelque chose se passe, pour ce compte. Un seul onglet ou une seule fenêtre ouverte le joue, une fois que tu y as cliqué.",
      volume: "Volume",
      muted: "Muet",
      sound: "Son",
      listen: "Écouter {sound}",
      enable: "Son pour « {event} »",
      event: {
        taskStarted: {
          label: "Task démarrée",
          description: "Une de vos tasks Kanban commence à s'exécuter : une fois par task, pas à chaque relance. Les suites de relecture, de merge et de doc restent silencieuses.",
          toast: "Afficher aussi une notification",
          toastDescription: "Un avis à l'écran avec le titre de la task, même son coupé."
        },
        taskDone: {
          label: "Task terminée",
          description: "Une task Kanban passe en terminée."
        },
        taskBlocked: {
          label: "Task bloquée ou en échec",
          description: "Une task Kanban s'arrête : bloquée, en échec ou à court de quota."
        },
        missionDone: {
          label: "Mission terminée",
          description: "Un agent termine son tour dans une conversation que vous avez lancée — pas les missions des tasks Kanban, qui ont leurs propres sons."
        },
        approval: {
          label: "Approbation demandée",
          description: "Un agent t'attend : une permission ou une carte de question."
        }
      },
      toast: {
        taskStarted: "Task démarrée"
      },
      custom: {
        option: "Mon fichier",
        browse: "Choisir un fichier son pour « {event} »",
        clear: "Retirer {name}",
        error: {
          too_large: "Ce fichier dépasse {kib} Kio.",
          too_long: "Ce son dépasse {seconds} secondes.",
          unsupported: "Ce navigateur ne sait pas lire ce fichier. Essayez WAV, MP3, OGG, FLAC ou M4A.",
          no_audio: "Aucune sortie audio disponible.",
          failed: "Le son n'a pas pu être enregistré. Réessayez."
        }
      },
      name: {
        chime: "Carillon",
        bell: "Cloche",
        pop: "Pop",
        ping: "Ping",
        rise: "Montée",
        fall: "Descente"
      }
    },
    bell: {
      open: "Notifications",
      unread: "Notifications — {count} {count, plural, one {non lue} other {non lues}}"
    },
    ago: "il y a",
    feed: {
      markRead: "Marquer comme lu",
      markAllRead: "Tout marquer comme lu",
      seeAll: "Voir toutes les notifications",
      actionOnly: "Besoin de toi seulement",
      actionOnlyHint: "Ne lister que les notifications qui attendent une action de ta part",
      emptyActionOnly: "Rien ne t’attend."
    }
  },
  widgetCatalog: {
    bell: {
      title: "Cloche de notifications",
      description: "Une cloche avec le nombre de notifications actives ; la liste s'ouvre au clic."
    }
  },
  widgets: {
    saveError: "La disposition n’a pas pu être enregistrée. Réessayez."
  }
};

// locales/it.json
var it_default = {
  notifications: {
    kind: {
      alert: "Avviso",
      action_required: "Serve te",
      report: "Report"
    },
    urgent: "Urgente",
    dismissed: "Ignorata",
    archiveTitle: "Notifiche — Archivio",
    loading: "Caricamento…",
    empty: "Nessuna notifica.",
    emptyFiltered: "Nessuna notifica dei tipi mostrati qui.",
    prefs: {
      title: "Menu della campanella",
      hint: "Cosa elencano il menu della campanella e il widget Notifiche, per questo account.",
      types: "Tipi mostrati",
      type: {
        action_required: "Servono te",
        alert: "Avvisi",
        report: "Report"
      },
      lastType: "Almeno un tipo resta visibile.",
      max: "Mostra al massimo",
      maxRange: "notifiche ({min}–{max})"
    },
    sounds: {
      title: "Suoni",
      hint: "Un suono quando succede qualcosa, per questo account. Lo riproduce una scheda o finestra aperta, dopo che ci hai fatto clic.",
      volume: "Volume",
      muted: "Disattivato",
      sound: "Suono",
      listen: "Ascolta {sound}",
      enable: "Suono per “{event}”",
      event: {
        taskStarted: {
          label: "Attività avviata",
          description: "Una tua attività Kanban inizia l’esecuzione: una volta per attività, non di nuovo ai tentativi successivi. I seguiti di revisione, merge e documentazione restano silenziosi.",
          toast: "Mostra anche una notifica",
          toastDescription: "Un avviso a schermo con il titolo dell’attività, anche con il suono disattivato."
        },
        taskDone: {
          label: "Attività conclusa",
          description: "Un’attività Kanban viene contrassegnata come conclusa."
        },
        taskBlocked: {
          label: "Attività bloccata o fallita",
          description: "Un’attività Kanban si ferma: bloccata, fallita o senza quota."
        },
        missionDone: {
          label: "Missione terminata",
          description: "Un agente termina il suo turno in una conversazione che hai avviato — non le missioni delle attività Kanban, che hanno i propri suoni."
        },
        approval: {
          label: "Approvazione necessaria",
          description: "Un agente attende te: una scheda di permesso o di domanda."
        }
      },
      toast: {
        taskStarted: "Attività avviata"
      },
      custom: {
        option: "Il mio file",
        browse: "Scegli un file audio per “{event}”",
        clear: "Rimuovi {name}",
        error: {
          too_large: "Quel file supera {kib} KiB.",
          too_long: "Quel suono dura più di {seconds} secondi.",
          unsupported: "Questo browser non può riprodurre quel file. Prova WAV, MP3, OGG, FLAC o M4A.",
          no_audio: "Nessuna uscita audio disponibile.",
          failed: "Impossibile salvare il suono. Riprova."
        }
      },
      name: {
        chime: "Campanello",
        bell: "Campana",
        pop: "Pop",
        ping: "Ping",
        rise: "Salita",
        fall: "Discesa"
      }
    },
    bell: {
      open: "Notifiche",
      unread: "Notifiche — {count} non lette"
    },
    ago: "fa",
    feed: {
      markRead: "Segna come letta",
      markAllRead: "Segna tutte come lette",
      seeAll: "Vedi tutte le notifiche",
      actionOnly: "Solo da gestire",
      actionOnlyHint: "Mostra solo le notifiche che aspettano un tuo intervento",
      emptyActionOnly: "Niente ti sta aspettando."
    }
  },
  widgetCatalog: {
    bell: {
      title: "Campanella delle notifiche",
      description: "Una campanella con il numero di notifiche attive; l’elenco si apre al clic."
    }
  },
  widgets: {
    saveError: "Impossibile salvare il layout. Riprova."
  }
};

// locales/ja.json
var ja_default = {
  notifications: {
    kind: {
      alert: "アラート",
      action_required: "要対応",
      report: "レポート"
    },
    urgent: "緊急",
    dismissed: "閉じました",
    archiveTitle: "通知 — アーカイブ",
    loading: "読み込み中…",
    empty: "通知はありません。",
    emptyFiltered: "ここに表示する種類の通知はありません。",
    prefs: {
      title: "ベルのメニュー",
      hint: "このアカウントで、ベルのメニューと通知ウィジェットに表示する内容。",
      types: "表示する種類",
      type: {
        action_required: "要対応",
        alert: "アラート",
        report: "レポート"
      },
      lastType: "少なくとも 1 種類は表示されます。",
      max: "最大表示数",
      maxRange: "件 ({min}〜{max})"
    },
    sounds: {
      title: "サウンド",
      hint: "このアカウントで、何かが起きたときに鳴らすサウンド。開いているタブまたはウィンドウのうち 1 つで、一度クリックした後に再生されます。",
      volume: "音量",
      muted: "ミュート",
      sound: "サウンド",
      listen: "{sound} を試聴",
      enable: "「{event}」のサウンド",
      event: {
        taskStarted: {
          label: "タスク開始",
          description: "あなたの Kanban タスクが実行を開始したとき。タスクごとに 1 回で、再試行時には鳴りません。レビュー、マージ、ドキュメントの後続タスクは鳴りません。",
          toast: "通知も表示する",
          toastDescription: "サウンドがオフでも、タスクのタイトルを画面に表示します。"
        },
        taskDone: {
          label: "タスク完了",
          description: "Kanban タスクが完了になったとき。"
        },
        taskBlocked: {
          label: "タスクのブロックまたは失敗",
          description: "Kanban タスクが停止したとき: ブロック、失敗、クォータ切れ。"
        },
        missionDone: {
          label: "ミッション終了",
          description: "あなたが始めた会話でエージェントがターンを終えたとき。Kanban タスクのミッションは別のサウンドがあるため対象外です。"
        },
        approval: {
          label: "承認が必要",
          description: "エージェントがあなたを待っているとき: 権限カードや質問カード。"
        }
      },
      toast: {
        taskStarted: "タスク開始"
      },
      custom: {
        option: "自分のファイル",
        browse: "「{event}」のサウンドファイルを選択",
        clear: "{name} を削除",
        error: {
          too_large: "このファイルは {kib} KiB を超えています。",
          too_long: "このサウンドは {seconds} 秒を超えています。",
          unsupported: "このブラウザーではこのファイルを再生できません。WAV、MP3、OGG、FLAC、M4A をお試しください。",
          no_audio: "利用できる音声出力がありません。",
          failed: "サウンドを保存できませんでした。もう一度お試しください。"
        }
      },
      name: {
        chime: "チャイム",
        bell: "ベル",
        pop: "ポップ",
        ping: "ピン",
        rise: "上昇",
        fall: "下降"
      }
    },
    bell: {
      open: "通知",
      unread: "通知 — 未読 {count} 件"
    },
    ago: "前",
    feed: {
      markRead: "既読にする",
      markAllRead: "すべて既読にする",
      seeAll: "すべての通知を見る",
      actionOnly: "要対応のみ",
      actionOnlyHint: "あなたの対応を待っている通知だけを表示",
      emptyActionOnly: "あなたの対応を待っているものはありません。"
    }
  },
  widgetCatalog: {
    bell: {
      title: "通知ベル",
      description: "有効な通知の数を示すベル。クリックで一覧が開きます。"
    }
  },
  widgets: {
    saveError: "レイアウトを保存できませんでした。もう一度お試しください。"
  }
};

// locales/ko.json
var ko_default = {
  notifications: {
    kind: {
      alert: "경고",
      action_required: "응답 필요",
      report: "보고"
    },
    urgent: "긴급",
    dismissed: "닫음",
    archiveTitle: "알림 — 보관함",
    loading: "불러오는 중…",
    empty: "알림이 없습니다.",
    emptyFiltered: "여기에 표시되는 종류의 알림이 없습니다.",
    prefs: {
      title: "종 메뉴",
      hint: "이 계정에서 종 메뉴와 알림 위젯에 표시할 항목입니다.",
      types: "표시할 종류",
      type: {
        action_required: "응답 필요",
        alert: "경고",
        report: "보고"
      },
      lastType: "최소 한 종류는 표시됩니다.",
      max: "최대 표시 개수",
      maxRange: "개 알림 ({min}–{max})"
    },
    sounds: {
      title: "소리",
      hint: "이 계정에서 무언가 일어날 때 울리는 소리입니다. 열려 있는 탭이나 창 하나에서, 그 안을 한 번 클릭한 뒤에 재생됩니다.",
      volume: "볼륨",
      muted: "음소거",
      sound: "소리",
      listen: "{sound} 듣기",
      enable: "“{event}” 소리",
      event: {
        taskStarted: {
          label: "작업 시작됨",
          description: "내 Kanban 작업이 실행을 시작할 때. 작업마다 한 번이며 재시도할 때는 울리지 않습니다. 리뷰, 병합, 문서 후속 작업은 조용합니다.",
          toast: "알림도 표시",
          toastDescription: "소리가 꺼져 있어도 작업 제목이 있는 화면 알림을 표시합니다."
        },
        taskDone: {
          label: "작업 완료",
          description: "Kanban 작업이 완료로 표시될 때."
        },
        taskBlocked: {
          label: "작업 차단 또는 실패",
          description: "Kanban 작업이 멈출 때: 차단, 실패 또는 할당량 소진."
        },
        missionDone: {
          label: "미션 끝남",
          description: "내가 시작한 대화에서 에이전트가 턴을 끝낼 때. 자체 소리가 있는 Kanban 작업의 미션은 제외됩니다."
        },
        approval: {
          label: "승인 필요",
          description: "에이전트가 나를 기다릴 때: 권한 또는 질문 카드."
        }
      },
      toast: {
        taskStarted: "작업 시작됨"
      },
      custom: {
        option: "내 파일",
        browse: "“{event}”의 소리 파일 선택",
        clear: "{name} 제거",
        error: {
          too_large: "이 파일은 {kib}KiB를 넘습니다.",
          too_long: "이 소리는 {seconds}초보다 깁니다.",
          unsupported: "이 브라우저에서는 이 파일을 재생할 수 없습니다. WAV, MP3, OGG, FLAC 또는 M4A를 사용해 보세요.",
          no_audio: "사용할 수 있는 오디오 출력이 없습니다.",
          failed: "소리를 저장할 수 없습니다. 다시 시도하세요."
        }
      },
      name: {
        chime: "차임",
        bell: "종",
        pop: "팝",
        ping: "핑",
        rise: "상승",
        fall: "하강"
      }
    },
    bell: {
      open: "알림",
      unread: "알림 — 읽지 않음 {count}"
    },
    ago: "전",
    feed: {
      markRead: "읽음으로 표시",
      markAllRead: "모두 읽음으로 표시",
      seeAll: "모든 알림 보기",
      actionOnly: "응답 필요만",
      actionOnlyHint: "내 조치를 기다리는 알림만 나열",
      emptyActionOnly: "기다리는 항목이 없습니다."
    }
  },
  widgetCatalog: {
    bell: {
      title: "알림 종",
      description: "활성 알림 수를 보여 주는 종. 클릭하면 목록이 열립니다."
    }
  },
  widgets: {
    saveError: "레이아웃을 저장할 수 없습니다. 다시 시도하세요."
  }
};

// locales/nl.json
var nl_default = {
  notifications: {
    kind: {
      alert: "Waarschuwing",
      action_required: "Heeft jou nodig",
      report: "Rapport"
    },
    urgent: "Dringend",
    dismissed: "Gesloten",
    archiveTitle: "Meldingen — Archief",
    loading: "Laden…",
    empty: "Geen meldingen.",
    emptyFiltered: "Geen meldingen van de soorten die hier worden getoond.",
    prefs: {
      title: "Belmenu",
      hint: "Wat het belmenu en de widget Meldingen voor dit account tonen.",
      types: "Getoonde soorten",
      type: {
        action_required: "Hebben jou nodig",
        alert: "Waarschuwingen",
        report: "Rapporten"
      },
      lastType: "Minstens één soort blijft zichtbaar.",
      max: "Hooguit tonen",
      maxRange: "meldingen ({min}–{max})"
    },
    sounds: {
      title: "Geluiden",
      hint: "Een geluid als er iets gebeurt, voor dit account. Eén geopend tabblad of venster speelt het af, zodra je erin hebt geklikt.",
      volume: "Volume",
      muted: "Gedempt",
      sound: "Geluid",
      listen: "{sound} beluisteren",
      enable: "Geluid voor ‘{event}’",
      event: {
        taskStarted: {
          label: "Taak gestart",
          description: "Een van je Kanban-taken begint te draaien: één keer per taak, niet opnieuw bij een nieuwe poging. Vervolgstappen voor review, merge en documentatie blijven stil.",
          toast: "Ook een melding tonen",
          toastDescription: "Een melding op het scherm met de titel van de taak, ook als het geluid uit staat."
        },
        taskDone: {
          label: "Taak klaar",
          description: "Een Kanban-taak wordt als klaar gemarkeerd."
        },
        taskBlocked: {
          label: "Taak geblokkeerd of mislukt",
          description: "Een Kanban-taak stopt: geblokkeerd, mislukt of zonder quotum."
        },
        missionDone: {
          label: "Missie voltooid",
          description: "Een agent beëindigt zijn beurt in een gesprek dat jij bent begonnen — niet de missies van Kanban-taken, die eigen geluiden hebben."
        },
        approval: {
          label: "Goedkeuring nodig",
          description: "Een agent wacht op jou: een toestemmings- of vraagkaart."
        }
      },
      toast: {
        taskStarted: "Taak gestart"
      },
      custom: {
        option: "Mijn bestand",
        browse: "Een geluidsbestand kiezen voor ‘{event}’",
        clear: "{name} verwijderen",
        error: {
          too_large: "Dat bestand is groter dan {kib} KiB.",
          too_long: "Dat geluid duurt langer dan {seconds} seconden.",
          unsupported: "Deze browser kan dat bestand niet afspelen. Probeer WAV, MP3, OGG, FLAC of M4A.",
          no_audio: "Er is geen audio-uitvoer beschikbaar.",
          failed: "Het geluid kon niet worden opgeslagen. Probeer het opnieuw."
        }
      },
      name: {
        chime: "Gong",
        bell: "Bel",
        pop: "Plop",
        ping: "Ping",
        rise: "Stijgend",
        fall: "Dalend"
      }
    },
    bell: {
      open: "Meldingen",
      unread: "Meldingen — {count} ongelezen"
    },
    ago: "geleden",
    feed: {
      markRead: "Als gelezen markeren",
      markAllRead: "Alles als gelezen markeren",
      seeAll: "Alle meldingen bekijken",
      actionOnly: "Alleen wat jou nodig heeft",
      actionOnlyHint: "Alleen de meldingen tonen die op een actie van jou wachten",
      emptyActionOnly: "Er wacht niets op jou."
    }
  },
  widgetCatalog: {
    bell: {
      title: "Meldingenbel",
      description: "Een bel met het aantal actieve meldingen; de lijst opent bij een klik."
    }
  },
  widgets: {
    saveError: "De indeling kon niet worden opgeslagen. Probeer het opnieuw."
  }
};

// locales/pl.json
var pl_default = {
  notifications: {
    kind: {
      alert: "Alert",
      action_required: "Wymaga ciebie",
      report: "Raport"
    },
    urgent: "Pilne",
    dismissed: "Odrzucone",
    archiveTitle: "Powiadomienia — Archiwum",
    loading: "Wczytywanie…",
    empty: "Brak powiadomień.",
    emptyFiltered: "Brak powiadomień pokazywanych tu rodzajów.",
    prefs: {
      title: "Menu dzwonka",
      hint: "Co wyświetla menu dzwonka i widżet Powiadomienia dla tego konta.",
      types: "Pokazywane rodzaje",
      type: {
        action_required: "Wymagające ciebie",
        alert: "Alerty",
        report: "Raporty"
      },
      lastType: "Co najmniej jeden rodzaj musi pozostać widoczny.",
      max: "Pokazuj najwyżej",
      maxRange: "powiadomień ({min}–{max})"
    },
    sounds: {
      title: "Dźwięki",
      hint: "Dźwięk, gdy coś się dzieje, dla tego konta. Odtwarza go jedna otwarta karta lub okno, gdy już w nią klikniesz.",
      volume: "Głośność",
      muted: "Wyciszone",
      sound: "Dźwięk",
      listen: "Posłuchaj: {sound}",
      enable: "Dźwięk dla „{event}”",
      event: {
        taskStarted: {
          label: "Zadanie rozpoczęte",
          description: "Twoje zadanie Kanban zaczyna się wykonywać: raz na zadanie, nie przy ponowieniu. Przeglądy, scalenia i dokumentacja pozostają ciche.",
          toast: "Pokaż też powiadomienie",
          toastDescription: "Komunikat na ekranie z tytułem zadania, nawet przy wyłączonym dźwięku."
        },
        taskDone: {
          label: "Zadanie wykonane",
          description: "Zadanie Kanban zostaje oznaczone jako wykonane."
        },
        taskBlocked: {
          label: "Zadanie zablokowane lub nieudane",
          description: "Zadanie Kanban się zatrzymuje: zablokowane, nieudane lub bez limitu."
        },
        missionDone: {
          label: "Misja zakończona",
          description: "Agent kończy turę w rozmowie, którą rozpocząłeś — nie dotyczy misji zadań Kanban, które mają własne dźwięki."
        },
        approval: {
          label: "Potrzebna zgoda",
          description: "Agent czeka na ciebie: karta uprawnienia lub pytania."
        }
      },
      toast: {
        taskStarted: "Zadanie rozpoczęte"
      },
      custom: {
        option: "Mój plik",
        browse: "Wybierz plik dźwiękowy dla „{event}”",
        clear: "Usuń {name}",
        error: {
          too_large: "Ten plik przekracza {kib} KiB.",
          too_long: "Ten dźwięk trwa dłużej niż {seconds} s.",
          unsupported: "Ta przeglądarka nie może odtworzyć tego pliku. Spróbuj WAV, MP3, OGG, FLAC lub M4A.",
          no_audio: "Brak dostępnego wyjścia audio.",
          failed: "Nie udało się zapisać dźwięku. Spróbuj ponownie."
        }
      },
      name: {
        chime: "Kurant",
        bell: "Dzwonek",
        pop: "Pyk",
        ping: "Ping",
        rise: "Wznoszący",
        fall: "Opadający"
      }
    },
    bell: {
      open: "Powiadomienia",
      unread: "Powiadomienia — nieprzeczytane: {count}"
    },
    ago: "temu",
    feed: {
      markRead: "Oznacz jako przeczytane",
      markAllRead: "Oznacz wszystkie jako przeczytane",
      seeAll: "Zobacz wszystkie powiadomienia",
      actionOnly: "Tylko wymagające ciebie",
      actionOnlyHint: "Pokazuj tylko powiadomienia czekające na twoje działanie",
      emptyActionOnly: "Nic na ciebie nie czeka."
    }
  },
  widgetCatalog: {
    bell: {
      title: "Dzwonek powiadomień",
      description: "Dzwonek z liczbą aktywnych powiadomień; lista otwiera się po kliknięciu."
    }
  },
  widgets: {
    saveError: "Nie udało się zapisać układu. Spróbuj ponownie."
  }
};

// locales/pt-BR.json
var pt_BR_default = {
  notifications: {
    kind: {
      alert: "Alerta",
      action_required: "Precisa de você",
      report: "Relatório"
    },
    urgent: "Urgente",
    dismissed: "Dispensada",
    archiveTitle: "Notificações — Arquivo",
    loading: "Carregando…",
    empty: "Nenhuma notificação.",
    emptyFiltered: "Nenhuma notificação dos tipos exibidos aqui.",
    prefs: {
      title: "Menu do sino",
      hint: "O que o menu do sino e o widget Notificações listam, para esta conta.",
      types: "Tipos exibidos",
      type: {
        action_required: "Precisam de você",
        alert: "Alertas",
        report: "Relatórios"
      },
      lastType: "Pelo menos um tipo permanece exibido.",
      max: "Exibir no máximo",
      maxRange: "notificações ({min}–{max})"
    },
    sounds: {
      title: "Sons",
      hint: "Um som quando algo acontece, para esta conta. Uma aba ou janela aberta o reproduz, depois que você clicou nela.",
      volume: "Volume",
      muted: "Sem som",
      sound: "Som",
      listen: "Ouvir {sound}",
      enable: "Som para “{event}”",
      event: {
        taskStarted: {
          label: "Tarefa iniciada",
          description: "Uma tarefa Kanban sua começa a ser executada: uma vez por tarefa, não de novo quando ela é repetida. Revisões, merges e acompanhamentos de documentação ficam em silêncio.",
          toast: "Mostrar também uma notificação",
          toastDescription: "Um aviso na tela com o título da tarefa, mesmo com o som desativado."
        },
        taskDone: {
          label: "Tarefa concluída",
          description: "Uma tarefa Kanban é marcada como concluída."
        },
        taskBlocked: {
          label: "Tarefa bloqueada ou com falha",
          description: "Uma tarefa Kanban para: bloqueada, com falha ou sem cota."
        },
        missionDone: {
          label: "Missão finalizada",
          description: "Um agente encerra o turno em uma conversa que você iniciou — não as missões de tarefas Kanban, que têm seus próprios sons."
        },
        approval: {
          label: "Aprovação necessária",
          description: "Um agente aguarda você: um cartão de permissão ou de pergunta."
        }
      },
      toast: {
        taskStarted: "Tarefa iniciada"
      },
      custom: {
        option: "Meu arquivo",
        browse: "Escolher um arquivo de som para “{event}”",
        clear: "Remover {name}",
        error: {
          too_large: "Esse arquivo tem mais de {kib} KiB.",
          too_long: "Esse som dura mais de {seconds} segundos.",
          unsupported: "Este navegador não consegue reproduzir esse arquivo. Tente WAV, MP3, OGG, FLAC ou M4A.",
          no_audio: "Nenhuma saída de áudio está disponível.",
          failed: "Não foi possível salvar o som. Tente novamente."
        }
      },
      name: {
        chime: "Sino suave",
        bell: "Sino",
        pop: "Estalo",
        ping: "Ping",
        rise: "Subida",
        fall: "Descida"
      }
    },
    bell: {
      open: "Notificações",
      unread: "Notificações — {count} {count, plural, one {não lida} other {não lidas}}"
    },
    ago: "atrás",
    feed: {
      markRead: "Marcar como lida",
      markAllRead: "Marcar todas como lidas",
      seeAll: "Ver todas as notificações",
      actionOnly: "Só as que precisam de você",
      actionOnlyHint: "Listar apenas as notificações que aguardam uma ação sua",
      emptyActionOnly: "Nada aguarda você."
    }
  },
  widgetCatalog: {
    bell: {
      title: "Sino de notificações",
      description: "Um sino com o número de notificações ativas; a lista abre ao clicar."
    }
  },
  widgets: {
    saveError: "Não foi possível salvar o layout. Tente novamente."
  }
};

// locales/zh-CN.json
var zh_CN_default = {
  notifications: {
    kind: {
      alert: "提醒",
      action_required: "待你处理",
      report: "报告"
    },
    urgent: "紧急",
    dismissed: "已忽略",
    archiveTitle: "通知归档",
    loading: "正在加载…",
    empty: "暂无通知。",
    emptyFiltered: "没有符合所选类型的通知。",
    prefs: {
      title: "铃铛菜单",
      hint: "设置此账号在铃铛菜单和通知小组件中显示的内容。",
      types: "显示的通知类型",
      type: {
        action_required: "待你处理",
        alert: "提醒",
        report: "报告"
      },
      lastType: "至少保留一种通知类型。",
      max: "最多显示",
      maxRange: "条通知（{min}–{max}）"
    },
    sounds: {
      title: "提示音",
      hint: "设置此账号各类事件的提示音。你在打开的标签页或窗口内点击后，提示音只会在其中一处播放。",
      volume: "音量",
      muted: "已静音",
      sound: "提示音",
      listen: "试听{sound}",
      enable: "为“{event}”播放提示音",
      event: {
        taskStarted: {
          label: "任务开始",
          description: "你的看板任务开始运行时播放。每个任务只播放一次，重试时不再播放，后续的审查、合并和文档任务也不会播放。",
          toast: "同时显示通知",
          toastDescription: "即使关闭提示音，也会在屏幕上显示包含任务标题的通知。"
        },
        taskDone: {
          label: "任务完成",
          description: "看板任务标记为已完成时播放。"
        },
        taskBlocked: {
          label: "任务受阻或失败",
          description: "看板任务因受阻、失败或配额用尽而停止时播放。"
        },
        missionDone: {
          label: "任务会话结束",
          description: "智能体在你发起的会话中结束一轮处理时播放。看板任务的会话有独立的提示音。"
        },
        approval: {
          label: "需要确认",
          description: "智能体等待你处理权限请求或问题卡片时播放。"
        }
      },
      toast: {
        taskStarted: "任务开始"
      },
      custom: {
        option: "自定义文件",
        browse: "为“{event}”选择音频文件",
        clear: "移除 {name}",
        error: {
          too_large: "该文件超过 {kib} KiB。",
          too_long: "该音频时长超过 {seconds} 秒。",
          unsupported: "此浏览器无法播放该文件。请尝试 WAV、MP3、OGG、FLAC 或 M4A 格式。",
          no_audio: "没有可用的音频输出。",
          failed: "无法保存提示音。请重试。"
        }
      },
      name: {
        chime: "风铃声",
        bell: "铃声",
        pop: "轻爆声",
        ping: "叮声",
        rise: "上扬音",
        fall: "下落音"
      }
    },
    bell: {
      open: "通知",
      unread: "通知 · {count} 条未读"
    },
    ago: "前",
    feed: {
      markRead: "标为已读",
      markAllRead: "全部标为已读",
      seeAll: "查看所有通知",
      actionOnly: "仅显示待我处理",
      actionOnlyHint: "只显示需要你处理的通知",
      emptyActionOnly: "没有需要你处理的通知。"
    }
  },
  widgetCatalog: {
    bell: {
      title: "通知铃",
      description: "在铃铛上显示当前通知数量；点击可打开列表。"
    }
  },
  widgets: {
    saveError: "无法保存布局，请重试。"
  }
};

// src/strings.ts
var t = createTranslator({ de: de_default, en: en_default, es: es_default, fr: fr_default, it: it_default, ja: ja_default, ko: ko_default, nl: nl_default, pl: pl_default, "pt-BR": pt_BR_default, "zh-CN": zh_CN_default });

export {
  Bell,
  Check,
  FolderOpen,
  Play,
  X,
  Zap,
  t
};
