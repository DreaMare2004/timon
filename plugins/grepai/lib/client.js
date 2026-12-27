// src/line.tsx
import { createElement as createElement3, useEffect, useState } from "react";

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

// ../../app/node_modules/lucide-react/dist/esm/icons/play.js
var Play = createLucideIcon("Play", [
  ["polygon", { points: "6 3 20 12 6 21 6 3", key: "1oa8hb" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/refresh-cw.js
var RefreshCw = createLucideIcon("RefreshCw", [
  ["path", { d: "M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8", key: "v9h5vc" }],
  ["path", { d: "M21 3v5h-5", key: "1q7to0" }],
  ["path", { d: "M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16", key: "3uifl3" }],
  ["path", { d: "M8 16H3v5", key: "1cv678" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/scan-search.js
var ScanSearch = createLucideIcon("ScanSearch", [
  ["path", { d: "M3 7V5a2 2 0 0 1 2-2h2", key: "aa7l1z" }],
  ["path", { d: "M17 3h2a2 2 0 0 1 2 2v2", key: "4qcy5o" }],
  ["path", { d: "M21 17v2a2 2 0 0 1-2 2h-2", key: "6vwrx8" }],
  ["path", { d: "M7 21H5a2 2 0 0 1-2-2v-2", key: "ioqczr" }],
  ["circle", { cx: "12", cy: "12", r: "3", key: "1v7zrd" }],
  ["path", { d: "m16 16-1.9-1.9", key: "1dq9hf" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/square.js
var Square = createLucideIcon("Square", [
  ["rect", { width: "18", height: "18", x: "3", y: "3", rx: "2", key: "afitv7" }]
]);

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

// src/line.tsx
import { apiErrorMessage, ProjectSignalAction, ProjectSignalLine, useProjectSignal } from "@timon/ui";
import { createProjectStatusStore, postProjectAction, toast } from "@timon/system";

// src/readings.ts
import { cwdValue, humanAge } from "@timon/system";

// src/strings.ts
import { createTranslator } from "@timon/ui";

// locales/de.json
var de_default = {
  line: {
    label: "Semantischer grepai-Index"
  },
  state: {
    stale: "veraltet — seit {age} eingefroren",
    upToDate: "aktuell{age}",
    neverIndexed: "nie indexiert",
    stopped: "Watcher gestoppt{age}",
    crashing: "Watcher stürzt immer wieder ab, automatischer Neustart pausiert",
    crashingError: "Watcher stürzt immer wieder ab, automatischer Neustart pausiert · {error}"
  },
  action: {
    stop: "grepai-Watcher stoppen",
    restart: "grepai-Watcher neu starten",
    rebuild: "grepai-Index neu aufbauen",
    index: "Projekt indexieren (grepai index)"
  },
  problem: {
    stopped: "Index-Überwachung gestoppt",
    neverIndexed: "nie indexiert"
  },
  band: {
    restartAll: "Alle neu starten ({count})",
    indexAll: "Alle indexieren ({count})",
    stopped: "{count, plural, one {Überwachung gestoppt} other {Überwachungen gestoppt}}",
    neverIndexed: "{count, plural, one {nie indexiert} other {nie indexiert}}"
  }
};

// locales/en.json
var en_default = {
  line: {
    label: "grepai semantic index"
  },
  state: {
    stale: "stale — frozen for {age}",
    upToDate: "up to date{age}",
    neverIndexed: "never indexed",
    stopped: "watcher stopped{age}",
    crashing: "watcher keeps crashing, automatic restart paused",
    crashingError: "watcher keeps crashing, automatic restart paused · {error}"
  },
  action: {
    stop: "Stop the grepai watcher",
    restart: "Restart the grepai watcher",
    rebuild: "Rebuild the grepai index",
    index: "Index the project (grepai index)"
  },
  problem: {
    stopped: "index watcher stopped",
    neverIndexed: "never indexed"
  },
  band: {
    restartAll: "Restart all ({count})",
    indexAll: "Index all ({count})",
    stopped: "{count, plural, one {watcher stopped} other {watchers stopped}}",
    neverIndexed: "{count, plural, one {never indexed} other {never indexed}}"
  }
};

// locales/es.json
var es_default = {
  line: {
    label: "índice semántico de grepai"
  },
  state: {
    stale: "desactualizado: congelado desde hace {age}",
    upToDate: "actualizado{age}",
    neverIndexed: "nunca indexado",
    stopped: "watcher detenido{age}",
    crashing: "el watcher falla una y otra vez, reinicio automático en pausa",
    crashingError: "el watcher falla una y otra vez, reinicio automático en pausa · {error}"
  },
  action: {
    stop: "Detener el watcher de grepai",
    restart: "Reiniciar el watcher de grepai",
    rebuild: "Reconstruir el índice de grepai",
    index: "Indexar el proyecto (grepai index)"
  },
  problem: {
    stopped: "vigilante del índice detenido",
    neverIndexed: "nunca indexado"
  },
  band: {
    restartAll: "Reiniciar todos ({count})",
    indexAll: "Indexar todos ({count})",
    stopped: "{count, plural, one {vigilante detenido} other {vigilantes detenidos}}",
    neverIndexed: "{count, plural, one {nunca indexado} other {nunca indexados}}"
  }
};

// locales/fr.json
var fr_default = {
  line: {
    label: "Index sémantique grepai"
  },
  state: {
    stale: "périmé — figé depuis {age}",
    upToDate: "à jour{age}",
    neverIndexed: "jamais indexé",
    stopped: "watcher arrêté{age}",
    crashing: "le watcher plante sans cesse, relance automatique suspendue",
    crashingError: "le watcher plante sans cesse, relance automatique suspendue · {error}"
  },
  action: {
    stop: "Arrêter le watcher grepai",
    restart: "Relancer le watcher grepai",
    rebuild: "Reconstruire l'index grepai",
    index: "Indexer le projet (grepai index)"
  },
  problem: {
    stopped: "watcher de l'index arrêté",
    neverIndexed: "jamais indexé"
  },
  band: {
    restartAll: "Tout relancer ({count})",
    indexAll: "Tout indexer ({count})",
    stopped: "{count, plural, one {watcher arrêté} other {watchers arrêtés}}",
    neverIndexed: "{count, plural, one {jamais indexé} other {jamais indexés}}"
  }
};

// locales/it.json
var it_default = {
  line: {
    label: "indice semantico grepai"
  },
  state: {
    stale: "obsoleto — fermo da {age}",
    upToDate: "aggiornato{age}",
    neverIndexed: "mai indicizzato",
    stopped: "watcher fermo{age}",
    crashing: "il watcher continua a bloccarsi, riavvio automatico sospeso",
    crashingError: "il watcher continua a bloccarsi, riavvio automatico sospeso · {error}"
  },
  action: {
    stop: "Ferma il watcher di grepai",
    restart: "Riavvia il watcher di grepai",
    rebuild: "Ricostruisci l'indice di grepai",
    index: "Indicizza il progetto (grepai index)"
  },
  problem: {
    stopped: "monitoraggio dell’indice fermo",
    neverIndexed: "mai indicizzato"
  },
  band: {
    restartAll: "Riavvia tutti ({count})",
    indexAll: "Indicizza tutti ({count})",
    stopped: "{count, plural, one {monitoraggio fermo} other {monitoraggi fermi}}",
    neverIndexed: "{count, plural, one {mai indicizzato} other {mai indicizzati}}"
  }
};

// locales/ja.json
var ja_default = {
  line: {
    label: "grepai セマンティックインデックス"
  },
  state: {
    stale: "古い状態 — {age} 前から停止",
    upToDate: "最新{age}",
    neverIndexed: "未インデックス",
    stopped: "ウォッチャー停止{age}",
    crashing: "ウォッチャーが繰り返し異常終了、自動再起動を一時停止",
    crashingError: "ウォッチャーが繰り返し異常終了、自動再起動を一時停止 · {error}"
  },
  action: {
    stop: "grepai ウォッチャーを停止",
    restart: "grepai ウォッチャーを再起動",
    rebuild: "grepai のインデックスを再構築",
    index: "プロジェクトをインデックス (grepai index)"
  },
  problem: {
    stopped: "インデックスの監視が停止中",
    neverIndexed: "未インデックス"
  },
  band: {
    restartAll: "すべて再起動({count})",
    indexAll: "すべてインデックス化({count})",
    stopped: "{count, plural, other {監視が停止中}}",
    neverIndexed: "{count, plural, other {未インデックス}}"
  }
};

// locales/ko.json
var ko_default = {
  line: {
    label: "grepai 시맨틱 인덱스"
  },
  state: {
    stale: "오래됨 — {age} 동안 멈춤",
    upToDate: "최신 상태{age}",
    neverIndexed: "인덱싱된 적 없음",
    stopped: "감시자 중지됨{age}",
    crashing: "감시자가 계속 비정상 종료됨, 자동 재시작 일시 중지",
    crashingError: "감시자가 계속 비정상 종료됨, 자동 재시작 일시 중지 · {error}"
  },
  action: {
    stop: "grepai 감시자 중지",
    restart: "grepai 감시자 다시 시작",
    rebuild: "grepai 인덱스 다시 만들기",
    index: "프로젝트 인덱싱 (grepai index)"
  },
  problem: {
    stopped: "인덱스 감시 중지됨",
    neverIndexed: "인덱싱된 적 없음"
  },
  band: {
    restartAll: "모두 다시 시작({count})",
    indexAll: "모두 인덱싱({count})",
    stopped: "{count, plural, other {감시 중지됨}}",
    neverIndexed: "{count, plural, other {인덱싱된 적 없음}}"
  }
};

// locales/nl.json
var nl_default = {
  line: {
    label: "Semantische grepai-index"
  },
  state: {
    stale: "verouderd — bevroren sinds {age}",
    upToDate: "bijgewerkt{age}",
    neverIndexed: "nooit geïndexeerd",
    stopped: "watcher gestopt{age}",
    crashing: "watcher crasht steeds, automatisch herstarten gepauzeerd",
    crashingError: "watcher crasht steeds, automatisch herstarten gepauzeerd · {error}"
  },
  action: {
    stop: "grepai-watcher stoppen",
    restart: "grepai-watcher herstarten",
    rebuild: "grepai-index opnieuw opbouwen",
    index: "Project indexeren (grepai index)"
  },
  problem: {
    stopped: "indexbewaking gestopt",
    neverIndexed: "nooit geïndexeerd"
  },
  band: {
    restartAll: "Alles herstarten ({count})",
    indexAll: "Alles indexeren ({count})",
    stopped: "{count, plural, one {bewaking gestopt} other {bewakingen gestopt}}",
    neverIndexed: "{count, plural, one {nooit geïndexeerd} other {nooit geïndexeerd}}"
  }
};

// locales/pl.json
var pl_default = {
  line: {
    label: "Indeks semantyczny grepai"
  },
  state: {
    stale: "nieaktualny — zamrożony od {age}",
    upToDate: "aktualny{age}",
    neverIndexed: "nigdy nie indeksowano",
    stopped: "obserwator zatrzymany{age}",
    crashing: "obserwator ciągle się zawiesza, automatyczny restart wstrzymany",
    crashingError: "obserwator ciągle się zawiesza, automatyczny restart wstrzymany · {error}"
  },
  action: {
    stop: "Zatrzymaj obserwatora grepai",
    restart: "Uruchom ponownie obserwatora grepai",
    rebuild: "Odbuduj indeks grepai",
    index: "Zindeksuj projekt (grepai index)"
  },
  problem: {
    stopped: "monitor indeksu zatrzymany",
    neverIndexed: "nigdy nieindeksowany"
  },
  band: {
    restartAll: "Uruchom ponownie wszystkie ({count})",
    indexAll: "Zindeksuj wszystkie ({count})",
    stopped: "{count, plural, one {zatrzymany monitor} few {zatrzymane monitory} many {zatrzymanych monitorów} other {zatrzymanego monitora}}",
    neverIndexed: "{count, plural, one {nigdy nieindeksowany} few {nigdy nieindeksowane} many {nigdy nieindeksowanych} other {nigdy nieindeksowanego}}"
  }
};

// locales/pt-BR.json
var pt_BR_default = {
  line: {
    label: "índice semântico do grepai"
  },
  state: {
    stale: "desatualizado — parado há {age}",
    upToDate: "atualizado{age}",
    neverIndexed: "nunca indexado",
    stopped: "watcher parado{age}",
    crashing: "o watcher continua travando, reinício automático pausado",
    crashingError: "o watcher continua travando, reinício automático pausado · {error}"
  },
  action: {
    stop: "Parar o watcher do grepai",
    restart: "Reiniciar o watcher do grepai",
    rebuild: "Reconstruir o índice do grepai",
    index: "Indexar o projeto (grepai index)"
  },
  problem: {
    stopped: "monitor do índice parado",
    neverIndexed: "nunca indexado"
  },
  band: {
    restartAll: "Reiniciar todos ({count})",
    indexAll: "Indexar todos ({count})",
    stopped: "{count, plural, one {monitor parado} other {monitores parados}}",
    neverIndexed: "{count, plural, one {nunca indexado} other {nunca indexados}}"
  }
};

// locales/zh-CN.json
var zh_CN_default = {
  line: {
    label: "grepai 语义索引"
  },
  state: {
    stale: "索引已过时 · 已停止更新 {age}",
    upToDate: "已是最新{age}",
    neverIndexed: "尚未建立索引",
    stopped: "监视器已停止{age}",
    crashing: "监视器反复崩溃，已暂停自动重启",
    crashingError: "监视器反复崩溃，已暂停自动重启 · {error}"
  },
  action: {
    stop: "停止 grepai 监视器",
    restart: "重启 grepai 监视器",
    rebuild: "重建 grepai 索引",
    index: "为项目建立索引（grepai index）"
  },
  problem: {
    stopped: "索引监视器已停止",
    neverIndexed: "从未建立索引"
  },
  band: {
    restartAll: "全部重启（{count}）",
    indexAll: "全部建立索引（{count}）",
    stopped: "{count, plural, other {个监视器已停止}}",
    neverIndexed: "{count, plural, other {个从未建立索引}}"
  }
};

// src/strings.ts
var t = createTranslator({ de: de_default, en: en_default, es: es_default, fr: fr_default, it: it_default, ja: ja_default, ko: ko_default, nl: nl_default, pl: pl_default, "pt-BR": pt_BR_default, "zh-CN": zh_CN_default });

// src/readings.ts
function gaveUp(watcher) {
  return watcher.state === "stopped" && watcher.supervision?.gave_up === true;
}
var GREPAI_STALE_AFTER_MS = 24 * 60 * 60 * 1e3;
function isStale(watcher) {
  return watcher.index_age_ms !== null && watcher.index_age_ms > GREPAI_STALE_AFTER_MS;
}
function indexText(watcher) {
  if (!watcher || watcher.state === "no-cwd") return cwdValue(watcher);
  const age = watcher.index_age_ms !== null ? humanAge(watcher.index_age_ms) : null;
  const since = age ? ` · ${age}` : "";
  if (watcher.state === "running") return isStale(watcher) ? t("state.stale", { age: age ?? "" }) : t("state.upToDate", { age: since });
  if (watcher.state === "not-indexed") return t("state.neverIndexed");
  return gaveUp(watcher) ? t("state.crashing") : t("state.stopped", { age: since });
}
function indexDetail(watcher) {
  const error = gaveUp(watcher) ? watcher.supervision?.last_error : null;
  return error ? t("state.crashingError", { error }) : indexText(watcher);
}
function indexTone(watcher, asleep) {
  if (watcher.state === "no-cwd") return watcher.cwd_error ? "attention" : "neutral";
  if (watcher.state === "running") return isStale(watcher) ? "attention" : "ok";
  if (asleep) return "neutral";
  return watcher.state === "stopped" ? "broken" : "attention";
}
function indexProblems(watcher, asleep, gestures) {
  if (asleep || !watcher) return [];
  if (watcher.state === "stopped") {
    const rebuild = gaveUp(watcher);
    return [{
      kind: "watcher-stopped",
      tone: "broken",
      order: 50,
      icon: rebuild ? gestures.icons.rebuild : gestures.icons.start,
      label: t("problem.stopped"),
      action: rebuild ? { label: t("action.rebuild"), run: gestures.rebuild } : { label: t("action.restart"), run: gestures.start },
      bulk: { label: (projects) => t("band.restartAll", { count: projects }), run: gestures.start },
      groupLabel: (projects) => t("band.stopped", { count: projects })
    }];
  }
  if (watcher.state === "not-indexed") {
    return [{
      kind: "never-indexed",
      tone: "attention",
      order: 60,
      icon: gestures.icons.init,
      label: t("problem.neverIndexed"),
      action: { label: t("action.index"), run: gestures.init },
      bulk: { label: (projects) => t("band.indexAll", { count: projects }), run: gestures.init },
      groupLabel: (projects) => t("band.neverIndexed", { count: projects })
    }];
  }
  return [];
}

// src/line.tsx
var GREPAI_POLL_MS = 8e3;
var grepaiStatus = createProjectStatusStore({
  url: "/api/ui/grepai",
  read: (body) => {
    const watchers = body?.watchers;
    return Array.isArray(watchers) ? watchers : null;
  },
  pollMs: GREPAI_POLL_MS
});
async function runIndexAction(slug, action) {
  const body = await postProjectAction(`/api/ui/grepai/${encodeURIComponent(slug)}/${action}`, (j, status) => apiErrorMessage(j, { status }));
  if (body.watcher) grepaiStatus.set(body.watcher);
}
function GrepaiSignalLine() {
  const signal = useProjectSignal();
  const slug = signal?.project ?? null;
  const watcher = grepaiStatus.use(slug);
  const [busy, setBusy] = useState(null);
  async function act(action) {
    if (!slug) return;
    setBusy(action);
    try {
      await runIndexAction(slug, action);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(null);
    }
  }
  const asleep = signal?.asleep ?? false;
  const problems = indexProblems(watcher, asleep, {
    start: () => slug ? runIndexAction(slug, "start") : Promise.resolve(),
    init: () => slug ? runIndexAction(slug, "init") : Promise.resolve(),
    rebuild: () => slug ? runIndexAction(slug, "rebuild") : Promise.resolve(),
    icons: { start: /* @__PURE__ */ createElement3(Play, { "aria-hidden": true }), init: /* @__PURE__ */ createElement3(Zap, { "aria-hidden": true }), rebuild: /* @__PURE__ */ createElement3(RefreshCw, { "aria-hidden": true }) }
  });
  const report = signal?.report;
  useEffect(() => {
    report?.(problems);
  });
  if (!signal || !watcher || watcher.state === "no-cwd" && !watcher.cwd_error) return null;
  return /* @__PURE__ */ createElement3(
    ProjectSignalLine,
    {
      icon: /* @__PURE__ */ createElement3(ScanSearch, { "aria-hidden": true }),
      label: t("line.label"),
      text: indexText(watcher),
      detail: indexDetail(watcher),
      tone: indexTone(watcher, asleep)
    },
    watcher.state === "running" && /* @__PURE__ */ createElement3(ProjectSignalAction, { label: t("action.stop"), busy: busy === "stop", onClick: () => void act("stop") }, /* @__PURE__ */ createElement3(Square, { "aria-hidden": true })),
    watcher.state === "stopped" && /* @__PURE__ */ createElement3(ProjectSignalAction, { label: t("action.restart"), tone: asleep ? void 0 : "broken", busy: busy === "start", onClick: () => void act("start") }, /* @__PURE__ */ createElement3(Play, { "aria-hidden": true })),
    gaveUp(watcher) && /* @__PURE__ */ createElement3(ProjectSignalAction, { label: t("action.rebuild"), tone: asleep ? void 0 : "broken", busy: busy === "rebuild", onClick: () => void act("rebuild") }, /* @__PURE__ */ createElement3(RefreshCw, { "aria-hidden": true })),
    watcher.state === "not-indexed" && /* @__PURE__ */ createElement3(ProjectSignalAction, { label: t("action.index"), tone: asleep ? void 0 : "attention", busy: busy === "init", onClick: () => void act("init") }, /* @__PURE__ */ createElement3(Zap, { "aria-hidden": true }))
  );
}

// src/client.tsx
function apply(ctx) {
  ctx.slots.register({ slot: "project.signal", key: "index", order: 30 }, GrepaiSignalLine);
}
export {
  apply
};
