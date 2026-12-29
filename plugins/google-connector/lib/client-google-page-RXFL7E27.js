import {
  AccountInitial,
  ChevronRight,
  GoogleBreadcrumb,
  GoogleCallError,
  GoogleHeader,
  GoogleMark,
  LevelMenu,
  PortalScope,
  ServiceIcon,
  connectorStatus,
  googleApi,
  levelName,
  openConsent,
  serviceName,
  t,
  useGoogleAccounts
} from "/api/ui/plugin-bundles/google-connector/client-chunk-EAVZFMGC.js";
import {
  GOOGLE_CONNECTOR_ROUTE,
  GOOGLE_SERVICES,
  accountHref,
  accountTone,
  agentsWithServer,
  assignableAgents,
  connectorAbsent,
  scopesByService,
  serverAssignments,
  serviceState,
  servicesAsked,
  shortScope,
  withLevel
} from "/api/ui/plugin-bundles/google-connector/client-chunk-HRLPETO7.js";

// src/google-page.tsx
import { createElement as createElement4, Fragment, useEffect as useEffect4, useState as useState4 } from "react";
import { toast as toast4, TonePill as TonePill3, usePageAddress } from "@timon/system";
import { Button as Button4, ProviderSection as ProviderSection3, ProviderSettingRow as ProviderSettingRow3 } from "@timon/ui";

// src/account-view.tsx
import { createElement as createElement2, useCallback, useEffect as useEffect2, useState as useState2 } from "react";
import { refreshGoogleAccountNames, toast as toast2, TonePill } from "@timon/system";
import { Button as Button2, confirmAction, ProviderSection, ProviderSettingRow } from "@timon/ui";

// src/agents-dialog.tsx
import { createElement, useEffect, useMemo, useState } from "react";
import { toast } from "@timon/system";
import { Button, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, Switch } from "@timon/ui";
function AgentsDialog({ open, service, email, serverId, agents, onOpenChange, onSaved }) {
  const list = useMemo(() => assignableAgents(agents), [agents]);
  const withEmoji = list.some((a) => Boolean(a.emoji));
  const [chosen, setChosen] = useState(/* @__PURE__ */ new Set());
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (open) setChosen(new Set(agentsWithServer(list, serverId)));
  }, [open, list, serverId]);
  const toggle = (name, on) => setChosen((prev) => {
    const next = new Set(prev);
    if (on) next.add(name);
    else next.delete(name);
    return next;
  });
  const save = async () => {
    const changes = serverAssignments(list, serverId, chosen);
    setSaving(true);
    const failed = [];
    for (const change of changes) {
      try {
        await googleApi.setAgentServers(change.name, change.mcp_servers);
      } catch (err) {
        failed.push(`${change.name}: ${err.message}`);
      }
    }
    setSaving(false);
    if (failed.length > 0) toast.error(t("toast.agentsFailed", { error: failed.join(" · ").slice(0, 200) }));
    else if (changes.length > 0) toast.success(t("toast.agentsSaved", { service: serviceName(service) }));
    onSaved();
    if (failed.length === 0) onOpenChange(false);
  };
  return /* @__PURE__ */ createElement(Dialog, { open, onOpenChange: (next) => {
    if (!saving) onOpenChange(next);
  } }, /* @__PURE__ */ createElement(DialogContent, { style: { maxWidth: "28rem" }, "data-google-agents": service }, /* @__PURE__ */ createElement(PortalScope, null, /* @__PURE__ */ createElement(DialogHeader, null, /* @__PURE__ */ createElement(DialogTitle, { className: "break-words pr-6" }, t("agents.title", { service: serviceName(service), email }))), list.length === 0 ? /* @__PURE__ */ createElement("p", { className: "m-0 text-[13px] text-muted-foreground" }, t("agents.noAgent")) : /* @__PURE__ */ createElement("div", { className: "flex max-h-80 flex-col gap-0.5 overflow-auto rounded-xl bg-muted p-1" }, list.map((agent) => /* @__PURE__ */ createElement(
    "label",
    {
      key: agent.name,
      className: "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 hover:bg-background/60",
      "data-agent-choice": agent.name
    },
    withEmoji ? /* @__PURE__ */ createElement("span", { "aria-hidden": true, className: "w-5 shrink-0 text-center" }, agent.emoji ?? "") : null,
    /* @__PURE__ */ createElement("span", { className: "min-w-0 flex-1 truncate text-[13px] font-medium" }, agent.name),
    /* @__PURE__ */ createElement(
      Switch,
      {
        checked: chosen.has(agent.name),
        disabled: saving,
        "aria-label": agent.name,
        onCheckedChange: (on) => toggle(agent.name, on)
      }
    )
  ))), /* @__PURE__ */ createElement(DialogFooter, null, /* @__PURE__ */ createElement(Button, { type: "button", variant: "ghost", onClick: () => onOpenChange(false), disabled: saving }, t("action.cancel")), /* @__PURE__ */ createElement(Button, { type: "button", onClick: () => void save(), disabled: saving || list.length === 0, "data-google-agents-save": true }, t("action.save"))))));
}

// src/account-view.tsx
function accountStatus(account) {
  if (account.state === "reconnect_required") {
    const reason = account.reconnect_reason;
    return reason && ["invalid_grant", "no_refresh_token", "unauthorized", "client_changed"].includes(reason) ? t(`reconnect.${reason}`) : t("reconnect.generic");
  }
  return accountTone(account) === "action" ? t("account.partial") : t("account.connected");
}
function serviceLine(account, service) {
  const state = serviceState(account, service);
  if (state.kind === "off") return t("state.off");
  if (state.kind === "partial") {
    return state.level === "none" ? t("state.notGranted") : t("state.partial", { level: levelName(service, state.level), asked: levelName(service, state.asked) });
  }
  return levelName(service, state.level);
}
async function applyLevels(account, levels, refresh) {
  try {
    const started = await googleApi.setLevels(account.id, levels);
    if (started.authorize_url) {
      openConsent(started.authorize_url);
      toast2.info(started.remote ? t("connect.remote") : t("toast.consentOpened"));
    } else {
      toast2.success(t("toast.levelsSaved"));
    }
  } catch (err) {
    toast2.error(err.message);
  } finally {
    await refresh();
  }
}
function AccountView({ account, refresh, onGone }) {
  const [busy, setBusy] = useState2(false);
  const [agents, setAgents] = useState2([]);
  const [plugins, setPlugins] = useState2({ kind: "loading" });
  const [choosing, setChoosing] = useState2(null);
  const reconnect = account.state === "reconnect_required";
  const loadAgents = useCallback(async () => {
    try {
      setAgents(await googleApi.agents());
    } catch {
      setAgents([]);
    }
  }, []);
  const loadPlugins = useCallback(async () => {
    try {
      setPlugins({ kind: "ready", grants: (await googleApi.plugins(account.id)).plugins });
    } catch (err) {
      setPlugins(err instanceof GoogleCallError && err.code?.startsWith("google_") ? { kind: "ready", grants: [] } : { kind: "hidden" });
    }
  }, [account.id]);
  useEffect2(() => {
    void loadAgents();
    void loadPlugins();
  }, [loadAgents, loadPlugins]);
  const change = async (service, level) => {
    setBusy(true);
    await applyLevels(account, withLevel(account.levels, service, level), refresh);
    setBusy(false);
  };
  const doReconnect = async () => {
    setBusy(true);
    await applyLevels(account, void 0, refresh);
    setBusy(false);
  };
  const withdraw = async (grant) => {
    const ok = await confirmAction({
      title: t("plugins.withdrawTitle", { plugin: grant.plugin, email: account.email }),
      confirmLabel: t("action.withdraw"),
      destructive: true
    });
    if (!ok) return;
    try {
      await googleApi.withdraw(account.id, grant.plugin);
      toast2.success(t("toast.withdrawn", { plugin: grant.plugin, email: account.email }));
    } catch (err) {
      toast2.error(err.message);
    }
    await loadPlugins();
  };
  const disconnect = async () => {
    const ok = await confirmAction({
      title: t("disconnect.title", { email: account.email }),
      description: t("disconnect.detail"),
      confirmLabel: t("action.disconnect"),
      destructive: true
    });
    if (!ok) return;
    setBusy(true);
    try {
      const done = await googleApi.disconnect(account.id);
      if (done.revocation && !done.revocation.ok) toast2.warning(t("toast.revocationPending", { email: account.email }));
      else toast2.success(t("toast.disconnected", { email: account.email }));
      await refresh();
      refreshGoogleAccountNames();
      onGone();
    } catch (err) {
      toast2.error(err.message);
      setBusy(false);
    }
  };
  const served = GOOGLE_SERVICES.filter((s) => account.levels[s] !== "none");
  const choosingServer = choosing ? account.servers?.[choosing] ?? null : null;
  return /* @__PURE__ */ createElement2("div", { className: "space-y-6", "data-google-account": account.id }, /* @__PURE__ */ createElement2(
    GoogleHeader,
    {
      mark: /* @__PURE__ */ createElement2(AccountInitial, { email: account.email }),
      title: account.email,
      status: /* @__PURE__ */ createElement2(TonePill, { tone: accountTone(account), "data-account-state": account.state }, accountStatus(account)),
      action: reconnect ? /* @__PURE__ */ createElement2(Button2, { type: "button", onClick: () => void doReconnect(), disabled: busy, "data-google-reconnect": true }, t("action.reconnect")) : null
    }
  ), /* @__PURE__ */ createElement2(ProviderSection, { title: t("section.access") }, GOOGLE_SERVICES.map((service) => /* @__PURE__ */ createElement2(
    ProviderSettingRow,
    {
      key: service,
      "data-access-service": service,
      leading: /* @__PURE__ */ createElement2(ServiceIcon, { service, className: "text-muted-foreground" }),
      title: serviceName(service),
      status: serviceLine(account, service),
      action: /* @__PURE__ */ createElement2(
        LevelMenu,
        {
          service,
          value: account.levels[service],
          disabled: busy,
          onChoose: (level) => void change(service, level)
        }
      )
    }
  ))), served.length > 0 ? /* @__PURE__ */ createElement2(ProviderSection, { title: t("section.agents") }, served.map((service) => {
    const serverId = account.servers?.[service];
    const names = serverId ? agentsWithServer(agents, serverId) : [];
    return /* @__PURE__ */ createElement2(
      ProviderSettingRow,
      {
        key: service,
        "data-agents-service": service,
        leading: /* @__PURE__ */ createElement2(ServiceIcon, { service, className: "text-muted-foreground" }),
        title: serviceName(service),
        status: !serverId ? t("agents.unavailable") : names.length > 0 ? names.join(", ") : t("agents.none"),
        action: serverId ? /* @__PURE__ */ createElement2(
          Button2,
          {
            type: "button",
            variant: "outline",
            size: "sm",
            className: "h-8",
            onClick: () => setChoosing(service),
            "data-choose-agents": service
          },
          t("action.choose")
        ) : null
      }
    );
  })) : null, plugins.kind === "ready" ? /* @__PURE__ */ createElement2(ProviderSection, { title: t("section.plugins") }, plugins.grants.length === 0 ? /* @__PURE__ */ createElement2(ProviderSettingRow, { title: t("plugins.none") }) : plugins.grants.map((grant) => /* @__PURE__ */ createElement2(
    ProviderSettingRow,
    {
      key: grant.plugin,
      "data-plugin-grant": grant.plugin,
      title: grant.plugin,
      status: grant.scopes.map(shortScope).join(", "),
      action: /* @__PURE__ */ createElement2(Button2, { type: "button", variant: "ghost", size: "sm", className: "h-8", onClick: () => void withdraw(grant) }, t("action.withdraw"))
    }
  ))) : null, /* @__PURE__ */ createElement2(ProviderSection, { title: t("section.account") }, /* @__PURE__ */ createElement2(
    ProviderSettingRow,
    {
      title: t("disconnect.row"),
      status: t("disconnect.status"),
      action: /* @__PURE__ */ createElement2(
        Button2,
        {
          type: "button",
          variant: "outline",
          size: "sm",
          className: "h-8 text-destructive hover:text-destructive",
          onClick: () => void disconnect(),
          disabled: busy,
          "data-google-disconnect": true
        },
        t("action.disconnect")
      )
    }
  )), choosing && choosingServer ? /* @__PURE__ */ createElement2(
    AgentsDialog,
    {
      open: true,
      service: choosing,
      email: account.email,
      serverId: choosingServer,
      agents,
      onOpenChange: (open) => {
        if (!open) setChoosing(null);
      },
      onSaved: () => void loadAgents()
    }
  ) : null);
}

// src/plugin-consent.tsx
import { createElement as createElement3, useEffect as useEffect3, useState as useState3 } from "react";
import { toast as toast3, TonePill as TonePill2 } from "@timon/system";
import { Button as Button3, ProviderSection as ProviderSection2, ProviderSettingRow as ProviderSettingRow2 } from "@timon/ui";
function PluginConsentView({ requestId, onDone }) {
  const [loaded, setLoaded] = useState3({ kind: "loading" });
  const [busy, setBusy] = useState3(false);
  useEffect3(() => {
    let live = true;
    googleApi.consent(requestId).then((request2) => {
      if (live) setLoaded({ kind: "ready", request: request2 });
    }).catch((err) => {
      if (!live) return;
      setLoaded(err instanceof GoogleCallError && err.status === 404 ? { kind: "gone" } : { kind: "failed", message: err.message });
    });
    return () => {
      live = false;
    };
  }, [requestId]);
  if (loaded.kind === "loading") return /* @__PURE__ */ createElement3("p", { className: "m-0 text-[13px] text-muted-foreground" }, t("loading"));
  if (loaded.kind === "failed") return /* @__PURE__ */ createElement3("p", { role: "alert", className: "m-0 text-[13px] text-destructive" }, loaded.message);
  if (loaded.kind === "gone") {
    return /* @__PURE__ */ createElement3("div", { className: "space-y-3", "data-plugin-consent": "gone" }, /* @__PURE__ */ createElement3("p", { className: "m-0 text-[13px] text-muted-foreground" }, t("consent.gone")), /* @__PURE__ */ createElement3(Button3, { type: "button", variant: "outline", size: "sm", onClick: onDone }, t("consent.back")));
  }
  const { request } = loaded;
  const plugin = request.plugin.name || request.plugin.id;
  const authorize = async () => {
    setBusy(true);
    try {
      const started = await googleApi.authorize(requestId);
      if (started.authorize_url) {
        openConsent(started.authorize_url);
        toast3.info(started.remote ? t("connect.remote") : t("toast.consentOpened"));
      } else {
        toast3.success(t("toast.granted", { plugin }));
      }
      onDone();
    } catch (err) {
      toast3.error(err.message);
      setBusy(false);
    }
  };
  const decline = async () => {
    setBusy(true);
    try {
      await googleApi.decline(requestId);
      toast3.success(t("toast.declined", { plugin }));
    } catch {
    }
    onDone();
  };
  return /* @__PURE__ */ createElement3("div", { className: "space-y-6", "data-plugin-consent": request.plugin.id }, /* @__PURE__ */ createElement3(
    GoogleHeader,
    {
      mark: /* @__PURE__ */ createElement3(GoogleMark, { className: "size-7" }),
      title: t("consent.title", { plugin }),
      status: /* @__PURE__ */ createElement3(TonePill2, { tone: "action" }, t("consent.waiting"))
    }
  ), /* @__PURE__ */ createElement3(ProviderSection2, { title: t("consent.request") }, /* @__PURE__ */ createElement3(ProviderSettingRow2, { title: t("consent.plugin"), status: plugin }), /* @__PURE__ */ createElement3(
    ProviderSettingRow2,
    {
      title: t("consent.account"),
      status: request.email ?? t("consent.anyAccount")
    }
  )), /* @__PURE__ */ createElement3(ProviderSection2, { title: t("section.access") }, scopesByService(request.scopes).map(({ service, scopes }) => /* @__PURE__ */ createElement3(
    ProviderSettingRow2,
    {
      key: service,
      "data-consent-service": service,
      leading: /* @__PURE__ */ createElement3(ServiceIcon, { service, className: "text-muted-foreground" }),
      title: serviceName(service),
      status: scopes.join(", ")
    }
  ))), request.remote ? /* @__PURE__ */ createElement3("p", { className: "m-0 text-xs text-muted-foreground", "data-google-remote": true }, t("connect.remote")) : null, /* @__PURE__ */ createElement3("div", { className: "flex justify-end gap-2" }, /* @__PURE__ */ createElement3(Button3, { type: "button", variant: "ghost", onClick: () => void decline(), disabled: busy, "data-consent-decline": true }, t("action.decline")), /* @__PURE__ */ createElement3(Button3, { type: "button", onClick: () => void authorize(), disabled: busy, "data-consent-authorize": true }, t("action.authorize"))));
}

// src/google-page.tsx
var GOOGLE_FLOW = "google:connector";
function accountLine(account) {
  if (account.state === "reconnect_required") return accountStatus(account);
  const services = servicesAsked(account).map(serviceName);
  return services.length > 0 ? services.join(", ") : t("account.noService");
}
function AccountRow({ account, busy, onOpen, onReconnect }) {
  const reconnect = account.state === "reconnect_required";
  return /* @__PURE__ */ createElement4("div", { className: "flex min-w-0 items-center gap-2 rounded-lg pr-3 hover:bg-background/60", "data-google-account-row": account.id }, /* @__PURE__ */ createElement4(
    "button",
    {
      type: "button",
      onClick: onOpen,
      className: "flex min-w-0 flex-1 items-center gap-3 rounded-lg px-3 py-2.5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
    },
    /* @__PURE__ */ createElement4(AccountInitial, { email: account.email }),
    /* @__PURE__ */ createElement4("span", { className: "min-w-0 flex-1 space-y-0.5" }, /* @__PURE__ */ createElement4("span", { className: "block truncate text-[13px] font-medium" }, account.email), /* @__PURE__ */ createElement4(TonePill3, { tone: accountTone(account) }, accountLine(account))),
    reconnect ? null : /* @__PURE__ */ createElement4(ChevronRight, { "aria-hidden": true, className: "size-4 shrink-0 text-muted-foreground" })
  ), reconnect ? /* @__PURE__ */ createElement4(Button4, { type: "button", size: "sm", className: "h-8", onClick: onReconnect, disabled: busy, "data-row-reconnect": true }, t("action.reconnect")) : null);
}
function AccountsList({ answer, refresh, open }) {
  const [busy, setBusy] = useState4(false);
  const status = connectorStatus(answer);
  const { connector, accounts } = answer;
  const canConnect = connector.available && connector.vault;
  const connect = async () => {
    setBusy(true);
    try {
      const started = await googleApi.connect();
      if (started.authorize_url) openConsent(started.authorize_url);
      toast4.info(started.remote ? t("connect.remote") : t("toast.consentOpened"));
    } catch (err) {
      toast4.error(err.message);
    } finally {
      setBusy(false);
    }
  };
  const reconnect = async (account) => {
    setBusy(true);
    await applyLevels(account, void 0, refresh);
    setBusy(false);
  };
  return /* @__PURE__ */ createElement4("div", { className: "space-y-6" }, /* @__PURE__ */ createElement4(
    GoogleHeader,
    {
      mark: /* @__PURE__ */ createElement4(GoogleMark, { className: "size-7" }),
      title: t("title"),
      status: /* @__PURE__ */ createElement4(Fragment, null, /* @__PURE__ */ createElement4(TonePill3, { tone: status.tone, "data-connector-status": true }, status.text), connector.available && connector.testing ? /* @__PURE__ */ createElement4(TonePill3, { tone: "action", "data-connector-testing": true }, t("status.testing")) : null)
    }
  ), /* @__PURE__ */ createElement4(ProviderSection3, { title: t("section.accounts") }, accounts.map((account) => /* @__PURE__ */ createElement4(
    AccountRow,
    {
      key: account.id,
      account,
      busy,
      onOpen: () => open(account.id),
      onReconnect: () => void reconnect(account)
    }
  )), /* @__PURE__ */ createElement4(
    ProviderSettingRow3,
    {
      "data-google-connect-row": true,
      title: accounts.length === 0 ? t("connect.first") : t("connect.another"),
      status: !connector.available ? t("connect.misconfigured", { setting: connector.misconfigured_setting ?? "google.agentClient" }) : !connector.vault ? t("connect.vaultOff") : t("connect.services"),
      action: /* @__PURE__ */ createElement4(
        Button4,
        {
          type: "button",
          size: "sm",
          className: "h-8",
          disabled: !canConnect || busy,
          onClick: () => void connect(),
          "data-google-connect": true
        },
        t("action.connect")
      )
    }
  )));
}
function GoogleConnectorPage() {
  const { params, go } = usePageAddress();
  return /* @__PURE__ */ createElement4(GoogleConnectorView, { params, go });
}
function GoogleConnectorView({ params, go }) {
  const accountId = params.get("account");
  const consentId = params.get("consent");
  const { state, refresh } = useGoogleAccounts();
  useEffect4(() => {
    const oauth = params.get("oauth");
    if (oauth === "success") toast4.success(t("toast.connected"));
    else if (oauth === "error") toast4.error(t("toast.consentFailed", { error: (params.get("error") ?? "").slice(0, 200) || t("unknownError") }));
    if (oauth) go(accountId ? accountHref(accountId) : GOOGLE_CONNECTOR_ROUTE, false);
  }, [params, accountId, go]);
  useEffect4(() => {
    let channel = null;
    try {
      channel = new BroadcastChannel("timon-mcp-oauth");
      channel.onmessage = (event) => {
        if (event.data?.mcpId !== GOOGLE_FLOW) return;
        if (event.data.ok) toast4.success(t("toast.connected"));
        else if (event.data.error) toast4.error(t("toast.consentFailed", { error: String(event.data.error).slice(0, 200) }));
      };
    } catch {
    }
    return () => channel?.close();
  }, []);
  const toList = () => go(GOOGLE_CONNECTOR_ROUTE);
  const answer = state.kind === "ready" ? state.answer : null;
  if (state.kind === "loading" || answer && connectorAbsent(answer.connector)) {
    return /* @__PURE__ */ createElement4("main", { className: "flex flex-1 items-center justify-center p-6 text-sm text-muted-foreground", "data-google-connector-absent": answer ? "" : void 0 }, answer ? t("page.unknown", { path: GOOGLE_CONNECTOR_ROUTE }) : t("page.loading"));
  }
  const account = accountId && answer ? answer.accounts.find((a) => a.id === accountId) ?? null : null;
  const trail = [
    { label: t("breadcrumbRoot"), onClick: () => go("/plugins/connectors") },
    { label: t("name"), onClick: accountId || consentId ? toList : void 0 }
  ];
  if (account) trail.push({ label: account.email });
  else if (consentId) trail.push({ label: t("consent.crumb") });
  return /* @__PURE__ */ createElement4("div", { className: "h-full overflow-auto px-6 pb-8 pt-4", "data-google-connector-page": true }, /* @__PURE__ */ createElement4("div", { className: "mx-auto max-w-3xl space-y-6" }, /* @__PURE__ */ createElement4(GoogleBreadcrumb, { trail }), consentId ? /* @__PURE__ */ createElement4(PluginConsentView, { key: consentId, requestId: consentId, onDone: toList }) : state.kind === "failed" ? /* @__PURE__ */ createElement4("p", { role: "alert", className: "m-0 text-[13px] text-destructive" }, state.message) : accountId ? account ? /* @__PURE__ */ createElement4(AccountView, { account, refresh, onGone: () => go(GOOGLE_CONNECTOR_ROUTE, false) }) : /* @__PURE__ */ createElement4("div", { className: "space-y-3" }, /* @__PURE__ */ createElement4("p", { className: "m-0 text-[13px] text-muted-foreground" }, t("account.gone")), /* @__PURE__ */ createElement4(Button4, { type: "button", variant: "outline", size: "sm", onClick: toList }, t("consent.back"))) : /* @__PURE__ */ createElement4(AccountsList, { answer: state.answer, refresh, open: (id) => go(accountHref(id)) })));
}
export {
  GoogleConnectorPage,
  GoogleConnectorView
};
