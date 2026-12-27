// src/client.tsx
import { installPackageStyles, scopedToPackage, whileZoneVisible } from "@timon/system";

// timon:styles
var styles_default = ":where([data-timon-in-video-factory]) .absolute, :where([data-timon-in-video-factory]).absolute {\nposition: absolute\n}\n:where([data-timon-in-video-factory]) .relative, :where([data-timon-in-video-factory]).relative {\nposition: relative\n}\n:where([data-timon-in-video-factory]) .inset-y-0, :where([data-timon-in-video-factory]).inset-y-0 {\ntop: 0px;\nbottom: 0px\n}\n:where([data-timon-in-video-factory]) .left-0, :where([data-timon-in-video-factory]).left-0 {\nleft: 0px\n}\n:where([data-timon-in-video-factory]) .mb-2, :where([data-timon-in-video-factory]).mb-2 {\nmargin-bottom: 0.5rem\n}\n:where([data-timon-in-video-factory]) .block, :where([data-timon-in-video-factory]).block {\ndisplay: block\n}\n:where([data-timon-in-video-factory]) .inline-block, :where([data-timon-in-video-factory]).inline-block {\ndisplay: inline-block\n}\n:where([data-timon-in-video-factory]) .flex, :where([data-timon-in-video-factory]).flex {\ndisplay: flex\n}\n:where([data-timon-in-video-factory]) .size-1\\.5, :where([data-timon-in-video-factory]).size-1\\.5 {\nwidth: 0.375rem;\nheight: 0.375rem\n}\n:where([data-timon-in-video-factory]) .h-1\\.5, :where([data-timon-in-video-factory]).h-1\\.5 {\nheight: 0.375rem\n}\n:where([data-timon-in-video-factory]) .w-24, :where([data-timon-in-video-factory]).w-24 {\nwidth: 6rem\n}\n:where([data-timon-in-video-factory]) .shrink-0, :where([data-timon-in-video-factory]).shrink-0 {\nflex-shrink: 0\n}\n:where([data-timon-in-video-factory]) .flex-wrap, :where([data-timon-in-video-factory]).flex-wrap {\nflex-wrap: wrap\n}\n:where([data-timon-in-video-factory]) .items-center, :where([data-timon-in-video-factory]).items-center {\nalign-items: center\n}\n:where([data-timon-in-video-factory]) .items-baseline, :where([data-timon-in-video-factory]).items-baseline {\nalign-items: baseline\n}\n:where([data-timon-in-video-factory]) .justify-end, :where([data-timon-in-video-factory]).justify-end {\njustify-content: flex-end\n}\n:where([data-timon-in-video-factory]) .justify-between, :where([data-timon-in-video-factory]).justify-between {\njustify-content: space-between\n}\n:where([data-timon-in-video-factory]) .gap-1\\.5, :where([data-timon-in-video-factory]).gap-1\\.5 {\ngap: 0.375rem\n}\n:where([data-timon-in-video-factory]) .gap-2, :where([data-timon-in-video-factory]).gap-2 {\ngap: 0.5rem\n}\n:where([data-timon-in-video-factory]) .gap-x-2, :where([data-timon-in-video-factory]).gap-x-2 {\ncolumn-gap: 0.5rem\n}\n:where([data-timon-in-video-factory]) :is(.space-y-0\\.5 > :not([hidden]) ~ :not([hidden])), :where([data-timon-in-video-factory]):is(.space-y-0\\.5 > :not([hidden]) ~ :not([hidden])) {\n--tw-space-y-reverse: 0;\nmargin-top: calc(0.125rem * calc(1 - var(--tw-space-y-reverse)));\nmargin-bottom: calc(0.125rem * var(--tw-space-y-reverse))\n}\n:where([data-timon-in-video-factory]) :is(.space-y-2\\.5 > :not([hidden]) ~ :not([hidden])), :where([data-timon-in-video-factory]):is(.space-y-2\\.5 > :not([hidden]) ~ :not([hidden])) {\n--tw-space-y-reverse: 0;\nmargin-top: calc(0.625rem * calc(1 - var(--tw-space-y-reverse)));\nmargin-bottom: calc(0.625rem * var(--tw-space-y-reverse))\n}\n:where([data-timon-in-video-factory]) .overflow-hidden, :where([data-timon-in-video-factory]).overflow-hidden {\noverflow: hidden\n}\n:where([data-timon-in-video-factory]) .truncate, :where([data-timon-in-video-factory]).truncate {\noverflow: hidden;\ntext-overflow: ellipsis;\nwhite-space: nowrap\n}\n:where([data-timon-in-video-factory]) .rounded-full, :where([data-timon-in-video-factory]).rounded-full {\nborder-radius: 9999px\n}\n:where([data-timon-in-video-factory]) .border, :where([data-timon-in-video-factory]).border {\nborder-width: 1px\n}\n:where([data-timon-in-video-factory]) .bg-muted, :where([data-timon-in-video-factory]).bg-muted {\nbackground-color: hsl(var(--muted))\n}\n:where([data-timon-in-video-factory]) .bg-muted-foreground\\/40, :where([data-timon-in-video-factory]).bg-muted-foreground\\/40 {\nbackground-color: hsl(var(--muted-foreground) / 0.4)\n}\n:where([data-timon-in-video-factory]) .bg-muted-foreground\\/60, :where([data-timon-in-video-factory]).bg-muted-foreground\\/60 {\nbackground-color: hsl(var(--muted-foreground) / 0.6)\n}\n:where([data-timon-in-video-factory]) .bg-primary, :where([data-timon-in-video-factory]).bg-primary {\nbackground-color: hsl(var(--primary))\n}\n:where([data-timon-in-video-factory]) .p-3, :where([data-timon-in-video-factory]).p-3 {\npadding: 0.75rem\n}\n:where([data-timon-in-video-factory]) .text-\\[10\\.5px\\], :where([data-timon-in-video-factory]).text-\\[10\\.5px\\] {\nfont-size: 10.5px\n}\n:where([data-timon-in-video-factory]) .text-\\[11\\.5px\\], :where([data-timon-in-video-factory]).text-\\[11\\.5px\\] {\nfont-size: 11.5px\n}\n:where([data-timon-in-video-factory]) .text-\\[11px\\], :where([data-timon-in-video-factory]).text-\\[11px\\] {\nfont-size: 11px\n}\n:where([data-timon-in-video-factory]) .tabular-nums, :where([data-timon-in-video-factory]).tabular-nums {\n--tw-numeric-spacing: tabular-nums;\nfont-variant-numeric: var(--tw-ordinal) var(--tw-slashed-zero) var(--tw-numeric-figure) var(--tw-numeric-spacing) var(--tw-numeric-fraction)\n}\n:where([data-timon-in-video-factory]) .text-muted-foreground, :where([data-timon-in-video-factory]).text-muted-foreground {\ncolor: hsl(var(--muted-foreground))\n}\n:where([data-timon-in-video-factory]) .text-muted-foreground\\/60, :where([data-timon-in-video-factory]).text-muted-foreground\\/60 {\ncolor: hsl(var(--muted-foreground) / 0.6)\n}\n:where([data-timon-in-video-factory]) .text-muted-foreground\\/70, :where([data-timon-in-video-factory]).text-muted-foreground\\/70 {\ncolor: hsl(var(--muted-foreground) / 0.7)\n}\n:where([data-timon-in-video-factory]) .text-muted-foreground\\/80, :where([data-timon-in-video-factory]).text-muted-foreground\\/80 {\ncolor: hsl(var(--muted-foreground) / 0.8)\n}\n:where([data-timon-in-video-factory]) .text-warning, :where([data-timon-in-video-factory]).text-warning {\ncolor: hsl(var(--warning))\n}\n:where([data-timon-in-video-factory]) .filter, :where([data-timon-in-video-factory]).filter {\nfilter: var(--tw-blur) var(--tw-brightness) var(--tw-contrast) var(--tw-grayscale) var(--tw-hue-rotate) var(--tw-invert) var(--tw-saturate) var(--tw-sepia) var(--tw-drop-shadow)\n}\n@keyframes enter {\nfrom {\nopacity: var(--tw-enter-opacity, 1);\ntransform: translate3d(var(--tw-enter-translate-x, 0), var(--tw-enter-translate-y, 0), 0) scale3d(var(--tw-enter-scale, 1), var(--tw-enter-scale, 1), var(--tw-enter-scale, 1)) rotate(var(--tw-enter-rotate, 0))\n}\n}\n@keyframes exit {\nto {\nopacity: var(--tw-exit-opacity, 1);\ntransform: translate3d(var(--tw-exit-translate-x, 0), var(--tw-exit-translate-y, 0), 0) scale3d(var(--tw-exit-scale, 1), var(--tw-exit-scale, 1), var(--tw-exit-scale, 1)) rotate(var(--tw-exit-rotate, 0))\n}\n}\n:where([data-timon-in-video-factory]) .running, :where([data-timon-in-video-factory]).running {\nanimation-play-state: running\n}";

// src/panel.tsx
import { createElement, useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@timon/ui";
import { useChatProject } from "@timon/system";

// src/strings.ts
import { createTranslator } from "@timon/ui";

// locales/de.json
var de_default = {
  panel: {
    remaining: "noch ~{duration}",
    stalledFor: "seit {duration} ohne Fortschritt"
  },
  widget: {
    title: "Videofabrik",
    description: "Der Fortschritt jedes Videojobs innerhalb seines aktuellen Schritts."
  }
};

// locales/en.json
var en_default = {
  panel: {
    remaining: "~{duration} left",
    stalledFor: "stalled for {duration}"
  },
  widget: {
    title: "Video factory",
    description: "The progress of each video job inside its current step."
  }
};

// locales/es.json
var es_default = {
  panel: {
    remaining: "quedan ~{duration}",
    stalledFor: "detenido desde hace {duration}"
  },
  widget: {
    title: "Fábrica de vídeo",
    description: "El progreso de cada trabajo de vídeo dentro de su paso actual."
  }
};

// locales/fr.json
var fr_default = {
  panel: {
    remaining: "reste ~{duration}",
    stalledFor: "figé depuis {duration}"
  },
  widget: {
    title: "Production vidéo",
    description: "L'avancement de chaque job vidéo dans son étape en cours."
  }
};

// locales/it.json
var it_default = {
  panel: {
    remaining: "~{duration} rimanenti",
    stalledFor: "fermo da {duration}"
  },
  widget: {
    title: "Video factory",
    description: "L’avanzamento di ogni lavoro video all’interno del suo passo corrente."
  }
};

// locales/ja.json
var ja_default = {
  panel: {
    remaining: "残り約{duration}",
    stalledFor: "{duration}停滞中"
  },
  widget: {
    title: "動画ファクトリー",
    description: "各動画ジョブの、現在のステップ内での進捗。"
  }
};

// locales/ko.json
var ko_default = {
  panel: {
    remaining: "약 {duration} 남음",
    stalledFor: "{duration} 동안 멈춤"
  },
  widget: {
    title: "비디오 팩토리",
    description: "각 비디오 작업의 현재 단계 내 진행 상황."
  }
};

// locales/nl.json
var nl_default = {
  panel: {
    remaining: "nog ~{duration}",
    stalledFor: "loopt al {duration} vast"
  },
  widget: {
    title: "Videofabriek",
    description: "De voortgang van elke videojob binnen zijn huidige stap."
  }
};

// locales/pl.json
var pl_default = {
  panel: {
    remaining: "pozostało ~{duration}",
    stalledFor: "bez postępu od {duration}"
  },
  widget: {
    title: "Fabryka wideo",
    description: "Postęp każdego zadania wideo w jego bieżącym kroku."
  }
};

// locales/pt-BR.json
var pt_BR_default = {
  panel: {
    remaining: "restam ~{duration}",
    stalledFor: "parado há {duration}"
  },
  widget: {
    title: "Fábrica de vídeo",
    description: "O progresso de cada job de vídeo dentro da etapa atual."
  }
};

// locales/zh-CN.json
var zh_CN_default = {
  panel: {
    remaining: "约剩 {duration}",
    stalledFor: "已停滞 {duration}"
  },
  widget: {
    title: "视频工厂",
    description: "查看每项视频作业在当前步骤的进度。"
  }
};

// src/strings.ts
var t = createTranslator({ de: de_default, en: en_default, es: es_default, fr: fr_default, it: it_default, ja: ja_default, ko: ko_default, nl: nl_default, pl: pl_default, "pt-BR": pt_BR_default, "zh-CN": zh_CN_default });

// src/panel.tsx
var POLL_MS = 1e3;
var BAR_WIDTH = 14;
function formatDuration(ms) {
  const s = Math.max(0, Math.round(ms / 1e3));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  return `${m}m${String(s % 60).padStart(2, "0")}`;
}
function formatCounter(j) {
  if (j.total <= 0) return String(j.current);
  return j.unit === "sec" ? `${formatDuration(j.current * 1e3)}/${formatDuration(j.total * 1e3)}` : `${j.current}/${j.total}`;
}
function Bar({ job, tick }) {
  if (job.ratio === null) {
    const pos = job.stale ? 0 : Math.floor(tick / 400 % BAR_WIDTH);
    return /* @__PURE__ */ createElement("span", { className: "relative inline-block h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-muted" }, /* @__PURE__ */ createElement(
      "span",
      {
        className: cn("absolute inset-y-0 rounded-full", job.stale ? "bg-muted-foreground/40" : "bg-primary"),
        style: { left: `${pos / BAR_WIDTH * 100}%`, width: `${100 / BAR_WIDTH}%` }
      }
    ));
  }
  return /* @__PURE__ */ createElement("span", { className: "relative inline-block h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-muted" }, /* @__PURE__ */ createElement(
    "span",
    {
      className: cn("absolute inset-y-0 left-0 rounded-full", job.stale ? "bg-muted-foreground/60" : "bg-primary"),
      style: { width: `${Math.round(job.ratio * 100)}%` }
    }
  ));
}
function JobRow({ job, tick }) {
  const title = job.theme?.trim() || job.job_id.slice(0, 8);
  const stepLabel = job.phase ? `${job.stage} · ${job.phase}` : job.stage;
  return /* @__PURE__ */ createElement("li", { className: "space-y-0.5" }, /* @__PURE__ */ createElement("div", { className: "flex items-baseline justify-between gap-2" }, /* @__PURE__ */ createElement("span", { className: "truncate text-[11.5px]", title }, title), job.ratio !== null && /* @__PURE__ */ createElement("span", { className: "shrink-0 text-[11px] tabular-nums text-muted-foreground" }, Math.round(job.ratio * 100), "%")), /* @__PURE__ */ createElement("div", { className: "flex items-center gap-1.5" }, /* @__PURE__ */ createElement(Bar, { job, tick }), /* @__PURE__ */ createElement("span", { className: "text-[10.5px] tabular-nums text-muted-foreground/80" }, formatCounter(job))), /* @__PURE__ */ createElement("div", { className: "flex flex-wrap items-baseline gap-x-2 text-[10.5px] text-muted-foreground/70" }, /* @__PURE__ */ createElement("span", null, stepLabel), job.eta_ms !== null && !job.stale && /* @__PURE__ */ createElement("span", null, t("panel.remaining", { duration: formatDuration(job.eta_ms) })), job.stale && /* @__PURE__ */ createElement("span", { className: "text-warning" }, t("panel.stalledFor", { duration: formatDuration(Math.max(0, tick - job.updated_at)) }))), job.label && /* @__PURE__ */ createElement("p", { className: "truncate text-[10.5px] text-muted-foreground/60", title: job.label }, job.label));
}
function VideoFactoryWidget() {
  const slug = useChatProject()?.slug ?? null;
  const [snap, setSnap] = useState(null);
  const [tick, setTick] = useState(() => Date.now());
  const skew = useRef(0);
  const active = slug === "video-factory";
  const load = useCallback(async () => {
    if (!active) return;
    try {
      const r = await fetch("/api/ui/video-factory/progress", { cache: "no-store" });
      if (!r.ok) return;
      const j = await r.json();
      skew.current = j.now - Date.now();
      setSnap(j);
    } catch {
    }
  }, [active]);
  useEffect(() => {
    if (!active) return;
    load();
    const t2 = setInterval(load, POLL_MS);
    return () => clearInterval(t2);
  }, [active, load]);
  useEffect(() => {
    if (!active) return;
    const t2 = setInterval(() => setTick(Date.now() + skew.current), 120);
    return () => clearInterval(t2);
  }, [active]);
  if (!active || !snap?.available || snap.jobs.length === 0) return null;
  const runningCount = snap.jobs.filter((j) => !j.stale).length;
  return /* @__PURE__ */ createElement("div", { className: "p-3" }, /* @__PURE__ */ createElement("div", { className: "mb-2 flex items-center justify-end gap-2" }, /* @__PURE__ */ createElement(
    "span",
    {
      className: cn(
        "size-1.5 rounded-full",
        runningCount > 0 ? "bg-primary" : "bg-muted-foreground/40"
      ),
      "aria-hidden": true
    }
  )), /* @__PURE__ */ createElement("ul", { className: "space-y-2.5" }, snap.jobs.map((j) => /* @__PURE__ */ createElement(JobRow, { key: j.job_id, job: j, tick }))));
}

// src/client.tsx
var PLUGIN = "video-factory";
var PICTO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 10h17v8.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z"/><path d="M3.8 10l-.5-3.2a1.5 1.5 0 0 1 1.2-1.7l13.3-2.2a1.5 1.5 0 0 1 1.7 1.2l.4 2.4z"/><path d="M8.3 4.5l2.2 4M13.3 3.7l2.2 4"/></svg>';
function apply(ctx) {
  ctx.effect(() => installPackageStyles(PLUGIN, styles_default));
  ctx.effect(() => whileZoneVisible("chat.panel.video-factory", () => ctx.slots.register({
    slot: "chat.right.widget",
    key: "video",
    widget: {
      title: t("widget.title"),
      description: t("widget.description"),
      icon: PICTO,
      height: 240,
      minHeight: 130,
      // The place a person gave the card while this was a module.
      formerIds: ["plugin:@timon/video-factory:video"]
    }
  }, scopedToPackage(PLUGIN, VideoFactoryWidget))));
}
export {
  apply
};
