// ../plugins/github-issues/src/client.tsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as ui from "@timon/ui";

// ../plugins/github-issues/src/messages.json
var messages_default = {
  en: {
    "widget.title": "Issues",
    "widget.description": "The open issues of the project's GitHub repository that carry its label, each imported as a TO DO idea on a click.",
    chooseProject: "Choose a project",
    chooseProjectOption: "Choose a project",
    selectProject: "Project of the Git stack",
    loading: "Reading the issues\u2026",
    empty: "No open issue labelled {label}",
    importByNumber: "Import an issue by its number\u2026",
    refresh: "Refresh",
    more: "More",
    import: "Import as TO DO",
    importing: "Importing\u2026",
    openTodo: "Open the TO DO",
    readText: "Read the text",
    openOnGitHub: "Open on GitHub",
    openPullRequest: "Open pull request #{number}",
    copyLink: "Copy the link",
    dismiss: "Do not suggest again",
    "chip.todo": "TO DO",
    "chip.pr": "PR #{number}",
    "notice.imported": "Imported as TO DO #{id}",
    "notice.known": "Already TO DO #{id}",
    "notice.copied": "Link copied",
    "notice.copyFailed": "The link could not be copied",
    "notice.dismissed": "#{number} will not be suggested again",
    deletedAuthor: "deleted account",
    "dialog.lookupTitle": "Import an issue",
    "dialog.lookupLabel": "Issue number or link",
    "dialog.lookupPlaceholder": "212, #212 or a GitHub link",
    "dialog.read": "Read",
    "dialog.reading": "Reading\u2026",
    "dialog.text": "Text of the issue \xB7 external data",
    "dialog.noText": "No text",
    "dialog.cut": "Cut at 65,536 characters: the TO DO keeps this part and says to read the rest on GitHub",
    "dialog.importSection": "Import",
    "dialog.project": "Project",
    "dialog.link": "Link kept",
    "dialog.state": "State",
    "dialog.stateClosed": "closed",
    "dialog.close": "Close",
    "dialog.closedHint": "A closed issue is not imported",
    "problem.empty": "Type a number or a link",
    "problem.invalid": "Not an issue number or link",
    "problem.otherRepo": "This issue belongs to another repository than {repo}",
    "settings.title": "GitHub issues",
    "settings.status": "Label {label} \xB7 {count, plural, =0 {nothing to import} one {# to import} other {# to import}}",
    "settings.statusNoCount": "Label {label}",
    "settings.configure": "Configure",
    "settings.useDefault": "Use the default label",
    "settings.dialogTitle": "GitHub issues of {project}",
    "settings.label": "Label of the issues to list",
    "settings.save": "Save",
    "settings.saving": "Saving\u2026",
    "settings.cancel": "Cancel",
    "labelProblem.empty": "Type a label",
    "labelProblem.tooLong": "50 characters at most",
    "labelProblem.comma": "One label, without a comma",
    "error.notConfigured": "This project does not open pull requests on GitHub",
    "error.forbidden": "Your account cannot manage this project",
    "error.signIn": "Sign in to read the issues",
    "error.unavailable": "GitHub did not answer",
    "error.busy": "Too many requests at once, try again",
    "error.notFound": "No such issue in this repository",
    "error.closed": "This issue is closed",
    "error.invalidLabel": "This label cannot be used",
    "error.generic": "Something went wrong",
    importAndPlan: "Import and plan\u2026",
    planHint: "Opens the TO DO: send it to the orchestrator from there to plan it",
    "notice.disabled": "Issues are off for this project",
    off: "Issues are off for this project",
    switchOn: "Switch on",
    hiddenCount: "{count, plural, one {# hidden issue} other {# hidden issues}}",
    reviewHidden: "Review",
    "hidden.title": "Hidden issues of {project}",
    "hidden.description": "Issues you asked not to suggest again. Show one again to see it in the list.",
    "hidden.empty": "No hidden issue",
    "hidden.untitled": "Issue #{number}",
    "hidden.show": "Show again",
    "hidden.shown": "#{number} is suggested again",
    "settings.statusOff": "Off \xB7 label {label}",
    "settings.switchOff": "Switch off for this project",
    "settings.switchOn": "Switch on for this project",
    "settings.reviewHidden": "Review hidden issues ({count})",
    "error.disabled": "Issues are off for this project"
  },
  fr: {
    "widget.title": "Issues",
    "widget.description": "Les issues ouvertes du d\xE9p\xF4t GitHub du projet qui portent son label, chacune import\xE9e en id\xE9e TO DO d'un clic.",
    chooseProject: "Choisis un projet",
    chooseProjectOption: "Choisir un projet",
    selectProject: "Projet de la pile Git",
    loading: "Lecture des issues\u2026",
    empty: "Aucune issue ouverte au label {label}",
    importByNumber: "Importer une issue par son num\xE9ro\u2026",
    refresh: "Rafra\xEEchir",
    more: "Plus",
    import: "Importer en TODO",
    importing: "Import\u2026",
    openTodo: "Ouvrir la TODO",
    readText: "Lire le texte",
    openOnGitHub: "Ouvrir sur GitHub",
    openPullRequest: "Ouvrir la PR #{number}",
    copyLink: "Copier le lien",
    dismiss: "Ne plus proposer",
    "chip.todo": "TODO",
    "chip.pr": "PR #{number}",
    "notice.imported": "Import\xE9e en TODO #{id}",
    "notice.known": "D\xE9j\xE0 la TODO #{id}",
    "notice.copied": "Lien copi\xE9",
    "notice.copyFailed": "Le lien n'a pas pu \xEAtre copi\xE9",
    "notice.dismissed": "#{number} ne sera plus propos\xE9e",
    deletedAuthor: "compte supprim\xE9",
    "dialog.lookupTitle": "Importer une issue",
    "dialog.lookupLabel": "Num\xE9ro ou lien de l'issue",
    "dialog.lookupPlaceholder": "212, #212 ou un lien GitHub",
    "dialog.read": "Lire",
    "dialog.reading": "Lecture\u2026",
    "dialog.text": "Texte de l'issue \xB7 donn\xE9e externe",
    "dialog.noText": "Aucun texte",
    "dialog.cut": "Coup\xE9 \xE0 65 536 caract\xE8res : la TODO garde cette partie et dit de lire la suite sur GitHub",
    "dialog.importSection": "Import",
    "dialog.project": "Projet",
    "dialog.link": "Lien gard\xE9",
    "dialog.state": "\xC9tat",
    "dialog.stateClosed": "ferm\xE9e",
    "dialog.close": "Fermer",
    "dialog.closedHint": "Une issue ferm\xE9e ne s'importe pas",
    "problem.empty": "Tape un num\xE9ro ou un lien",
    "problem.invalid": "Ce n'est ni un num\xE9ro ni un lien d'issue",
    "problem.otherRepo": "Cette issue appartient \xE0 un autre d\xE9p\xF4t que {repo}",
    "settings.title": "Issues GitHub",
    "settings.status": "Label {label} \xB7 {count, plural, =0 {rien \xE0 importer} one {# \xE0 importer} other {# \xE0 importer}}",
    "settings.statusNoCount": "Label {label}",
    "settings.configure": "Configurer",
    "settings.useDefault": "Revenir au label par d\xE9faut",
    "settings.dialogTitle": "Issues GitHub de {project}",
    "settings.label": "Label des issues \xE0 lister",
    "settings.save": "Enregistrer",
    "settings.saving": "Enregistrement\u2026",
    "settings.cancel": "Annuler",
    "labelProblem.empty": "Tape un label",
    "labelProblem.tooLong": "50 caract\xE8res au plus",
    "labelProblem.comma": "Un seul label, sans virgule",
    "error.notConfigured": "Ce projet n'ouvre pas de pull requests sur GitHub",
    "error.forbidden": "Ton compte ne peut pas g\xE9rer ce projet",
    "error.signIn": "Connecte-toi pour lire les issues",
    "error.unavailable": "GitHub n'a pas r\xE9pondu",
    "error.busy": "Trop de requ\xEAtes \xE0 la fois, r\xE9essaie",
    "error.notFound": "Aucune issue de ce num\xE9ro dans ce d\xE9p\xF4t",
    "error.closed": "Cette issue est ferm\xE9e",
    "error.invalidLabel": "Ce label n'est pas utilisable",
    "error.generic": "Quelque chose n'a pas march\xE9",
    importAndPlan: "Importer et planifier\u2026",
    planHint: "Ouvre la TO DO : envoyez-la \xE0 l'orchestrateur depuis l\xE0 pour la planifier",
    "notice.disabled": "Les issues sont d\xE9sactiv\xE9es pour ce projet",
    off: "Les issues sont d\xE9sactiv\xE9es pour ce projet",
    switchOn: "Activer",
    hiddenCount: "{count, plural, one {# issue masqu\xE9e} other {# issues masqu\xE9es}}",
    reviewHidden: "Revoir",
    "hidden.title": "Issues masqu\xE9es de {project}",
    "hidden.description": "Les issues que vous avez demand\xE9 de ne plus sugg\xE9rer. R\xE9affichez-en une pour la revoir dans la liste.",
    "hidden.empty": "Aucune issue masqu\xE9e",
    "hidden.untitled": "Issue #{number}",
    "hidden.show": "R\xE9afficher",
    "hidden.shown": "#{number} est de nouveau sugg\xE9r\xE9e",
    "settings.statusOff": "D\xE9sactiv\xE9 \xB7 label {label}",
    "settings.switchOff": "D\xE9sactiver pour ce projet",
    "settings.switchOn": "Activer pour ce projet",
    "settings.reviewHidden": "Revoir les issues masqu\xE9es ({count})",
    "error.disabled": "Les issues sont d\xE9sactiv\xE9es pour ce projet"
  },
  de: {
    "widget.title": "Issues",
    "widget.description": "Die offenen Issues des GitHub-Repositorys des Projekts mit seinem Label, jedes per Klick als TO-DO-Idee importierbar.",
    chooseProject: "Projekt w\xE4hlen",
    chooseProjectOption: "Projekt w\xE4hlen",
    selectProject: "Projekt des Git-Stapels",
    loading: "Issues werden gelesen\u2026",
    empty: "Kein offenes Issue mit dem Label {label}",
    importByNumber: "Issue \xFCber seine Nummer importieren\u2026",
    refresh: "Aktualisieren",
    more: "Mehr",
    import: "Als TO DO importieren",
    importing: "Wird importiert\u2026",
    openTodo: "TO DO \xF6ffnen",
    readText: "Text lesen",
    openOnGitHub: "Auf GitHub \xF6ffnen",
    openPullRequest: "Pull Request #{number} \xF6ffnen",
    copyLink: "Link kopieren",
    dismiss: "Nicht mehr vorschlagen",
    "chip.todo": "TO DO",
    "chip.pr": "PR #{number}",
    "notice.imported": "Als TO DO #{id} importiert",
    "notice.known": "Bereits TO DO #{id}",
    "notice.copied": "Link kopiert",
    "notice.copyFailed": "Der Link konnte nicht kopiert werden",
    "notice.dismissed": "#{number} wird nicht mehr vorgeschlagen",
    deletedAuthor: "gel\xF6schtes Konto",
    "dialog.lookupTitle": "Issue importieren",
    "dialog.lookupLabel": "Nummer oder Link des Issues",
    "dialog.lookupPlaceholder": "212, #212 oder ein GitHub-Link",
    "dialog.read": "Lesen",
    "dialog.reading": "Wird gelesen\u2026",
    "dialog.text": "Text des Issues \xB7 externe Daten",
    "dialog.noText": "Kein Text",
    "dialog.cut": "Bei 65.536 Zeichen gek\xFCrzt: Das TO DO beh\xE4lt diesen Teil und verweist f\xFCr den Rest auf GitHub",
    "dialog.importSection": "Import",
    "dialog.project": "Projekt",
    "dialog.link": "Link bleibt erhalten",
    "dialog.state": "Status",
    "dialog.stateClosed": "geschlossen",
    "dialog.close": "Schlie\xDFen",
    "dialog.closedHint": "Ein geschlossenes Issue wird nicht importiert",
    "problem.empty": "Gib eine Nummer oder einen Link ein",
    "problem.invalid": "Keine Issue-Nummer und kein Issue-Link",
    "problem.otherRepo": "Dieses Issue geh\xF6rt zu einem anderen Repository als {repo}",
    "settings.title": "GitHub-Issues",
    "settings.status": "Label {label} \xB7 {count, plural, =0 {nichts zu importieren} one {# zu importieren} other {# zu importieren}}",
    "settings.statusNoCount": "Label {label}",
    "settings.configure": "Konfigurieren",
    "settings.useDefault": "Standard-Label verwenden",
    "settings.dialogTitle": "GitHub-Issues von {project}",
    "settings.label": "Label der aufzulistenden Issues",
    "settings.save": "Speichern",
    "settings.saving": "Wird gespeichert\u2026",
    "settings.cancel": "Abbrechen",
    "labelProblem.empty": "Gib ein Label ein",
    "labelProblem.tooLong": "H\xF6chstens 50 Zeichen",
    "labelProblem.comma": "Ein einzelnes Label, ohne Komma",
    "error.notConfigured": "Dieses Projekt \xF6ffnet keine Pull Requests auf GitHub",
    "error.forbidden": "Dein Konto kann dieses Projekt nicht verwalten",
    "error.signIn": "Melde dich an, um die Issues zu lesen",
    "error.unavailable": "GitHub hat nicht geantwortet",
    "error.busy": "Zu viele Anfragen auf einmal, versuche es erneut",
    "error.notFound": "Kein solches Issue in diesem Repository",
    "error.closed": "Dieses Issue ist geschlossen",
    "error.invalidLabel": "Dieses Label kann nicht verwendet werden",
    "error.generic": "Etwas ist schiefgelaufen",
    importAndPlan: "Importieren und planen\u2026",
    planHint: "\xD6ffnet das TO DO: Sende es von dort an den Orchestrator, um es zu planen",
    "notice.disabled": "Issues sind f\xFCr dieses Projekt ausgeschaltet",
    off: "Issues sind f\xFCr dieses Projekt ausgeschaltet",
    switchOn: "Einschalten",
    hiddenCount: "{count, plural, one {# ausgeblendetes Issue} other {# ausgeblendete Issues}}",
    reviewHidden: "Durchsehen",
    "hidden.title": "Ausgeblendete Issues von {project}",
    "hidden.description": "Issues, die nicht mehr vorgeschlagen werden sollen. Blende eines wieder ein, um es in der Liste zu sehen.",
    "hidden.empty": "Kein ausgeblendetes Issue",
    "hidden.untitled": "Issue #{number}",
    "hidden.show": "Wieder einblenden",
    "hidden.shown": "#{number} wird wieder vorgeschlagen",
    "settings.statusOff": "Aus \xB7 Label {label}",
    "settings.switchOff": "F\xFCr dieses Projekt ausschalten",
    "settings.switchOn": "F\xFCr dieses Projekt einschalten",
    "settings.reviewHidden": "Ausgeblendete Issues durchsehen ({count})",
    "error.disabled": "Issues sind f\xFCr dieses Projekt ausgeschaltet"
  },
  es: {
    "widget.title": "Incidencias",
    "widget.description": "Las incidencias abiertas del repositorio de GitHub del proyecto que llevan su etiqueta; cada una se importa como idea TO DO con un clic.",
    chooseProject: "Elige un proyecto",
    chooseProjectOption: "Elige un proyecto",
    selectProject: "Proyecto de la pila Git",
    loading: "Leyendo las incidencias\u2026",
    empty: "Ninguna incidencia abierta con la etiqueta {label}",
    importByNumber: "Importar una incidencia por su n\xFAmero\u2026",
    refresh: "Actualizar",
    more: "M\xE1s",
    import: "Importar como TO DO",
    importing: "Importando\u2026",
    openTodo: "Abrir el TO DO",
    readText: "Leer el texto",
    openOnGitHub: "Abrir en GitHub",
    openPullRequest: "Abrir la pull request #{number}",
    copyLink: "Copiar el enlace",
    dismiss: "No volver a sugerir",
    "chip.todo": "TO DO",
    "chip.pr": "PR #{number}",
    "notice.imported": "Importada como TO DO #{id}",
    "notice.known": "Ya es el TO DO #{id}",
    "notice.copied": "Enlace copiado",
    "notice.copyFailed": "No se pudo copiar el enlace",
    "notice.dismissed": "No se volver\xE1 a sugerir la #{number}",
    deletedAuthor: "cuenta eliminada",
    "dialog.lookupTitle": "Importar una incidencia",
    "dialog.lookupLabel": "N\xFAmero o enlace de la incidencia",
    "dialog.lookupPlaceholder": "212, #212 o un enlace de GitHub",
    "dialog.read": "Leer",
    "dialog.reading": "Leyendo\u2026",
    "dialog.text": "Texto de la incidencia \xB7 datos externos",
    "dialog.noText": "Sin texto",
    "dialog.cut": "Cortado a los 65 536 caracteres: el TO DO conserva esta parte e indica leer el resto en GitHub",
    "dialog.importSection": "Importaci\xF3n",
    "dialog.project": "Proyecto",
    "dialog.link": "Enlace conservado",
    "dialog.state": "Estado",
    "dialog.stateClosed": "cerrada",
    "dialog.close": "Cerrar",
    "dialog.closedHint": "Una incidencia cerrada no se importa",
    "problem.empty": "Escribe un n\xFAmero o un enlace",
    "problem.invalid": "No es un n\xFAmero ni un enlace de incidencia",
    "problem.otherRepo": "Esta incidencia pertenece a otro repositorio distinto de {repo}",
    "settings.title": "Incidencias de GitHub",
    "settings.status": "Etiqueta {label} \xB7 {count, plural, =0 {nada que importar} one {# por importar} other {# por importar}}",
    "settings.statusNoCount": "Etiqueta {label}",
    "settings.configure": "Configurar",
    "settings.useDefault": "Usar la etiqueta predeterminada",
    "settings.dialogTitle": "Incidencias de GitHub de {project}",
    "settings.label": "Etiqueta de las incidencias que se listan",
    "settings.save": "Guardar",
    "settings.saving": "Guardando\u2026",
    "settings.cancel": "Cancelar",
    "labelProblem.empty": "Escribe una etiqueta",
    "labelProblem.tooLong": "50 caracteres como m\xE1ximo",
    "labelProblem.comma": "Una sola etiqueta, sin coma",
    "error.notConfigured": "Este proyecto no abre pull requests en GitHub",
    "error.forbidden": "Tu cuenta no puede gestionar este proyecto",
    "error.signIn": "Inicia sesi\xF3n para leer las incidencias",
    "error.unavailable": "GitHub no respondi\xF3",
    "error.busy": "Demasiadas solicitudes a la vez, int\xE9ntalo de nuevo",
    "error.notFound": "No existe esa incidencia en este repositorio",
    "error.closed": "Esta incidencia est\xE1 cerrada",
    "error.invalidLabel": "Esta etiqueta no se puede usar",
    "error.generic": "Algo sali\xF3 mal",
    importAndPlan: "Importar y planificar\u2026",
    planHint: "Abre el TO DO: env\xEDalo desde ah\xED al orquestador para planificarlo",
    "notice.disabled": "Las incidencias est\xE1n desactivadas en este proyecto",
    off: "Las incidencias est\xE1n desactivadas en este proyecto",
    switchOn: "Activar",
    hiddenCount: "{count, plural, one {# incidencia oculta} other {# incidencias ocultas}}",
    reviewHidden: "Revisar",
    "hidden.title": "Incidencias ocultas de {project}",
    "hidden.description": "Incidencias que pediste no volver a sugerir. Vuelve a mostrar una para verla en la lista.",
    "hidden.empty": "Ninguna incidencia oculta",
    "hidden.untitled": "Incidencia #{number}",
    "hidden.show": "Volver a mostrar",
    "hidden.shown": "La #{number} se vuelve a sugerir",
    "settings.statusOff": "Desactivado \xB7 etiqueta {label}",
    "settings.switchOff": "Desactivar en este proyecto",
    "settings.switchOn": "Activar en este proyecto",
    "settings.reviewHidden": "Revisar las incidencias ocultas ({count})",
    "error.disabled": "Las incidencias est\xE1n desactivadas en este proyecto"
  },
  it: {
    "widget.title": "Issue",
    "widget.description": "Le issue aperte del repository GitHub del progetto che hanno la sua etichetta, ognuna importabile come idea TO DO con un clic.",
    chooseProject: "Scegli un progetto",
    chooseProjectOption: "Scegli un progetto",
    selectProject: "Progetto dello stack Git",
    loading: "Lettura delle issue\u2026",
    empty: "Nessuna issue aperta con l\u2019etichetta {label}",
    importByNumber: "Importa una issue dal suo numero\u2026",
    refresh: "Aggiorna",
    more: "Altro",
    import: "Importa come TO DO",
    importing: "Importazione\u2026",
    openTodo: "Apri il TO DO",
    readText: "Leggi il testo",
    openOnGitHub: "Apri su GitHub",
    openPullRequest: "Apri la pull request #{number}",
    copyLink: "Copia il link",
    dismiss: "Non suggerire pi\xF9",
    "chip.todo": "TO DO",
    "chip.pr": "PR #{number}",
    "notice.imported": "Importata come TO DO #{id}",
    "notice.known": "Gi\xE0 TO DO #{id}",
    "notice.copied": "Link copiato",
    "notice.copyFailed": "Impossibile copiare il link",
    "notice.dismissed": "La #{number} non verr\xE0 pi\xF9 suggerita",
    deletedAuthor: "account eliminato",
    "dialog.lookupTitle": "Importa una issue",
    "dialog.lookupLabel": "Numero o link della issue",
    "dialog.lookupPlaceholder": "212, #212 o un link GitHub",
    "dialog.read": "Leggi",
    "dialog.reading": "Lettura\u2026",
    "dialog.text": "Testo della issue \xB7 dati esterni",
    "dialog.noText": "Nessun testo",
    "dialog.cut": "Tagliato a 65.536 caratteri: il TO DO conserva questa parte e dice di leggere il resto su GitHub",
    "dialog.importSection": "Importazione",
    "dialog.project": "Progetto",
    "dialog.link": "Link conservato",
    "dialog.state": "Stato",
    "dialog.stateClosed": "chiusa",
    "dialog.close": "Chiudi",
    "dialog.closedHint": "Una issue chiusa non viene importata",
    "problem.empty": "Scrivi un numero o un link",
    "problem.invalid": "Non \xE8 un numero n\xE9 un link di issue",
    "problem.otherRepo": "Questa issue appartiene a un repository diverso da {repo}",
    "settings.title": "Issue GitHub",
    "settings.status": "Etichetta {label} \xB7 {count, plural, =0 {niente da importare} one {# da importare} other {# da importare}}",
    "settings.statusNoCount": "Etichetta {label}",
    "settings.configure": "Configura",
    "settings.useDefault": "Usa l\u2019etichetta predefinita",
    "settings.dialogTitle": "Issue GitHub di {project}",
    "settings.label": "Etichetta delle issue da elencare",
    "settings.save": "Salva",
    "settings.saving": "Salvataggio\u2026",
    "settings.cancel": "Annulla",
    "labelProblem.empty": "Scrivi un\u2019etichetta",
    "labelProblem.tooLong": "Al massimo 50 caratteri",
    "labelProblem.comma": "Una sola etichetta, senza virgola",
    "error.notConfigured": "Questo progetto non apre pull request su GitHub",
    "error.forbidden": "Il tuo account non pu\xF2 gestire questo progetto",
    "error.signIn": "Accedi per leggere le issue",
    "error.unavailable": "GitHub non ha risposto",
    "error.busy": "Troppe richieste contemporanee, riprova",
    "error.notFound": "Questa issue non esiste in questo repository",
    "error.closed": "Questa issue \xE8 chiusa",
    "error.invalidLabel": "Questa etichetta non pu\xF2 essere usata",
    "error.generic": "Qualcosa \xE8 andato storto",
    importAndPlan: "Importa e pianifica\u2026",
    planHint: "Apre il TO DO: da l\xEC invialo all\u2019orchestratore per pianificarlo",
    "notice.disabled": "Le issue sono disattivate per questo progetto",
    off: "Le issue sono disattivate per questo progetto",
    switchOn: "Attiva",
    hiddenCount: "{count, plural, one {# issue nascosta} other {# issue nascoste}}",
    reviewHidden: "Rivedi",
    "hidden.title": "Issue nascoste di {project}",
    "hidden.description": "Issue che hai chiesto di non suggerire pi\xF9. Mostrane di nuovo una per vederla nell\u2019elenco.",
    "hidden.empty": "Nessuna issue nascosta",
    "hidden.untitled": "Issue #{number}",
    "hidden.show": "Mostra di nuovo",
    "hidden.shown": "La #{number} viene di nuovo suggerita",
    "settings.statusOff": "Disattivato \xB7 etichetta {label}",
    "settings.switchOff": "Disattiva per questo progetto",
    "settings.switchOn": "Attiva per questo progetto",
    "settings.reviewHidden": "Rivedi le issue nascoste ({count})",
    "error.disabled": "Le issue sono disattivate per questo progetto"
  },
  ja: {
    "widget.title": "Issue",
    "widget.description": "\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u306EGitHub\u30EA\u30DD\u30B8\u30C8\u30EA\u3067\u3001\u6307\u5B9A\u306E\u30E9\u30D9\u30EB\u304C\u4ED8\u3044\u305F\u672A\u89E3\u6C7A\u306EIssue\u3002\u30AF\u30EA\u30C3\u30AF\u3059\u308B\u3068TO DO\u306E\u30A2\u30A4\u30C7\u30A2\u3068\u3057\u3066\u53D6\u308A\u8FBC\u3081\u307E\u3059\u3002",
    chooseProject: "\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u3092\u9078\u629E",
    chooseProjectOption: "\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u3092\u9078\u629E",
    selectProject: "Git\u30B9\u30BF\u30C3\u30AF\u306E\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8",
    loading: "Issue\u3092\u8AAD\u307F\u8FBC\u307F\u4E2D\u2026",
    empty: "\u30E9\u30D9\u30EB{label}\u306E\u4ED8\u3044\u305F\u672A\u89E3\u6C7A\u306EIssue\u306F\u3042\u308A\u307E\u305B\u3093",
    importByNumber: "\u756A\u53F7\u3092\u6307\u5B9A\u3057\u3066Issue\u3092\u53D6\u308A\u8FBC\u3080\u2026",
    refresh: "\u66F4\u65B0",
    more: "\u305D\u306E\u4ED6",
    import: "TO DO\u3068\u3057\u3066\u53D6\u308A\u8FBC\u3080",
    importing: "\u53D6\u308A\u8FBC\u307F\u4E2D\u2026",
    openTodo: "TO DO\u3092\u958B\u304F",
    readText: "\u672C\u6587\u3092\u8AAD\u3080",
    openOnGitHub: "GitHub\u3067\u958B\u304F",
    openPullRequest: "\u30D7\u30EB\u30EA\u30AF\u30A8\u30B9\u30C8#{number}\u3092\u958B\u304F",
    copyLink: "\u30EA\u30F3\u30AF\u3092\u30B3\u30D4\u30FC",
    dismiss: "\u4ECA\u5F8C\u306F\u63D0\u6848\u3057\u306A\u3044",
    "chip.todo": "TO DO",
    "chip.pr": "PR #{number}",
    "notice.imported": "TO DO #{id}\u3068\u3057\u3066\u53D6\u308A\u8FBC\u307F\u307E\u3057\u305F",
    "notice.known": "\u3059\u3067\u306BTO DO #{id}\u3067\u3059",
    "notice.copied": "\u30EA\u30F3\u30AF\u3092\u30B3\u30D4\u30FC\u3057\u307E\u3057\u305F",
    "notice.copyFailed": "\u30EA\u30F3\u30AF\u3092\u30B3\u30D4\u30FC\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F",
    "notice.dismissed": "#{number}\u306F\u4ECA\u5F8C\u63D0\u6848\u3055\u308C\u307E\u305B\u3093",
    deletedAuthor: "\u524A\u9664\u3055\u308C\u305F\u30A2\u30AB\u30A6\u30F3\u30C8",
    "dialog.lookupTitle": "Issue\u3092\u53D6\u308A\u8FBC\u3080",
    "dialog.lookupLabel": "Issue\u306E\u756A\u53F7\u307E\u305F\u306F\u30EA\u30F3\u30AF",
    "dialog.lookupPlaceholder": "212\u3001#212\u3001\u307E\u305F\u306FGitHub\u306E\u30EA\u30F3\u30AF",
    "dialog.read": "\u8AAD\u307F\u8FBC\u3080",
    "dialog.reading": "\u8AAD\u307F\u8FBC\u307F\u4E2D\u2026",
    "dialog.text": "Issue\u306E\u672C\u6587 \xB7 \u5916\u90E8\u30C7\u30FC\u30BF",
    "dialog.noText": "\u672C\u6587\u306A\u3057",
    "dialog.cut": "65,536\u6587\u5B57\u3067\u5207\u308A\u8A70\u3081\u307E\u3057\u305F\u3002TO DO\u306B\u306F\u3053\u306E\u90E8\u5206\u3092\u6B8B\u3057\u3001\u7D9A\u304D\u306FGitHub\u3067\u8AAD\u3080\u3088\u3046\u8A18\u8F09\u3057\u307E\u3059",
    "dialog.importSection": "\u53D6\u308A\u8FBC\u307F",
    "dialog.project": "\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8",
    "dialog.link": "\u4FDD\u6301\u3059\u308B\u30EA\u30F3\u30AF",
    "dialog.state": "\u72B6\u614B",
    "dialog.stateClosed": "\u30AF\u30ED\u30FC\u30BA\u6E08\u307F",
    "dialog.close": "\u9589\u3058\u308B",
    "dialog.closedHint": "\u30AF\u30ED\u30FC\u30BA\u6E08\u307F\u306EIssue\u306F\u53D6\u308A\u8FBC\u307F\u307E\u305B\u3093",
    "problem.empty": "\u756A\u53F7\u307E\u305F\u306F\u30EA\u30F3\u30AF\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044",
    "problem.invalid": "Issue\u306E\u756A\u53F7\u3067\u3082\u30EA\u30F3\u30AF\u3067\u3082\u3042\u308A\u307E\u305B\u3093",
    "problem.otherRepo": "\u3053\u306EIssue\u306F{repo}\u3068\u306F\u5225\u306E\u30EA\u30DD\u30B8\u30C8\u30EA\u306E\u3082\u306E\u3067\u3059",
    "settings.title": "GitHub\u306EIssue",
    "settings.status": "\u30E9\u30D9\u30EB {label} \xB7 {count, plural, =0 {\u53D6\u308A\u8FBC\u3080\u3082\u306E\u306A\u3057} other {\u53D6\u308A\u8FBC\u307F\u5BFE\u8C61 #\u4EF6}}",
    "settings.statusNoCount": "\u30E9\u30D9\u30EB {label}",
    "settings.configure": "\u8A2D\u5B9A",
    "settings.useDefault": "\u65E2\u5B9A\u306E\u30E9\u30D9\u30EB\u3092\u4F7F\u3046",
    "settings.dialogTitle": "{project}\u306EGitHub Issue",
    "settings.label": "\u4E00\u89A7\u306B\u8868\u793A\u3059\u308BIssue\u306E\u30E9\u30D9\u30EB",
    "settings.save": "\u4FDD\u5B58",
    "settings.saving": "\u4FDD\u5B58\u4E2D\u2026",
    "settings.cancel": "\u30AD\u30E3\u30F3\u30BB\u30EB",
    "labelProblem.empty": "\u30E9\u30D9\u30EB\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044",
    "labelProblem.tooLong": "50\u6587\u5B57\u4EE5\u5185\u306B\u3057\u3066\u304F\u3060\u3055\u3044",
    "labelProblem.comma": "\u30E9\u30D9\u30EB\u306F1\u3064\u3060\u3051\u3001\u30AB\u30F3\u30DE\u306A\u3057\u3067\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044",
    "error.notConfigured": "\u3053\u306E\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u306FGitHub\u3067\u30D7\u30EB\u30EA\u30AF\u30A8\u30B9\u30C8\u3092\u4F5C\u6210\u3057\u307E\u305B\u3093",
    "error.forbidden": "\u3042\u306A\u305F\u306E\u30A2\u30AB\u30A6\u30F3\u30C8\u3067\u306F\u3053\u306E\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u3092\u7BA1\u7406\u3067\u304D\u307E\u305B\u3093",
    "error.signIn": "Issue\u3092\u8AAD\u3080\u306B\u306F\u30B5\u30A4\u30F3\u30A4\u30F3\u3057\u3066\u304F\u3060\u3055\u3044",
    "error.unavailable": "GitHub\u304B\u3089\u5FDC\u7B54\u304C\u3042\u308A\u307E\u305B\u3093\u3067\u3057\u305F",
    "error.busy": "\u30EA\u30AF\u30A8\u30B9\u30C8\u304C\u591A\u3059\u304E\u307E\u3059\u3002\u3082\u3046\u4E00\u5EA6\u304A\u8A66\u3057\u304F\u3060\u3055\u3044",
    "error.notFound": "\u3053\u306E\u30EA\u30DD\u30B8\u30C8\u30EA\u306B\u305D\u306EIssue\u306F\u3042\u308A\u307E\u305B\u3093",
    "error.closed": "\u3053\u306EIssue\u306F\u30AF\u30ED\u30FC\u30BA\u6E08\u307F\u3067\u3059",
    "error.invalidLabel": "\u3053\u306E\u30E9\u30D9\u30EB\u306F\u4F7F\u3048\u307E\u305B\u3093",
    "error.generic": "\u554F\u984C\u304C\u767A\u751F\u3057\u307E\u3057\u305F",
    importAndPlan: "\u53D6\u308A\u8FBC\u3093\u3067\u8A08\u753B\u2026",
    planHint: "TO DO\u3092\u958B\u304D\u307E\u3059\u3002\u305D\u3053\u304B\u3089\u30AA\u30FC\u30B1\u30B9\u30C8\u30EC\u30FC\u30BF\u30FC\u306B\u9001\u3063\u3066\u8A08\u753B\u3057\u307E\u3059",
    "notice.disabled": "\u3053\u306E\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u3067\u306FIssue\u304C\u30AA\u30D5\u3067\u3059",
    off: "\u3053\u306E\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u3067\u306FIssue\u304C\u30AA\u30D5\u3067\u3059",
    switchOn: "\u30AA\u30F3\u306B\u3059\u308B",
    hiddenCount: "{count, plural, other {\u975E\u8868\u793A\u306EIssue #\u4EF6}}",
    reviewHidden: "\u78BA\u8A8D",
    "hidden.title": "{project}\u306E\u975E\u8868\u793A\u306EIssue",
    "hidden.description": "\u4ECA\u5F8C\u63D0\u6848\u3057\u306A\u3044\u3088\u3046\u306B\u8A2D\u5B9A\u3057\u305FIssue\u3067\u3059\u3002\u518D\u8868\u793A\u3059\u308B\u3068\u4E00\u89A7\u306B\u623B\u308A\u307E\u3059\u3002",
    "hidden.empty": "\u975E\u8868\u793A\u306EIssue\u306F\u3042\u308A\u307E\u305B\u3093",
    "hidden.untitled": "Issue #{number}",
    "hidden.show": "\u518D\u8868\u793A",
    "hidden.shown": "#{number}\u304C\u518D\u3073\u63D0\u6848\u3055\u308C\u307E\u3059",
    "settings.statusOff": "\u30AA\u30D5 \xB7 \u30E9\u30D9\u30EB {label}",
    "settings.switchOff": "\u3053\u306E\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u3067\u30AA\u30D5\u306B\u3059\u308B",
    "settings.switchOn": "\u3053\u306E\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u3067\u30AA\u30F3\u306B\u3059\u308B",
    "settings.reviewHidden": "\u975E\u8868\u793A\u306EIssue\u3092\u78BA\u8A8D({count})",
    "error.disabled": "\u3053\u306E\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u3067\u306FIssue\u304C\u30AA\u30D5\u3067\u3059"
  },
  ko: {
    "widget.title": "\uC774\uC288",
    "widget.description": "\uD504\uB85C\uC81D\uD2B8\uC758 GitHub \uC800\uC7A5\uC18C\uC5D0\uC11C \uC9C0\uC815\uB41C \uB77C\uBCA8\uC774 \uBD99\uC740 \uC5F4\uB9B0 \uC774\uC288\uC785\uB2C8\uB2E4. \uD074\uB9AD\uD558\uBA74 TO DO \uC544\uC774\uB514\uC5B4\uB85C \uAC00\uC838\uC635\uB2C8\uB2E4.",
    chooseProject: "\uD504\uB85C\uC81D\uD2B8 \uC120\uD0DD",
    chooseProjectOption: "\uD504\uB85C\uC81D\uD2B8 \uC120\uD0DD",
    selectProject: "Git \uC2A4\uD0DD\uC758 \uD504\uB85C\uC81D\uD2B8",
    loading: "\uC774\uC288\uB97C \uC77D\uB294 \uC911\u2026",
    empty: "\uB77C\uBCA8 {label}\uC774(\uAC00) \uBD99\uC740 \uC5F4\uB9B0 \uC774\uC288\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4",
    importByNumber: "\uBC88\uD638\uB85C \uC774\uC288 \uAC00\uC838\uC624\uAE30\u2026",
    refresh: "\uC0C8\uB85C \uACE0\uCE68",
    more: "\uB354 \uBCF4\uAE30",
    import: "TO DO\uB85C \uAC00\uC838\uC624\uAE30",
    importing: "\uAC00\uC838\uC624\uB294 \uC911\u2026",
    openTodo: "TO DO \uC5F4\uAE30",
    readText: "\uBCF8\uBB38 \uC77D\uAE30",
    openOnGitHub: "GitHub\uC5D0\uC11C \uC5F4\uAE30",
    openPullRequest: "\uD480 \uB9AC\uD018\uC2A4\uD2B8 #{number} \uC5F4\uAE30",
    copyLink: "\uB9C1\uD06C \uBCF5\uC0AC",
    dismiss: "\uB2E4\uC2DC \uC81C\uC548\uD558\uC9C0 \uC54A\uAE30",
    "chip.todo": "TO DO",
    "chip.pr": "PR #{number}",
    "notice.imported": "TO DO #{id}(\uC73C)\uB85C \uAC00\uC838\uC654\uC2B5\uB2C8\uB2E4",
    "notice.known": "\uC774\uBBF8 TO DO #{id}\uC785\uB2C8\uB2E4",
    "notice.copied": "\uB9C1\uD06C\uB97C \uBCF5\uC0AC\uD588\uC2B5\uB2C8\uB2E4",
    "notice.copyFailed": "\uB9C1\uD06C\uB97C \uBCF5\uC0AC\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4",
    "notice.dismissed": "#{number}\uC740(\uB294) \uB2E4\uC2DC \uC81C\uC548\uB418\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4",
    deletedAuthor: "\uC0AD\uC81C\uB41C \uACC4\uC815",
    "dialog.lookupTitle": "\uC774\uC288 \uAC00\uC838\uC624\uAE30",
    "dialog.lookupLabel": "\uC774\uC288 \uBC88\uD638 \uB610\uB294 \uB9C1\uD06C",
    "dialog.lookupPlaceholder": "212, #212 \uB610\uB294 GitHub \uB9C1\uD06C",
    "dialog.read": "\uC77D\uAE30",
    "dialog.reading": "\uC77D\uB294 \uC911\u2026",
    "dialog.text": "\uC774\uC288 \uBCF8\uBB38 \xB7 \uC678\uBD80 \uB370\uC774\uD130",
    "dialog.noText": "\uBCF8\uBB38 \uC5C6\uC74C",
    "dialog.cut": "65,536\uC790\uC5D0\uC11C \uC798\uB838\uC2B5\uB2C8\uB2E4. TO DO\uC5D0\uB294 \uC774 \uBD80\uBD84\uB9CC \uB0A8\uACE0 \uB098\uBA38\uC9C0\uB294 GitHub\uC5D0\uC11C \uC77D\uB3C4\uB85D \uC548\uB0B4\uD569\uB2C8\uB2E4",
    "dialog.importSection": "\uAC00\uC838\uC624\uAE30",
    "dialog.project": "\uD504\uB85C\uC81D\uD2B8",
    "dialog.link": "\uC720\uC9C0\uB418\uB294 \uB9C1\uD06C",
    "dialog.state": "\uC0C1\uD0DC",
    "dialog.stateClosed": "\uB2EB\uD798",
    "dialog.close": "\uB2EB\uAE30",
    "dialog.closedHint": "\uB2EB\uD78C \uC774\uC288\uB294 \uAC00\uC838\uC624\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4",
    "problem.empty": "\uBC88\uD638\uB098 \uB9C1\uD06C\uB97C \uC785\uB825\uD558\uC138\uC694",
    "problem.invalid": "\uC774\uC288 \uBC88\uD638\uB098 \uB9C1\uD06C\uAC00 \uC544\uB2D9\uB2C8\uB2E4",
    "problem.otherRepo": "\uC774 \uC774\uC288\uB294 {repo}\uC774(\uAC00) \uC544\uB2CC \uB2E4\uB978 \uC800\uC7A5\uC18C\uC5D0 \uC18D\uD569\uB2C8\uB2E4",
    "settings.title": "GitHub \uC774\uC288",
    "settings.status": "\uB77C\uBCA8 {label} \xB7 {count, plural, =0 {\uAC00\uC838\uC62C \uC774\uC288 \uC5C6\uC74C} other {\uAC00\uC838\uC62C \uC774\uC288 #\uAC1C}}",
    "settings.statusNoCount": "\uB77C\uBCA8 {label}",
    "settings.configure": "\uC124\uC815",
    "settings.useDefault": "\uAE30\uBCF8 \uB77C\uBCA8 \uC0AC\uC6A9",
    "settings.dialogTitle": "{project}\uC758 GitHub \uC774\uC288",
    "settings.label": "\uBAA9\uB85D\uC5D0 \uD45C\uC2DC\uD560 \uC774\uC288\uC758 \uB77C\uBCA8",
    "settings.save": "\uC800\uC7A5",
    "settings.saving": "\uC800\uC7A5 \uC911\u2026",
    "settings.cancel": "\uCDE8\uC18C",
    "labelProblem.empty": "\uB77C\uBCA8\uC744 \uC785\uB825\uD558\uC138\uC694",
    "labelProblem.tooLong": "\uCD5C\uB300 50\uC790\uC785\uB2C8\uB2E4",
    "labelProblem.comma": "\uC27C\uD45C \uC5C6\uC774 \uB77C\uBCA8 \uD558\uB098\uB9CC \uC785\uB825\uD558\uC138\uC694",
    "error.notConfigured": "\uC774 \uD504\uB85C\uC81D\uD2B8\uB294 GitHub\uC5D0\uC11C \uD480 \uB9AC\uD018\uC2A4\uD2B8\uB97C \uC5F4\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4",
    "error.forbidden": "\uB0B4 \uACC4\uC815\uC73C\uB85C\uB294 \uC774 \uD504\uB85C\uC81D\uD2B8\uB97C \uAD00\uB9AC\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4",
    "error.signIn": "\uC774\uC288\uB97C \uC77D\uC73C\uB824\uBA74 \uB85C\uADF8\uC778\uD558\uC138\uC694",
    "error.unavailable": "GitHub\uC5D0\uC11C \uC751\uB2F5\uC774 \uC5C6\uC2B5\uB2C8\uB2E4",
    "error.busy": "\uC694\uCCAD\uC774 \uD55C\uAEBC\uBC88\uC5D0 \uB108\uBB34 \uB9CE\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uC138\uC694",
    "error.notFound": "\uC774 \uC800\uC7A5\uC18C\uC5D0 \uD574\uB2F9 \uC774\uC288\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4",
    "error.closed": "\uC774 \uC774\uC288\uB294 \uB2EB\uD614\uC2B5\uB2C8\uB2E4",
    "error.invalidLabel": "\uC774 \uB77C\uBCA8\uC740 \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4",
    "error.generic": "\uBB38\uC81C\uAC00 \uBC1C\uC0DD\uD588\uC2B5\uB2C8\uB2E4",
    importAndPlan: "\uAC00\uC838\uC640\uC11C \uACC4\uD68D\uD558\uAE30\u2026",
    planHint: "TO DO\uB97C \uC5FD\uB2C8\uB2E4. \uAC70\uAE30\uC11C \uC624\uCF00\uC2A4\uD2B8\uB808\uC774\uD130\uC5D0 \uBCF4\uB0B4 \uACC4\uD68D\uD558\uC138\uC694",
    "notice.disabled": "\uC774 \uD504\uB85C\uC81D\uD2B8\uC5D0\uC11C\uB294 \uC774\uC288\uAC00 \uAEBC\uC838 \uC788\uC2B5\uB2C8\uB2E4",
    off: "\uC774 \uD504\uB85C\uC81D\uD2B8\uC5D0\uC11C\uB294 \uC774\uC288\uAC00 \uAEBC\uC838 \uC788\uC2B5\uB2C8\uB2E4",
    switchOn: "\uCF1C\uAE30",
    hiddenCount: "{count, plural, other {\uC228\uAE34 \uC774\uC288 #\uAC1C}}",
    reviewHidden: "\uAC80\uD1A0",
    "hidden.title": "{project}\uC758 \uC228\uAE34 \uC774\uC288",
    "hidden.description": "\uB2E4\uC2DC \uC81C\uC548\uD558\uC9C0 \uC54A\uB3C4\uB85D \uD55C \uC774\uC288\uC785\uB2C8\uB2E4. \uB2E4\uC2DC \uD45C\uC2DC\uD558\uBA74 \uBAA9\uB85D\uC5D0 \uB098\uD0C0\uB0A9\uB2C8\uB2E4.",
    "hidden.empty": "\uC228\uAE34 \uC774\uC288 \uC5C6\uC74C",
    "hidden.untitled": "\uC774\uC288 #{number}",
    "hidden.show": "\uB2E4\uC2DC \uD45C\uC2DC",
    "hidden.shown": "#{number}\uC774(\uAC00) \uB2E4\uC2DC \uC81C\uC548\uB429\uB2C8\uB2E4",
    "settings.statusOff": "\uAEBC\uC9D0 \xB7 \uB77C\uBCA8 {label}",
    "settings.switchOff": "\uC774 \uD504\uB85C\uC81D\uD2B8\uC5D0\uC11C \uB044\uAE30",
    "settings.switchOn": "\uC774 \uD504\uB85C\uC81D\uD2B8\uC5D0\uC11C \uCF1C\uAE30",
    "settings.reviewHidden": "\uC228\uAE34 \uC774\uC288 \uAC80\uD1A0({count})",
    "error.disabled": "\uC774 \uD504\uB85C\uC81D\uD2B8\uC5D0\uC11C\uB294 \uC774\uC288\uAC00 \uAEBC\uC838 \uC788\uC2B5\uB2C8\uB2E4"
  },
  nl: {
    "widget.title": "Issues",
    "widget.description": "De open issues van de GitHub-repository van het project met het bijbehorende label, elk met \xE9\xE9n klik te importeren als TO DO-idee.",
    chooseProject: "Kies een project",
    chooseProjectOption: "Kies een project",
    selectProject: "Project van de Git-stapel",
    loading: "Issues worden gelezen\u2026",
    empty: "Geen open issue met het label {label}",
    importByNumber: "Een issue importeren op nummer\u2026",
    refresh: "Vernieuwen",
    more: "Meer",
    import: "Importeren als TO DO",
    importing: "Importeren\u2026",
    openTodo: "TO DO openen",
    readText: "Tekst lezen",
    openOnGitHub: "Openen op GitHub",
    openPullRequest: "Pull request #{number} openen",
    copyLink: "Link kopi\xEBren",
    dismiss: "Niet meer voorstellen",
    "chip.todo": "TO DO",
    "chip.pr": "PR #{number}",
    "notice.imported": "Ge\xEFmporteerd als TO DO #{id}",
    "notice.known": "Al TO DO #{id}",
    "notice.copied": "Link gekopieerd",
    "notice.copyFailed": "De link kon niet worden gekopieerd",
    "notice.dismissed": "#{number} wordt niet meer voorgesteld",
    deletedAuthor: "verwijderd account",
    "dialog.lookupTitle": "Een issue importeren",
    "dialog.lookupLabel": "Nummer of link van het issue",
    "dialog.lookupPlaceholder": "212, #212 of een GitHub-link",
    "dialog.read": "Lezen",
    "dialog.reading": "Lezen\u2026",
    "dialog.text": "Tekst van het issue \xB7 externe gegevens",
    "dialog.noText": "Geen tekst",
    "dialog.cut": "Afgekapt op 65.536 tekens: de TO DO bewaart dit deel en verwijst voor de rest naar GitHub",
    "dialog.importSection": "Import",
    "dialog.project": "Project",
    "dialog.link": "Link bewaard",
    "dialog.state": "Status",
    "dialog.stateClosed": "gesloten",
    "dialog.close": "Sluiten",
    "dialog.closedHint": "Een gesloten issue wordt niet ge\xEFmporteerd",
    "problem.empty": "Typ een nummer of een link",
    "problem.invalid": "Geen nummer of link van een issue",
    "problem.otherRepo": "Dit issue hoort bij een andere repository dan {repo}",
    "settings.title": "GitHub-issues",
    "settings.status": "Label {label} \xB7 {count, plural, =0 {niets te importeren} one {# te importeren} other {# te importeren}}",
    "settings.statusNoCount": "Label {label}",
    "settings.configure": "Instellen",
    "settings.useDefault": "Het standaardlabel gebruiken",
    "settings.dialogTitle": "GitHub-issues van {project}",
    "settings.label": "Label van de te tonen issues",
    "settings.save": "Opslaan",
    "settings.saving": "Opslaan\u2026",
    "settings.cancel": "Annuleren",
    "labelProblem.empty": "Typ een label",
    "labelProblem.tooLong": "Maximaal 50 tekens",
    "labelProblem.comma": "E\xE9n label, zonder komma",
    "error.notConfigured": "Dit project opent geen pull requests op GitHub",
    "error.forbidden": "Je account kan dit project niet beheren",
    "error.signIn": "Meld je aan om de issues te lezen",
    "error.unavailable": "GitHub heeft niet geantwoord",
    "error.busy": "Te veel verzoeken tegelijk, probeer het opnieuw",
    "error.notFound": "Dit issue bestaat niet in deze repository",
    "error.closed": "Dit issue is gesloten",
    "error.invalidLabel": "Dit label kan niet worden gebruikt",
    "error.generic": "Er is iets misgegaan",
    importAndPlan: "Importeren en plannen\u2026",
    planHint: "Opent de TO DO: stuur die van daaruit naar de orchestrator om hem te plannen",
    "notice.disabled": "Issues staan uit voor dit project",
    off: "Issues staan uit voor dit project",
    switchOn: "Inschakelen",
    hiddenCount: "{count, plural, one {# verborgen issue} other {# verborgen issues}}",
    reviewHidden: "Bekijken",
    "hidden.title": "Verborgen issues van {project}",
    "hidden.description": "Issues die je niet meer voorgesteld wilde krijgen. Toon er een opnieuw om die in de lijst te zien.",
    "hidden.empty": "Geen verborgen issue",
    "hidden.untitled": "Issue #{number}",
    "hidden.show": "Opnieuw tonen",
    "hidden.shown": "#{number} wordt weer voorgesteld",
    "settings.statusOff": "Uit \xB7 label {label}",
    "settings.switchOff": "Uitschakelen voor dit project",
    "settings.switchOn": "Inschakelen voor dit project",
    "settings.reviewHidden": "Verborgen issues bekijken ({count})",
    "error.disabled": "Issues staan uit voor dit project"
  },
  pl: {
    "widget.title": "Zg\u0142oszenia",
    "widget.description": "Otwarte zg\u0142oszenia repozytorium GitHub projektu z jego etykiet\u0105, ka\u017Cde importowane jednym klikni\u0119ciem jako pomys\u0142 TO DO.",
    chooseProject: "Wybierz projekt",
    chooseProjectOption: "Wybierz projekt",
    selectProject: "Projekt stosu Git",
    loading: "Wczytywanie zg\u0142osze\u0144\u2026",
    empty: "Brak otwartych zg\u0142osze\u0144 z etykiet\u0105 {label}",
    importByNumber: "Importuj zg\u0142oszenie po numerze\u2026",
    refresh: "Od\u015Bwie\u017C",
    more: "Wi\u0119cej",
    import: "Importuj jako TO DO",
    importing: "Importowanie\u2026",
    openTodo: "Otw\xF3rz TO DO",
    readText: "Przeczytaj tre\u015B\u0107",
    openOnGitHub: "Otw\xF3rz na GitHubie",
    openPullRequest: "Otw\xF3rz pull request #{number}",
    copyLink: "Kopiuj link",
    dismiss: "Nie proponuj wi\u0119cej",
    "chip.todo": "TO DO",
    "chip.pr": "PR #{number}",
    "notice.imported": "Zaimportowano jako TO DO #{id}",
    "notice.known": "To ju\u017C TO DO #{id}",
    "notice.copied": "Skopiowano link",
    "notice.copyFailed": "Nie uda\u0142o si\u0119 skopiowa\u0107 linku",
    "notice.dismissed": "#{number} nie b\u0119dzie ju\u017C proponowane",
    deletedAuthor: "usuni\u0119te konto",
    "dialog.lookupTitle": "Importuj zg\u0142oszenie",
    "dialog.lookupLabel": "Numer lub link zg\u0142oszenia",
    "dialog.lookupPlaceholder": "212, #212 lub link GitHub",
    "dialog.read": "Wczytaj",
    "dialog.reading": "Wczytywanie\u2026",
    "dialog.text": "Tre\u015B\u0107 zg\u0142oszenia \xB7 dane zewn\u0119trzne",
    "dialog.noText": "Brak tre\u015Bci",
    "dialog.cut": "Uci\u0119to na 65 536 znakach: TO DO zachowuje t\u0119 cz\u0119\u015B\u0107 i odsy\u0142a po reszt\u0119 na GitHub",
    "dialog.importSection": "Import",
    "dialog.project": "Projekt",
    "dialog.link": "Zachowany link",
    "dialog.state": "Stan",
    "dialog.stateClosed": "zamkni\u0119te",
    "dialog.close": "Zamknij",
    "dialog.closedHint": "Zamkni\u0119te zg\u0142oszenie nie jest importowane",
    "problem.empty": "Wpisz numer lub link",
    "problem.invalid": "To nie jest numer ani link zg\u0142oszenia",
    "problem.otherRepo": "To zg\u0142oszenie nale\u017Cy do innego repozytorium ni\u017C {repo}",
    "settings.title": "Zg\u0142oszenia GitHub",
    "settings.status": "Etykieta {label} \xB7 {count, plural, =0 {nic do zaimportowania} one {# do zaimportowania} few {# do zaimportowania} many {# do zaimportowania} other {# do zaimportowania}}",
    "settings.statusNoCount": "Etykieta {label}",
    "settings.configure": "Skonfiguruj",
    "settings.useDefault": "U\u017Cyj domy\u015Blnej etykiety",
    "settings.dialogTitle": "Zg\u0142oszenia GitHub projektu {project}",
    "settings.label": "Etykieta wy\u015Bwietlanych zg\u0142osze\u0144",
    "settings.save": "Zapisz",
    "settings.saving": "Zapisywanie\u2026",
    "settings.cancel": "Anuluj",
    "labelProblem.empty": "Wpisz etykiet\u0119",
    "labelProblem.tooLong": "Najwy\u017Cej 50 znak\xF3w",
    "labelProblem.comma": "Jedna etykieta, bez przecinka",
    "error.notConfigured": "Ten projekt nie otwiera pull request\xF3w na GitHubie",
    "error.forbidden": "Twoje konto nie mo\u017Ce zarz\u0105dza\u0107 tym projektem",
    "error.signIn": "Zaloguj si\u0119, aby przeczyta\u0107 zg\u0142oszenia",
    "error.unavailable": "GitHub nie odpowiedzia\u0142",
    "error.busy": "Zbyt wiele \u017C\u0105da\u0144 naraz, spr\xF3buj ponownie",
    "error.notFound": "Nie ma takiego zg\u0142oszenia w tym repozytorium",
    "error.closed": "To zg\u0142oszenie jest zamkni\u0119te",
    "error.invalidLabel": "Nie mo\u017Cna u\u017Cy\u0107 tej etykiety",
    "error.generic": "Co\u015B posz\u0142o nie tak",
    importAndPlan: "Importuj i zaplanuj\u2026",
    planHint: "Otwiera TO DO: wy\u015Blij je stamt\u0105d do orkiestratora, aby je zaplanowa\u0107",
    "notice.disabled": "Zg\u0142oszenia s\u0105 wy\u0142\u0105czone w tym projekcie",
    off: "Zg\u0142oszenia s\u0105 wy\u0142\u0105czone w tym projekcie",
    switchOn: "W\u0142\u0105cz",
    hiddenCount: "{count, plural, one {# ukryte zg\u0142oszenie} few {# ukryte zg\u0142oszenia} many {# ukrytych zg\u0142osze\u0144} other {# ukrytego zg\u0142oszenia}}",
    reviewHidden: "Przejrzyj",
    "hidden.title": "Ukryte zg\u0142oszenia projektu {project}",
    "hidden.description": "Zg\u0142oszenia, kt\xF3rych nie chcesz ju\u017C widzie\u0107 w propozycjach. Poka\u017C kt\xF3re\u015B ponownie, aby zobaczy\u0107 je na li\u015Bcie.",
    "hidden.empty": "Brak ukrytych zg\u0142osze\u0144",
    "hidden.untitled": "Zg\u0142oszenie #{number}",
    "hidden.show": "Poka\u017C ponownie",
    "hidden.shown": "#{number} jest zn\xF3w proponowane",
    "settings.statusOff": "Wy\u0142\u0105czone \xB7 etykieta {label}",
    "settings.switchOff": "Wy\u0142\u0105cz w tym projekcie",
    "settings.switchOn": "W\u0142\u0105cz w tym projekcie",
    "settings.reviewHidden": "Przejrzyj ukryte zg\u0142oszenia ({count})",
    "error.disabled": "Zg\u0142oszenia s\u0105 wy\u0142\u0105czone w tym projekcie"
  },
  "pt-BR": {
    "widget.title": "Issues",
    "widget.description": "As issues abertas do reposit\xF3rio GitHub do projeto que t\xEAm a etiqueta dele, cada uma importada como ideia de TO DO com um clique.",
    chooseProject: "Escolha um projeto",
    chooseProjectOption: "Escolha um projeto",
    selectProject: "Projeto da pilha Git",
    loading: "Lendo as issues\u2026",
    empty: "Nenhuma issue aberta com a etiqueta {label}",
    importByNumber: "Importar uma issue pelo n\xFAmero\u2026",
    refresh: "Atualizar",
    more: "Mais",
    import: "Importar como TO DO",
    importing: "Importando\u2026",
    openTodo: "Abrir o TO DO",
    readText: "Ler o texto",
    openOnGitHub: "Abrir no GitHub",
    openPullRequest: "Abrir a pull request #{number}",
    copyLink: "Copiar o link",
    dismiss: "N\xE3o sugerir mais",
    "chip.todo": "TO DO",
    "chip.pr": "PR #{number}",
    "notice.imported": "Importada como TO DO #{id}",
    "notice.known": "J\xE1 \xE9 o TO DO #{id}",
    "notice.copied": "Link copiado",
    "notice.copyFailed": "N\xE3o foi poss\xEDvel copiar o link",
    "notice.dismissed": "A #{number} n\xE3o ser\xE1 mais sugerida",
    deletedAuthor: "conta exclu\xEDda",
    "dialog.lookupTitle": "Importar uma issue",
    "dialog.lookupLabel": "N\xFAmero ou link da issue",
    "dialog.lookupPlaceholder": "212, #212 ou um link do GitHub",
    "dialog.read": "Ler",
    "dialog.reading": "Lendo\u2026",
    "dialog.text": "Texto da issue \xB7 dados externos",
    "dialog.noText": "Sem texto",
    "dialog.cut": "Cortado em 65.536 caracteres: o TO DO guarda esta parte e indica ler o resto no GitHub",
    "dialog.importSection": "Importa\xE7\xE3o",
    "dialog.project": "Projeto",
    "dialog.link": "Link mantido",
    "dialog.state": "Estado",
    "dialog.stateClosed": "fechada",
    "dialog.close": "Fechar",
    "dialog.closedHint": "Uma issue fechada n\xE3o \xE9 importada",
    "problem.empty": "Digite um n\xFAmero ou um link",
    "problem.invalid": "N\xE3o \xE9 um n\xFAmero nem um link de issue",
    "problem.otherRepo": "Esta issue pertence a outro reposit\xF3rio, diferente de {repo}",
    "settings.title": "Issues do GitHub",
    "settings.status": "Etiqueta {label} \xB7 {count, plural, =0 {nada a importar} one {# a importar} other {# a importar}}",
    "settings.statusNoCount": "Etiqueta {label}",
    "settings.configure": "Configurar",
    "settings.useDefault": "Usar a etiqueta padr\xE3o",
    "settings.dialogTitle": "Issues do GitHub de {project}",
    "settings.label": "Etiqueta das issues a listar",
    "settings.save": "Salvar",
    "settings.saving": "Salvando\u2026",
    "settings.cancel": "Cancelar",
    "labelProblem.empty": "Digite uma etiqueta",
    "labelProblem.tooLong": "No m\xE1ximo 50 caracteres",
    "labelProblem.comma": "Uma \xFAnica etiqueta, sem v\xEDrgula",
    "error.notConfigured": "Este projeto n\xE3o abre pull requests no GitHub",
    "error.forbidden": "Sua conta n\xE3o pode gerenciar este projeto",
    "error.signIn": "Entre para ler as issues",
    "error.unavailable": "O GitHub n\xE3o respondeu",
    "error.busy": "Muitas solicita\xE7\xF5es ao mesmo tempo, tente novamente",
    "error.notFound": "Essa issue n\xE3o existe neste reposit\xF3rio",
    "error.closed": "Esta issue est\xE1 fechada",
    "error.invalidLabel": "Esta etiqueta n\xE3o pode ser usada",
    "error.generic": "Algo deu errado",
    importAndPlan: "Importar e planejar\u2026",
    planHint: "Abre o TO DO: de l\xE1, envie-o ao orquestrador para planej\xE1-lo",
    "notice.disabled": "As issues est\xE3o desativadas para este projeto",
    off: "As issues est\xE3o desativadas para este projeto",
    switchOn: "Ativar",
    hiddenCount: "{count, plural, one {# issue oculta} other {# issues ocultas}}",
    reviewHidden: "Revisar",
    "hidden.title": "Issues ocultas de {project}",
    "hidden.description": "Issues que voc\xEA pediu para n\xE3o sugerir mais. Mostre uma novamente para v\xEA-la na lista.",
    "hidden.empty": "Nenhuma issue oculta",
    "hidden.untitled": "Issue #{number}",
    "hidden.show": "Mostrar novamente",
    "hidden.shown": "A #{number} voltou a ser sugerida",
    "settings.statusOff": "Desativado \xB7 etiqueta {label}",
    "settings.switchOff": "Desativar para este projeto",
    "settings.switchOn": "Ativar para este projeto",
    "settings.reviewHidden": "Revisar as issues ocultas ({count})",
    "error.disabled": "As issues est\xE3o desativadas para este projeto"
  },
  "zh-CN": {
    "widget.title": "Issue",
    "widget.description": "\u9879\u76EE GitHub \u4ED3\u5E93\u4E2D\u5E26\u6709\u6307\u5B9A\u6807\u7B7E\u7684\u672A\u5173\u95ED issue\uFF0C\u70B9\u51FB\u5373\u53EF\u5BFC\u5165\u4E3A TO DO \u60F3\u6CD5\u3002",
    chooseProject: "\u9009\u62E9\u9879\u76EE",
    chooseProjectOption: "\u9009\u62E9\u9879\u76EE",
    selectProject: "Git \u5806\u6808\u7684\u9879\u76EE",
    loading: "\u6B63\u5728\u8BFB\u53D6 issue\u2026",
    empty: "\u6CA1\u6709\u5E26 {label} \u6807\u7B7E\u7684\u672A\u5173\u95ED issue",
    importByNumber: "\u6309\u7F16\u53F7\u5BFC\u5165 issue\u2026",
    refresh: "\u5237\u65B0",
    more: "\u66F4\u591A",
    import: "\u5BFC\u5165\u4E3A TO DO",
    importing: "\u6B63\u5728\u5BFC\u5165\u2026",
    openTodo: "\u6253\u5F00 TO DO",
    readText: "\u9605\u8BFB\u6B63\u6587",
    openOnGitHub: "\u5728 GitHub \u4E0A\u6253\u5F00",
    openPullRequest: "\u6253\u5F00\u62C9\u53D6\u8BF7\u6C42 #{number}",
    copyLink: "\u590D\u5236\u94FE\u63A5",
    dismiss: "\u4E0D\u518D\u5EFA\u8BAE",
    "chip.todo": "TO DO",
    "chip.pr": "PR #{number}",
    "notice.imported": "\u5DF2\u5BFC\u5165\u4E3A TO DO #{id}",
    "notice.known": "\u5DF2\u662F TO DO #{id}",
    "notice.copied": "\u94FE\u63A5\u5DF2\u590D\u5236",
    "notice.copyFailed": "\u65E0\u6CD5\u590D\u5236\u94FE\u63A5",
    "notice.dismissed": "\u4E0D\u4F1A\u518D\u5EFA\u8BAE #{number}",
    deletedAuthor: "\u5DF2\u5220\u9664\u7684\u8D26\u6237",
    "dialog.lookupTitle": "\u5BFC\u5165 issue",
    "dialog.lookupLabel": "Issue \u7F16\u53F7\u6216\u94FE\u63A5",
    "dialog.lookupPlaceholder": "212\u3001#212 \u6216 GitHub \u94FE\u63A5",
    "dialog.read": "\u8BFB\u53D6",
    "dialog.reading": "\u6B63\u5728\u8BFB\u53D6\u2026",
    "dialog.text": "Issue \u6B63\u6587 \xB7 \u5916\u90E8\u6570\u636E",
    "dialog.noText": "\u65E0\u6B63\u6587",
    "dialog.cut": "\u5DF2\u5728 65,536 \u4E2A\u5B57\u7B26\u5904\u622A\u65AD\uFF1ATO DO \u4FDD\u7559\u6B64\u90E8\u5206\uFF0C\u5E76\u63D0\u793A\u5230 GitHub \u9605\u8BFB\u5176\u4F59\u5185\u5BB9",
    "dialog.importSection": "\u5BFC\u5165",
    "dialog.project": "\u9879\u76EE",
    "dialog.link": "\u4FDD\u7559\u7684\u94FE\u63A5",
    "dialog.state": "\u72B6\u6001",
    "dialog.stateClosed": "\u5DF2\u5173\u95ED",
    "dialog.close": "\u5173\u95ED",
    "dialog.closedHint": "\u5DF2\u5173\u95ED\u7684 issue \u4E0D\u4F1A\u5BFC\u5165",
    "problem.empty": "\u8BF7\u8F93\u5165\u7F16\u53F7\u6216\u94FE\u63A5",
    "problem.invalid": "\u4E0D\u662F issue \u7F16\u53F7\u6216\u94FE\u63A5",
    "problem.otherRepo": "\u6B64 issue \u5C5E\u4E8E {repo} \u4EE5\u5916\u7684\u4ED3\u5E93",
    "settings.title": "GitHub issue",
    "settings.status": "\u6807\u7B7E {label} \xB7 {count, plural, =0 {\u6CA1\u6709\u53EF\u5BFC\u5165\u7684} other {# \u4E2A\u5F85\u5BFC\u5165}}",
    "settings.statusNoCount": "\u6807\u7B7E {label}",
    "settings.configure": "\u914D\u7F6E",
    "settings.useDefault": "\u4F7F\u7528\u9ED8\u8BA4\u6807\u7B7E",
    "settings.dialogTitle": "{project} \u7684 GitHub issue",
    "settings.label": "\u8981\u5217\u51FA\u7684 issue \u7684\u6807\u7B7E",
    "settings.save": "\u4FDD\u5B58",
    "settings.saving": "\u6B63\u5728\u4FDD\u5B58\u2026",
    "settings.cancel": "\u53D6\u6D88",
    "labelProblem.empty": "\u8BF7\u8F93\u5165\u6807\u7B7E",
    "labelProblem.tooLong": "\u6700\u591A 50 \u4E2A\u5B57\u7B26",
    "labelProblem.comma": "\u53EA\u80FD\u586B\u4E00\u4E2A\u6807\u7B7E\uFF0C\u4E0D\u542B\u9017\u53F7",
    "error.notConfigured": "\u6B64\u9879\u76EE\u4E0D\u5728 GitHub \u4E0A\u521B\u5EFA\u62C9\u53D6\u8BF7\u6C42",
    "error.forbidden": "\u4F60\u7684\u8D26\u6237\u65E0\u6CD5\u7BA1\u7406\u6B64\u9879\u76EE",
    "error.signIn": "\u767B\u5F55\u540E\u5373\u53EF\u9605\u8BFB issue",
    "error.unavailable": "GitHub \u6CA1\u6709\u54CD\u5E94",
    "error.busy": "\u540C\u65F6\u8BF7\u6C42\u8FC7\u591A\uFF0C\u8BF7\u91CD\u8BD5",
    "error.notFound": "\u6B64\u4ED3\u5E93\u4E2D\u6CA1\u6709\u8BE5 issue",
    "error.closed": "\u6B64 issue \u5DF2\u5173\u95ED",
    "error.invalidLabel": "\u65E0\u6CD5\u4F7F\u7528\u6B64\u6807\u7B7E",
    "error.generic": "\u51FA\u4E86\u70B9\u95EE\u9898",
    importAndPlan: "\u5BFC\u5165\u5E76\u89C4\u5212\u2026",
    planHint: "\u6253\u5F00 TO DO\uFF1A\u4ECE\u90A3\u91CC\u53D1\u9001\u7ED9\u534F\u8C03\u5668\u8FDB\u884C\u89C4\u5212",
    "notice.disabled": "\u6B64\u9879\u76EE\u5DF2\u5173\u95ED issue \u529F\u80FD",
    off: "\u6B64\u9879\u76EE\u5DF2\u5173\u95ED issue \u529F\u80FD",
    switchOn: "\u5F00\u542F",
    hiddenCount: "{count, plural, other {# \u4E2A\u5DF2\u9690\u85CF\u7684 issue}}",
    reviewHidden: "\u67E5\u770B",
    "hidden.title": "{project} \u7684\u5DF2\u9690\u85CF issue",
    "hidden.description": "\u4F60\u8981\u6C42\u4E0D\u518D\u5EFA\u8BAE\u7684 issue\u3002\u91CD\u65B0\u663E\u793A\u540E\uFF0C\u5B83\u4F1A\u51FA\u73B0\u5728\u5217\u8868\u4E2D\u3002",
    "hidden.empty": "\u6CA1\u6709\u5DF2\u9690\u85CF\u7684 issue",
    "hidden.untitled": "Issue #{number}",
    "hidden.show": "\u91CD\u65B0\u663E\u793A",
    "hidden.shown": "\u5C06\u518D\u6B21\u5EFA\u8BAE #{number}",
    "settings.statusOff": "\u5DF2\u5173\u95ED \xB7 \u6807\u7B7E {label}",
    "settings.switchOff": "\u4E3A\u6B64\u9879\u76EE\u5173\u95ED",
    "settings.switchOn": "\u4E3A\u6B64\u9879\u76EE\u5F00\u542F",
    "settings.reviewHidden": "\u67E5\u770B\u5DF2\u9690\u85CF\u7684 issue\uFF08{count}\uFF09",
    "error.disabled": "\u6B64\u9879\u76EE\u5DF2\u5173\u95ED issue \u529F\u80FD"
  }
};

// ../plugins/github-issues/src/issues-model.ts
function issuesSignal(payload) {
  if (typeof payload !== "object" || payload === null) return null;
  const { project, todo } = payload;
  return typeof project === "string" && typeof todo === "number" ? { project, todo } : null;
}
function isEnabled(value) {
  return value?.enabled !== false;
}
var MAX_NUMBER = 1e9;
var LABEL_LIMIT = 50;
function parseIssueInput(text, repo) {
  const value = text.trim();
  if (!value) return { problem: "empty" };
  let named = null;
  let digits;
  const url = /^https?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)\/(?:issues|pull)\/(\d+)\/?(?:[?#].*)?$/i.exec(value);
  const ref = /^([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)#(\d+)$/.exec(value);
  const bare = /^#?(\d+)$/.exec(value);
  if (url) {
    named = url[1];
    digits = url[2];
  } else if (ref) {
    named = ref[1];
    digits = ref[2];
  } else if (bare) digits = bare[1];
  if (digits === void 0) return { problem: "invalid" };
  const number = Number(digits);
  if (!Number.isSafeInteger(number) || number <= 0 || number > MAX_NUMBER) return { problem: "invalid" };
  if (named && repo && named.toLowerCase() !== repo.toLowerCase()) return { problem: "otherRepo" };
  return { number };
}
function sortCandidates(issues) {
  return [...issues.filter((i) => !i.todo), ...issues.filter((i) => i.todo)];
}
function toImport(issues) {
  return issues.filter((i) => !i.todo).length;
}
function labelProblem(label) {
  const value = label.trim();
  if (!value) return "empty";
  if (value.length > LABEL_LIMIT) return "tooLong";
  if (value.includes(",")) return "comma";
  return null;
}
function errorKey(code) {
  switch (code) {
    case "not_configured":
      return "error.notConfigured";
    case "forbidden":
      return "error.forbidden";
    case "sign_in_required":
      return "error.signIn";
    case "unavailable":
      return "error.unavailable";
    case "busy":
      return "error.busy";
    case "issue_not_found":
      return "error.notFound";
    case "issue_closed":
      return "error.closed";
    case "invalid_label":
      return "error.invalidLabel";
    case "disabled":
      return "error.disabled";
    default:
      return "error.generic";
  }
}
function safeHref(url) {
  return typeof url === "string" && /^https?:\/\//i.test(url) ? url : null;
}
var HIDDEN_LIST_FRESH_MS = 6e4;
function shouldRead(front, readAt, now, refusal = null) {
  if (front) return true;
  if (refusal !== null && SETTLED_REFUSALS.has(refusal)) return false;
  return readAt === null || now - readAt >= HIDDEN_LIST_FRESH_MS;
}
var SETTLED_REFUSALS = /* @__PURE__ */ new Set(["not_configured", "disabled"]);
var HIDDEN_LIST_CHECK_MS = HIDDEN_LIST_FRESH_MS / 4;

// ../plugins/github-issues/src/client.tsx
var t = ui.createTranslator(messages_default);
var Tile2 = ui.Tile;
var Button2 = ui.Button;
var Input2 = ui.Input;
var Label2 = ui.Label;
var Dialog2 = ui.Dialog;
var DialogContent2 = ui.DialogContent;
var DialogTitle2 = ui.DialogTitle;
var DialogDescription2 = ui.DialogDescription;
var DropdownMenu2 = ui.DropdownMenu;
var DropdownMenuTrigger2 = ui.DropdownMenuTrigger;
var DropdownMenuContent2 = ui.DropdownMenuContent;
var DropdownMenuItem2 = ui.DropdownMenuItem;
var NativeViewCover2 = ui.NativeViewCover;
var GitStackProjectPicker2 = ui.GitStackProjectPicker;
var cn2 = ui.cn;
async function call(api, path, init) {
  try {
    const response = await api(path, init ? { method: init.method, headers: { "content-type": "application/json" }, body: JSON.stringify(init.body) } : { cache: "no-store" });
    const json = await response.json().catch(() => null);
    if (!response.ok || !json) return { ok: false, code: json?.error ?? null };
    return { ok: true, value: json };
  } catch {
    return { ok: false, code: null };
  }
}
var query = (project, extra = {}) => new URLSearchParams({ project, ...extra }).toString();
var ICON_BUTTON = "inline-flex h-7 w-7 shrink-0 items-center justify-center gap-1 rounded-md text-[11px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40 text-muted-foreground hover:bg-muted hover:text-foreground";
var PRIMARY_ICON_BUTTON = "inline-flex h-7 w-7 shrink-0 items-center justify-center gap-1 rounded-md text-[11px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40 bg-foreground/[0.06] text-foreground hover:bg-foreground/[0.1]";
var CHIP = "inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[10.5px] font-medium";
var LABEL_TONE = "bg-sky-500/15 text-sky-700 dark:text-sky-300";
var TODO_TONE = "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
var PR_TONE = "bg-amber-500/15 text-amber-700 dark:text-amber-300";
var MENU_ITEM = "flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 outline-none";
var MENU = "z-50 min-w-44 rounded-lg border border-border bg-popover p-1 text-xs text-popover-foreground shadow-elev-2";
var ISLAND = "rounded-lg bg-foreground/[0.035]";
function Icon({ d, className = "size-3.5" }) {
  return /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", className, "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("path", { d }));
}
var ICONS = {
  import: "M12 4v11M7 10l5 5 5-5M5 20h14",
  todo: "M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  plus: "M12 5v14M5 12h14",
  refresh: "M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5",
  external: "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
  copy: "M9 9h10v10H9zM5 15V5h10",
  hide: "M6 6l12 12M18 6L6 18",
  read: "M4 5h7a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4zM20 5h-7a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h7z",
  issue: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v.01",
  pull: "M6 4v16M18 10v10M6 4a2 2 0 1 0 0 .01M18 10a2 2 0 1 0 0 .01M14 6h2a2 2 0 0 1 2 2v2",
  plan: "M8 3v4M16 3v4M4 8h16M5 5h14v15H5zM9 14l2 2 4-4",
  show: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
  power: "M12 3v8M6.3 6.3a8 8 0 1 0 11.4 0"
};
var ISSUES_PICTO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="1.5"/></svg>';
function LabelChips({ labels }) {
  return /* @__PURE__ */ React.createElement(React.Fragment, null, labels.slice(0, 2).map((label) => /* @__PURE__ */ React.createElement("span", { key: label.name, "data-issue-label": label.name, className: cn2(CHIP, LABEL_TONE, "max-w-[8rem] truncate"), title: label.name }, label.name)));
}
function TodoChips({ todo }) {
  if (!todo) return null;
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("span", { "data-issue-todo": String(todo.id), className: cn2(CHIP, TODO_TONE), title: `#${todo.id}` }, t("chip.todo")), todo.pr && /* @__PURE__ */ React.createElement("span", { "data-issue-pr": String(todo.pr.number), className: cn2(CHIP, PR_TONE) }, t("chip.pr", { number: todo.pr.number })));
}
var meta = (number, author) => `#${number} \xB7 ${author ?? t("deletedAuthor")}`;
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
function IssueRow({ issue, busy, onImport, onImportAndPlan, onOpenTodo, onRead, onCopy, onDismiss }) {
  const imported = issue.todo !== null;
  const href = safeHref(issue.url);
  const pr = safeHref(issue.todo?.pr?.url);
  const action = imported ? t("openTodo") : busy ? t("importing") : t("import");
  return /* @__PURE__ */ React.createElement("li", { "data-issue-row": String(issue.number), className: "flex items-center gap-1 rounded-lg bg-muted/30 py-2 pl-2.5 pr-1 transition-colors hover:bg-muted/50" }, /* @__PURE__ */ React.createElement("div", { className: "min-w-0 flex-1" }, /* @__PURE__ */ React.createElement("div", { className: cn2("line-clamp-2 break-words text-[12.5px] font-medium leading-snug", imported ? "text-muted-foreground" : "text-foreground"), title: issue.title }, issue.title), /* @__PURE__ */ React.createElement("div", { className: "mt-0.5 flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground" }, /* @__PURE__ */ React.createElement("span", { className: "truncate tabular-nums" }, meta(issue.number, issue.author)), imported ? /* @__PURE__ */ React.createElement(TodoChips, { todo: issue.todo }) : /* @__PURE__ */ React.createElement(LabelChips, { labels: issue.labels }))), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      "data-issue-action": imported ? "open" : "import",
      onClick: imported ? () => onOpenTodo(issue.todo.id) : onImport,
      disabled: busy,
      title: action,
      "aria-label": action,
      className: imported ? ICON_BUTTON : PRIMARY_ICON_BUTTON
    },
    /* @__PURE__ */ React.createElement(Icon, { d: imported ? ICONS.todo : ICONS.import })
  ), /* @__PURE__ */ React.createElement(DropdownMenu2, { modal: false }, /* @__PURE__ */ React.createElement(DropdownMenuTrigger2, { asChild: true }, /* @__PURE__ */ React.createElement("button", { type: "button", "data-issue-more": "", title: t("more"), "aria-label": t("more"), className: ICON_BUTTON }, /* @__PURE__ */ React.createElement(Icon, { d: ICONS.more }))), /* @__PURE__ */ React.createElement(DropdownMenuContent2, { sideOffset: 6, align: "end", className: MENU }, /* @__PURE__ */ React.createElement(NativeViewCover2, null), !imported && /* @__PURE__ */ React.createElement(DropdownMenuItem2, { "data-menu-plan": "", onSelect: onImportAndPlan, className: MENU_ITEM }, /* @__PURE__ */ React.createElement(Icon, { d: ICONS.plan }), t("importAndPlan")), /* @__PURE__ */ React.createElement(DropdownMenuItem2, { "data-menu-read": "", onSelect: onRead, className: MENU_ITEM }, /* @__PURE__ */ React.createElement(Icon, { d: ICONS.read }), t("readText")), href && /* @__PURE__ */ React.createElement(DropdownMenuItem2, { onSelect: () => {
    window.open(href, "_blank", "noopener,noreferrer");
  }, className: MENU_ITEM }, /* @__PURE__ */ React.createElement(Icon, { d: ICONS.external }), t("openOnGitHub")), pr && issue.todo?.pr && /* @__PURE__ */ React.createElement(DropdownMenuItem2, { onSelect: () => {
    window.open(pr, "_blank", "noopener,noreferrer");
  }, className: MENU_ITEM }, /* @__PURE__ */ React.createElement(Icon, { d: ICONS.pull }), t("openPullRequest", { number: issue.todo.pr.number })), /* @__PURE__ */ React.createElement(DropdownMenuItem2, { "data-menu-copy": "", onSelect: onCopy, className: MENU_ITEM }, /* @__PURE__ */ React.createElement(Icon, { d: ICONS.copy }), t("copyLink")), !imported && /* @__PURE__ */ React.createElement(DropdownMenuItem2, { "data-menu-dismiss": "", onSelect: onDismiss, className: MENU_ITEM }, /* @__PURE__ */ React.createElement(Icon, { d: ICONS.hide }), t("dismiss")))));
}
function Empty({ text }) {
  return /* @__PURE__ */ React.createElement("div", { className: "flex flex-col items-center justify-center gap-2 py-6" }, /* @__PURE__ */ React.createElement(Icon, { d: ICONS.issue, className: "size-4 text-muted-foreground/60" }), /* @__PURE__ */ React.createElement("span", { "data-issues-empty": "", className: "text-center text-[12.5px] text-muted-foreground" }, text));
}
var lastRead = /* @__PURE__ */ new Map();
var lastTry = /* @__PURE__ */ new Map();
var signalListeners = /* @__PURE__ */ new Set();
function useIssuesSignal(project, onChange) {
  const latest = useRef(onChange);
  latest.current = onChange;
  useEffect(() => {
    if (!project) return void 0;
    const listen = (signal) => {
      if (signal.project === project) latest.current();
    };
    signalListeners.add(listen);
    return () => {
      signalListeners.delete(listen);
    };
  }, [project]);
}
async function setEnabled(api, project, enabled) {
  const out = await call(api, "project", { method: "PUT", body: { project, enabled } });
  if (out.ok) lastTry.delete(project);
  return out.ok ? null : errorKey(out.code);
}
function IssuesWidget({ api, handle, className }) {
  const { project } = ui.useGitStackProject();
  const { openTodo, todoModal } = ui.useTodoOpener();
  const [load, setLoad] = useState({ kind: "idle" });
  const [busy, setBusy] = useState(null);
  const [notice, setNotice] = useState(null);
  const [opened, setOpened] = useState(null);
  const [reviewing, setReviewing] = useState(false);
  const front = ui.useWidgetInFront();
  const frontNow = useRef(front);
  frontNow.current = front;
  const reload = useCallback(async (quiet = false) => {
    if (!project) {
      setLoad({ kind: "idle" });
      return;
    }
    if (!quiet) setLoad({ kind: "loading" });
    const out = await call(api, `candidates?${query(project)}`);
    const at = Date.now();
    if (out.ok) lastRead.set(project, { list: out.value, at });
    lastTry.set(project, { at, code: out.ok ? null : out.code });
    setLoad(out.ok ? { kind: "ready", list: out.value } : { kind: "error", code: out.code });
  }, [api, project]);
  useEffect(() => {
    setNotice(null);
    const known = project ? lastRead.get(project) : void 0;
    const tried = project ? lastTry.get(project) : void 0;
    if (known) setLoad({ kind: "ready", list: known.list });
    else if (tried?.code !== void 0 && tried.code !== null) setLoad({ kind: "error", code: tried.code });
    if (shouldRead(frontNow.current, tried?.at ?? null, Date.now(), tried?.code ?? null)) void reload(!!known);
  }, [reload, project]);
  const wasFront = useRef(front);
  useEffect(() => {
    if (front && !wasFront.current) void reload(true);
    wasFront.current = front;
  }, [front, reload]);
  useEffect(() => {
    if (front || !project) return;
    const timer = setInterval(() => {
      const tried = lastTry.get(project);
      if (shouldRead(false, tried?.at ?? null, Date.now(), tried?.code ?? null)) void reload(true);
    }, HIDDEN_LIST_CHECK_MS);
    return () => clearInterval(timer);
  }, [front, project, reload]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4e3);
    return () => clearTimeout(timer);
  }, [notice]);
  useIssuesSignal(project, () => {
    void reload(true);
  });
  const importIssue = useCallback(async (number) => {
    if (!project) return { code: null };
    setBusy(number);
    const out = await call(api, "import", { method: "POST", body: { project, issue: number } });
    setBusy(null);
    if (!out.ok) {
      setNotice({ text: t(errorKey(out.code)), tone: "error" });
      return { code: out.code };
    }
    setNotice({ text: t(out.value.created ? "notice.imported" : "notice.known", { id: out.value.todo.id }), tone: "info" });
    void reload(true);
    return { id: out.value.todo.id, status: "open", progress: null, pr: null };
  }, [api, project, reload]);
  const importAndPlan = useCallback(async (number) => {
    const out = await importIssue(number);
    if ("id" in out) openTodo(out.id);
  }, [importIssue, openTodo]);
  const switchOn = async () => {
    if (!project) return;
    const refused = await setEnabled(api, project, true);
    if (refused) setNotice({ text: t(refused), tone: "error" });
    else void reload();
  };
  const dismiss = async (number, title) => {
    if (!project) return;
    const out = await call(api, "dismiss", { method: "POST", body: { project, issue: number, title } });
    setNotice(out.ok ? { text: t("notice.dismissed", { number }), tone: "info" } : { text: t(errorKey(out.code)), tone: "error" });
    if (out.ok) void reload(true);
  };
  const copyLink = async (url) => {
    setNotice(await copy(url) ? { text: t("notice.copied"), tone: "info" } : { text: t("notice.copyFailed"), tone: "error" });
  };
  const issues = useMemo(() => load.kind === "ready" ? sortCandidates(load.list.issues) : [], [load]);
  const enabled = load.kind !== "ready" || isEnabled(load.list);
  const hidden = load.kind === "ready" ? load.list.hidden : 0;
  const left = load.kind === "ready" && enabled ? toImport(load.list.issues) : null;
  const countOnTab = ui.useWidgetCount(left);
  const subtitle = left !== null && !countOnTab ? String(left) : void 0;
  const refreshInMenu = ui.useWidgetMenu(useMemo(() => project ? [{
    key: "refresh",
    label: t("refresh"),
    icon: /* @__PURE__ */ React.createElement(Icon, { d: ICONS.refresh }),
    onSelect: () => {
      void reload();
    }
  }] : [], [project, reload]));
  const actions = /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(GitStackProjectPicker2, { none: t("chooseProjectOption"), label: t("selectProject"), className: "max-w-[8rem]" }), project && enabled && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { type: "button", "data-issues-add": "", onClick: () => setOpened({ lookup: true }), title: t("importByNumber"), "aria-label": t("importByNumber"), className: ICON_BUTTON }, /* @__PURE__ */ React.createElement(Icon, { d: ICONS.plus })), !refreshInMenu && /* @__PURE__ */ React.createElement("button", { type: "button", "data-issues-refresh": "", onClick: () => void reload(), disabled: load.kind === "loading", title: t("refresh"), "aria-label": t("refresh"), className: ICON_BUTTON }, /* @__PURE__ */ React.createElement(Icon, { d: ICONS.refresh }))), handle);
  return /* @__PURE__ */ React.createElement(
    Tile2,
    {
      title: t("widget.title"),
      subtitle,
      className: cn2(ui.HUD_SURFACE, className),
      bodyClassName: "px-1.5 pb-3 pt-1",
      actions
    },
    notice && /* @__PURE__ */ React.createElement("p", { "data-issues-notice": notice.tone, role: "status", className: cn2("px-1 pb-1 text-[11px]", notice.tone === "error" ? "text-red-600 dark:text-red-400" : "text-muted-foreground") }, notice.text),
    !project ? /* @__PURE__ */ React.createElement(Empty, { text: t("chooseProject") }) : load.kind === "loading" || load.kind === "idle" ? /* @__PURE__ */ React.createElement(Empty, { text: t("loading") }) : load.kind === "error" ? /* @__PURE__ */ React.createElement(Empty, { text: t(errorKey(load.code)) }) : !enabled ? /* @__PURE__ */ React.createElement("div", { "data-issues-off": "", className: "flex flex-col items-center justify-center gap-2 py-6" }, /* @__PURE__ */ React.createElement(Icon, { d: ICONS.power, className: "size-4 text-muted-foreground/60" }), /* @__PURE__ */ React.createElement("span", { className: "text-center text-[12.5px] text-muted-foreground" }, t("off")), /* @__PURE__ */ React.createElement(Button2, { type: "button", variant: "outline", size: "sm", onClick: () => {
      void switchOn();
    } }, /* @__PURE__ */ React.createElement("span", { "data-issues-switch-on": "" }, t("switchOn")))) : issues.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: t("empty", { label: load.kind === "ready" ? load.list.label : "" }) }) : /* @__PURE__ */ React.createElement("ul", { "data-issues-list": "", className: "flex flex-col gap-1" }, issues.map((issue) => /* @__PURE__ */ React.createElement(
      IssueRow,
      {
        key: issue.number,
        issue,
        busy: busy === issue.number,
        onImport: () => {
          void importIssue(issue.number);
        },
        onImportAndPlan: () => {
          void importAndPlan(issue.number);
        },
        onOpenTodo: openTodo,
        onRead: () => setOpened({ number: issue.number }),
        onCopy: () => {
          void copyLink(issue.url);
        },
        onDismiss: () => {
          void dismiss(issue.number, issue.title);
        }
      }
    ))),
    project && enabled && hidden > 0 && /* @__PURE__ */ React.createElement("div", { "data-issues-hidden": "", className: "flex items-center justify-between gap-2 px-1 pt-2 text-[11px] text-muted-foreground" }, /* @__PURE__ */ React.createElement("span", { className: "tabular-nums" }, t("hiddenCount", { count: hidden })), /* @__PURE__ */ React.createElement("button", { type: "button", "data-issues-review": "", onClick: () => setReviewing(true), className: "rounded-md px-1.5 py-0.5 font-medium text-foreground/80 outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring" }, t("reviewHidden"))),
    reviewing && project && /* @__PURE__ */ React.createElement(HiddenDialog, { api, project, onClose: () => setReviewing(false), onChanged: () => {
      void reload(true);
    } }),
    opened && project && /* @__PURE__ */ React.createElement(
      IssueDialog,
      {
        api,
        project,
        repo: load.kind === "ready" ? load.list.repo : null,
        opened,
        onImport: importIssue,
        onImportAndPlan: async (number) => {
          const out = await importIssue(number);
          if ("id" in out) {
            setOpened(null);
            openTodo(out.id);
          }
          return out;
        },
        onOpenTodo: (id) => {
          setOpened(null);
          openTodo(id);
        },
        onClose: () => setOpened(null)
      }
    ),
    todoModal
  );
}
function Row({ label, children }) {
  return /* @__PURE__ */ React.createElement("div", { className: "flex min-w-0 items-baseline justify-between gap-3 rounded-md bg-background/60 px-3 py-2 text-xs" }, /* @__PURE__ */ React.createElement("dt", { className: "shrink-0 text-muted-foreground" }, label), /* @__PURE__ */ React.createElement("dd", { className: "min-w-0 truncate text-right" }, children));
}
function IssueDialog({ api, project, repo, opened, onImport, onImportAndPlan, onOpenTodo, onClose }) {
  const lookup = "lookup" in opened;
  const [typed, setTyped] = useState("");
  const [problem, setProblem] = useState(null);
  const [read, setRead] = useState({ kind: "idle" });
  const [importing, setImporting] = useState(false);
  const readIssue = useCallback(async (number) => {
    setRead({ kind: "loading" });
    const out = await call(api, `issue?${query(project, { issue: String(number) })}`);
    setRead(out.ok ? { kind: "ready", issue: out.value } : { kind: "error", text: t(errorKey(out.code)) });
  }, [api, project]);
  useEffect(() => {
    if ("number" in opened) void readIssue(opened.number);
  }, [opened, readIssue]);
  const submitLookup = () => {
    const parsed = parseIssueInput(typed, repo);
    if ("problem" in parsed) {
      setProblem(t(`problem.${parsed.problem}`, { repo: repo ?? "" }));
      return;
    }
    setProblem(null);
    void readIssue(parsed.number);
  };
  const issue = read.kind === "ready" ? read.issue : null;
  const closed = issue?.state === "closed";
  const runImport = async (plan = false) => {
    if (!issue) return;
    setImporting(true);
    const out = await (plan ? onImportAndPlan : onImport)(issue.number);
    setImporting(false);
    if ("id" in out) setRead({ kind: "ready", issue: { ...issue, todo: out } });
    else setRead({ kind: "error", text: t(errorKey(out.code)) });
  };
  const href = safeHref(issue?.url);
  return /* @__PURE__ */ React.createElement(Dialog2, { open: true, onOpenChange: (open) => {
    if (!open) onClose();
  } }, /* @__PURE__ */ React.createElement(DialogContent2, { "data-issue-dialog": "", className: "flex max-h-[85vh] max-w-[900px] flex-col gap-3 overflow-hidden" }, /* @__PURE__ */ React.createElement(DialogTitle2, { className: "flex min-w-0 flex-wrap items-center gap-2 text-sm" }, /* @__PURE__ */ React.createElement(Icon, { d: ICONS.issue, className: "size-4 shrink-0 text-muted-foreground" }), /* @__PURE__ */ React.createElement("span", { "data-issue-title": "", className: "min-w-0 truncate" }, issue ? issue.title : t("dialog.lookupTitle")), issue && /* @__PURE__ */ React.createElement("span", { className: cn2(CHIP, "bg-foreground/[0.06] text-muted-foreground") }, meta(issue.number, issue.author)), issue && /* @__PURE__ */ React.createElement(LabelChips, { labels: issue.labels })), /* @__PURE__ */ React.createElement(DialogDescription2, { className: "sr-only" }, t("dialog.text")), lookup && /* @__PURE__ */ React.createElement("div", { className: "flex items-end gap-2" }, /* @__PURE__ */ React.createElement("div", { className: "flex min-w-0 flex-1 flex-col gap-1" }, /* @__PURE__ */ React.createElement(Label2, { htmlFor: "github-issues-lookup", className: "text-[11.5px] text-muted-foreground" }, t("dialog.lookupLabel")), /* @__PURE__ */ React.createElement(
    Input2,
    {
      id: "github-issues-lookup",
      value: typed,
      autoFocus: true,
      maxLength: 300,
      placeholder: t("dialog.lookupPlaceholder"),
      "aria-invalid": problem !== null,
      onChange: (e) => {
        setTyped(e.target.value);
        setProblem(null);
      },
      onKeyDown: (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          submitLookup();
        }
      }
    }
  )), /* @__PURE__ */ React.createElement(Button2, { type: "button", variant: "outline", onClick: submitLookup, disabled: read.kind === "loading", className: "shrink-0" }, read.kind === "loading" ? t("dialog.reading") : t("dialog.read"))), problem && /* @__PURE__ */ React.createElement("p", { "data-issue-problem": "", className: "text-[11.5px] text-red-600 dark:text-red-400" }, problem), (issue || read.kind === "loading" || read.kind === "error") && /* @__PURE__ */ React.createElement("div", { className: "grid min-h-0 flex-1 grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_19rem]" }, /* @__PURE__ */ React.createElement("section", { className: cn2(ISLAND, "flex min-h-0 min-w-0 flex-col gap-2 p-3"), "aria-label": t("dialog.text") }, /* @__PURE__ */ React.createElement("h3", { className: "text-[11.5px] font-medium text-muted-foreground" }, t("dialog.text")), read.kind === "loading" ? /* @__PURE__ */ React.createElement("p", { className: "text-xs text-muted-foreground" }, t("loading")) : read.kind === "error" ? /* @__PURE__ */ React.createElement("p", { "data-issue-error": "", className: "text-xs text-red-600 dark:text-red-400" }, read.text) : issue && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { "data-issue-body": "", className: "scrollbar-thin max-h-[45vh] overflow-y-auto whitespace-pre-wrap break-words rounded-md bg-background/60 px-3 py-2 text-[12.5px] leading-relaxed" }, issue.body.trim() ? issue.body : /* @__PURE__ */ React.createElement("span", { className: "text-muted-foreground" }, t("dialog.noText"))), issue.truncated && /* @__PURE__ */ React.createElement("p", { className: "text-[11px] text-muted-foreground" }, t("dialog.cut")))), issue && /* @__PURE__ */ React.createElement("section", { className: cn2(ISLAND, "flex min-w-0 flex-col gap-2 p-3"), "aria-label": t("dialog.importSection") }, /* @__PURE__ */ React.createElement("h3", { className: "text-[11.5px] font-medium text-muted-foreground" }, t("dialog.importSection")), /* @__PURE__ */ React.createElement("dl", { className: "flex flex-col gap-2" }, /* @__PURE__ */ React.createElement(Row, { label: t("dialog.project") }, project), /* @__PURE__ */ React.createElement(Row, { label: t("dialog.link") }, href ? /* @__PURE__ */ React.createElement("a", { href, target: "_blank", rel: "noopener noreferrer", className: "text-primary underline-offset-2 hover:underline" }, `github \xB7 ${issue.repo}#${issue.number}`) : `github \xB7 ${issue.repo}#${issue.number}`), closed && /* @__PURE__ */ React.createElement(Row, { label: t("dialog.state") }, t("dialog.stateClosed")), issue.todo && /* @__PURE__ */ React.createElement(Row, { label: t("chip.todo") }, /* @__PURE__ */ React.createElement("span", { className: cn2(CHIP, TODO_TONE) }, `#${issue.todo.id}`))))), /* @__PURE__ */ React.createElement("div", { className: "flex flex-wrap items-center justify-end gap-2" }, /* @__PURE__ */ React.createElement(Button2, { type: "button", variant: "ghost", size: "sm", onClick: onClose }, t("dialog.close")), issue?.todo ? /* @__PURE__ */ React.createElement(Button2, { type: "button", size: "sm", onClick: () => onOpenTodo(issue.todo.id) }, /* @__PURE__ */ React.createElement("span", { "data-issue-dialog-open": "", className: "inline-flex items-center gap-1.5" }, /* @__PURE__ */ React.createElement(Icon, { d: ICONS.todo }), t("openTodo"))) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
    Button2,
    {
      type: "button",
      variant: "secondary",
      size: "sm",
      onClick: () => {
        void runImport(true);
      },
      disabled: !issue || closed || importing,
      title: closed ? t("dialog.closedHint") : t("planHint")
    },
    /* @__PURE__ */ React.createElement("span", { "data-issue-dialog-plan": "", className: "inline-flex items-center gap-1.5" }, /* @__PURE__ */ React.createElement(Icon, { d: ICONS.plan }), t("importAndPlan"))
  ), /* @__PURE__ */ React.createElement(
    Button2,
    {
      type: "button",
      size: "sm",
      onClick: () => {
        void runImport();
      },
      disabled: !issue || closed || importing,
      title: closed ? t("dialog.closedHint") : void 0
    },
    /* @__PURE__ */ React.createElement("span", { "data-issue-dialog-import": "", className: "inline-flex items-center gap-1.5" }, /* @__PURE__ */ React.createElement(Icon, { d: ICONS.import }), importing ? t("importing") : t("import"))
  )))));
}
function HiddenDialog({ api, project, onClose, onChanged }) {
  const [load, setLoad] = useState({ kind: "loading" });
  const [busy, setBusy] = useState(null);
  const [notice, setNotice] = useState(null);
  useEffect(() => {
    let live = true;
    void call(api, `hidden?${query(project)}`).then((out) => {
      if (live) setLoad(out.ok ? { kind: "ready", issues: out.value.issues } : { kind: "error", text: t(errorKey(out.code)) });
    });
    return () => {
      live = false;
    };
  }, [api, project]);
  const show = async (number) => {
    setBusy(number);
    const out = await call(api, "dismiss", { method: "POST", body: { project, issue: number, hidden: false } });
    setBusy(null);
    if (!out.ok) {
      setNotice({ text: t(errorKey(out.code)), tone: "error" });
      return;
    }
    setLoad((prev) => prev.kind === "ready" ? { kind: "ready", issues: prev.issues.filter((i) => i.number !== number) } : prev);
    setNotice({ text: t("hidden.shown", { number }), tone: "info" });
    onChanged();
  };
  return /* @__PURE__ */ React.createElement(Dialog2, { open: true, onOpenChange: (open) => {
    if (!open) onClose();
  } }, /* @__PURE__ */ React.createElement(DialogContent2, { "data-issues-hidden-dialog": "", className: "flex max-h-[80vh] max-w-[560px] flex-col gap-3 overflow-hidden" }, /* @__PURE__ */ React.createElement(DialogTitle2, { className: "text-sm" }, t("hidden.title", { project })), /* @__PURE__ */ React.createElement(DialogDescription2, { className: "text-[11.5px] text-muted-foreground" }, t("hidden.description")), notice && /* @__PURE__ */ React.createElement("p", { role: "status", className: cn2("text-[11px]", notice.tone === "error" ? "text-red-600 dark:text-red-400" : "text-muted-foreground") }, notice.text), load.kind === "loading" ? /* @__PURE__ */ React.createElement("p", { className: "text-xs text-muted-foreground" }, t("loading")) : load.kind === "error" ? /* @__PURE__ */ React.createElement("p", { className: "text-xs text-red-600 dark:text-red-400" }, load.text) : load.issues.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: t("hidden.empty") }) : /* @__PURE__ */ React.createElement("ul", { "data-issues-hidden-list": "", className: cn2(ISLAND, "scrollbar-thin flex min-h-0 flex-col gap-1 overflow-y-auto p-1.5") }, load.issues.map((issue) => {
    const href = safeHref(issue.url);
    return /* @__PURE__ */ React.createElement("li", { key: issue.number, "data-hidden-row": String(issue.number), className: "flex items-center gap-1 rounded-lg bg-background/60 py-2 pl-2.5 pr-1" }, /* @__PURE__ */ React.createElement("div", { className: "min-w-0 flex-1" }, /* @__PURE__ */ React.createElement("div", { className: "truncate text-[12.5px] font-medium text-foreground", title: issue.title ?? void 0 }, issue.title ?? t("hidden.untitled", { number: issue.number })), /* @__PURE__ */ React.createElement("div", { className: "text-[11px] tabular-nums text-muted-foreground" }, `#${issue.number}`)), href && /* @__PURE__ */ React.createElement("a", { href, target: "_blank", rel: "noopener noreferrer", title: t("openOnGitHub"), "aria-label": t("openOnGitHub"), className: ICON_BUTTON }, /* @__PURE__ */ React.createElement(Icon, { d: ICONS.external })), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        "data-hidden-show": String(issue.number),
        onClick: () => {
          void show(issue.number);
        },
        disabled: busy === issue.number,
        title: t("hidden.show"),
        "aria-label": t("hidden.show"),
        className: PRIMARY_ICON_BUTTON
      },
      /* @__PURE__ */ React.createElement(Icon, { d: ICONS.show })
    ));
  })), /* @__PURE__ */ React.createElement("div", { className: "flex justify-end" }, /* @__PURE__ */ React.createElement(Button2, { type: "button", variant: "ghost", size: "sm", onClick: onClose }, t("dialog.close")))));
}
function SettingsRow({ api }) {
  const settings = ui.useProjectSettings();
  const project = settings?.project ?? null;
  const [state, setState] = useState({ kind: "loading" });
  const [editing, setEditing] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const reload = useCallback(async () => {
    if (!project) {
      setState({ kind: "hidden" });
      return;
    }
    const out = await call(api, `project?${query(project)}`);
    if (!out.ok) {
      setState({ kind: "hidden" });
      return;
    }
    setState({ kind: "ready", label: out.value, count: null });
    if (!isEnabled(out.value)) return;
    const list = await call(api, `candidates?${query(project)}`);
    if (list.ok) setState({ kind: "ready", label: out.value, count: toImport(list.value.issues) });
  }, [api, project]);
  useEffect(() => {
    void reload();
  }, [reload]);
  useIssuesSignal(project, () => {
    void reload();
  });
  const useDefault = async () => {
    if (!project) return;
    const out = await call(api, "project", { method: "PUT", body: { project, label: null } });
    if (out.ok) void reload();
  };
  const toggle = async (on) => {
    if (!project) return;
    if (!await setEnabled(api, project, on)) void reload();
  };
  if (state.kind !== "ready" || !project) return null;
  const { label, count } = state;
  const enabled = isEnabled(label);
  const status = !enabled ? t("settings.statusOff", { label: label.label }) : count === null ? t("settings.statusNoCount", { label: label.label }) : t("settings.status", { label: label.label, count });
  return /* @__PURE__ */ React.createElement("div", { "data-issues-settings": project, className: "flex min-w-0 items-center gap-2 rounded-md px-2.5 py-2" }, /* @__PURE__ */ React.createElement("div", { className: "min-w-0 flex-1" }, /* @__PURE__ */ React.createElement("div", { className: "text-[12.5px] font-medium text-foreground" }, t("settings.title")), /* @__PURE__ */ React.createElement("div", { "data-issues-settings-status": "", className: "truncate text-[11px] text-muted-foreground" }, status)), /* @__PURE__ */ React.createElement(Button2, { type: "button", variant: "outline", size: "sm", onClick: () => setEditing(true), className: "shrink-0" }, /* @__PURE__ */ React.createElement("span", { "data-issues-configure": "" }, t("settings.configure"))), /* @__PURE__ */ React.createElement(DropdownMenu2, { modal: false }, /* @__PURE__ */ React.createElement(DropdownMenuTrigger2, { asChild: true }, /* @__PURE__ */ React.createElement("button", { type: "button", "data-issues-settings-more": "", title: t("more"), "aria-label": t("more"), className: ICON_BUTTON }, /* @__PURE__ */ React.createElement(Icon, { d: ICONS.more }))), /* @__PURE__ */ React.createElement(DropdownMenuContent2, { sideOffset: 6, align: "end", className: MENU }, /* @__PURE__ */ React.createElement(NativeViewCover2, null), /* @__PURE__ */ React.createElement(DropdownMenuItem2, { "data-menu-toggle": enabled ? "off" : "on", onSelect: () => {
    void toggle(!enabled);
  }, className: MENU_ITEM }, /* @__PURE__ */ React.createElement(Icon, { d: ICONS.power }), t(enabled ? "settings.switchOff" : "settings.switchOn")), label.hidden > 0 && /* @__PURE__ */ React.createElement(DropdownMenuItem2, { "data-menu-review-hidden": "", onSelect: () => setReviewing(true), className: MENU_ITEM }, /* @__PURE__ */ React.createElement(Icon, { d: ICONS.show }), t("settings.reviewHidden", { count: label.hidden })), label.custom && /* @__PURE__ */ React.createElement(DropdownMenuItem2, { "data-menu-default-label": "", onSelect: () => {
    void useDefault();
  }, className: MENU_ITEM }, /* @__PURE__ */ React.createElement(Icon, { d: ICONS.refresh }), t("settings.useDefault")))), reviewing && /* @__PURE__ */ React.createElement(HiddenDialog, { api, project, onClose: () => setReviewing(false), onChanged: () => {
    void reload();
  } }), editing && /* @__PURE__ */ React.createElement(LabelDialog, { api, project, current: label.label, onClose: () => setEditing(false), onSaved: () => {
    setEditing(false);
    void reload();
  } }));
}
function LabelDialog({ api, project, current, onClose, onSaved }) {
  const [value, setValue] = useState(current);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const problem = labelProblem(value);
  const save = async () => {
    if (problem) return;
    setSaving(true);
    const out = await call(api, "project", { method: "PUT", body: { project, label: value.trim() } });
    setSaving(false);
    if (out.ok) onSaved();
    else setError(t(errorKey(out.code)));
  };
  return /* @__PURE__ */ React.createElement(Dialog2, { open: true, onOpenChange: (open) => {
    if (!open) onClose();
  } }, /* @__PURE__ */ React.createElement(DialogContent2, { "data-issues-label-dialog": "", className: "max-w-[460px]" }, /* @__PURE__ */ React.createElement(DialogTitle2, { className: "text-sm" }, t("settings.dialogTitle", { project })), /* @__PURE__ */ React.createElement(DialogDescription2, { className: "sr-only" }, t("settings.label")), /* @__PURE__ */ React.createElement("div", { className: "flex flex-col gap-1.5" }, /* @__PURE__ */ React.createElement(Label2, { htmlFor: "github-issues-label", className: "text-[11.5px] text-muted-foreground" }, t("settings.label")), /* @__PURE__ */ React.createElement(
    Input2,
    {
      id: "github-issues-label",
      value,
      autoFocus: true,
      maxLength: 60,
      "aria-invalid": problem !== null && value !== "",
      onChange: (e) => {
        setValue(e.target.value);
        setError(null);
      },
      onKeyDown: (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          void save();
        }
      }
    }
  ), problem && value !== "" && /* @__PURE__ */ React.createElement("p", { className: "text-[11.5px] text-red-600 dark:text-red-400" }, t(`labelProblem.${problem}`)), error && /* @__PURE__ */ React.createElement("p", { className: "text-[11.5px] text-red-600 dark:text-red-400" }, error)), /* @__PURE__ */ React.createElement("div", { className: "flex justify-end gap-2" }, /* @__PURE__ */ React.createElement(Button2, { type: "button", variant: "ghost", size: "sm", onClick: onClose }, t("settings.cancel")), /* @__PURE__ */ React.createElement(Button2, { type: "button", size: "sm", onClick: () => {
    void save();
  }, disabled: !!problem || saving }, /* @__PURE__ */ React.createElement("span", { "data-issues-label-save": "" }, saving ? t("settings.saving") : t("settings.save"))))));
}
function apply(ctx) {
  const api = (path, init) => ctx.api(path, init);
  const Widget = (props) => /* @__PURE__ */ React.createElement(IssuesWidget, { api, ...props });
  const Settings = () => /* @__PURE__ */ React.createElement(SettingsRow, { api });
  const disposers = [
    ctx.slots.register({
      slot: "cockpit.widget",
      key: "issues",
      widget: {
        title: t("widget.title"),
        description: t("widget.description"),
        icon: ISSUES_PICTO,
        // Its count stays on its tab ("Issues 2") while another tab is in front.
        liveCount: true,
        zone: "droite",
        frame: "none",
        height: 320,
        minHeight: 160
      }
    }, Widget),
    ctx.slots.register({ slot: "project.settings" }, Settings),
    // An imported idea moved elsewhere: the list read before is stale.
    ctx.realtime.subscribe("issues", (payload) => {
      const signal = issuesSignal(payload);
      if (!signal) return;
      lastRead.delete(signal.project);
      lastTry.delete(signal.project);
      for (const listen of signalListeners) listen(signal);
    }),
    // Another account's issues are not this one's: a tab remounted within the
    // minute must read its own. Client API 20; absent from an older host,
    // where the manifest's 19 still loads this half.
    typeof ui.onAccountChange === "function" ? ui.onAccountChange(() => {
      lastRead.clear();
      lastTry.clear();
    }) : () => {
    }
  ];
  return () => {
    for (const dispose of disposers.reverse()) dispose();
  };
}
export {
  apply
};
