import {
  BUILTIN_SOUNDS,
  CUSTOM_ACCEPT,
  CUSTOM_MAX_BYTES,
  CUSTOM_MAX_SECONDS,
  CUSTOM_SOUND,
  DEFAULT_NOTIFICATION_SOUND_PREFS,
  SOUND_EVENTS,
  clampVolume,
  clearCustomSound,
  importCustomSound,
  isSoundChoice,
  listCustomSounds,
  previewSound,
  setEventSound,
  useNotificationSoundPrefs
} from "/api/ui/plugin-bundles/notifications/client-chunk-GQPSUXCP.js";
import {
  FolderOpen,
  Play,
  X,
  t
} from "/api/ui/plugin-bundles/notifications/client-chunk-HEZLS42P.js";

// src/notification-sound-settings.tsx
import { createElement, useEffect, useId, useRef, useState } from "react";
import { Switch } from "@timon/ui";
import { toast } from "@timon/system";
var SELECT = "h-8 rounded-md border border-border bg-field-page px-2 text-[13px] focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-60 [@media_(pointer:coarse)]:text-[16px]";
function NotificationSoundSettings() {
  const { prefs, ready, setPrefs } = useNotificationSoundPrefs();
  const id = useId();
  const [volume, setVolume] = useState(prefs.volume);
  useEffect(() => {
    setVolume(prefs.volume);
  }, [prefs.volume]);
  const [custom, setCustom] = useState({});
  useEffect(() => {
    let alive = true;
    void listCustomSounds().then((found) => {
      if (alive) setCustom(found);
    });
    return () => {
      alive = false;
    };
  }, []);
  const commitVolume = () => {
    const next = clampVolume(volume);
    if (next !== prefs.volume) setPrefs({ ...prefs, volume: next });
  };
  return /* @__PURE__ */ createElement(
    "section",
    {
      "data-notification-sound-settings": true,
      "aria-labelledby": `${id}-title`,
      className: "mt-4 max-w-2xl rounded-xl border border-border/60 bg-panel-card/80 px-4 py-3"
    },
    /* @__PURE__ */ createElement("h2", { id: `${id}-title`, className: "text-sm font-semibold" }, t("notifications.sounds.title")),
    /* @__PURE__ */ createElement("p", { className: "mt-0.5 max-w-[65ch] text-xs text-muted-foreground" }, t("notifications.sounds.hint")),
    /* @__PURE__ */ createElement("label", { className: "mt-3 flex flex-col gap-1.5 text-xs", htmlFor: `${id}-volume` }, /* @__PURE__ */ createElement("span", { className: "flex justify-between font-medium text-muted-foreground" }, t("notifications.sounds.volume"), /* @__PURE__ */ createElement("output", { className: "tabular-nums" }, volume === 0 ? t("notifications.sounds.muted") : `${volume} %`)), /* @__PURE__ */ createElement(
      "input",
      {
        id: `${id}-volume`,
        type: "range",
        min: 0,
        max: 100,
        step: 5,
        value: volume,
        disabled: !ready,
        onChange: (e) => setVolume(clampVolume(e.target.value)),
        onPointerUp: commitVolume,
        onKeyUp: commitVolume,
        onBlur: commitVolume,
        className: "w-full accent-primary disabled:opacity-60"
      }
    )),
    /* @__PURE__ */ createElement("ul", { className: "mt-3 space-y-2" }, SOUND_EVENTS.map((event) => /* @__PURE__ */ createElement(
      EventRow,
      {
        key: event,
        event,
        enabled: prefs.events[event].enabled,
        sound: prefs.events[event].sound,
        volume,
        disabled: !ready,
        customName: custom[event]?.name ?? null,
        toast: event === "taskStarted" ? { enabled: prefs.taskStartedToast, onChange: (taskStartedToast) => setPrefs({ ...prefs, taskStartedToast }) } : null,
        onEnabled: (enabled) => setPrefs(setEventSound(prefs, event, { enabled })),
        onSound: (sound) => setPrefs(setEventSound(prefs, event, { sound })),
        onImported: (name) => {
          setCustom((c) => ({ ...c, [event]: { name, size: 0 } }));
          setPrefs(setEventSound(prefs, event, { sound: CUSTOM_SOUND }));
        },
        onCleared: () => {
          setCustom((c) => {
            const { [event]: _gone, ...rest } = c;
            return rest;
          });
          if (prefs.events[event].sound === CUSTOM_SOUND) {
            setPrefs(setEventSound(prefs, event, { sound: DEFAULT_NOTIFICATION_SOUND_PREFS.events[event].sound }));
          }
        }
      }
    )))
  );
}
function EventRow({
  event,
  enabled,
  sound,
  volume,
  disabled,
  customName,
  toast: toastSetting,
  onEnabled,
  onSound,
  onImported,
  onCleared
}) {
  const id = useId();
  const picker = useRef(null);
  const [busy, setBusy] = useState(false);
  const label = t(`notifications.sounds.event.${event}.label`);
  const soundName = sound === CUSTOM_SOUND ? customName || t("notifications.sounds.custom.option") : t(`notifications.sounds.name.${sound}`);
  const onFile = async (file) => {
    if (!file || busy) return;
    setBusy(true);
    try {
      const outcome = await importCustomSound(event, file);
      if (outcome.ok) {
        onImported(outcome.name);
        return;
      }
      toast.error(t(`notifications.sounds.custom.error.${outcome.reason}`, {
        seconds: CUSTOM_MAX_SECONDS,
        kib: CUSTOM_MAX_BYTES / 1024
      }));
    } finally {
      setBusy(false);
      if (picker.current) picker.current.value = "";
    }
  };
  return /* @__PURE__ */ createElement("li", { "data-sound-event": event, className: "flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-foreground/[0.03] px-3 py-2.5" }, /* @__PURE__ */ createElement(
    Switch,
    {
      id: `${id}-on`,
      checked: enabled,
      disabled,
      onCheckedChange: onEnabled,
      "aria-label": t("notifications.sounds.enable", { event: label })
    }
  ), /* @__PURE__ */ createElement("label", { htmlFor: `${id}-on`, className: "min-w-0 flex-1 cursor-pointer" }, /* @__PURE__ */ createElement("span", { className: "block text-[13px] font-medium leading-snug" }, label), /* @__PURE__ */ createElement("span", { className: "block text-[12px] leading-snug text-muted-foreground" }, t(`notifications.sounds.event.${event}.description`))), /* @__PURE__ */ createElement("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ createElement(
    "select",
    {
      "aria-label": t("notifications.sounds.sound"),
      value: sound,
      disabled: disabled || !enabled,
      onChange: (e) => {
        if (isSoundChoice(e.target.value)) onSound(e.target.value);
      },
      className: SELECT
    },
    BUILTIN_SOUNDS.map((option) => /* @__PURE__ */ createElement("option", { key: option, value: option }, t(`notifications.sounds.name.${option}`))),
    customName !== null && /* @__PURE__ */ createElement("option", { value: CUSTOM_SOUND }, customName || t("notifications.sounds.custom.option"))
  ), /* @__PURE__ */ createElement(
    "input",
    {
      ref: picker,
      type: "file",
      accept: CUSTOM_ACCEPT,
      hidden: true,
      "data-sound-file": event,
      onChange: (e) => void onFile(e.target.files?.[0])
    }
  ), /* @__PURE__ */ createElement(
    "button",
    {
      type: "button",
      "data-sound-browse": event,
      disabled: disabled || busy,
      onClick: () => picker.current?.click(),
      "aria-label": t("notifications.sounds.custom.browse", { event: label }),
      title: t("notifications.sounds.custom.browse", { event: label }),
      className: "flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground disabled:opacity-40"
    },
    /* @__PURE__ */ createElement(FolderOpen, { className: "size-3.5", "aria-hidden": true })
  ), customName !== null && /* @__PURE__ */ createElement(
    "button",
    {
      type: "button",
      "data-sound-clear": event,
      disabled: disabled || busy,
      onClick: () => {
        void clearCustomSound(event).then((ok) => {
          if (ok) onCleared();
        });
      },
      "aria-label": t("notifications.sounds.custom.clear", { name: customName || t("notifications.sounds.custom.option") }),
      title: t("notifications.sounds.custom.clear", { name: customName || t("notifications.sounds.custom.option") }),
      className: "flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground disabled:opacity-40"
    },
    /* @__PURE__ */ createElement(X, { className: "size-3.5", "aria-hidden": true })
  ), /* @__PURE__ */ createElement(
    "button",
    {
      type: "button",
      "data-sound-preview": event,
      disabled: volume === 0,
      onClick: () => previewSound(sound, volume, event),
      "aria-label": t("notifications.sounds.listen", { sound: soundName }),
      title: t("notifications.sounds.listen", { sound: soundName }),
      className: "flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground disabled:opacity-40"
    },
    /* @__PURE__ */ createElement(Play, { className: "size-3.5", "aria-hidden": true })
  )), toastSetting && /* @__PURE__ */ createElement("div", { className: "flex basis-full items-center gap-x-4 pt-1" }, /* @__PURE__ */ createElement(
    Switch,
    {
      id: `${id}-toast`,
      checked: toastSetting.enabled,
      disabled,
      onCheckedChange: toastSetting.onChange,
      "data-sound-toast": event
    }
  ), /* @__PURE__ */ createElement("label", { htmlFor: `${id}-toast`, className: "min-w-0 flex-1 cursor-pointer" }, /* @__PURE__ */ createElement("span", { className: "block text-[13px] font-medium leading-snug" }, t(`notifications.sounds.event.${event}.toast`)), /* @__PURE__ */ createElement("span", { className: "block text-[12px] leading-snug text-muted-foreground" }, t(`notifications.sounds.event.${event}.toastDescription`)))));
}
export {
  NotificationSoundSettings
};
