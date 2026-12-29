// src/client.tsx
import { installPackageStyles, scopedToPackage, whileZoneVisible } from "@timon/system";

// timon:styles
var styles_default = ":where([data-timon-in-orchestrator-self]) .mb-2, :where([data-timon-in-orchestrator-self]).mb-2 {\nmargin-bottom: 0.5rem\n}\n:where([data-timon-in-orchestrator-self]) .mt-2, :where([data-timon-in-orchestrator-self]).mt-2 {\nmargin-top: 0.5rem\n}\n:where([data-timon-in-orchestrator-self]) .mt-3, :where([data-timon-in-orchestrator-self]).mt-3 {\nmargin-top: 0.75rem\n}\n:where([data-timon-in-orchestrator-self]) .flex, :where([data-timon-in-orchestrator-self]).flex {\ndisplay: flex\n}\n:where([data-timon-in-orchestrator-self]) .grid, :where([data-timon-in-orchestrator-self]).grid {\ndisplay: grid\n}\n:where([data-timon-in-orchestrator-self]) .size-1\\.5, :where([data-timon-in-orchestrator-self]).size-1\\.5 {\nwidth: 0.375rem;\nheight: 0.375rem\n}\n:where([data-timon-in-orchestrator-self]) .size-3, :where([data-timon-in-orchestrator-self]).size-3 {\nwidth: 0.75rem;\nheight: 0.75rem\n}\n:where([data-timon-in-orchestrator-self]) .h-7, :where([data-timon-in-orchestrator-self]).h-7 {\nheight: 1.75rem\n}\n@keyframes pulse {\n50% {\nopacity: .5\n}\n}\n:where([data-timon-in-orchestrator-self]) .animate-pulse, :where([data-timon-in-orchestrator-self]).animate-pulse {\nanimation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite\n}\n@keyframes spin {\nto {\ntransform: rotate(360deg)\n}\n}\n:where([data-timon-in-orchestrator-self]) .animate-spin, :where([data-timon-in-orchestrator-self]).animate-spin {\nanimation: spin 1s linear infinite\n}\n:where([data-timon-in-orchestrator-self]) .grid-cols-\\[68px_1fr\\], :where([data-timon-in-orchestrator-self]).grid-cols-\\[68px_1fr\\] {\ngrid-template-columns: 68px 1fr\n}\n:where([data-timon-in-orchestrator-self]) .flex-wrap, :where([data-timon-in-orchestrator-self]).flex-wrap {\nflex-wrap: wrap\n}\n:where([data-timon-in-orchestrator-self]) .items-center, :where([data-timon-in-orchestrator-self]).items-center {\nalign-items: center\n}\n:where([data-timon-in-orchestrator-self]) .justify-end, :where([data-timon-in-orchestrator-self]).justify-end {\njustify-content: flex-end\n}\n:where([data-timon-in-orchestrator-self]) .gap-1, :where([data-timon-in-orchestrator-self]).gap-1 {\ngap: 0.25rem\n}\n:where([data-timon-in-orchestrator-self]) .gap-1\\.5, :where([data-timon-in-orchestrator-self]).gap-1\\.5 {\ngap: 0.375rem\n}\n:where([data-timon-in-orchestrator-self]) .gap-2, :where([data-timon-in-orchestrator-self]).gap-2 {\ngap: 0.5rem\n}\n:where([data-timon-in-orchestrator-self]) .gap-y-1\\.5, :where([data-timon-in-orchestrator-self]).gap-y-1\\.5 {\nrow-gap: 0.375rem\n}\n:where([data-timon-in-orchestrator-self]) .whitespace-pre-wrap, :where([data-timon-in-orchestrator-self]).whitespace-pre-wrap {\nwhite-space: pre-wrap\n}\n:where([data-timon-in-orchestrator-self]) .break-words, :where([data-timon-in-orchestrator-self]).break-words {\noverflow-wrap: break-word\n}\n:where([data-timon-in-orchestrator-self]) .rounded-full, :where([data-timon-in-orchestrator-self]).rounded-full {\nborder-radius: 9999px\n}\n:where([data-timon-in-orchestrator-self]) .border-warning\\/70, :where([data-timon-in-orchestrator-self]).border-warning\\/70 {\nborder-color: hsl(var(--warning) / 0.7)\n}\n:where([data-timon-in-orchestrator-self]) .bg-emerald-400, :where([data-timon-in-orchestrator-self]).bg-emerald-400 {\n--tw-bg-opacity: 1;\nbackground-color: rgb(52 211 153 / var(--tw-bg-opacity, 1))\n}\n:where([data-timon-in-orchestrator-self]) .bg-muted-foreground\\/40, :where([data-timon-in-orchestrator-self]).bg-muted-foreground\\/40 {\nbackground-color: hsl(var(--muted-foreground) / 0.4)\n}\n:where([data-timon-in-orchestrator-self]) .bg-red-400, :where([data-timon-in-orchestrator-self]).bg-red-400 {\n--tw-bg-opacity: 1;\nbackground-color: rgb(248 113 113 / var(--tw-bg-opacity, 1))\n}\n:where([data-timon-in-orchestrator-self]) .bg-warning, :where([data-timon-in-orchestrator-self]).bg-warning {\nbackground-color: hsl(var(--warning))\n}\n:where([data-timon-in-orchestrator-self]) .p-3, :where([data-timon-in-orchestrator-self]).p-3 {\npadding: 0.75rem\n}\n:where([data-timon-in-orchestrator-self]) .px-2, :where([data-timon-in-orchestrator-self]).px-2 {\npadding-left: 0.5rem;\npadding-right: 0.5rem\n}\n:where([data-timon-in-orchestrator-self]) .font-mono, :where([data-timon-in-orchestrator-self]).font-mono {\nfont-family: var(--font-mono), ui-monospace, monospace\n}\n:where([data-timon-in-orchestrator-self]) .text-\\[10\\.5px\\], :where([data-timon-in-orchestrator-self]).text-\\[10\\.5px\\] {\nfont-size: 10.5px\n}\n:where([data-timon-in-orchestrator-self]) .text-\\[11\\.5px\\], :where([data-timon-in-orchestrator-self]).text-\\[11\\.5px\\] {\nfont-size: 11.5px\n}\n:where([data-timon-in-orchestrator-self]) .text-\\[11px\\], :where([data-timon-in-orchestrator-self]).text-\\[11px\\] {\nfont-size: 11px\n}\n:where([data-timon-in-orchestrator-self]) .text-\\[12px\\], :where([data-timon-in-orchestrator-self]).text-\\[12px\\] {\nfont-size: 12px\n}\n:where([data-timon-in-orchestrator-self]) .tabular-nums, :where([data-timon-in-orchestrator-self]).tabular-nums {\n--tw-numeric-spacing: tabular-nums;\nfont-variant-numeric: var(--tw-ordinal) var(--tw-slashed-zero) var(--tw-numeric-figure) var(--tw-numeric-spacing) var(--tw-numeric-fraction)\n}\n:where([data-timon-in-orchestrator-self]) .text-muted-foreground, :where([data-timon-in-orchestrator-self]).text-muted-foreground {\ncolor: hsl(var(--muted-foreground))\n}\n:where([data-timon-in-orchestrator-self]) .text-red-400, :where([data-timon-in-orchestrator-self]).text-red-400 {\n--tw-text-opacity: 1;\ncolor: rgb(248 113 113 / var(--tw-text-opacity, 1))\n}\n:where([data-timon-in-orchestrator-self]) .text-warning, :where([data-timon-in-orchestrator-self]).text-warning {\ncolor: hsl(var(--warning))\n}\n:where([data-timon-in-orchestrator-self]) .outline, :where([data-timon-in-orchestrator-self]).outline {\noutline-style: solid\n}\n@keyframes enter {\nfrom {\nopacity: var(--tw-enter-opacity, 1);\ntransform: translate3d(var(--tw-enter-translate-x, 0), var(--tw-enter-translate-y, 0), 0) scale3d(var(--tw-enter-scale, 1), var(--tw-enter-scale, 1), var(--tw-enter-scale, 1)) rotate(var(--tw-enter-rotate, 0))\n}\n}\n@keyframes exit {\nto {\nopacity: var(--tw-exit-opacity, 1);\ntransform: translate3d(var(--tw-exit-translate-x, 0), var(--tw-exit-translate-y, 0), 0) scale3d(var(--tw-exit-scale, 1), var(--tw-exit-scale, 1), var(--tw-exit-scale, 1)) rotate(var(--tw-exit-rotate, 0))\n}\n}";

// src/panel.tsx
import { createElement as createElement3, Fragment, useCallback, useEffect, useState } from "react";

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

// ../../app/node_modules/lucide-react/dist/esm/icons/hammer.js
var Hammer = createLucideIcon("Hammer", [
  ["path", { d: "m15 12-8.373 8.373a1 1 0 1 1-3-3L12 9", key: "eefl8a" }],
  ["path", { d: "m18 15 4-4", key: "16gjal" }],
  [
    "path",
    {
      d: "m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172V7l-2.26-2.26a6 6 0 0 0-4.202-1.756L9 2.96l.92.82A6.18 6.18 0 0 1 12 8.4V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5",
      key: "b7pghm"
    }
  ]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/rotate-cw.js
var RotateCw = createLucideIcon("RotateCw", [
  ["path", { d: "M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8", key: "1p45f6" }],
  ["path", { d: "M21 3v5h-5", key: "1q7to0" }]
]);

// src/panel.tsx
import { apiErrorMessage, Button, formatAgeShort } from "@timon/ui";
import { useChatProject } from "@timon/system";

// src/strings.ts
import { createTranslator } from "@timon/ui";

// locales/de.json
var de_default = {
  panel: {
    state: "Status",
    rebuilding: "Rebuild…",
    since: "seit",
    mem: "Speicher",
    build: "Build",
    restartTitle: "Startet den Orchestrator-Prozess neu — beendet alle laufenden Missionen. Bestätigung nötig.",
    rebuildTitle: "npm run build, dann Neustart, wenn der Build gelingt — beendet alle laufenden Missionen. Bestätigung nötig.",
    confirm: "Bestätigen?",
    restarting: "Neustart…",
    restart: "Neu starten",
    building: "Build…",
    rebuild: "Neu bauen"
  },
  widget: {
    title: "Timon-Daemon",
    description: "Der Zustand von Timon selbst, für das Projekt timon."
  }
};

// locales/en.json
var en_default = {
  panel: {
    state: "state",
    rebuilding: "rebuild…",
    since: "since",
    mem: "mem",
    build: "build",
    restartTitle: "Restarts the orchestrator process — kills all in-flight missions. Confirmation required.",
    rebuildTitle: "npm run build then restart if the build passes — kills all in-flight missions. Confirmation required.",
    confirm: "Confirm?",
    restarting: "Restarting…",
    restart: "Restart",
    building: "Build…",
    rebuild: "Rebuild"
  },
  widget: {
    title: "Timon daemon",
    description: "The state of Timon itself, for the timon project."
  }
};

// locales/es.json
var es_default = {
  panel: {
    state: "estado",
    rebuilding: "recompilando…",
    since: "desde",
    mem: "mem",
    build: "build",
    restartTitle: "Reinicia el proceso del orquestador: termina todas las misiones en curso. Requiere confirmación.",
    rebuildTitle: "npm run build y luego reinicia si la compilación pasa: termina todas las misiones en curso. Requiere confirmación.",
    confirm: "¿Confirmar?",
    restarting: "Reiniciando…",
    restart: "Reiniciar",
    building: "Compilando…",
    rebuild: "Recompilar"
  },
  widget: {
    title: "Daemon de Timon",
    description: "El estado de Timon en sí, para el proyecto timon."
  }
};

// locales/fr.json
var fr_default = {
  panel: {
    state: "état",
    rebuilding: "rebuild…",
    since: "depuis",
    mem: "mem",
    build: "build",
    restartTitle: "Redémarre le process orchestrateur — tue toutes les missions en vol. Confirmation requise.",
    rebuildTitle: "npm run build puis redémarrage si le build passe — tue toutes les missions en vol. Confirmation requise.",
    confirm: "Confirmer ?",
    restarting: "Redémarrage…",
    restart: "Redémarrer",
    building: "Build…",
    rebuild: "Rebuild"
  },
  widget: {
    title: "Daemon Timon",
    description: "L'état de Timon lui-même, pour le projet timon."
  }
};

// locales/it.json
var it_default = {
  panel: {
    state: "stato",
    rebuilding: "rebuild…",
    since: "da",
    mem: "mem",
    build: "build",
    restartTitle: "Riavvia il processo dell’orchestratore — termina tutte le missioni in corso. Richiede conferma.",
    rebuildTitle: "npm run build poi riavvio se la build riesce — termina tutte le missioni in corso. Richiede conferma.",
    confirm: "Confermi?",
    restarting: "Riavvio…",
    restart: "Riavvia",
    building: "Build…",
    rebuild: "Rebuild"
  },
  widget: {
    title: "Daemon di Timon",
    description: "Lo stato di Timon stesso, per il progetto timon."
  }
};

// locales/ja.json
var ja_default = {
  panel: {
    state: "状態",
    rebuilding: "再ビルド…",
    since: "起動",
    mem: "メモリ",
    build: "ビルド",
    restartTitle: "オーケストレーターのプロセスを再起動します — 実行中のミッションはすべて終了します。確認が必要です。",
    rebuildTitle: "npm run build を実行し、ビルドが通れば再起動します — 実行中のミッションはすべて終了します。確認が必要です。",
    confirm: "確認しますか？",
    restarting: "再起動中…",
    restart: "再起動",
    building: "ビルド中…",
    rebuild: "再ビルド"
  },
  widget: {
    title: "Timon デーモン",
    description: "timon プロジェクト用の、Timon 自体の状態。"
  }
};

// locales/ko.json
var ko_default = {
  panel: {
    state: "상태",
    rebuilding: "다시 빌드…",
    since: "시작",
    mem: "메모리",
    build: "빌드",
    restartTitle: "오케스트레이터 프로세스를 다시 시작합니다 — 진행 중인 모든 미션이 종료됩니다. 확인이 필요합니다.",
    rebuildTitle: "npm run build를 실행하고 빌드가 통과하면 다시 시작합니다 — 진행 중인 모든 미션이 종료됩니다. 확인이 필요합니다.",
    confirm: "확인하시겠습니까?",
    restarting: "다시 시작하는 중…",
    restart: "다시 시작",
    building: "빌드 중…",
    rebuild: "다시 빌드"
  },
  widget: {
    title: "Timon 데몬",
    description: "timon 프로젝트용 Timon 자체의 상태."
  }
};

// locales/nl.json
var nl_default = {
  panel: {
    state: "status",
    rebuilding: "rebuild…",
    since: "sinds",
    mem: "geh.",
    build: "build",
    restartTitle: "Herstart het orchestratorproces — beëindigt alle lopende missies. Bevestiging vereist.",
    rebuildTitle: "npm run build en herstart als de build slaagt — beëindigt alle lopende missies. Bevestiging vereist.",
    confirm: "Bevestigen?",
    restarting: "Herstarten…",
    restart: "Herstarten",
    building: "Build…",
    rebuild: "Opnieuw bouwen"
  },
  widget: {
    title: "Timon-daemon",
    description: "De toestand van Timon zelf, voor het project timon."
  }
};

// locales/pl.json
var pl_default = {
  panel: {
    state: "stan",
    rebuilding: "przebudowa…",
    since: "od",
    mem: "pam.",
    build: "build",
    restartTitle: "Uruchamia ponownie proces orkiestratora — zabija wszystkie trwające misje. Wymaga potwierdzenia.",
    rebuildTitle: "npm run build, a następnie restart, jeśli build się powiedzie — zabija wszystkie trwające misje. Wymaga potwierdzenia.",
    confirm: "Potwierdzić?",
    restarting: "Ponowne uruchamianie…",
    restart: "Restartuj",
    building: "Build…",
    rebuild: "Przebuduj"
  },
  widget: {
    title: "Demon Timon",
    description: "Stan samego Timon, dla projektu timon."
  }
};

// locales/pt-BR.json
var pt_BR_default = {
  panel: {
    state: "estado",
    rebuilding: "recompilando…",
    since: "desde",
    mem: "mem",
    build: "build",
    restartTitle: "Reinicia o processo do orquestrador — encerra todas as missões em andamento. Requer confirmação.",
    rebuildTitle: "npm run build e depois reinicia se o build passar — encerra todas as missões em andamento. Requer confirmação.",
    confirm: "Confirmar?",
    restarting: "Reiniciando…",
    restart: "Reiniciar",
    building: "Compilando…",
    rebuild: "Recompilar"
  },
  widget: {
    title: "Daemon do Timon",
    description: "O estado do próprio Timon, para o projeto timon."
  }
};

// locales/zh-CN.json
var zh_CN_default = {
  panel: {
    state: "状态",
    rebuilding: "正在重新构建…",
    since: "启动时间",
    mem: "内存",
    build: "构建",
    restartTitle: "重启协调器进程会终止所有运行中的任务会话。需要确认。",
    rebuildTitle: "运行 npm run build，构建成功后重启。这会终止所有运行中的任务会话。需要确认。",
    confirm: "确定？",
    restarting: "正在重启…",
    restart: "重启",
    building: "正在构建…",
    rebuild: "重新构建"
  },
  widget: {
    title: "Timon 守护进程",
    description: "在 timon 项目中查看 Timon 自身的状态。"
  }
};

// src/strings.ts
var t = createTranslator({ de: de_default, en: en_default, es: es_default, fr: fr_default, it: it_default, ja: ja_default, ko: ko_default, nl: nl_default, pl: pl_default, "pt-BR": pt_BR_default, "zh-CN": zh_CN_default });

// src/panel.tsx
var POLL_MS = 4e3;
var CONFIRM_WINDOW_MS = 4e3;
function OrchestratorSelfWidget() {
  return useChatProject()?.slug === "timon" ? /* @__PURE__ */ createElement3(OrchestratorSelfPanel, null) : null;
}
function OrchestratorSelfPanel() {
  const [s, setS] = useState(null);
  const [busy, setBusy] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [err, setErr] = useState(null);
  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/ui/orchestrator/self", { cache: "no-store" });
      if (!r.ok) return;
      const j = await r.json();
      if (j.orchestrator) setS(j.orchestrator);
    } catch {
    }
  }, []);
  useEffect(() => {
    load();
    const t2 = setInterval(load, POLL_MS);
    return () => clearInterval(t2);
  }, [load]);
  useEffect(() => {
    if (!confirm) return;
    const t2 = setTimeout(() => setConfirm(null), CONFIRM_WINDOW_MS);
    return () => clearTimeout(t2);
  }, [confirm]);
  const run = useCallback(
    async (action) => {
      if (confirm !== action) {
        setConfirm(action);
        return;
      }
      setConfirm(null);
      setBusy(action);
      setErr(null);
      try {
        const r = await fetch(`/api/ui/orchestrator/self/${action}`, { method: "POST" });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) setErr(apiErrorMessage(j, { status: r.status }));
      } catch {
      } finally {
        setBusy(null);
        load();
      }
    },
    [confirm, load]
  );
  if (!s) return null;
  const dotClass = s.building ? "bg-warning" : s.active === "active" ? "bg-emerald-400" : s.active === "failed" ? "bg-red-400" : "bg-muted-foreground/40";
  return /* @__PURE__ */ createElement3("div", { className: "p-3" }, /* @__PURE__ */ createElement3("div", { className: "mb-2 flex items-center justify-end gap-2" }, /* @__PURE__ */ createElement3("span", { className: `size-1.5 rounded-full ${dotClass}`, "aria-hidden": true })), /* @__PURE__ */ createElement3("div", { className: "grid grid-cols-[68px_1fr] gap-y-1.5 text-[12px]" }, /* @__PURE__ */ createElement3("span", { className: "text-muted-foreground" }, t("panel.state")), /* @__PURE__ */ createElement3("span", { className: "text-[11px]" }, s.building ? t("panel.rebuilding") : s.active), s.since != null && /* @__PURE__ */ createElement3(Fragment, null, /* @__PURE__ */ createElement3("span", { className: "text-muted-foreground" }, t("panel.since")), /* @__PURE__ */ createElement3("span", { className: "tabular-nums text-[11px]", suppressHydrationWarning: true }, formatAgeShort(Math.max(0, Date.now() - s.since)))), s.memoryCurrentBytes != null && /* @__PURE__ */ createElement3(Fragment, null, /* @__PURE__ */ createElement3("span", { className: "text-muted-foreground" }, t("panel.mem")), /* @__PURE__ */ createElement3("span", { className: "tabular-nums text-[11px]" }, Math.round(s.memoryCurrentBytes / 1024 / 1024), " MB"))), err && /* @__PURE__ */ createElement3("p", { className: "mt-2 break-words text-[11.5px] text-red-400" }, err), s.buildError && /* @__PURE__ */ createElement3("p", { className: "mt-2 whitespace-pre-wrap break-words font-mono text-[10.5px] text-red-400" }, t("panel.build"), ": ", s.buildError), /* @__PURE__ */ createElement3("div", { className: "mt-3 flex flex-wrap gap-1.5" }, /* @__PURE__ */ createElement3(
    Button,
    {
      variant: "outline",
      size: "sm",
      className: `h-7 gap-1 px-2 text-[11px] ${confirm === "restart" ? "border-warning/70 text-warning" : ""}`,
      disabled: busy !== null || s.building,
      onClick: () => run("restart"),
      title: t("panel.restartTitle")
    },
    /* @__PURE__ */ createElement3(RotateCw, { className: `size-3 ${busy === "restart" ? "animate-spin" : ""}` }),
    confirm === "restart" ? t("panel.confirm") : busy === "restart" ? t("panel.restarting") : t("panel.restart")
  ), /* @__PURE__ */ createElement3(
    Button,
    {
      variant: "outline",
      size: "sm",
      className: `h-7 gap-1 px-2 text-[11px] ${confirm === "rebuild" ? "border-warning/70 text-warning" : ""}`,
      disabled: busy !== null || s.building,
      onClick: () => run("rebuild"),
      title: t("panel.rebuildTitle")
    },
    /* @__PURE__ */ createElement3(Hammer, { className: `size-3 ${s.building ? "animate-pulse" : ""}` }),
    confirm === "rebuild" ? t("panel.confirm") : s.building ? t("panel.building") : t("panel.rebuild")
  )));
}

// src/client.tsx
var PLUGIN = "orchestrator-self";
var PICTO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="7" rx="1.5"/><rect x="4" y="13" width="16" height="7" rx="1.5"/><path d="M7.5 7.5h.01M7.5 16.5h.01" stroke-width="2.6"/><path d="M11 7.5h5.5M11 16.5h5.5"/></svg>';
function apply(ctx) {
  ctx.effect(() => installPackageStyles(PLUGIN, styles_default));
  ctx.effect(() => whileZoneVisible("chat.panel.orchestrator-self", () => ctx.slots.register({
    slot: "chat.right.widget",
    key: "orchestrator",
    widget: {
      title: t("widget.title"),
      description: t("widget.description"),
      icon: PICTO,
      height: 240,
      minHeight: 130,
      // The place a person gave the card while this was a module.
      formerIds: ["plugin:@timon/orchestrator-self:orchestrator"]
    }
  }, scopedToPackage(PLUGIN, OrchestratorSelfWidget))));
}
export {
  apply
};
