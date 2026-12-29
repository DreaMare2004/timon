// src/page.tsx
import { createElement, Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Badge, mdToSafeHtml, responseErrorMessage, sharedGet, toast, useAgentLabels, useSearchParams } from "@timon/system";
import {
  apiErrorMessage,
  Button,
  cn,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  formatDateTime,
  formatRelativeTime
} from "@timon/ui";

// src/strings.ts
import { createTranslator } from "@timon/ui";

// locales/de.json
var de_default = {
  ui: {
    saveError: "{title} konnte nicht gespeichert werden: {error}",
    title: "Gedächtnis",
    dashboard: "Übersicht",
    browse: "Durchsuchen",
    loading: "Wird geladen…",
    curationRun: "Kuratierungslauf",
    decisionsRun: "{count, plural, one {# Entscheidung} other {# Entscheidungen}} · Lauf {run}",
    detailError: "Details konnten nicht geladen werden",
    noAudit: "Kein Eintrag für diesen Lauf.",
    reverted: "rückgängig gemacht",
    noCandidateText: "(kein Text — siehe die Zielregel)",
    textDeletedWithRule: "Text mit der Regel gelöscht",
    action: {
      new: "+ hinzugefügt",
      merge: "⧉ zusammengeführt",
      supersede: "↻ ersetzt",
      reject: "✕ abgelehnt",
      archive: "⌁ archiviert",
      rescope: "⇄ Geltungsbereich geändert",
      retier: "★ Stufe geändert",
      manual_delete: "− gelöscht"
    },
    facts: "Fakten",
    pitfalls: "Fallstricke",
    pending: "Ausstehend",
    projects: "Projekte",
    agents: "Agenten",
    pendingPromotions: "Ausstehende Aufstiege",
    noProposals: "Keine ausstehenden Vorschläge.",
    latestRuns: "Letzte Kuratierungsläufe",
    noRuns: "Keine aufgezeichneten Läufe.",
    promote: "Befördern",
    reject: "Ablehnen",
    rejected: "Abgelehnt",
    promoted: "Befördert → {target}",
    projectFile: "Projektdatei",
    target: "Ziel",
    noProjects: "Keine Projekte.",
    noAgents: "Keine Agenten.",
    chooseProject: "Wähle ein Projekt.",
    chooseAgent: "Wähle einen Agenten.",
    permanentInstructions: "Dauerhafte Anweisungen (immer injiziert)",
    technicalDecisions: "Technische Entscheidungen",
    editorPlaceholder: "Keine {file} für {slug}. Schreibe dauerhafte Regeln — sie werden in jeden Agenten des Projekts injiziert.",
    noCapturedMemory: "Kein Gedächtnis für {agent} erfasst (mindestens 3 Turns, und die Erfassung muss aktiviert sein).",
    injectedPitfalls: "Injizierte Fallstricke (pieges.md)",
    saving: "wird gespeichert…",
    saved: "gespeichert ✓",
    saveFailed: "fehlgeschlagen",
    readFailed: "konnte nicht gelesen werden: Es wird nichts gespeichert",
    retryRead: "Erneut versuchen",
    conflict: "seit dem Öffnen anderswo geändert (ein anderes Fenster oder ein Agent): Dein Text bleibt hier, ist aber nicht gespeichert",
    conflictReload: "Andere Version laden",
    conflictOverwrite: "Mit meiner überschreiben",
    browseByProject: "Nach Projekt durchsuchen",
    scopeOf: "Geltungsbereich {scope}",
    kind: {
      decision: "Entscheidung",
      pitfall: "Fallstrick",
      preference: "Vorliebe"
    },
    kinds: {
      decision: "Entscheidungen",
      pitfall: "Fallstricke",
      preference: "Vorlieben"
    }
  }
};

// locales/en.json
var en_default = {
  ui: {
    saveError: "Could not save {title}: {error}",
    title: "Memory",
    dashboard: "Dashboard",
    browse: "Browse",
    loading: "Loading…",
    curationRun: "Curation run",
    decisionsRun: "{count, plural, one {# decision} other {# decisions}} · run {run}",
    detailError: "Could not load details",
    noAudit: "No record for this run.",
    reverted: "reverted",
    noCandidateText: "(no text — see the targeted rule)",
    textDeletedWithRule: "Text deleted with the rule",
    action: {
      new: "+ added",
      merge: "⧉ merged",
      supersede: "↻ superseded",
      reject: "✕ rejected",
      archive: "⌁ archived",
      rescope: "⇄ rescoped",
      retier: "★ retiered",
      manual_delete: "− deleted"
    },
    facts: "Facts",
    pitfalls: "Pitfalls",
    pending: "Pending",
    projects: "Projects",
    agents: "Agents",
    pendingPromotions: "Pending promotions",
    noProposals: "No pending proposals.",
    latestRuns: "Latest curation runs",
    noRuns: "No recorded runs.",
    promote: "Promote",
    reject: "Reject",
    rejected: "Rejected",
    promoted: "Promoted → {target}",
    projectFile: "project file",
    target: "target",
    noProjects: "No projects.",
    noAgents: "No agents.",
    chooseProject: "Choose a project.",
    chooseAgent: "Choose an agent.",
    permanentInstructions: "Permanent instructions (always injected)",
    technicalDecisions: "Technical decisions",
    editorPlaceholder: "No {file} for {slug}. Write permanent rules — they will be injected into every project agent.",
    noCapturedMemory: "No memory captured for {agent} (at least 3 turns and capture must be enabled).",
    injectedPitfalls: "Injected pitfalls (pieges.md)",
    saving: "saving…",
    saved: "saved ✓",
    saveFailed: "failed",
    readFailed: "could not be read: nothing will be saved",
    retryRead: "Retry",
    conflict: "changed elsewhere since you opened it (another window or an agent): your text is kept here, not saved",
    conflictReload: "Load the other version",
    conflictOverwrite: "Overwrite it with mine",
    browseByProject: "Browse by project",
    scopeOf: "scope {scope}",
    kind: {
      decision: "decision",
      pitfall: "pitfall",
      preference: "preference"
    },
    kinds: {
      decision: "decisions",
      pitfall: "pitfalls",
      preference: "preferences"
    }
  }
};

// locales/es.json
var es_default = {
  ui: {
    saveError: "No se pudo guardar {title}: {error}",
    title: "Memoria",
    dashboard: "Panel",
    browse: "Explorar",
    loading: "Cargando…",
    curationRun: "Ejecución de curación",
    decisionsRun: "{count, plural, one {# decisión} other {# decisiones}} · ejecución {run}",
    detailError: "No se pudieron cargar los detalles",
    noAudit: "No hay registro de esta ejecución.",
    reverted: "revertido",
    noCandidateText: "(sin texto — consulta la regla afectada)",
    textDeletedWithRule: "Texto eliminado con la regla",
    action: {
      new: "+ añadida",
      merge: "⧉ fusionada",
      supersede: "↻ sustituida",
      reject: "✕ rechazada",
      archive: "⌁ archivada",
      rescope: "⇄ ámbito cambiado",
      retier: "★ nivel cambiado",
      manual_delete: "− eliminada"
    },
    facts: "Hechos",
    pitfalls: "Errores comunes",
    pending: "Pendientes",
    projects: "Proyectos",
    agents: "Agentes",
    pendingPromotions: "Promociones pendientes",
    noProposals: "No hay propuestas pendientes.",
    latestRuns: "Últimas ejecuciones de curación",
    noRuns: "No hay ejecuciones registradas.",
    promote: "Promover",
    reject: "Rechazar",
    rejected: "Rechazada",
    promoted: "Promovida → {target}",
    projectFile: "archivo del proyecto",
    target: "destino",
    noProjects: "No hay proyectos.",
    noAgents: "No hay agentes.",
    chooseProject: "Elige un proyecto.",
    chooseAgent: "Elige un agente.",
    permanentInstructions: "Instrucciones permanentes (siempre inyectadas)",
    technicalDecisions: "Decisiones técnicas",
    editorPlaceholder: "No hay {file} para {slug}. Escribe reglas permanentes: se inyectarán en todos los agentes del proyecto.",
    noCapturedMemory: "No se ha capturado memoria para {agent} (se necesitan al menos 3 turnos y la captura activada).",
    injectedPitfalls: "Errores comunes inyectados (pieges.md)",
    saving: "guardando…",
    saved: "guardado ✓",
    saveFailed: "error",
    readFailed: "no se pudo leer: no se guardará nada",
    retryRead: "Reintentar",
    conflict: "modificado en otro lugar desde que lo abriste (otra ventana o un agente): tu texto se conserva aquí, sin guardar",
    conflictReload: "Cargar la otra versión",
    conflictOverwrite: "Sobrescribirla con la mía",
    browseByProject: "Explorar por proyecto",
    scopeOf: "ámbito {scope}",
    kind: {
      decision: "decisión",
      pitfall: "error común",
      preference: "preferencia"
    },
    kinds: {
      decision: "decisiones",
      pitfall: "errores comunes",
      preference: "preferencias"
    }
  }
};

// locales/fr.json
var fr_default = {
  ui: {
    saveError: "Impossible d’enregistrer {title} : {error}",
    title: "Mémoire",
    dashboard: "Tableau de bord",
    browse: "Parcourir",
    loading: "Chargement…",
    curationRun: "Passe de curation",
    decisionsRun: "{count, plural, one {# décision} other {# décisions}} · run {run}",
    detailError: "Impossible de charger le détail",
    noAudit: "Aucune trace pour cette passe.",
    reverted: "annulée",
    noCandidateText: "(pas de texte — voir la règle visée)",
    textDeletedWithRule: "Texte effacé avec la règle",
    action: {
      new: "+ ajoutée",
      merge: "⧉ fusionnée",
      supersede: "↻ remplacée",
      reject: "✕ rejetée",
      archive: "⌁ archivée",
      rescope: "⇄ portée changée",
      retier: "★ niveau changé",
      manual_delete: "− supprimée"
    },
    facts: "Faits",
    pitfalls: "Pièges",
    pending: "À valider",
    projects: "Projets",
    agents: "Agents",
    pendingPromotions: "Promotions à valider",
    noProposals: "Aucune proposition en attente.",
    latestRuns: "Dernières passes de curation",
    noRuns: "Aucune passe enregistrée.",
    promote: "Promouvoir",
    reject: "Rejeter",
    rejected: "Rejeté",
    promoted: "Promu → {target}",
    projectFile: "fichier projet",
    target: "cible",
    noProjects: "Aucun projet.",
    noAgents: "Aucun agent.",
    chooseProject: "Choisis un projet.",
    chooseAgent: "Choisis un agent.",
    permanentInstructions: "Instructions permanentes (toujours injectées)",
    technicalDecisions: "Décisions techniques",
    editorPlaceholder: "Aucune {file} pour {slug}. Écris des règles permanentes — elles seront injectées dans chaque agent du projet.",
    noCapturedMemory: "Aucune mémoire capturée pour {agent} (il faut au moins 3 tours et la capture activée).",
    injectedPitfalls: "Pièges injectés (pieges.md)",
    saving: "enregistrement…",
    saved: "enregistré ✓",
    saveFailed: "échec",
    readFailed: "lecture impossible : rien ne sera enregistré",
    retryRead: "Réessayer",
    conflict: "modifié ailleurs depuis son ouverture (une autre fenêtre ou un agent) : ton texte reste ici, pas encore enregistré",
    conflictReload: "Charger l’autre version",
    conflictOverwrite: "La remplacer par la mienne",
    browseByProject: "Parcourir par projet",
    scopeOf: "portée {scope}",
    kind: {
      decision: "décision",
      pitfall: "piège",
      preference: "préférence"
    },
    kinds: {
      decision: "décisions",
      pitfall: "pièges",
      preference: "préférences"
    }
  }
};

// locales/it.json
var it_default = {
  ui: {
    saveError: "Impossibile salvare {title}: {error}",
    title: "Memoria",
    dashboard: "Dashboard",
    browse: "Esplora",
    loading: "Caricamento…",
    curationRun: "Esecuzione di curation",
    decisionsRun: "{count, plural, one {# decisione} other {# decisioni}} · esecuzione {run}",
    detailError: "Impossibile caricare i dettagli",
    noAudit: "Nessuna traccia per questa esecuzione.",
    reverted: "annullato",
    noCandidateText: "(nessun testo: vedi la regola interessata)",
    textDeletedWithRule: "Testo eliminato con la regola",
    action: {
      new: "+ aggiunta",
      merge: "⧉ unita",
      supersede: "↻ sostituita",
      reject: "✕ rifiutata",
      archive: "⌁ archiviata",
      rescope: "⇄ ambito cambiato",
      retier: "★ livello cambiato",
      manual_delete: "− eliminata"
    },
    facts: "Fatti",
    pitfalls: "Insidie",
    pending: "In attesa",
    projects: "Progetti",
    agents: "Agenti",
    pendingPromotions: "Promozioni in attesa",
    noProposals: "Nessuna proposta in attesa.",
    latestRuns: "Ultime esecuzioni di curation",
    noRuns: "Nessuna esecuzione registrata.",
    promote: "Promuovi",
    reject: "Rifiuta",
    rejected: "Rifiutato",
    promoted: "Promosso → {target}",
    projectFile: "file del progetto",
    target: "destinazione",
    noProjects: "Nessun progetto.",
    noAgents: "Nessun agente.",
    chooseProject: "Scegli un progetto.",
    chooseAgent: "Scegli un agente.",
    permanentInstructions: "Istruzioni permanenti (sempre iniettate)",
    technicalDecisions: "Decisioni tecniche",
    editorPlaceholder: "Nessun {file} per {slug}. Scrivi regole permanenti: verranno iniettate in ogni agente del progetto.",
    noCapturedMemory: "Nessuna memoria catturata per {agent} (servono almeno 3 turni e la cattura deve essere attiva).",
    injectedPitfalls: "Insidie iniettate (pieges.md)",
    saving: "salvataggio…",
    saved: "salvato ✓",
    saveFailed: "non riuscito",
    readFailed: "impossibile leggerlo: non verrà salvato nulla",
    retryRead: "Riprova",
    conflict: "modificato altrove da quando lo hai aperto (un’altra finestra o un agente): il tuo testo resta qui, non salvato",
    conflictReload: "Carica l’altra versione",
    conflictOverwrite: "Sovrascrivila con la mia",
    browseByProject: "Esplora per progetto",
    scopeOf: "ambito {scope}",
    kind: {
      decision: "decisione",
      pitfall: "insidia",
      preference: "preferenza"
    },
    kinds: {
      decision: "decisioni",
      pitfall: "insidie",
      preference: "preferenze"
    }
  }
};

// locales/ja.json
var ja_default = {
  ui: {
    saveError: "{title} を保存できませんでした: {error}",
    title: "メモリ",
    dashboard: "ダッシュボード",
    browse: "閲覧",
    loading: "読み込み中…",
    curationRun: "キュレーションの実行",
    decisionsRun: "決定 {count} 件 · 実行 {run}",
    detailError: "詳細を読み込めませんでした",
    noAudit: "この実行の記録はありません。",
    reverted: "元に戻し済み",
    noCandidateText: "(テキストなし — 対象のルールを参照)",
    textDeletedWithRule: "テキストはルールと一緒に削除されました",
    action: {
      new: "+ 追加",
      merge: "⧉ 統合",
      supersede: "↻ 置き換え",
      reject: "✕ 却下",
      archive: "⌁ アーカイブ",
      rescope: "⇄ スコープ変更",
      retier: "★ レベル変更",
      manual_delete: "− 削除"
    },
    facts: "事実",
    pitfalls: "落とし穴",
    pending: "保留中",
    projects: "プロジェクト",
    agents: "エージェント",
    pendingPromotions: "保留中の昇格",
    noProposals: "保留中の提案はありません。",
    latestRuns: "最新のキュレーション実行",
    noRuns: "記録された実行はありません。",
    promote: "昇格",
    reject: "却下",
    rejected: "却下済み",
    promoted: "昇格 → {target}",
    projectFile: "プロジェクトのファイル",
    target: "対象",
    noProjects: "プロジェクトはありません。",
    noAgents: "エージェントはいません。",
    chooseProject: "プロジェクトを選んでください。",
    chooseAgent: "エージェントを選んでください。",
    permanentInstructions: "恒久的な指示 (常に注入)",
    technicalDecisions: "技術的な決定",
    editorPlaceholder: "{slug} の {file} はありません。恒久的なルールを書いてください — プロジェクトのすべてのエージェントに注入されます。",
    noCapturedMemory: "{agent} について取り込まれたメモリはありません (3 ターン以上かつ取り込みが有効である必要があります)。",
    injectedPitfalls: "注入される落とし穴 (pieges.md)",
    saving: "保存中…",
    saved: "保存しました ✓",
    saveFailed: "失敗",
    readFailed: "読み込めませんでした。何も保存されません",
    retryRead: "再試行",
    conflict: "開いた後に別の場所（別のウィンドウまたはエージェント）で変更されました。入力した内容はここに残っていますが、保存されていません",
    conflictReload: "別のバージョンを読み込む",
    conflictOverwrite: "自分の内容で上書きする",
    browseByProject: "プロジェクトごとに閲覧",
    scopeOf: "スコープ {scope}",
    kind: {
      decision: "決定",
      pitfall: "落とし穴",
      preference: "好み"
    },
    kinds: {
      decision: "決定",
      pitfall: "落とし穴",
      preference: "好み"
    }
  }
};

// locales/ko.json
var ko_default = {
  ui: {
    saveError: "{title}을(를) 저장할 수 없습니다: {error}",
    title: "메모리",
    dashboard: "대시보드",
    browse: "둘러보기",
    loading: "불러오는 중…",
    curationRun: "큐레이션 실행",
    decisionsRun: "결정 {count}개 · 실행 {run}",
    detailError: "세부 정보를 불러올 수 없습니다",
    noAudit: "이 실행에 대한 기록이 없습니다.",
    reverted: "되돌림",
    noCandidateText: "(텍스트 없음 — 대상 규칙 참조)",
    textDeletedWithRule: "규칙과 함께 삭제된 텍스트",
    action: {
      new: "+ 추가됨",
      merge: "⧉ 병합됨",
      supersede: "↻ 대체됨",
      reject: "✕ 거부됨",
      archive: "⌁ 보관됨",
      rescope: "⇄ 범위 변경됨",
      retier: "★ 등급 변경됨",
      manual_delete: "− 삭제됨"
    },
    facts: "사실",
    pitfalls: "함정",
    pending: "대기 중",
    projects: "프로젝트",
    agents: "에이전트",
    pendingPromotions: "대기 중인 승격",
    noProposals: "대기 중인 제안이 없습니다.",
    latestRuns: "최근 큐레이션 실행",
    noRuns: "기록된 실행이 없습니다.",
    promote: "승격",
    reject: "거부",
    rejected: "거부됨",
    promoted: "승격됨 → {target}",
    projectFile: "프로젝트 파일",
    target: "대상",
    noProjects: "프로젝트가 없습니다.",
    noAgents: "에이전트가 없습니다.",
    chooseProject: "프로젝트를 선택하세요.",
    chooseAgent: "에이전트를 선택하세요.",
    permanentInstructions: "영구 지침 (항상 주입됨)",
    technicalDecisions: "기술적 결정",
    editorPlaceholder: "{slug}에 {file}이(가) 없습니다. 영구 규칙을 작성하세요 — 프로젝트의 모든 에이전트에 주입됩니다.",
    noCapturedMemory: "{agent}에 대해 수집된 메모리가 없습니다 (최소 3턴이 필요하며 수집이 켜져 있어야 함).",
    injectedPitfalls: "주입된 함정 (pieges.md)",
    saving: "저장 중…",
    saved: "저장됨 ✓",
    saveFailed: "실패",
    readFailed: "읽을 수 없습니다. 아무것도 저장되지 않습니다",
    retryRead: "다시 시도",
    conflict: "연 이후 다른 곳(다른 창 또는 에이전트)에서 변경되었습니다. 입력한 텍스트는 여기에 남아 있지만 저장되지 않았습니다",
    conflictReload: "다른 버전 불러오기",
    conflictOverwrite: "내 버전으로 덮어쓰기",
    browseByProject: "프로젝트별 둘러보기",
    scopeOf: "범위 {scope}",
    kind: {
      decision: "결정",
      pitfall: "함정",
      preference: "선호"
    },
    kinds: {
      decision: "결정",
      pitfall: "함정",
      preference: "선호"
    }
  }
};

// locales/nl.json
var nl_default = {
  ui: {
    saveError: "Kan {title} niet opslaan: {error}",
    title: "Geheugen",
    dashboard: "Dashboard",
    browse: "Bladeren",
    loading: "Laden…",
    curationRun: "Curatieronde",
    decisionsRun: "{count, plural, one {# beslissing} other {# beslissingen}} · ronde {run}",
    detailError: "Details konden niet worden geladen",
    noAudit: "Geen record voor deze ronde.",
    reverted: "teruggedraaid",
    noCandidateText: "(geen tekst — zie de beoogde regel)",
    textDeletedWithRule: "Tekst samen met de regel verwijderd",
    action: {
      new: "+ toegevoegd",
      merge: "⧉ samengevoegd",
      supersede: "↻ vervangen",
      reject: "✕ afgewezen",
      archive: "⌁ gearchiveerd",
      rescope: "⇄ bereik gewijzigd",
      retier: "★ niveau gewijzigd",
      manual_delete: "− verwijderd"
    },
    facts: "Feiten",
    pitfalls: "Valkuilen",
    pending: "In behandeling",
    projects: "Projecten",
    agents: "Agents",
    pendingPromotions: "Wachtende promoties",
    noProposals: "Geen wachtende voorstellen.",
    latestRuns: "Laatste curatierondes",
    noRuns: "Geen vastgelegde rondes.",
    promote: "Promoveren",
    reject: "Afwijzen",
    rejected: "Afgewezen",
    promoted: "Gepromoveerd → {target}",
    projectFile: "projectbestand",
    target: "doel",
    noProjects: "Geen projecten.",
    noAgents: "Geen agents.",
    chooseProject: "Kies een project.",
    chooseAgent: "Kies een agent.",
    permanentInstructions: "Blijvende instructies (altijd geïnjecteerd)",
    technicalDecisions: "Technische beslissingen",
    editorPlaceholder: "Geen {file} voor {slug}. Schrijf blijvende regels — ze worden in elke agent van het project geïnjecteerd.",
    noCapturedMemory: "Geen geheugen vastgelegd voor {agent} (minstens 3 beurten, en vastleggen moet zijn ingeschakeld).",
    injectedPitfalls: "Geïnjecteerde valkuilen (pieges.md)",
    saving: "opslaan…",
    saved: "opgeslagen ✓",
    saveFailed: "mislukt",
    readFailed: "kon niet worden gelezen: er wordt niets opgeslagen",
    retryRead: "Opnieuw proberen",
    conflict: "elders gewijzigd sinds je het opende (een ander venster of een agent): je tekst blijft hier staan, niet opgeslagen",
    conflictReload: "De andere versie laden",
    conflictOverwrite: "Overschrijven met de mijne",
    browseByProject: "Bladeren per project",
    scopeOf: "bereik {scope}",
    kind: {
      decision: "beslissing",
      pitfall: "valkuil",
      preference: "voorkeur"
    },
    kinds: {
      decision: "beslissingen",
      pitfall: "valkuilen",
      preference: "voorkeuren"
    }
  }
};

// locales/pl.json
var pl_default = {
  ui: {
    saveError: "Nie udało się zapisać {title}: {error}",
    title: "Pamięć",
    dashboard: "Pulpit",
    browse: "Przeglądaj",
    loading: "Wczytywanie…",
    curationRun: "Przebieg kuracji",
    decisionsRun: "{count} {count, plural, one {decyzja} few {decyzje} many {decyzji} other {decyzji}} · przebieg {run}",
    detailError: "Nie udało się wczytać szczegółów",
    noAudit: "Brak zapisu dla tego przebiegu.",
    reverted: "cofnięte",
    noCandidateText: "(brak tekstu — zobacz wskazaną regułę)",
    textDeletedWithRule: "Tekst usunięty wraz z regułą",
    action: {
      new: "+ dodana",
      merge: "⧉ scalona",
      supersede: "↻ zastąpiona",
      reject: "✕ odrzucona",
      archive: "⌁ zarchiwizowana",
      rescope: "⇄ zmieniony zakres",
      retier: "★ zmieniony poziom",
      manual_delete: "− usunięta"
    },
    facts: "Fakty",
    pitfalls: "Pułapki",
    pending: "Oczekujące",
    projects: "Projekty",
    agents: "Agenci",
    pendingPromotions: "Oczekujące awanse",
    noProposals: "Brak oczekujących propozycji.",
    latestRuns: "Ostatnie przebiegi kuracji",
    noRuns: "Brak zapisanych przebiegów.",
    promote: "Awansuj",
    reject: "Odrzuć",
    rejected: "Odrzucono",
    promoted: "Awansowano → {target}",
    projectFile: "plik projektu",
    target: "cel",
    noProjects: "Brak projektów.",
    noAgents: "Brak agentów.",
    chooseProject: "Wybierz projekt.",
    chooseAgent: "Wybierz agenta.",
    permanentInstructions: "Stałe instrukcje (zawsze wstrzykiwane)",
    technicalDecisions: "Decyzje techniczne",
    editorPlaceholder: "Brak {file} dla {slug}. Napisz stałe reguły — zostaną wstrzyknięte do każdego agenta projektu.",
    noCapturedMemory: "Brak pamięci przechwyconej dla {agent} (potrzeba co najmniej 3 tur i włączonego przechwytywania).",
    injectedPitfalls: "Wstrzykiwane pułapki (pieges.md)",
    saving: "zapisywanie…",
    saved: "zapisano ✓",
    saveFailed: "niepowodzenie",
    readFailed: "nie udało się odczytać: nic nie zostanie zapisane",
    retryRead: "Spróbuj ponownie",
    conflict: "zmienione gdzie indziej od czasu otwarcia (inne okno lub agent): Twój tekst pozostaje tutaj, niezapisany",
    conflictReload: "Wczytaj drugą wersję",
    conflictOverwrite: "Zastąp ją moją",
    browseByProject: "Przeglądaj według projektu",
    scopeOf: "zakres {scope}",
    kind: {
      decision: "decyzja",
      pitfall: "pułapka",
      preference: "preferencja"
    },
    kinds: {
      decision: "decyzje",
      pitfall: "pułapki",
      preference: "preferencje"
    }
  }
};

// locales/pt-BR.json
var pt_BR_default = {
  ui: {
    saveError: "Não foi possível salvar {title}: {error}",
    title: "Memória",
    dashboard: "Painel",
    browse: "Explorar",
    loading: "Carregando…",
    curationRun: "Execução de curadoria",
    decisionsRun: "{count, plural, one {# decisão} other {# decisões}} · execução {run}",
    detailError: "Não foi possível carregar os detalhes",
    noAudit: "Nenhum registro para esta execução.",
    reverted: "revertido",
    noCandidateText: "(sem texto — veja a regra visada)",
    textDeletedWithRule: "Texto excluído junto com a regra",
    action: {
      new: "+ adicionada",
      merge: "⧉ mesclada",
      supersede: "↻ substituída",
      reject: "✕ rejeitada",
      archive: "⌁ arquivada",
      rescope: "⇄ escopo alterado",
      retier: "★ nível alterado",
      manual_delete: "− excluída"
    },
    facts: "Fatos",
    pitfalls: "Armadilhas",
    pending: "Pendentes",
    projects: "Projetos",
    agents: "Agentes",
    pendingPromotions: "Promoções pendentes",
    noProposals: "Nenhuma proposta pendente.",
    latestRuns: "Últimas execuções de curadoria",
    noRuns: "Nenhuma execução registrada.",
    promote: "Promover",
    reject: "Rejeitar",
    rejected: "Rejeitada",
    promoted: "Promovida → {target}",
    projectFile: "arquivo do projeto",
    target: "destino",
    noProjects: "Nenhum projeto.",
    noAgents: "Nenhum agente.",
    chooseProject: "Escolha um projeto.",
    chooseAgent: "Escolha um agente.",
    permanentInstructions: "Instruções permanentes (sempre injetadas)",
    technicalDecisions: "Decisões técnicas",
    editorPlaceholder: "Nenhum {file} para {slug}. Escreva regras permanentes — elas serão injetadas em todos os agentes do projeto.",
    noCapturedMemory: "Nenhuma memória capturada para {agent} (são necessários pelo menos 3 turnos e a captura precisa estar ativada).",
    injectedPitfalls: "Armadilhas injetadas (pieges.md)",
    saving: "salvando…",
    saved: "salvo ✓",
    saveFailed: "falhou",
    readFailed: "não foi possível ler: nada será salvo",
    retryRead: "Tentar novamente",
    conflict: "alterado em outro lugar desde que você abriu (outra janela ou um agente): seu texto continua aqui, sem salvar",
    conflictReload: "Carregar a outra versão",
    conflictOverwrite: "Substituí-la pela minha",
    browseByProject: "Explorar por projeto",
    scopeOf: "escopo {scope}",
    kind: {
      decision: "decisão",
      pitfall: "armadilha",
      preference: "preferência"
    },
    kinds: {
      decision: "decisões",
      pitfall: "armadilhas",
      preference: "preferências"
    }
  }
};

// locales/zh-CN.json
var zh_CN_default = {
  ui: {
    saveError: "无法保存 {title}：{error}",
    title: "记忆",
    dashboard: "仪表板",
    browse: "浏览",
    loading: "正在加载…",
    curationRun: "记忆整理记录",
    decisionsRun: "{count} 项决定 · 第 {run} 次整理",
    detailError: "无法加载详情",
    noAudit: "本次整理没有记录。",
    reverted: "已撤销",
    noCandidateText: "（无文本，请参阅对应的规则）",
    textDeletedWithRule: "文本已随规则一起删除",
    action: {
      new: "+ 已添加",
      merge: "⧉ 已合并",
      supersede: "↻ 已取代",
      reject: "✕ 已拒绝",
      archive: "⌁ 已归档",
      rescope: "⇄ 范围已更改",
      retier: "★ 级别已更改",
      manual_delete: "− 已删除"
    },
    facts: "事实",
    pitfalls: "常见陷阱",
    pending: "待处理",
    projects: "项目",
    agents: "智能体",
    pendingPromotions: "待采纳的提案",
    noProposals: "没有待处理的提案。",
    latestRuns: "最近的记忆整理记录",
    noRuns: "暂无整理记录。",
    promote: "采纳",
    reject: "拒绝",
    rejected: "已拒绝",
    promoted: "已采纳至 {target}",
    projectFile: "项目文件",
    target: "目标",
    noProjects: "暂无项目。",
    noAgents: "暂无智能体。",
    chooseProject: "请选择项目。",
    chooseAgent: "请选择智能体。",
    permanentInstructions: "永久指令（始终注入）",
    technicalDecisions: "技术决策",
    editorPlaceholder: "{slug} 中没有 {file}。可在此编写永久规则，规则会注入项目中的每个智能体。",
    noCapturedMemory: "尚未为 {agent} 捕获记忆（需启用记忆捕获且至少进行 3 轮对话）。",
    injectedPitfalls: "已注入的常见陷阱（pieges.md）",
    saving: "正在保存…",
    saved: "已保存 ✓",
    saveFailed: "保存失败",
    readFailed: "无法读取：不会保存任何内容",
    retryRead: "重试",
    conflict: "自你打开后已在别处被修改（另一个窗口或智能体）：你的文本保留在此处，尚未保存",
    conflictReload: "加载另一个版本",
    conflictOverwrite: "用我的版本覆盖",
    browseByProject: "按项目浏览",
    scopeOf: "范围 {scope}",
    kind: {
      decision: "决策",
      pitfall: "陷阱",
      preference: "偏好"
    },
    kinds: {
      decision: "决策",
      pitfall: "陷阱",
      preference: "偏好"
    }
  }
};

// src/strings.ts
var t = createTranslator({ de: de_default, en: en_default, es: es_default, fr: fr_default, it: it_default, ja: ja_default, ko: ko_default, nl: nl_default, pl: pl_default, "pt-BR": pt_BR_default, "zh-CN": zh_CN_default });

// src/audit-labels.ts
var ACTION_CLASS = {
  new: "text-emerald-500 border-emerald-500/40",
  merge: "text-sky-500 border-sky-500/40",
  supersede: "text-amber-500 border-amber-500/40",
  reject: "text-muted-foreground border-border",
  archive: "text-muted-foreground border-border",
  rescope: "text-violet-500 border-violet-500/40",
  retier: "text-violet-500 border-violet-500/40",
  manual_delete: "text-muted-foreground border-border"
};
function actionLabel(action) {
  const key = `ui.action.${action}`;
  const label = t(key);
  return label === key ? action : label;
}
function missingTextKey(row) {
  return row.rule_deleted === 1 ? "ui.textDeletedWithRule" : "ui.noCandidateText";
}

// src/page.tsx
var KIND = {
  decision: { icon: "🧭", variant: "default" },
  pitfall: { icon: "⚠️", variant: "destructive" },
  preference: { icon: "💡", variant: "secondary" }
};
var CURATED = ["instructions.md", "decisions.md"];
function CurationRunDialog({ runId, onClose }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/ui/memory/audit?run=" + encodeURIComponent(runId), { cache: "no-store" }).then((r) => r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status))).then((j) => {
      if (!cancelled) setRows(j.audit ?? []);
    }).catch((e) => {
      if (!cancelled) setError(e.message);
    });
    return () => {
      cancelled = true;
    };
  }, [runId]);
  const label = rows?.length ? rows[0].project ?? "transverse" : "";
  return /* @__PURE__ */ createElement(Dialog, { open: true, onOpenChange: (o) => {
    if (!o) onClose();
  } }, /* @__PURE__ */ createElement(DialogContent, { className: "max-h-[85vh] max-w-2xl overflow-hidden" }, /* @__PURE__ */ createElement(DialogHeader, null, /* @__PURE__ */ createElement(DialogTitle, { className: "text-sm" }, t("ui.curationRun"), " ", label && /* @__PURE__ */ createElement("span", { className: "text-muted-foreground" }, "— ", label)), /* @__PURE__ */ createElement(DialogDescription, { className: "tabular-nums text-[11px]" }, rows === null ? t("ui.loading") : t("ui.decisionsRun", { count: rows.length, run: runId.slice(0, 8) }))), /* @__PURE__ */ createElement("div", { className: "min-h-0 flex-1 overflow-y-auto pr-1" }, error && /* @__PURE__ */ createElement("p", { className: "py-6 text-center text-[12px] text-destructive" }, t("ui.detailError"), ": ", error), rows !== null && rows.length === 0 && /* @__PURE__ */ createElement("p", { className: "py-6 text-center text-[12px] text-muted-foreground" }, t("ui.noAudit")), /* @__PURE__ */ createElement("ul", { className: "flex flex-col gap-2" }, (rows ?? []).map((r) => {
    const actionClass = ACTION_CLASS[r.action] ?? "border-border";
    return /* @__PURE__ */ createElement(
      "li",
      {
        key: r.id,
        className: "rounded-md border border-border bg-panel-card/40 p-2.5 text-[12px] leading-snug"
      },
      /* @__PURE__ */ createElement("div", { className: "mb-1.5 flex flex-wrap items-center gap-1.5" }, /* @__PURE__ */ createElement("span", { className: cn("rounded border px-1.5 py-0.5 text-[10px]", actionClass) }, actionLabel(r.action)), /* @__PURE__ */ createElement("span", { className: "text-[10px] text-muted-foreground/70" }, t("ui.scopeOf", { scope: r.scope }), r.agent ? ` · ${r.agent}` : "", r.rule_id ? ` · #${r.rule_id}` : "", r.target_rule_id ? ` → #${r.target_rule_id}` : ""), r.reverted === 1 && /* @__PURE__ */ createElement("span", { className: "rounded border border-destructive/40 px-1.5 py-0.5 text-[10px] text-destructive" }, t("ui.reverted"))),
      /* @__PURE__ */ createElement("p", { className: "whitespace-pre-wrap text-foreground/90" }, r.candidate_text ?? /* @__PURE__ */ createElement("span", { className: "italic text-muted-foreground" }, t(missingTextKey(r)))),
      r.rationale && /* @__PURE__ */ createElement("p", { className: "mt-1 text-[11px] italic text-muted-foreground" }, r.rationale)
    );
  })))));
}
function MemoryPage() {
  const params = useSearchParams();
  const deepAgent = params.get("agent");
  const deepProject = params.get("project");
  const deepRun = params.get("run");
  const [mode, setMode] = useState(deepAgent || deepProject ? "browse" : "dashboard");
  const [runId, setRunId] = useState(deepRun);
  return /* @__PURE__ */ createElement("div", { className: "flex h-full min-h-0 flex-col bg-background" }, runId && /* @__PURE__ */ createElement(CurationRunDialog, { runId, onClose: () => setRunId(null) }), /* @__PURE__ */ createElement("div", { className: "flex items-center gap-2 bg-background px-4 py-2.5" }, /* @__PURE__ */ createElement("h1", { className: "mr-2 text-sm font-semibold" }, "🧠 ", t("ui.title")), /* @__PURE__ */ createElement("div", { className: "inline-flex gap-0.5 rounded-md border border-border bg-muted/30 p-0.5" }, ["dashboard", "browse"].map((m) => /* @__PURE__ */ createElement(
    "button",
    {
      key: m,
      onClick: () => setMode(m),
      className: cn(
        "rounded px-3 py-1 text-[12px]",
        mode === m ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground hover:text-foreground"
      )
    },
    m === "dashboard" ? t("ui.dashboard") : t("ui.browse")
  )))), /* @__PURE__ */ createElement("div", { className: "min-h-0 flex-1 overflow-auto" }, mode === "dashboard" ? /* @__PURE__ */ createElement(Dashboard, { onBrowse: () => setMode("browse"), onOpenRun: setRunId }) : /* @__PURE__ */ createElement(Browse, { deepAgent, deepProject })), /* @__PURE__ */ createElement(MemoryStyles, null));
}
function Dashboard({ onBrowse, onOpenRun }) {
  const [ov, setOv] = useState(null);
  const [loading, setLoading] = useState(true);
  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/ui/memory/overview", { cache: "no-store" });
      setOv(r.ok ? await r.json() : null);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);
  const act = useCallback(async (p, action) => {
    if (!p.slug) return;
    try {
      const r = await fetch(`/api/ui/memory/projects/${encodeURIComponent(p.slug)}/proposals/${encodeURIComponent(p.hash)}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action })
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(apiErrorMessage(j, { status: r.status }));
      }
      toast.success(action === "accept" ? t("ui.promoted", { target: p.target || t("ui.projectFile") }) : t("ui.rejected"));
      fetchOverview();
    } catch (e) {
      toast.error(e.message);
    }
  }, [fetchOverview]);
  const c = ov?.counts;
  return /* @__PURE__ */ createElement("div", { className: "mx-auto max-w-4xl p-4 md:p-6" }, /* @__PURE__ */ createElement("div", { className: "grid grid-cols-2 gap-3 md:grid-cols-4" }, /* @__PURE__ */ createElement(StatCard, { label: t("ui.facts"), value: c?.facts }), /* @__PURE__ */ createElement(StatCard, { label: t("ui.pitfalls"), value: c?.pitfalls }), /* @__PURE__ */ createElement(StatCard, { label: t("ui.pending"), value: c?.pending, accent: !!c?.pending }), /* @__PURE__ */ createElement(StatCard, { label: t("ui.projects"), value: c?.projects })), /* @__PURE__ */ createElement("div", { className: "mt-6 flex items-center gap-2" }, /* @__PURE__ */ createElement("h2", { className: "text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/80" }, t("ui.pendingPromotions")), /* @__PURE__ */ createElement(Button, { size: "sm", variant: "ghost", className: "ml-auto h-6 text-[11px]", onClick: fetchOverview, disabled: loading }, loading ? "…" : "↻")), !ov || ov.proposals.length === 0 ? /* @__PURE__ */ createElement("div", { className: "mt-3 rounded-lg border border-dashed border-border px-4 py-8 text-center text-[12.5px] text-muted-foreground" }, loading ? t("ui.loading") : t("ui.noProposals")) : /* @__PURE__ */ createElement("ul", { className: "mt-3 flex flex-col gap-2" }, ov.proposals.map((p) => /* @__PURE__ */ createElement(ProposalRow, { key: p.slug + p.hash, p, onAccept: () => act(p, "accept"), onReject: () => act(p, "reject") }))), /* @__PURE__ */ createElement(CurationRuns, { onOpenRun }), /* @__PURE__ */ createElement("button", { onClick: onBrowse, className: "mt-6 text-[12px] text-muted-foreground hover:text-primary" }, t("ui.browseByProject"), " →"));
}
function summarizeRuns(rows) {
  const byRun = /* @__PURE__ */ new Map();
  for (const row of rows) {
    let s = byRun.get(row.run_id);
    if (!s) {
      s = { runId: row.run_id, ts: row.ts, project: row.project, counts: /* @__PURE__ */ Object.create(null), total: 0 };
      byRun.set(row.run_id, s);
    }
    s.ts = Math.max(s.ts, row.ts);
    s.counts[row.action] = (s.counts[row.action] ?? 0) + 1;
    s.total += 1;
  }
  return [...byRun.values()].sort((a, b) => b.ts - a.ts).slice(0, 12);
}
function CurationRuns({ onOpenRun }) {
  const [runs, setRuns] = useState(null);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/ui/memory/audit?limit=400&view=runs", { cache: "no-store" }).then((r) => r.ok ? r.json() : { audit: [] }).then((j) => {
      if (cancelled) return;
      setRuns(Array.isArray(j.runs) ? j.runs : summarizeRuns(j.audit ?? []));
    }).catch(() => {
      if (!cancelled) setRuns([]);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement("div", { className: "mt-8 flex items-center gap-2" }, /* @__PURE__ */ createElement("h2", { className: "text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/80" }, t("ui.latestRuns"))), runs === null ? /* @__PURE__ */ createElement("div", { className: "mt-3 px-1 text-[12.5px] text-muted-foreground" }, t("ui.loading")) : runs.length === 0 ? /* @__PURE__ */ createElement("div", { className: "mt-3 rounded-lg border border-dashed border-border px-4 py-8 text-center text-[12.5px] text-muted-foreground" }, t("ui.noRuns")) : /* @__PURE__ */ createElement("ul", { className: "mt-3 flex flex-col gap-1.5" }, runs.map((r) => /* @__PURE__ */ createElement("li", { key: r.runId }, /* @__PURE__ */ createElement(
    "button",
    {
      type: "button",
      onClick: () => onOpenRun(r.runId),
      className: "flex w-full items-center gap-3 rounded-lg border border-border bg-panel-card/40 px-3 py-2 text-left transition-colors hover:border-foreground/25 hover:bg-muted/50"
    },
    /* @__PURE__ */ createElement("span", { className: "tabular-nums text-[11px] text-muted-foreground/80" }, formatDateTime(r.ts, {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    })),
    /* @__PURE__ */ createElement("span", { className: "truncate text-[12px] font-medium" }, r.project ?? "transverse"),
    /* @__PURE__ */ createElement("span", { className: "ml-auto flex shrink-0 items-center gap-1.5 tabular-nums text-[10.5px]" }, ["new", "merge", "supersede", "reject"].map(
      (a) => r.counts[a] ? /* @__PURE__ */ createElement(
        "span",
        {
          key: a,
          className: cn("rounded border px-1.5 py-0.5", ACTION_CLASS[a])
        },
        r.counts[a],
        " ",
        actionLabel(a).replace(/^\S+\s/, "")
      ) : null
    ))
  )))));
}
function StatCard({ label, value, accent }) {
  return /* @__PURE__ */ createElement("div", { className: cn("rounded-xl border bg-panel-card/40 px-4 py-3", accent ? "border-primary/40" : "border-border") }, /* @__PURE__ */ createElement("div", { className: cn("tabular-nums text-2xl font-semibold", accent ? "text-primary" : "text-foreground") }, value ?? "—"), /* @__PURE__ */ createElement("div", { className: "mt-0.5 text-[11px] uppercase tracking-wide text-muted-foreground" }, label));
}
function ProposalRow({ p, onAccept, onReject }) {
  const k = KIND[p.kind];
  const [busy, setBusy] = useState(false);
  const wrap = (fn) => async () => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };
  return /* @__PURE__ */ createElement("li", { className: "rounded-lg border border-border bg-panel-card/30 px-3.5 py-2.5" }, /* @__PURE__ */ createElement("div", { className: "flex flex-wrap items-center gap-2 text-[11px]" }, /* @__PURE__ */ createElement(Badge, { variant: k.variant, className: "h-5 px-1.5 text-[10px]" }, k.icon, " ", t(`ui.kind.${p.kind}`)), /* @__PURE__ */ createElement("span", { className: "tabular-nums text-muted-foreground" }, "×", p.count), p.slug && /* @__PURE__ */ createElement("span", { className: "text-muted-foreground/70" }, p.slug), p.agent && /* @__PURE__ */ createElement("span", { className: "text-muted-foreground/50" }, p.agent), /* @__PURE__ */ createElement("span", { className: "ml-auto flex items-center gap-1.5" }, /* @__PURE__ */ createElement(Button, { size: "sm", variant: "outline", className: "h-6 px-2 text-[10px]", disabled: busy, onClick: wrap(onAccept) }, "✓ ", t("ui.promote")), /* @__PURE__ */ createElement(Button, { size: "sm", variant: "ghost", className: "h-6 px-2 text-[10px] text-muted-foreground", disabled: busy, onClick: wrap(onReject) }, "✗ ", t("ui.reject")))), /* @__PURE__ */ createElement("p", { className: "mt-1.5 text-[13px] leading-snug text-foreground/90" }, p.text), p.target && /* @__PURE__ */ createElement("p", { className: "mt-0.5 text-[10.5px] text-muted-foreground/60" }, "→ ", t("ui.target"), ": ", /* @__PURE__ */ createElement("code", null, p.target)));
}
function Browse({ deepAgent, deepProject }) {
  const labelOf = useAgentLabels();
  const [scope, setScope] = useState(deepAgent ? "agent" : "project");
  const [projects, setProjects] = useState([]);
  const [agents, setAgents] = useState([]);
  const [project, setProject] = useState(deepProject || "");
  const [agent, setAgent] = useState(deepAgent || "");
  useEffect(() => {
    (async () => {
      const [rp, ra] = await Promise.all([
        fetch("/api/ui/projects", { cache: "no-store" }),
        sharedGet("/api/ui/agents")
      ]);
      const jp = rp.ok ? await rp.json() : { projects: [] };
      const ja = ra.ok ? await ra.json() : { agents: [] };
      const ps = jp.projects || [];
      const as = ja.agents || [];
      setProjects(ps);
      setAgents(as);
      if (!deepProject && ps[0]) setProject(ps[0].slug);
      if (!deepAgent && as[0]) setAgent(as[0].name);
    })();
  }, [deepProject, deepAgent]);
  return /* @__PURE__ */ createElement("div", { className: "flex h-full min-h-0" }, /* @__PURE__ */ createElement("aside", { className: "flex w-56 shrink-0 flex-col bg-card" }, /* @__PURE__ */ createElement("div", { className: "p-2" }, /* @__PURE__ */ createElement("div", { className: "inline-flex w-full gap-0.5 rounded-md border border-border bg-muted/30 p-0.5" }, ["project", "agent"].map((s) => /* @__PURE__ */ createElement(
    "button",
    {
      key: s,
      onClick: () => setScope(s),
      className: cn("flex-1 rounded px-2 py-1 text-[12px]", scope === s ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground hover:text-foreground")
    },
    s === "project" ? t("ui.projects") : t("ui.agents")
  )))), /* @__PURE__ */ createElement("div", { className: "flex min-h-0 flex-1 flex-col gap-px overflow-auto px-1.5 pb-3" }, scope === "project" ? projects.length ? projects.map((p) => /* @__PURE__ */ createElement(
    SidebarItem,
    {
      key: p.slug,
      active: p.slug === project,
      onClick: () => setProject(p.slug),
      label: p.name || p.slug,
      sub: p.slug !== (p.name || p.slug) ? p.slug : void 0,
      color: p.color || void 0
    }
  )) : /* @__PURE__ */ createElement(SidebarEmpty, null, t("ui.noProjects")) : agents.length ? agents.map((a) => /* @__PURE__ */ createElement(
    SidebarItem,
    {
      key: a.name,
      active: a.name === agent,
      onClick: () => setAgent(a.name),
      label: labelOf(a.name),
      sub: a.role || void 0
    }
  )) : /* @__PURE__ */ createElement(SidebarEmpty, null, t("ui.noAgents")))), /* @__PURE__ */ createElement("section", { className: "min-h-0 flex-1 overflow-auto p-4 md:p-6" }, scope === "project" ? project ? /* @__PURE__ */ createElement(ProjectView, { slug: project }) : /* @__PURE__ */ createElement(Empty, null, t("ui.chooseProject")) : agent ? /* @__PURE__ */ createElement(AgentView, { agent }) : /* @__PURE__ */ createElement(Empty, null, t("ui.chooseAgent"))));
}
function Empty({ children }) {
  return /* @__PURE__ */ createElement("div", { className: "grid h-full place-items-center text-[13px] text-muted-foreground" }, children);
}
function SidebarEmpty({ children }) {
  return /* @__PURE__ */ createElement("div", { className: "px-2.5 py-3 text-[11.5px] text-muted-foreground/70" }, children);
}
function SidebarItem({ active, onClick, label, sub, color }) {
  return /* @__PURE__ */ createElement(
    "button",
    {
      type: "button",
      onClick,
      className: cn(
        "flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left transition-colors",
        active ? "border border-primary/35 bg-primary/[0.08]" : "border border-transparent hover:bg-muted/60"
      )
    },
    /* @__PURE__ */ createElement("span", { className: "size-2 shrink-0 rounded-full", style: { background: color || "hsl(var(--muted-foreground)/0.5)" } }),
    /* @__PURE__ */ createElement("span", { className: "min-w-0 flex-1" }, /* @__PURE__ */ createElement("span", { className: "block truncate text-[12.5px] font-medium" }, label), sub && /* @__PURE__ */ createElement("span", { className: "block truncate text-[10.5px] text-muted-foreground/70" }, sub))
  );
}
function ProjectView({ slug }) {
  return /* @__PURE__ */ createElement("div", { className: "flex w-full flex-col gap-6" }, CURATED.map((f) => /* @__PURE__ */ createElement(
    MarkdownEditor,
    {
      key: `${slug}/${f}`,
      title: f === "instructions.md" ? t("ui.permanentInstructions") : t("ui.technicalDecisions"),
      getUrl: `/api/ui/projects/${encodeURIComponent(slug)}/memory/${f}`,
      putUrl: `/api/ui/projects/${encodeURIComponent(slug)}/memory/${f}`,
      placeholder: t("ui.editorPlaceholder", { file: f, slug })
    }
  )));
}
function AgentView({ agent }) {
  const [facts, setFacts] = useState(null);
  const [pieges, setPieges] = useState("");
  useEffect(() => {
    (async () => {
      const [rf, rp] = await Promise.all([
        fetch(`/api/ui/agents/${encodeURIComponent(agent)}/learnings`, { cache: "no-store" }),
        fetch(`/api/ui/agents/${encodeURIComponent(agent)}/memory/pieges.md`, { cache: "no-store" })
      ]);
      const jf = rf.ok ? await rf.json() : { facts: [] };
      setFacts(jf.facts || []);
      setPieges(rp.ok ? await rp.text() : "");
    })();
  }, [agent]);
  const byKind = useMemo(() => {
    const m = { decision: [], pitfall: [], preference: [] };
    for (const f of facts || []) if (m[f.kind]) m[f.kind].push(f);
    return m;
  }, [facts]);
  const piegesClean = useMemo(() => pieges.replace(/<!--[^>]*-->/g, "").trim(), [pieges]);
  if (facts === null) return /* @__PURE__ */ createElement(Empty, null, t("ui.loading"));
  if (facts.length === 0 && !piegesClean) {
    return /* @__PURE__ */ createElement(Empty, null, t("ui.noCapturedMemory", { agent }));
  }
  return /* @__PURE__ */ createElement("div", { className: "mx-auto flex max-w-5xl flex-col gap-6" }, ["pitfall", "decision", "preference"].map((k) => byKind[k].length > 0 && /* @__PURE__ */ createElement("section", { key: k }, /* @__PURE__ */ createElement("div", { className: "mb-2 flex items-center gap-2" }, /* @__PURE__ */ createElement("span", { className: "text-[12px] font-semibold" }, KIND[k].icon, " ", t(`ui.kinds.${k}`)), /* @__PURE__ */ createElement("span", { className: "tabular-nums text-[11px] text-muted-foreground" }, byKind[k].length)), /* @__PURE__ */ createElement("div", { className: "grid gap-2" }, byKind[k].map((f) => /* @__PURE__ */ createElement("div", { key: f.hash, className: "rounded-lg border border-border bg-panel-card/30 px-3.5 py-2.5" }, /* @__PURE__ */ createElement("div", { className: "flex items-center gap-2 text-[10.5px] text-muted-foreground" }, f.count > 1 && /* @__PURE__ */ createElement(Badge, { variant: "outline", className: "h-4 px-1 text-[9.5px]" }, "×", f.count), /* @__PURE__ */ createElement("span", { className: "ml-auto" }, f.lastTs ? formatRelativeTime(f.lastTs) : "")), /* @__PURE__ */ createElement("p", { className: "mt-1 text-[13px] leading-snug text-foreground/90" }, f.text)))))), piegesClean && /* @__PURE__ */ createElement("section", null, /* @__PURE__ */ createElement("div", { className: "mb-2 flex items-center gap-2" }, /* @__PURE__ */ createElement("span", { className: "text-[12px] font-semibold" }, "⚠️ ", t("ui.injectedPitfalls"))), /* @__PURE__ */ createElement(
    "div",
    {
      className: "memory-md rounded-lg border border-border bg-panel-card/20 px-4 py-3",
      dangerouslySetInnerHTML: { __html: mdToSafeHtml(piegesClean) }
    }
  )));
}
function fileVersion(r) {
  const etag = r.headers.get("etag");
  return etag && !etag.startsWith("W/") ? etag : null;
}
function MarkdownEditor({ title, getUrl, putUrl, placeholder }) {
  const [content, setContent] = useState("");
  const [original, setOriginal] = useState("");
  const [saved, setSaved] = useState("idle");
  const [read, setRead] = useState("loading");
  const [attempt, setAttempt] = useState(0);
  const timer = useRef(null);
  const pending = useRef(null);
  const saving = useRef(Promise.resolve());
  const version = useRef(null);
  const [conflict, setConflict] = useState(null);
  const [resolving, setResolving] = useState(false);
  const put = useCallback((url, body, ifMatch) => {
    const next = saving.current.catch(() => void 0).then(async () => {
      const expected = ifMatch === void 0 ? version.current : ifMatch;
      const headers = { "content-type": "text/plain; charset=utf-8" };
      if (expected) headers["if-match"] = expected;
      const r = await fetch(url, { method: "PUT", headers, body });
      if (r.ok) version.current = fileVersion(r);
      return r;
    });
    saving.current = next;
    return next;
  }, []);
  useEffect(() => {
    let cancelled = false;
    setRead("loading");
    (async () => {
      try {
        const r = await fetch(getUrl, { cache: "no-store" });
        if (!r.ok && r.status !== 404) throw new Error(String(r.status));
        const text = r.ok ? await r.text() : "";
        if (cancelled) return;
        version.current = fileVersion(r);
        setContent(text);
        setOriginal(text);
        setSaved("idle");
        setRead("ready");
      } catch {
        if (!cancelled) setRead("failed");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [getUrl, attempt]);
  const titleRef = useRef(title);
  titleRef.current = title;
  useEffect(() => () => {
    const left = pending.current;
    pending.current = null;
    if (!left) return;
    void put(left.url, left.body).then(async (r) => {
      if (!r.ok) throw new Error(t("ui.saveError", { title: titleRef.current, error: await responseErrorMessage(r) }));
    }).catch((e) => {
      toast.error(String(e.message || e));
    });
  }, [put]);
  const unsaved = saved === "saving" || conflict !== null;
  useEffect(() => {
    if (!unsaved) return;
    const hold = (event) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", hold);
    return () => {
      window.removeEventListener("beforeunload", hold);
    };
  }, [unsaved]);
  useEffect(() => {
    if (read !== "ready") return;
    if (conflict) {
      pending.current = content === original ? null : { url: putUrl, body: content };
      return;
    }
    if (content === original) {
      pending.current = null;
      setSaved((s) => s === "saving" ? "idle" : s);
      return;
    }
    pending.current = { url: putUrl, body: content };
    setSaved("saving");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      pending.current = null;
      try {
        const r = await put(putUrl, content);
        if (r.status === 409) {
          setConflict({ theirs: fileVersion(r) });
          setSaved("idle");
          return;
        }
        if (!r.ok) throw new Error(t("ui.saveError", { title, error: await responseErrorMessage(r) }));
        setOriginal(content);
        setSaved("saved");
      } catch (e) {
        setSaved("error");
        toast.error(String(e.message || e));
      }
    }, 1200);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [content, original, putUrl, title, put, conflict, read]);
  const overwrite = async () => {
    if (!conflict || resolving) return;
    const body = content;
    setResolving(true);
    try {
      const r = await put(putUrl, body, conflict.theirs);
      if (r.status === 409) {
        setConflict({ theirs: fileVersion(r) });
        return;
      }
      if (!r.ok) throw new Error(t("ui.saveError", { title, error: await responseErrorMessage(r) }));
      setConflict(null);
      setOriginal(body);
      setSaved("saved");
    } catch (e) {
      toast.error(String(e.message || e));
    } finally {
      setResolving(false);
    }
  };
  const reload = () => {
    if (resolving) return;
    pending.current = null;
    setConflict(null);
    setAttempt((n) => n + 1);
  };
  return /* @__PURE__ */ createElement("section", null, /* @__PURE__ */ createElement("div", { className: "mb-2 flex flex-wrap items-center gap-2" }, /* @__PURE__ */ createElement("span", { className: "text-[12px] font-semibold" }, title), /* @__PURE__ */ createElement(
    "span",
    {
      role: read === "failed" || conflict ? "alert" : void 0,
      className: cn("text-[10.5px]", read === "failed" || conflict ? "text-destructive" : "text-muted-foreground")
    },
    read === "loading" ? t("ui.loading") : read === "failed" ? t("ui.readFailed") : conflict ? t("ui.conflict") : saved === "saving" ? t("ui.saving") : saved === "saved" ? t("ui.saved") : saved === "error" ? t("ui.saveFailed") : ""
  ), read === "failed" && /* @__PURE__ */ createElement(Button, { type: "button", variant: "ghost", size: "sm", className: "h-6 px-2", onClick: () => setAttempt((n) => n + 1) }, t("ui.retryRead")), conflict && read === "ready" && /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement(Button, { type: "button", variant: "outline", size: "sm", className: "h-6 px-2", disabled: resolving, onClick: reload }, t("ui.conflictReload")), /* @__PURE__ */ createElement(Button, { type: "button", variant: "outline", size: "sm", className: "h-6 px-2", disabled: resolving, onClick: () => {
    void overwrite();
  } }, t("ui.conflictOverwrite")))), /* @__PURE__ */ createElement("div", { className: "grid gap-px overflow-hidden rounded-lg border border-border md:grid-cols-2" }, /* @__PURE__ */ createElement(
    "textarea",
    {
      value: content,
      readOnly: read !== "ready",
      onChange: (e) => setContent(e.target.value),
      placeholder: read === "ready" ? placeholder : void 0,
      spellCheck: false,
      className: "min-h-[160px] resize-y border-0 bg-field-page px-4 py-3 font-mono text-[12.5px] leading-relaxed outline-none placeholder:text-muted-foreground/50 [@media_(pointer:coarse)]:text-[16px]"
    }
  ), /* @__PURE__ */ createElement(
    "div",
    {
      className: "memory-md min-h-[160px] overflow-auto bg-panel-card/20 px-4 py-3",
      dangerouslySetInnerHTML: { __html: mdToSafeHtml(content) }
    }
  )));
}
function MemoryStyles() {
  return /* @__PURE__ */ createElement("style", null, `
      .memory-md h1 { font-size: 20px; font-weight: 600; margin: 0 0 12px; }
      .memory-md h2 { font-size: 15px; font-weight: 600; margin: 16px 0 7px; }
      .memory-md h3 { font-size: 13px; font-weight: 600; margin: 12px 0 5px; }
      .memory-md p { margin: 0 0 9px; font-size: 13px; line-height: 1.6; color: hsl(var(--foreground) / 0.88); }
      .memory-md ul, .memory-md ol { margin: 5px 0 11px 20px; padding: 0; }
      .memory-md li { margin: 2px 0; font-size: 13px; line-height: 1.5; color: hsl(var(--foreground) / 0.88); }
      .memory-md strong { color: hsl(var(--foreground)); font-weight: 600; }
      /* code-font: inline code in rendered markdown */ .memory-md code { font-family: var(--font-mono), monospace; font-size: 11.5px; background: hsl(var(--muted) / 0.6); border: 1px solid hsl(var(--border)); padding: 1px 5px; border-radius: calc(var(--radius) * 0.4); }
      .memory-md a { color: hsl(var(--primary)); }
      /* A thematic break is space, not a drawn rule (AGENTS.md rule 7). */
      .memory-md hr { height: 0; border: 0; margin: 20px 0; }
      /* The code-block copy button is wired by the chat only: nothing handles its click here. */
      .memory-md .copy-btn { display: none; }
    `);
}
export {
  MemoryPage as default
};
