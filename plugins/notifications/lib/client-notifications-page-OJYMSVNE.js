import {
  FEED_MAX_MAX,
  FEED_MAX_MIN,
  NOTIFICATION_TYPES,
  clampFeedMax,
  toggleNotificationType,
  useNotificationPrefs
} from "/api/ui/plugin-bundles/notifications/client-chunk-XYP4KN3G.js";
import {
  Bell,
  t
} from "/api/ui/plugin-bundles/notifications/client-chunk-HEZLS42P.js";

// src/notifications-page.tsx
import { createElement as createElement2, useEffect as useEffect2, useState as useState2 } from "react";
import { cn, formatDateTime } from "@timon/ui";
import {
  ChatLink,
  CopyNotificationButton,
  notificationHref,
  NotificationKindBadge,
  PluginPermissionNotificationAction,
  PRODUCT_NAME,
  renderSlotEntries,
  sseOn,
  systemNotificationText,
  useBoardOn,
  useProviderAccess,
  useSlotEntries
} from "@timon/system";

// src/notification-feed-settings.tsx
import { createElement, useEffect, useId, useState } from "react";
import { Input } from "@timon/ui";
var TYPE_LABEL = {
  action_required: "notifications.prefs.type.action_required",
  alert: "notifications.prefs.type.alert",
  report: "notifications.prefs.type.report"
};
function NotificationFeedSettings() {
  const { prefs, ready, setPrefs } = useNotificationPrefs();
  const maxId = useId();
  const [draft, setDraft] = useState(String(prefs.max));
  useEffect(() => {
    setDraft(String(prefs.max));
  }, [prefs.max]);
  const commit = () => {
    const max = clampFeedMax(draft);
    setDraft(String(max));
    if (max !== prefs.max) setPrefs({ ...prefs, max });
  };
  return /* @__PURE__ */ createElement(
    "section",
    {
      "data-notification-feed-settings": true,
      "aria-labelledby": `${maxId}-title`,
      className: "rounded-xl border border-border/60 bg-panel-card/80 px-4 py-3"
    },
    /* @__PURE__ */ createElement("h2", { id: `${maxId}-title`, className: "text-sm font-semibold" }, t("notifications.prefs.title")),
    /* @__PURE__ */ createElement("p", { className: "mt-0.5 text-xs text-muted-foreground" }, t("notifications.prefs.hint")),
    /* @__PURE__ */ createElement("fieldset", { className: "mt-3", disabled: !ready }, /* @__PURE__ */ createElement("legend", { className: "text-xs font-medium text-muted-foreground" }, t("notifications.prefs.types")), /* @__PURE__ */ createElement("div", { className: "mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5" }, NOTIFICATION_TYPES.map((type) => {
      const on = prefs.types.includes(type);
      const last = on && prefs.types.length === 1;
      return /* @__PURE__ */ createElement("label", { key: type, className: "flex items-center gap-2 text-sm", title: last ? t("notifications.prefs.lastType") : void 0 }, /* @__PURE__ */ createElement(
        "input",
        {
          type: "checkbox",
          "data-notification-type": type,
          checked: on,
          disabled: last,
          onChange: () => setPrefs(toggleNotificationType(prefs, type)),
          className: "size-4 accent-primary disabled:opacity-60"
        }
      ), t(TYPE_LABEL[type]));
    }))),
    /* @__PURE__ */ createElement("div", { className: "mt-3 flex flex-wrap items-center gap-2" }, /* @__PURE__ */ createElement("label", { htmlFor: maxId, className: "text-xs font-medium text-muted-foreground" }, t("notifications.prefs.max")), /* @__PURE__ */ createElement(
      Input,
      {
        id: maxId,
        type: "number",
        inputMode: "numeric",
        min: FEED_MAX_MIN,
        max: FEED_MAX_MAX,
        step: 1,
        value: draft,
        disabled: !ready,
        onChange: (e) => setDraft(e.target.value),
        onBlur: commit,
        onKeyDown: (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          }
        },
        className: "h-8 w-20 tabular-nums"
      }
    ), /* @__PURE__ */ createElement("span", { className: "text-xs text-muted-foreground" }, t("notifications.prefs.maxRange", { min: FEED_MAX_MIN, max: FEED_MAX_MAX })))
  );
}

// src/notifications-page.tsx
function fmtDate(ts) {
  return formatDateTime(ts, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}
function NotificationsPage() {
  const providers = useProviderAccess();
  const board = useBoardOn();
  const pushSettings = useSlotEntries("settings.notifications").filter((entry) => entry.key === "push");
  const [notifications, setNotifications] = useState2([]);
  const [loading, setLoading] = useState2(true);
  useEffect2(() => {
    let active = true;
    const refresh = async () => {
      try {
        const response = await fetch("/api/ui/notifications?archived=true&limit=200", { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json();
        if (active) setNotifications(data.notifications ?? []);
      } catch {
      } finally {
        if (active) setLoading(false);
      }
    };
    void refresh();
    const unsubscribe = sseOn("notifications_changed", refresh);
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);
  const typeLabel = {
    action_required: t("notifications.kind.action_required"),
    alert: t("notifications.kind.alert"),
    report: t("notifications.kind.report")
  };
  return /* @__PURE__ */ createElement2("div", { className: "h-full min-h-0 flex-1 overflow-y-auto" }, /* @__PURE__ */ createElement2("div", { className: "mx-auto w-full max-w-2xl px-4 pb-8 pt-4" }, /* @__PURE__ */ createElement2("div", { className: "mb-6 flex items-center gap-3" }, /* @__PURE__ */ createElement2(Bell, { className: "size-5 text-muted-foreground" }), /* @__PURE__ */ createElement2("h1", { className: "text-lg font-semibold" }, t("notifications.archiveTitle")), /* @__PURE__ */ createElement2("span", { className: "rounded-full bg-muted px-2 py-0.5 text-xs font-medium tabular-nums text-muted-foreground" }, notifications.length)), /* @__PURE__ */ createElement2("div", { className: "mb-6 flex flex-col gap-3" }, renderSlotEntries(pushSettings), /* @__PURE__ */ createElement2(NotificationFeedSettings, null)), loading ? /* @__PURE__ */ createElement2("p", { className: "text-sm text-muted-foreground" }, t("notifications.loading")) : notifications.length === 0 ? /* @__PURE__ */ createElement2("p", { className: "text-sm text-muted-foreground" }, t("notifications.empty")) : /* @__PURE__ */ createElement2("div", { className: "flex flex-col gap-2" }, notifications.map((n) => {
    const href = notificationHref(n, { providers, board });
    const display = systemNotificationText(n);
    const card = /* @__PURE__ */ createElement2(
      "div",
      {
        className: cn(
          "rounded-xl bg-panel-card/80 px-4 py-3 transition-colors hover:bg-muted/50",
          n.dismissed_at && "opacity-60"
        )
      },
      /* @__PURE__ */ createElement2("div", { className: "flex items-start justify-between gap-3" }, /* @__PURE__ */ createElement2("div", { className: "min-w-0 flex-1" }, /* @__PURE__ */ createElement2("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ createElement2(NotificationKindBadge, { n, urgent: n.urgent === 1, label: n.urgent === 1 ? t("notifications.urgent") : typeLabel[n.type] }), n.dismissed_at && /* @__PURE__ */ createElement2("span", { className: "rounded-full bg-muted px-1.5 py-px text-[9.5px] font-semibold text-muted-foreground" }, t("notifications.dismissed"))), /* @__PURE__ */ createElement2("p", { className: "mt-0.5 text-[13.5px] font-semibold leading-snug" }, display.title), display.body && /* @__PURE__ */ createElement2("p", { className: "mt-1 whitespace-pre-wrap break-words text-[12.5px] leading-relaxed text-muted-foreground" }, display.body)), /* @__PURE__ */ createElement2("span", { className: "flex shrink-0 flex-col items-end gap-0.5 text-[10.5px] text-muted-foreground/70" }, /* @__PURE__ */ createElement2("span", { "data-notification-agent": true, className: "font-medium text-muted-foreground" }, n.agent ?? PRODUCT_NAME), /* @__PURE__ */ createElement2("span", { className: "tabular-nums" }, fmtDate(n.created_at)), /* @__PURE__ */ createElement2(CopyNotificationButton, { notification: display, className: "mt-1 size-6" }))),
      !href && /* @__PURE__ */ createElement2(PluginPermissionNotificationAction, { notification: n })
    );
    return href ? /* @__PURE__ */ createElement2("div", { key: n.id }, /* @__PURE__ */ createElement2(ChatLink, { href }, card), /* @__PURE__ */ createElement2(PluginPermissionNotificationAction, { notification: n })) : /* @__PURE__ */ createElement2("div", { key: n.id }, card);
  }))));
}
export {
  NotificationsPage
};
