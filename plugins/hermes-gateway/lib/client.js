// src/client.tsx
import React from "react";
import * as ui from "@timon/ui";

// src/messages.json
var messages_default = {
  en: {
    title: "Hermes Gateway",
    intro: "Your Hermes agents, running on your own Hermes gateway, answer in Timon like any other agent. Each account uses its own gateway and key.",
    connections: "Your gateways",
    empty: "No Hermes gateway yet. Add one in Settings \u203A Secrets \u203A Connections: its address, its API server key (API_SERVER_KEY) and, for a named Hermes profile, the profile name.",
    add: "Add a gateway",
    refresh: "Check again",
    checking: "Checking\u2026",
    create: "Add my Hermes agents to Timon",
    creating: "Adding\u2026",
    profile: "profile {profile}",
    agents: "Reached in Timon through: {names}",
    "state.ok": "Connected",
    "state.okVersion": "Connected \u2014 Hermes {version}",
    "state.pending": "Waiting for an administrator to approve this address",
    "state.off": "Turned off",
    "state.error": "Unreachable",
    upgrade: "Hermes {recommended} or later lets an interrupted stream resume where it stopped.",
    "report.created": "Added to Timon: {names}",
    "report.updated": "Updated in Timon: {names}",
    "report.kept": "Already in Timon: {names}",
    "report.skipped": "Name taken by another Timon agent: {names}",
    "report.none": "Nothing to add: no connected gateway.",
    "error.load": "Could not read your gateways.",
    "error.create": "Your Hermes agents could not be added to Timon: {message}",
    "note.agents": "Each connected Hermes profile appears in Timon as an agent (hermes.<profile>); anyone who talks to it reaches their own gateway. When several of your gateways serve the same profile, each gets its own agent (hermes.<connection>.<profile>), which only your account can use. Nothing is created or changed on your gateways.",
    "note.limits": "Hermes agents work on the gateway's machine: no code tasks, no attached files, and no Timon tools (Kanban, messages, memory)."
  },
  fr: {
    title: "Hermes Gateway",
    intro: "Vos agents Hermes, qui tournent sur votre propre gateway Hermes, r\xE9pondent dans Timon comme n'importe quel agent. Chaque compte utilise sa gateway et sa cl\xE9.",
    connections: "Vos gateways",
    empty: "Aucune gateway Hermes pour l'instant. Ajoutez-en une dans R\xE9glages \u203A Secrets \u203A Connexions : son adresse, la cl\xE9 de son serveur d'API (API_SERVER_KEY) et, pour un profil Hermes nomm\xE9, le nom du profil.",
    add: "Ajouter une gateway",
    refresh: "V\xE9rifier \xE0 nouveau",
    checking: "V\xE9rification\u2026",
    create: "Ajouter mes agents Hermes \xE0 Timon",
    creating: "Ajout\u2026",
    profile: "profil {profile}",
    agents: "Accessible dans Timon par : {names}",
    "state.ok": "Connect\xE9e",
    "state.okVersion": "Connect\xE9e \u2014 Hermes {version}",
    "state.pending": "En attente de l'approbation de cette adresse par un administrateur",
    "state.off": "D\xE9sactiv\xE9e",
    "state.error": "Injoignable",
    upgrade: "Hermes {recommended} ou plus r\xE9cent permet de reprendre un flux interrompu l\xE0 o\xF9 il s'est arr\xEAt\xE9.",
    "report.created": "Ajout\xE9s \xE0 Timon : {names}",
    "report.updated": "Mis \xE0 jour dans Timon : {names}",
    "report.kept": "D\xE9j\xE0 dans Timon : {names}",
    "report.skipped": "Nom d\xE9j\xE0 pris par un autre agent Timon : {names}",
    "report.none": "Rien \xE0 ajouter : aucune gateway connect\xE9e.",
    "error.load": "Impossible de lire vos gateways.",
    "error.create": "Vos agents Hermes n'ont pas pu \xEAtre ajout\xE9s \xE0 Timon : {message}",
    "note.agents": "Chaque profil Hermes connect\xE9 appara\xEEt dans Timon comme un agent (hermes.<profil>) ; quiconque lui parle atteint sa propre gateway. Quand plusieurs de vos gateways servent le m\xEAme profil, chacune a son agent (hermes.<connexion>.<profil>), que seul votre compte peut utiliser. Rien n'est cr\xE9\xE9 ni modifi\xE9 sur vos gateways.",
    "note.limits": "Les agents Hermes travaillent sur la machine de la gateway : pas de tasks de code, pas de fichiers joints, et pas d'outils Timon (Kanban, messages, m\xE9moire)."
  },
  de: {
    title: "Hermes Gateway",
    intro: "Deine Hermes-Agenten, die auf deinem eigenen Hermes-Gateway laufen, antworten in Timon wie jeder andere Agent. Jedes Konto nutzt sein eigenes Gateway und seinen eigenen Schl\xFCssel.",
    connections: "Deine Gateways",
    empty: "Noch kein Hermes-Gateway. F\xFCge eines unter Einstellungen \u203A Geheimnisse \u203A Verbindungen hinzu: seine Adresse, den Schl\xFCssel seines API-Servers (API_SERVER_KEY) und bei einem benannten Hermes-Profil den Profilnamen.",
    add: "Gateway hinzuf\xFCgen",
    refresh: "Erneut pr\xFCfen",
    checking: "Wird gepr\xFCft\u2026",
    create: "Meine Hermes-Agenten zu Timon hinzuf\xFCgen",
    creating: "Wird hinzugef\xFCgt\u2026",
    profile: "Profil {profile}",
    agents: "In Timon erreichbar \xFCber: {names}",
    "state.ok": "Verbunden",
    "state.okVersion": "Verbunden \u2014 Hermes {version}",
    "state.pending": "Wartet darauf, dass ein Administrator diese Adresse genehmigt",
    "state.off": "Ausgeschaltet",
    "state.error": "Nicht erreichbar",
    upgrade: "Ab Hermes {recommended} wird ein unterbrochener Datenstrom dort fortgesetzt, wo er aufgeh\xF6rt hat.",
    "report.created": "Zu Timon hinzugef\xFCgt: {names}",
    "report.updated": "In Timon aktualisiert: {names}",
    "report.kept": "Bereits in Timon: {names}",
    "report.skipped": "Name bereits von einem anderen Timon-Agenten belegt: {names}",
    "report.none": "Nichts hinzuzuf\xFCgen: kein verbundenes Gateway.",
    "error.load": "Deine Gateways konnten nicht gelesen werden.",
    "error.create": "Deine Hermes-Agenten konnten nicht zu Timon hinzugef\xFCgt werden: {message}",
    "note.agents": "Jedes verbundene Hermes-Profil erscheint in Timon als Agent (hermes.<profile>); wer mit ihm spricht, erreicht sein eigenes Gateway. Wenn mehrere deiner Gateways dasselbe Profil anbieten, erh\xE4lt jedes einen eigenen Agenten (hermes.<connection>.<profile>), den nur dein Konto nutzen kann. Auf deinen Gateways wird nichts erstellt oder ge\xE4ndert.",
    "note.limits": "Hermes-Agenten arbeiten auf dem Rechner des Gateways: keine Code-Aufgaben, keine angeh\xE4ngten Dateien und keine Timon-Werkzeuge (Kanban, Nachrichten, Ged\xE4chtnis)."
  },
  es: {
    title: "Hermes Gateway",
    intro: "Tus agentes de Hermes, que se ejecutan en tu propia pasarela Hermes, responden en Timon como cualquier otro agente. Cada cuenta usa su propia pasarela y su propia clave.",
    connections: "Tus pasarelas",
    empty: "A\xFAn no hay ninguna pasarela Hermes. A\xF1ade una en Ajustes \u203A Secretos \u203A Conexiones: su direcci\xF3n, la clave de su servidor de API (API_SERVER_KEY) y, para un perfil de Hermes con nombre, el nombre del perfil.",
    add: "A\xF1adir una pasarela",
    refresh: "Comprobar de nuevo",
    checking: "Comprobando\u2026",
    create: "A\xF1adir mis agentes de Hermes a Timon",
    creating: "A\xF1adiendo\u2026",
    profile: "perfil {profile}",
    agents: "Accesible en Timon mediante: {names}",
    "state.ok": "Conectada",
    "state.okVersion": "Conectada \u2014 Hermes {version}",
    "state.pending": "A la espera de que un administrador apruebe esta direcci\xF3n",
    "state.off": "Desactivada",
    "state.error": "No accesible",
    upgrade: "Hermes {recommended} o posterior permite que un flujo interrumpido se reanude donde se detuvo.",
    "report.created": "A\xF1adidos a Timon: {names}",
    "report.updated": "Actualizados en Timon: {names}",
    "report.kept": "Ya en Timon: {names}",
    "report.skipped": "Nombre ya usado por otro agente de Timon: {names}",
    "report.none": "Nada que a\xF1adir: ninguna pasarela conectada.",
    "error.load": "No se pudieron leer tus pasarelas.",
    "error.create": "No se pudieron a\xF1adir tus agentes de Hermes a Timon: {message}",
    "note.agents": "Cada perfil de Hermes conectado aparece en Timon como un agente (hermes.<profile>); quien habla con \xE9l llega a su propia pasarela. Cuando varias de tus pasarelas sirven el mismo perfil, cada una tiene su propio agente (hermes.<connection>.<profile>), que solo tu cuenta puede usar. No se crea ni se cambia nada en tus pasarelas.",
    "note.limits": "Los agentes de Hermes trabajan en la m\xE1quina de la pasarela: sin tareas de c\xF3digo, sin archivos adjuntos y sin herramientas de Timon (Kanban, mensajes, memoria)."
  },
  it: {
    title: "Hermes Gateway",
    intro: "I tuoi agenti Hermes, in esecuzione sul tuo gateway Hermes, rispondono in Timon come qualsiasi altro agente. Ogni account usa il proprio gateway e la propria chiave.",
    connections: "I tuoi gateway",
    empty: "Ancora nessun gateway Hermes. Aggiungine uno in Impostazioni \u203A Segreti \u203A Connessioni: il suo indirizzo, la chiave del suo server API (API_SERVER_KEY) e, per un profilo Hermes con nome, il nome del profilo.",
    add: "Aggiungi un gateway",
    refresh: "Controlla di nuovo",
    checking: "Controllo in corso\u2026",
    create: "Aggiungi i miei agenti Hermes a Timon",
    creating: "Aggiunta in corso\u2026",
    profile: "profilo {profile}",
    agents: "Raggiungibile in Timon tramite: {names}",
    "state.ok": "Connesso",
    "state.okVersion": "Connesso \u2014 Hermes {version}",
    "state.pending": "In attesa che un amministratore approvi questo indirizzo",
    "state.off": "Disattivato",
    "state.error": "Non raggiungibile",
    upgrade: "Con Hermes {recommended} o successivo un flusso interrotto riprende da dove si era fermato.",
    "report.created": "Aggiunti a Timon: {names}",
    "report.updated": "Aggiornati in Timon: {names}",
    "report.kept": "Gi\xE0 in Timon: {names}",
    "report.skipped": "Nome gi\xE0 usato da un altro agente di Timon: {names}",
    "report.none": "Niente da aggiungere: nessun gateway connesso.",
    "error.load": "Impossibile leggere i tuoi gateway.",
    "error.create": "Impossibile aggiungere i tuoi agenti Hermes a Timon: {message}",
    "note.agents": "Ogni profilo Hermes connesso appare in Timon come un agente (hermes.<profile>); chi gli parla raggiunge il proprio gateway. Quando pi\xF9 gateway tuoi servono lo stesso profilo, ognuno ha il proprio agente (hermes.<connection>.<profile>), che solo il tuo account pu\xF2 usare. Sui tuoi gateway non viene creato n\xE9 modificato nulla.",
    "note.limits": "Gli agenti Hermes lavorano sulla macchina del gateway: niente attivit\xE0 di codice, niente file allegati e niente strumenti di Timon (Kanban, messaggi, memoria)."
  },
  ja: {
    title: "Hermes Gateway",
    intro: "\u81EA\u5206\u306EHermes\u30B2\u30FC\u30C8\u30A6\u30A7\u30A4\u3067\u52D5\u304FHermes\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u304C\u3001\u307B\u304B\u306E\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3068\u540C\u3058\u3088\u3046\u306BTimon\u3067\u5FDC\u7B54\u3057\u307E\u3059\u3002\u30A2\u30AB\u30A6\u30F3\u30C8\u3054\u3068\u306B\u81EA\u5206\u306E\u30B2\u30FC\u30C8\u30A6\u30A7\u30A4\u3068\u30AD\u30FC\u3092\u4F7F\u3044\u307E\u3059\u3002",
    connections: "\u81EA\u5206\u306E\u30B2\u30FC\u30C8\u30A6\u30A7\u30A4",
    empty: "Hermes\u30B2\u30FC\u30C8\u30A6\u30A7\u30A4\u306F\u307E\u3060\u3042\u308A\u307E\u305B\u3093\u3002\u8A2D\u5B9A \u203A \u30B7\u30FC\u30AF\u30EC\u30C3\u30C8 \u203A \u63A5\u7D9A\u3067\u8FFD\u52A0\u3057\u3066\u304F\u3060\u3055\u3044\u3002\u30A2\u30C9\u30EC\u30B9\u3001API\u30B5\u30FC\u30D0\u30FC\u30AD\u30FC(API_SERVER_KEY)\u3001\u540D\u524D\u4ED8\u304DHermes\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u306E\u5834\u5408\u306F\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u540D\u304C\u5FC5\u8981\u3067\u3059\u3002",
    add: "\u30B2\u30FC\u30C8\u30A6\u30A7\u30A4\u3092\u8FFD\u52A0",
    refresh: "\u518D\u78BA\u8A8D",
    checking: "\u78BA\u8A8D\u4E2D\u2026",
    create: "\u81EA\u5206\u306EHermes\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3092Timon\u306B\u8FFD\u52A0",
    creating: "\u8FFD\u52A0\u4E2D\u2026",
    profile: "\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB {profile}",
    agents: "Timon\u3067\u306E\u63A5\u7D9A\u5148: {names}",
    "state.ok": "\u63A5\u7D9A\u6E08\u307F",
    "state.okVersion": "\u63A5\u7D9A\u6E08\u307F \u2014 Hermes {version}",
    "state.pending": "\u7BA1\u7406\u8005\u306B\u3088\u308B\u3053\u306E\u30A2\u30C9\u30EC\u30B9\u306E\u627F\u8A8D\u5F85\u3061",
    "state.off": "\u30AA\u30D5",
    "state.error": "\u63A5\u7D9A\u3067\u304D\u307E\u305B\u3093",
    upgrade: "Hermes {recommended}\u4EE5\u964D\u3067\u306F\u3001\u4E2D\u65AD\u3057\u305F\u30B9\u30C8\u30EA\u30FC\u30E0\u3092\u6B62\u307E\u3063\u305F\u4F4D\u7F6E\u304B\u3089\u518D\u958B\u3067\u304D\u307E\u3059\u3002",
    "report.created": "Timon\u306B\u8FFD\u52A0\u3057\u307E\u3057\u305F: {names}",
    "report.updated": "Timon\u3067\u66F4\u65B0\u3057\u307E\u3057\u305F: {names}",
    "report.kept": "\u3059\u3067\u306BTimon\u306B\u3042\u308A\u307E\u3059: {names}",
    "report.skipped": "\u5225\u306ETimon\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u304C\u4F7F\u7528\u4E2D\u306E\u540D\u524D: {names}",
    "report.none": "\u8FFD\u52A0\u3059\u308B\u3082\u306E\u306F\u3042\u308A\u307E\u305B\u3093: \u63A5\u7D9A\u6E08\u307F\u306E\u30B2\u30FC\u30C8\u30A6\u30A7\u30A4\u304C\u3042\u308A\u307E\u305B\u3093\u3002",
    "error.load": "\u30B2\u30FC\u30C8\u30A6\u30A7\u30A4\u3092\u8AAD\u307F\u8FBC\u3081\u307E\u305B\u3093\u3067\u3057\u305F\u3002",
    "error.create": "Hermes\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3092Timon\u306B\u8FFD\u52A0\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F: {message}",
    "note.agents": "\u63A5\u7D9A\u6E08\u307F\u306E\u5404Hermes\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u306F\u3001Timon\u3067\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8(hermes.<profile>)\u3068\u3057\u3066\u8868\u793A\u3055\u308C\u307E\u3059\u3002\u8A71\u3057\u304B\u3051\u305F\u4EBA\u306F\u3001\u305D\u308C\u305E\u308C\u81EA\u5206\u306E\u30B2\u30FC\u30C8\u30A6\u30A7\u30A4\u306B\u3064\u306A\u304C\u308A\u307E\u3059\u3002\u8907\u6570\u306E\u30B2\u30FC\u30C8\u30A6\u30A7\u30A4\u304C\u540C\u3058\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u3092\u63D0\u4F9B\u3059\u308B\u5834\u5408\u306F\u3001\u305D\u308C\u305E\u308C\u306B\u5C02\u7528\u306E\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8(hermes.<connection>.<profile>)\u304C\u4F5C\u3089\u308C\u3001\u3042\u306A\u305F\u306E\u30A2\u30AB\u30A6\u30F3\u30C8\u3060\u3051\u304C\u4F7F\u3048\u307E\u3059\u3002\u30B2\u30FC\u30C8\u30A6\u30A7\u30A4\u5074\u3067\u306F\u4F55\u3082\u4F5C\u6210\u3082\u5909\u66F4\u3082\u3055\u308C\u307E\u305B\u3093\u3002",
    "note.limits": "Hermes\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u306F\u30B2\u30FC\u30C8\u30A6\u30A7\u30A4\u306E\u30DE\u30B7\u30F3\u3067\u52D5\u4F5C\u3057\u307E\u3059\u3002\u30B3\u30FC\u30C9\u30BF\u30B9\u30AF\u3001\u6DFB\u4ED8\u30D5\u30A1\u30A4\u30EB\u3001Timon\u306E\u30C4\u30FC\u30EB(Kanban\u3001\u30E1\u30C3\u30BB\u30FC\u30B8\u3001\u30E1\u30E2\u30EA)\u306F\u4F7F\u3048\u307E\u305B\u3093\u3002"
  },
  ko: {
    title: "Hermes Gateway",
    intro: "\uB0B4 Hermes \uAC8C\uC774\uD2B8\uC6E8\uC774\uC5D0\uC11C \uC2E4\uD589\uB418\uB294 Hermes \uC5D0\uC774\uC804\uD2B8\uAC00 Timon\uC5D0\uC11C \uB2E4\uB978 \uC5D0\uC774\uC804\uD2B8\uCC98\uB7FC \uB2F5\uD569\uB2C8\uB2E4. \uACC4\uC815\uB9C8\uB2E4 \uC790\uC2E0\uC758 \uAC8C\uC774\uD2B8\uC6E8\uC774\uC640 \uD0A4\uB97C \uC0AC\uC6A9\uD569\uB2C8\uB2E4.",
    connections: "\uB0B4 \uAC8C\uC774\uD2B8\uC6E8\uC774",
    empty: "\uC544\uC9C1 Hermes \uAC8C\uC774\uD2B8\uC6E8\uC774\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4. \uC124\uC815 \u203A \uC2DC\uD06C\uB9BF \u203A \uC5F0\uACB0\uC5D0\uC11C \uCD94\uAC00\uD558\uC138\uC694. \uC8FC\uC18C, API \uC11C\uBC84 \uD0A4(API_SERVER_KEY), \uC774\uB984\uC774 \uC788\uB294 Hermes \uD504\uB85C\uD544\uC774\uB77C\uBA74 \uD504\uB85C\uD544 \uC774\uB984\uC774 \uD544\uC694\uD569\uB2C8\uB2E4.",
    add: "\uAC8C\uC774\uD2B8\uC6E8\uC774 \uCD94\uAC00",
    refresh: "\uB2E4\uC2DC \uD655\uC778",
    checking: "\uD655\uC778 \uC911\u2026",
    create: "\uB0B4 Hermes \uC5D0\uC774\uC804\uD2B8\uB97C Timon\uC5D0 \uCD94\uAC00",
    creating: "\uCD94\uAC00 \uC911\u2026",
    profile: "\uD504\uB85C\uD544 {profile}",
    agents: "Timon\uC5D0\uC11C \uB2E4\uC74C\uC744 \uD1B5\uD574 \uC5F0\uACB0\uB428: {names}",
    "state.ok": "\uC5F0\uACB0\uB428",
    "state.okVersion": "\uC5F0\uACB0\uB428 \u2014 Hermes {version}",
    "state.pending": "\uAD00\uB9AC\uC790\uAC00 \uC774 \uC8FC\uC18C\uB97C \uC2B9\uC778\uD558\uAE30\uB97C \uAE30\uB2E4\uB9AC\uB294 \uC911",
    "state.off": "\uAEBC\uC9D0",
    "state.error": "\uC5F0\uACB0\uD560 \uC218 \uC5C6\uC74C",
    upgrade: "Hermes {recommended} \uC774\uC0C1\uC5D0\uC11C\uB294 \uC911\uB2E8\uB41C \uC2A4\uD2B8\uB9BC\uC774 \uBA48\uCD98 \uACF3\uBD80\uD130 \uB2E4\uC2DC \uC774\uC5B4\uC9D1\uB2C8\uB2E4.",
    "report.created": "Timon\uC5D0 \uCD94\uAC00\uB428: {names}",
    "report.updated": "Timon\uC5D0\uC11C \uC5C5\uB370\uC774\uD2B8\uB428: {names}",
    "report.kept": "\uC774\uBBF8 Timon\uC5D0 \uC788\uC74C: {names}",
    "report.skipped": "\uB2E4\uB978 Timon \uC5D0\uC774\uC804\uD2B8\uAC00 \uC0AC\uC6A9 \uC911\uC778 \uC774\uB984: {names}",
    "report.none": "\uCD94\uAC00\uD560 \uAC83\uC774 \uC5C6\uC2B5\uB2C8\uB2E4. \uC5F0\uACB0\uB41C \uAC8C\uC774\uD2B8\uC6E8\uC774\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4.",
    "error.load": "\uAC8C\uC774\uD2B8\uC6E8\uC774\uB97C \uC77D\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.",
    "error.create": "Hermes \uC5D0\uC774\uC804\uD2B8\uB97C Timon\uC5D0 \uCD94\uAC00\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4: {message}",
    "note.agents": "\uC5F0\uACB0\uB41C \uAC01 Hermes \uD504\uB85C\uD544\uC740 Timon\uC5D0\uC11C \uC5D0\uC774\uC804\uD2B8(hermes.<profile>)\uB85C \uD45C\uC2DC\uB429\uB2C8\uB2E4. \uB300\uD654\uD558\uB294 \uC0AC\uB78C\uC740 \uAC01\uC790 \uC790\uC2E0\uC758 \uAC8C\uC774\uD2B8\uC6E8\uC774\uC5D0 \uC5F0\uACB0\uB429\uB2C8\uB2E4. \uC5EC\uB7EC \uAC8C\uC774\uD2B8\uC6E8\uC774\uAC00 \uAC19\uC740 \uD504\uB85C\uD544\uC744 \uC81C\uACF5\uD558\uBA74 \uAC01\uAC01 \uBCC4\uB3C4\uC758 \uC5D0\uC774\uC804\uD2B8(hermes.<connection>.<profile>)\uAC00 \uC0DD\uAE30\uBA70, \uB0B4 \uACC4\uC815\uB9CC \uC0AC\uC6A9\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4. \uAC8C\uC774\uD2B8\uC6E8\uC774\uC5D0\uB294 \uC544\uBB34\uAC83\uB3C4 \uB9CC\uB4E4\uAC70\uB098 \uBCC0\uACBD\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.",
    "note.limits": "Hermes \uC5D0\uC774\uC804\uD2B8\uB294 \uAC8C\uC774\uD2B8\uC6E8\uC774\uAC00 \uC788\uB294 \uCEF4\uD4E8\uD130\uC5D0\uC11C \uC791\uC5C5\uD569\uB2C8\uB2E4. \uCF54\uB4DC \uC791\uC5C5, \uCCA8\uBD80 \uD30C\uC77C, Timon \uB3C4\uAD6C(Kanban, \uBA54\uC2DC\uC9C0, \uBA54\uBAA8\uB9AC)\uB294 \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4."
  },
  nl: {
    title: "Hermes Gateway",
    intro: "Je Hermes-agents, die op je eigen Hermes-gateway draaien, antwoorden in Timon zoals elke andere agent. Elk account gebruikt zijn eigen gateway en sleutel.",
    connections: "Je gateways",
    empty: "Nog geen Hermes-gateway. Voeg er een toe in Instellingen \u203A Geheimen \u203A Verbindingen: het adres, de sleutel van de API-server (API_SERVER_KEY) en, voor een Hermes-profiel met een naam, de profielnaam.",
    add: "Gateway toevoegen",
    refresh: "Opnieuw controleren",
    checking: "Controleren\u2026",
    create: "Mijn Hermes-agents aan Timon toevoegen",
    creating: "Toevoegen\u2026",
    profile: "profiel {profile}",
    agents: "In Timon bereikbaar via: {names}",
    "state.ok": "Verbonden",
    "state.okVersion": "Verbonden \u2014 Hermes {version}",
    "state.pending": "Wacht tot een beheerder dit adres goedkeurt",
    "state.off": "Uitgeschakeld",
    "state.error": "Onbereikbaar",
    upgrade: "Met Hermes {recommended} of nieuwer gaat een onderbroken stream verder waar die stopte.",
    "report.created": "Aan Timon toegevoegd: {names}",
    "report.updated": "Bijgewerkt in Timon: {names}",
    "report.kept": "Al in Timon: {names}",
    "report.skipped": "Naam al in gebruik door een andere Timon-agent: {names}",
    "report.none": "Niets toe te voegen: geen verbonden gateway.",
    "error.load": "Je gateways konden niet worden gelezen.",
    "error.create": "Je Hermes-agents konden niet aan Timon worden toegevoegd: {message}",
    "note.agents": "Elk verbonden Hermes-profiel verschijnt in Timon als een agent (hermes.<profile>); wie ermee praat, bereikt zijn eigen gateway. Als meerdere van je gateways hetzelfde profiel aanbieden, krijgt elk een eigen agent (hermes.<connection>.<profile>), die alleen jouw account kan gebruiken. Op je gateways wordt niets aangemaakt of gewijzigd.",
    "note.limits": "Hermes-agents werken op de machine van de gateway: geen codetaken, geen bijgevoegde bestanden en geen Timon-tools (Kanban, berichten, geheugen)."
  },
  pl: {
    title: "Hermes Gateway",
    intro: "Twoi agenci Hermes, dzia\u0142aj\u0105cy na twojej w\u0142asnej bramie Hermes, odpowiadaj\u0105 w Timonie jak ka\u017Cdy inny agent. Ka\u017Cde konto u\u017Cywa w\u0142asnej bramy i w\u0142asnego klucza.",
    connections: "Twoje bramy",
    empty: "Brak bramy Hermes. Dodaj j\u0105 w Ustawienia \u203A Sekrety \u203A Po\u0142\u0105czenia: jej adres, klucz jej serwera API (API_SERVER_KEY) oraz, dla nazwanego profilu Hermes, nazw\u0119 profilu.",
    add: "Dodaj bram\u0119",
    refresh: "Sprawd\u017A ponownie",
    checking: "Sprawdzanie\u2026",
    create: "Dodaj moich agent\xF3w Hermes do Timona",
    creating: "Dodawanie\u2026",
    profile: "profil {profile}",
    agents: "Dost\u0119pna w Timonie przez: {names}",
    "state.ok": "Po\u0142\u0105czono",
    "state.okVersion": "Po\u0142\u0105czono \u2014 Hermes {version}",
    "state.pending": "Oczekuje na zatwierdzenie tego adresu przez administratora",
    "state.off": "Wy\u0142\u0105czona",
    "state.error": "Nieosi\u0105galna",
    upgrade: "Od wersji Hermes {recommended} przerwany strumie\u0144 jest wznawiany w miejscu, w kt\xF3rym si\u0119 zatrzyma\u0142.",
    "report.created": "Dodano do Timona: {names}",
    "report.updated": "Zaktualizowano w Timonie: {names}",
    "report.kept": "Ju\u017C w Timonie: {names}",
    "report.skipped": "Nazwa zaj\u0119ta przez innego agenta Timona: {names}",
    "report.none": "Nie ma czego doda\u0107: brak po\u0142\u0105czonej bramy.",
    "error.load": "Nie uda\u0142o si\u0119 odczyta\u0107 twoich bram.",
    "error.create": "Nie uda\u0142o si\u0119 doda\u0107 twoich agent\xF3w Hermes do Timona: {message}",
    "note.agents": "Ka\u017Cdy po\u0142\u0105czony profil Hermes pojawia si\u0119 w Timonie jako agent (hermes.<profile>); kto z nim rozmawia, trafia do w\u0142asnej bramy. Gdy kilka twoich bram obs\u0142uguje ten sam profil, ka\u017Cda ma w\u0142asnego agenta (hermes.<connection>.<profile>), kt\xF3rego mo\u017Ce u\u017Cywa\u0107 tylko twoje konto. Na twoich bramach nic nie jest tworzone ani zmieniane.",
    "note.limits": "Agenci Hermes pracuj\u0105 na maszynie bramy: bez zada\u0144 kodowania, bez za\u0142\u0105czonych plik\xF3w i bez narz\u0119dzi Timona (Kanban, wiadomo\u015Bci, pami\u0119\u0107)."
  },
  "pt-BR": {
    title: "Hermes Gateway",
    intro: "Seus agentes Hermes, que rodam no seu pr\xF3prio gateway Hermes, respondem no Timon como qualquer outro agente. Cada conta usa seu pr\xF3prio gateway e sua pr\xF3pria chave.",
    connections: "Seus gateways",
    empty: "Nenhum gateway Hermes ainda. Adicione um em Configura\xE7\xF5es \u203A Segredos \u203A Conex\xF5es: o endere\xE7o, a chave do servidor de API (API_SERVER_KEY) e, para um perfil Hermes com nome, o nome do perfil.",
    add: "Adicionar um gateway",
    refresh: "Verificar novamente",
    checking: "Verificando\u2026",
    create: "Adicionar meus agentes Hermes ao Timon",
    creating: "Adicionando\u2026",
    profile: "perfil {profile}",
    agents: "Acess\xEDvel no Timon por: {names}",
    "state.ok": "Conectado",
    "state.okVersion": "Conectado \u2014 Hermes {version}",
    "state.pending": "Aguardando um administrador aprovar este endere\xE7o",
    "state.off": "Desativado",
    "state.error": "Inacess\xEDvel",
    upgrade: "Com o Hermes {recommended} ou mais recente, um fluxo interrompido continua de onde parou.",
    "report.created": "Adicionados ao Timon: {names}",
    "report.updated": "Atualizados no Timon: {names}",
    "report.kept": "J\xE1 no Timon: {names}",
    "report.skipped": "Nome j\xE1 usado por outro agente do Timon: {names}",
    "report.none": "Nada a adicionar: nenhum gateway conectado.",
    "error.load": "N\xE3o foi poss\xEDvel ler seus gateways.",
    "error.create": "N\xE3o foi poss\xEDvel adicionar seus agentes Hermes ao Timon: {message}",
    "note.agents": "Cada perfil Hermes conectado aparece no Timon como um agente (hermes.<profile>); quem fala com ele chega ao seu pr\xF3prio gateway. Quando v\xE1rios dos seus gateways servem o mesmo perfil, cada um tem seu pr\xF3prio agente (hermes.<connection>.<profile>), que s\xF3 a sua conta pode usar. Nada \xE9 criado nem alterado nos seus gateways.",
    "note.limits": "Os agentes Hermes trabalham na m\xE1quina do gateway: sem tarefas de c\xF3digo, sem arquivos anexados e sem ferramentas do Timon (Kanban, mensagens, mem\xF3ria)."
  },
  "zh-CN": {
    title: "Hermes Gateway",
    intro: "\u4F60\u7684 Hermes \u667A\u80FD\u4F53\u8FD0\u884C\u5728\u4F60\u81EA\u5DF1\u7684 Hermes \u7F51\u5173\u4E0A\uFF0C\u5728 Timon \u4E2D\u50CF\u5176\u4ED6\u667A\u80FD\u4F53\u4E00\u6837\u56DE\u590D\u3002\u6BCF\u4E2A\u8D26\u6237\u4F7F\u7528\u81EA\u5DF1\u7684\u7F51\u5173\u548C\u5BC6\u94A5\u3002",
    connections: "\u4F60\u7684\u7F51\u5173",
    empty: "\u6682\u65E0 Hermes \u7F51\u5173\u3002\u8BF7\u5728\u201C\u8BBE\u7F6E \u203A \u5BC6\u94A5 \u203A \u8FDE\u63A5\u201D\u4E2D\u6DFB\u52A0\uFF1A\u7F51\u5173\u5730\u5740\u3001API \u670D\u52A1\u5668\u5BC6\u94A5\uFF08API_SERVER_KEY\uFF09\uFF0C\u5982\u4F7F\u7528\u5DF2\u547D\u540D\u7684 Hermes \u914D\u7F6E\uFF0C\u8FD8\u9700\u586B\u5199\u914D\u7F6E\u540D\u79F0\u3002",
    add: "\u6DFB\u52A0\u7F51\u5173",
    refresh: "\u91CD\u65B0\u68C0\u67E5",
    checking: "\u6B63\u5728\u68C0\u67E5\u2026",
    create: "\u5C06\u6211\u7684 Hermes \u667A\u80FD\u4F53\u6DFB\u52A0\u5230 Timon",
    creating: "\u6B63\u5728\u6DFB\u52A0\u2026",
    profile: "\u914D\u7F6E {profile}",
    agents: "\u5728 Timon \u4E2D\u901A\u8FC7\u4EE5\u4E0B\u667A\u80FD\u4F53\u8BBF\u95EE\uFF1A{names}",
    "state.ok": "\u5DF2\u8FDE\u63A5",
    "state.okVersion": "\u5DF2\u8FDE\u63A5 \u2014 Hermes {version}",
    "state.pending": "\u7B49\u5F85\u7BA1\u7406\u5458\u6279\u51C6\u6B64\u5730\u5740",
    "state.off": "\u5DF2\u5173\u95ED",
    "state.error": "\u65E0\u6CD5\u8BBF\u95EE",
    upgrade: "Hermes {recommended} \u6216\u66F4\u9AD8\u7248\u672C\u53EF\u8BA9\u4E2D\u65AD\u7684\u6570\u636E\u6D41\u4ECE\u505C\u6B62\u5904\u7EE7\u7EED\u3002",
    "report.created": "\u5DF2\u6DFB\u52A0\u5230 Timon\uFF1A{names}",
    "report.updated": "\u5DF2\u5728 Timon \u4E2D\u66F4\u65B0\uFF1A{names}",
    "report.kept": "\u5DF2\u5728 Timon \u4E2D\uFF1A{names}",
    "report.skipped": "\u540D\u79F0\u5DF2\u88AB\u5176\u4ED6 Timon \u667A\u80FD\u4F53\u5360\u7528\uFF1A{names}",
    "report.none": "\u6CA1\u6709\u53EF\u6DFB\u52A0\u7684\u5185\u5BB9\uFF1A\u6CA1\u6709\u5DF2\u8FDE\u63A5\u7684\u7F51\u5173\u3002",
    "error.load": "\u65E0\u6CD5\u8BFB\u53D6\u4F60\u7684\u7F51\u5173\u3002",
    "error.create": "\u65E0\u6CD5\u5C06\u4F60\u7684 Hermes \u667A\u80FD\u4F53\u6DFB\u52A0\u5230 Timon\uFF1A{message}",
    "note.agents": "\u6BCF\u4E2A\u5DF2\u8FDE\u63A5\u7684 Hermes \u914D\u7F6E\u5728 Timon \u4E2D\u663E\u793A\u4E3A\u4E00\u4E2A\u667A\u80FD\u4F53\uFF08hermes.<profile>\uFF09\uFF1B\u4E0E\u5B83\u5BF9\u8BDD\u7684\u4EBA\u4F1A\u8FDE\u63A5\u5230\u81EA\u5DF1\u7684\u7F51\u5173\u3002\u5982\u679C\u4F60\u7684\u591A\u4E2A\u7F51\u5173\u63D0\u4F9B\u540C\u4E00\u914D\u7F6E\uFF0C\u6BCF\u4E2A\u7F51\u5173\u90FD\u6709\u5404\u81EA\u7684\u667A\u80FD\u4F53\uFF08hermes.<connection>.<profile>\uFF09\uFF0C\u4EC5\u4F60\u7684\u8D26\u6237\u53EF\u4EE5\u4F7F\u7528\u3002\u4E0D\u4F1A\u5728\u4F60\u7684\u7F51\u5173\u4E0A\u521B\u5EFA\u6216\u66F4\u6539\u4EFB\u4F55\u5185\u5BB9\u3002",
    "note.limits": "Hermes \u667A\u80FD\u4F53\u5728\u7F51\u5173\u6240\u5728\u7684\u673A\u5668\u4E0A\u5DE5\u4F5C\uFF1A\u4E0D\u652F\u6301\u4EE3\u7801\u4EFB\u52A1\u3001\u9644\u4EF6\u548C Timon \u5DE5\u5177\uFF08\u770B\u677F\u3001\u6D88\u606F\u3001\u8BB0\u5FC6\uFF09\u3002"
  }
};

// src/client.tsx
var t = ui.createTranslator(messages_default);
var Button2 = ui.Button;
var RECOMMENDED = "0.21.6";
var DOT = {
  ok: "hsl(142 71% 40%)",
  pending: "hsl(var(--warning))",
  off: "hsl(var(--muted-foreground))",
  error: "hsl(var(--destructive))"
};
function older(version) {
  const parse = (v) => /^v?(\d+)\.(\d+)\.(\d+)/.exec(v)?.slice(1).map(Number) ?? null;
  const a = version ? parse(version) : null;
  const b = parse(RECOMMENDED);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i += 1) if (a[i] !== b[i]) return (a[i] ?? 0) < (b[i] ?? 0);
  return false;
}
function stateText(c) {
  if (c.state === "ok") return c.version ? t("state.okVersion", { version: c.version }) : t("state.ok");
  if (c.state === "error") return c.message ?? t("state.error");
  return t(`state.${c.state}`);
}
function ConnectionRow({ connection }) {
  return /* @__PURE__ */ React.createElement("li", { className: "flex items-start gap-3 rounded-md bg-muted/40 px-3 py-2" }, /* @__PURE__ */ React.createElement("span", { "aria-hidden": true, style: { width: 8, height: 8, borderRadius: 9999, marginTop: 6, flexShrink: 0, background: DOT[connection.state] } }), /* @__PURE__ */ React.createElement("div", { className: "flex min-w-0 flex-col gap-0.5" }, /* @__PURE__ */ React.createElement("span", { className: "text-sm font-medium" }, connection.label, " ", /* @__PURE__ */ React.createElement("span", { className: "text-xs font-normal text-muted-foreground" }, "\xB7 ", t("profile", { profile: connection.profile }), " \xB7 ", connection.origin)), /* @__PURE__ */ React.createElement("span", { className: "text-xs text-muted-foreground", role: connection.state === "error" ? "alert" : void 0 }, stateText(connection)), connection.agents && connection.agents.length > 0 ? /* @__PURE__ */ React.createElement("span", { className: "text-xs text-muted-foreground" }, t("agents", { names: connection.agents.join(", ") })) : null, connection.state === "ok" && older(connection.version) ? /* @__PURE__ */ React.createElement("span", { className: "text-xs text-muted-foreground" }, t("upgrade", { recommended: RECOMMENDED })) : null));
}
function ReportLines({ report }) {
  const lines = ["created", "updated", "kept", "skipped"].filter((key) => report[key].length > 0).map((key) => t(`report.${key}`, { names: report[key].join(", ") }));
  return /* @__PURE__ */ React.createElement("p", { className: "text-xs text-muted-foreground", role: "status" }, lines.length > 0 ? lines.join(" \xB7 ") : t("report.none"));
}
function HermesSettings({ ctx }) {
  const [connections, setConnections] = React.useState(null);
  const [loading, setLoading] = React.useState(false);
  const [creating, setCreating] = React.useState(false);
  const [report, setReport] = React.useState(null);
  const [error, setError] = React.useState(null);
  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await ctx.api("status");
      if (!response.ok) throw new Error(String(response.status));
      const body = await response.json();
      setConnections(body.connections ?? []);
    } catch {
      setError(t("error.load"));
    } finally {
      setLoading(false);
    }
  }, [ctx]);
  React.useEffect(() => {
    void load();
  }, [load]);
  const create = async () => {
    setCreating(true);
    setError(null);
    setReport(null);
    try {
      const response = await ctx.api("agents", { method: "POST" });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) setError(t("error.create", { message: body.error ?? String(response.status) }));
      else setReport(body);
    } catch {
      setError(t("error.create", { message: "network" }));
    } finally {
      setCreating(false);
    }
  };
  const openConnections = () => {
    const url = new URL(window.location.href);
    url.searchParams.set("settings", "secrets/connections");
    ctx.navigate(`${url.pathname}${url.search}`);
  };
  const anyConnected = connections?.some((c) => c.state === "ok") ?? false;
  return /* @__PURE__ */ React.createElement("section", { className: "flex flex-col gap-5 p-4" }, /* @__PURE__ */ React.createElement("div", { className: "flex flex-col gap-1" }, /* @__PURE__ */ React.createElement("h2", { className: "text-base font-semibold" }, t("title")), /* @__PURE__ */ React.createElement("p", { className: "text-sm text-muted-foreground" }, t("intro"))), /* @__PURE__ */ React.createElement("div", { className: "flex flex-col gap-2" }, /* @__PURE__ */ React.createElement("h3", { className: "text-sm font-medium" }, t("connections")), connections && connections.length === 0 ? /* @__PURE__ */ React.createElement("p", { className: "text-sm text-muted-foreground" }, t("empty")) : null, connections && connections.length > 0 ? /* @__PURE__ */ React.createElement("ul", { className: "flex flex-col gap-2" }, connections.map((c) => /* @__PURE__ */ React.createElement(ConnectionRow, { key: c.id, connection: c }))) : null, error ? /* @__PURE__ */ React.createElement("p", { className: "text-sm text-destructive", role: "alert" }, error) : null, /* @__PURE__ */ React.createElement("div", { className: "flex flex-wrap gap-2 pt-1" }, /* @__PURE__ */ React.createElement(Button2, { variant: "outline", size: "sm", onClick: openConnections }, t("add")), /* @__PURE__ */ React.createElement(Button2, { variant: "outline", size: "sm", onClick: () => {
    void load();
  }, disabled: loading }, loading ? t("checking") : t("refresh")), /* @__PURE__ */ React.createElement(Button2, { size: "sm", onClick: () => {
    void create();
  }, disabled: creating || !anyConnected }, creating ? t("creating") : t("create"))), report ? /* @__PURE__ */ React.createElement(ReportLines, { report }) : null), /* @__PURE__ */ React.createElement("div", { className: "flex flex-col gap-1 rounded-md bg-muted/40 p-3" }, /* @__PURE__ */ React.createElement("p", { className: "text-xs text-muted-foreground" }, t("note.agents")), /* @__PURE__ */ React.createElement("p", { className: "text-xs text-muted-foreground" }, t("note.limits"))));
}
function apply(ctx) {
  return ctx.slots.register({ slot: "settings.section" }, () => /* @__PURE__ */ React.createElement(HermesSettings, { ctx }));
}
export {
  apply
};
