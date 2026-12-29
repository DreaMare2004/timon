import {
  StatusDot,
  X,
  refreshFleet,
  t,
  updateFleetMachine,
  useFleet
} from "/api/ui/plugin-bundles/machines/client-chunk-R6GFD2DY.js";

// src/settings.tsx
import { createElement as createElement2, useCallback as useCallback2, useEffect as useEffect2, useState as useState2 } from "react";
import { activeMachineId, apiLevelVerdict, cleanMachineName, fleetErrorKind, LOCAL_MACHINE_ID, MACHINE_NAME_MAX, MACHINE_URL_MAX, normalizeMachineUrl, onAddRequest, pairMachine, probeMachine, remoteAccountLabel, removeMachine, renameMachine, settingsPath, switchToLocal, switchToMachine, takeAddRequest, toast as toast2 } from "@timon/system";
import { Button as Button2, formatDateTime } from "@timon/ui";

// src/computer-sharing.tsx
import { createElement, Fragment, useCallback, useEffect, useState } from "react";
import { computerAppMode, DEFAULT_EXCLUDED_APPS as DEFAULT_EXCLUDED_APPS2, ExcludedAppsDialog, toast } from "@timon/system";
import { Button, Switch } from "@timon/ui";

// src/sharing-policy.ts
import { DEFAULT_EXCLUDED_APPS, normalizeAllowedApps, normalizeExcludedApps } from "@timon/system";
var NO_SHARING = { share: false, agents: [] };
function parseSharingPolicy(raw) {
  const body = raw && typeof raw === "object" ? raw : {};
  const policy = body.policy && typeof body.policy === "object" ? body.policy : null;
  if (!policy) return NO_SHARING;
  const agents = [];
  if (Array.isArray(policy.agents)) {
    for (const item of policy.agents) {
      if (!item || typeof item !== "object") continue;
      const entry = item;
      if (typeof entry.agent !== "string" || !entry.agent.trim()) continue;
      const wide = entry.allApps === true;
      agents.push({
        agent: entry.agent,
        apps: normalizeAllowedApps(entry.apps, "foreground"),
        ...wide ? { allApps: true, excludedApps: normalizeExcludedApps(entry.excludedApps) } : {}
      });
    }
  }
  return { share: policy.share === true, agents };
}
function parseConsentRequests(raw) {
  const list = raw && typeof raw === "object" ? raw.requests : void 0;
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const r = item;
    if (typeof r.id !== "string" || typeof r.agent !== "string") continue;
    out.push({ id: r.id, agent: r.agent, apps: normalizeAllowedApps(r.apps, "foreground"), ...r.allApps === true ? { allApps: true } : {}, at: typeof r.at === "number" ? r.at : 0 });
  }
  return out;
}
var path = (machineId, tail) => `/api/ui/machines/${encodeURIComponent(machineId)}/${tail}`;
async function fetchSharingPolicy(machineId) {
  try {
    const r = await fetch(path(machineId, "computer-policy"), { cache: "no-store" });
    return r.ok ? parseSharingPolicy(await r.json()) : null;
  } catch {
    return null;
  }
}
async function saveSharingPolicy(machineId, policy) {
  try {
    const r = await fetch(path(machineId, "computer-policy"), {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(policy)
    });
    return r.ok ? parseSharingPolicy(await r.json()) : null;
  } catch {
    return null;
  }
}
async function fetchConsentRequests(machineId) {
  try {
    const r = await fetch(path(machineId, "computer-requests"), { cache: "no-store" });
    return r.ok ? parseConsentRequests(await r.json()) : null;
  } catch {
    return null;
  }
}
async function answerConsentRequest(machineId, requestId, decision) {
  try {
    const r = await fetch(path(machineId, `computer-requests/${encodeURIComponent(requestId)}`), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ decision })
    });
    return r.ok ? parseSharingPolicy(await r.json()) : null;
  } catch {
    return null;
  }
}
function withAgentApps(policy, agent, apps) {
  const has = policy.agents.some((entry) => entry.agent === agent);
  const agents = has ? policy.agents.map((entry) => entry.agent === agent ? { ...entry, apps } : entry) : [...policy.agents, { agent, apps }];
  return { ...policy, agents };
}
function withAgentAllApps(policy, agent, wide) {
  const agents = policy.agents.map((entry) => {
    if (entry.agent !== agent) return entry;
    if (!wide.on) return { agent, apps: entry.apps };
    return { agent, apps: entry.apps, allApps: true, excludedApps: [...wide.excluded ?? entry.excludedApps ?? DEFAULT_EXCLUDED_APPS] };
  });
  return { ...policy, agents };
}
function withoutAgent(policy, agent) {
  return { ...policy, agents: policy.agents.filter((entry) => entry.agent !== agent) };
}

// src/computer-sharing.tsx
var POLL_MS = 5e3;
var INPUT = "h-7 min-w-0 flex-1 rounded-md border border-border bg-field-page px-2 text-[12px] [@media_(pointer:coarse)]:text-[16px]";
var MODE_LABELS = {
  foreground: "machines.sharing.modeForeground",
  virtual: "machines.sharing.modeVirtual",
  background: "machines.sharing.modeBackground"
};
var modeLabel = (mode) => t(MODE_LABELS[mode] ?? MODE_LABELS.foreground);
function requestTarget(apps, allApps = false) {
  if (allApps) return t("machines.sharing.requestAllApps");
  return apps.length ? apps.map((entry) => `${entry.app} (${modeLabel(entry.mode)})`).join(", ") : t("machines.sharing.requestNoApp");
}
function AgentRow({ agent, apps, allApps, excluded, onApps, onAllApps, onRemove, disabled }) {
  const [text, setText] = useState("");
  const [editing, setEditing] = useState(false);
  const add = (event) => {
    event.preventDefault();
    const name = text.trim();
    if (!name || apps.some((entry) => entry.app.toLowerCase() === name.toLowerCase())) {
      setText("");
      return;
    }
    onApps([...apps, { app: name, mode: "foreground" }]);
    setText("");
  };
  return /* @__PURE__ */ createElement("li", { "data-computer-sharing-agent": agent, className: "space-y-1.5 rounded-md bg-muted/40 px-2.5 py-2" }, /* @__PURE__ */ createElement("div", { className: "flex items-center justify-between gap-2" }, /* @__PURE__ */ createElement("span", { className: "min-w-0 truncate text-[12.5px] font-medium" }, agent), /* @__PURE__ */ createElement(Button, { type: "button", size: "sm", variant: "ghost", className: "h-6 text-[11.5px] text-destructive", disabled, onClick: onRemove }, t("machines.sharing.removeAgent"))), /* @__PURE__ */ createElement("div", { "data-computer-sharing-all-apps": allApps ? "on" : "off", className: "space-y-1" }, /* @__PURE__ */ createElement("label", { className: "flex items-center gap-2 text-[12px]" }, /* @__PURE__ */ createElement(Switch, { checked: allApps, disabled, onCheckedChange: (on) => onAllApps({ on }), "aria-label": t("machines.sharing.allApps", { agent }), "data-computer-sharing-all-apps-switch": true }), /* @__PURE__ */ createElement("span", null, t("machines.sharing.allAppsLabel"))), allApps && /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement("p", { className: "text-[11.5px] text-muted-foreground" }, t("machines.sharing.allAppsWarning")), /* @__PURE__ */ createElement("div", { className: "flex items-center gap-2 text-[11.5px]" }, /* @__PURE__ */ createElement("span", { className: "min-w-0 flex-1", "data-computer-sharing-excluded-count": true }, t("machines.sharing.excludedCount", { count: excluded.length })), /* @__PURE__ */ createElement(Button, { type: "button", size: "sm", variant: "outline", className: "h-6 text-[11.5px]", disabled, onClick: () => setEditing(true), "data-computer-sharing-excluded-edit": true }, t("machines.sharing.excludedEdit"))))), editing && /* @__PURE__ */ createElement(
    ExcludedAppsDialog,
    {
      initial: excluded,
      onCancel: () => setEditing(false),
      onSave: (next) => {
        onAllApps({ on: true, excluded: next });
        setEditing(false);
      }
    }
  ), apps.length === 0 && !allApps && /* @__PURE__ */ createElement("p", { className: "text-[11.5px] text-muted-foreground" }, t("machines.sharing.noApps")), /* @__PURE__ */ createElement("ul", { className: "space-y-1" }, apps.map((entry) => /* @__PURE__ */ createElement("li", { key: entry.app.toLowerCase(), "data-computer-sharing-app": true, className: "flex items-center gap-2 text-[12px]" }, /* @__PURE__ */ createElement("span", { className: "min-w-0 flex-1 truncate" }, entry.app), /* @__PURE__ */ createElement(
    "select",
    {
      "aria-label": t("machines.sharing.modeFor", { app: entry.app }),
      className: "h-6 rounded-md border border-border bg-background px-1 text-[11.5px] [@media_(pointer:coarse)]:text-[16px]",
      value: entry.mode,
      disabled,
      onChange: (event) => onApps(apps.map((other) => other === entry ? { app: entry.app, mode: computerAppMode(event.target.value) } : other))
    },
    /* @__PURE__ */ createElement("option", { value: "foreground" }, modeLabel("foreground")),
    /* @__PURE__ */ createElement("option", { value: "virtual" }, modeLabel("virtual")),
    /* @__PURE__ */ createElement("option", { value: "background" }, modeLabel("background"))
  ), /* @__PURE__ */ createElement(
    "button",
    {
      type: "button",
      "aria-label": t("machines.sharing.removeApp", { app: entry.app }),
      className: "rounded p-0.5 text-muted-foreground hover:text-foreground",
      disabled,
      onClick: () => onApps(apps.filter((other) => other !== entry))
    },
    /* @__PURE__ */ createElement(X, { className: "size-3.5", "aria-hidden": true })
  )))), /* @__PURE__ */ createElement("form", { onSubmit: add, className: "flex items-center gap-2" }, /* @__PURE__ */ createElement("input", { className: INPUT, "aria-label": t("machines.sharing.addAppLabel", { agent }), placeholder: t("machines.sharing.addAppPlaceholder"), maxLength: 200, value: text, onChange: (event) => setText(event.target.value) }), /* @__PURE__ */ createElement(Button, { type: "submit", size: "sm", variant: "outline", className: "h-7 text-[12px]", disabled: disabled || text.trim() === "" }, t("machines.sharing.addApp"))));
}
function ComputerSharingView({
  machineName,
  policy,
  requests,
  busy,
  onShare,
  onPolicy,
  onAnswer
}) {
  const [agentText, setAgentText] = useState("");
  const addAgent = (event) => {
    event.preventDefault();
    const name = agentText.trim();
    setAgentText("");
    if (!name || policy.agents.some((entry) => entry.agent === name)) return;
    onPolicy(withAgentApps(policy, name, []));
  };
  return /* @__PURE__ */ createElement("div", { "data-computer-sharing": true, className: "space-y-2 rounded-md bg-background/60 px-3 py-2.5" }, /* @__PURE__ */ createElement("label", { className: "flex items-start gap-3" }, /* @__PURE__ */ createElement(Switch, { checked: policy.share, disabled: busy, onCheckedChange: onShare, "aria-label": t("machines.sharing.switch", { name: machineName }), "data-computer-sharing-switch": true }), /* @__PURE__ */ createElement("span", { className: "leading-snug" }, /* @__PURE__ */ createElement("span", { className: "block text-[12.5px] font-medium" }, t("machines.sharing.switch", { name: machineName })), /* @__PURE__ */ createElement("span", { className: "block text-[11.5px] text-muted-foreground" }, t("machines.sharing.hint", { name: machineName })))), requests.map((request) => /* @__PURE__ */ createElement("div", { key: request.id, "data-computer-request": true, role: "group", "aria-label": t("machines.sharing.requestBadge"), className: "space-y-1.5 rounded-md bg-primary/10 px-3 py-2" }, /* @__PURE__ */ createElement("p", { className: "text-[12.5px] leading-snug" }, t("machines.sharing.request", { agent: request.agent, machine: machineName, apps: requestTarget(request.apps, request.allApps === true) })), /* @__PURE__ */ createElement("p", { className: "text-[11.5px] text-muted-foreground" }, t("machines.sharing.requestHint")), /* @__PURE__ */ createElement("div", { className: "flex gap-2" }, /* @__PURE__ */ createElement(Button, { type: "button", size: "sm", className: "h-7 text-[12px]", disabled: busy, onClick: () => onAnswer(request, "allow"), "data-computer-request-allow": true }, t("machines.sharing.allow")), /* @__PURE__ */ createElement(Button, { type: "button", size: "sm", variant: "outline", className: "h-7 text-[12px]", disabled: busy, onClick: () => onAnswer(request, "refuse"), "data-computer-request-refuse": true }, t("machines.sharing.refuse"))))), (policy.share || policy.agents.length > 0) && /* @__PURE__ */ createElement("div", { className: "space-y-1.5" }, /* @__PURE__ */ createElement("h4", { className: "text-[12px] font-medium" }, t("machines.sharing.agentsTitle", { name: machineName })), /* @__PURE__ */ createElement("p", { className: "text-[11.5px] text-muted-foreground" }, t("machines.sharing.agentsHint", { name: machineName })), policy.agents.length === 0 && /* @__PURE__ */ createElement("p", { className: "text-[11.5px] text-muted-foreground", "data-computer-sharing-empty": true }, t("machines.sharing.noAgents")), /* @__PURE__ */ createElement("ul", { className: "space-y-1.5" }, policy.agents.map((entry) => /* @__PURE__ */ createElement(
    AgentRow,
    {
      key: entry.agent,
      agent: entry.agent,
      apps: entry.apps,
      allApps: entry.allApps === true,
      excluded: entry.excludedApps ?? DEFAULT_EXCLUDED_APPS2,
      disabled: busy,
      onApps: (next) => onPolicy(withAgentApps(policy, entry.agent, next)),
      onAllApps: (next) => onPolicy(withAgentAllApps(policy, entry.agent, next)),
      onRemove: () => onPolicy(withoutAgent(policy, entry.agent))
    }
  ))), /* @__PURE__ */ createElement("form", { onSubmit: addAgent, className: "flex items-center gap-2" }, /* @__PURE__ */ createElement("input", { className: INPUT, "aria-label": t("machines.sharing.addAgentLabel"), placeholder: t("machines.sharing.addAgentPlaceholder"), maxLength: 200, value: agentText, onChange: (event) => setAgentText(event.target.value) }), /* @__PURE__ */ createElement(Button, { type: "submit", size: "sm", variant: "outline", className: "h-7 text-[12px]", disabled: busy || agentText.trim() === "" }, t("machines.sharing.addAgent")))));
}
function ComputerSharing({ machine }) {
  const [policy, setPolicy] = useState(null);
  const [requests, setRequests] = useState([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let cancelled = false;
    let timer;
    const tick = async (first) => {
      const [nextPolicy, nextRequests] = document.visibilityState === "hidden" && !first ? [null, null] : await Promise.all([first ? fetchSharingPolicy(machine.id) : Promise.resolve(null), fetchConsentRequests(machine.id)]);
      if (cancelled) return;
      if (nextPolicy) setPolicy(nextPolicy);
      if (nextRequests) setRequests(nextRequests);
      timer = setTimeout(() => void tick(false), POLL_MS);
    };
    void tick(true);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [machine.id]);
  const save = useCallback(async (next) => {
    setBusy(true);
    const saved = await saveSharingPolicy(machine.id, next);
    setBusy(false);
    if (!saved) {
      toast.error(t("machines.sharing.saveFailed"));
      return;
    }
    setPolicy(saved);
  }, [machine.id]);
  const answer = useCallback(async (request, decision) => {
    setBusy(true);
    const saved = await answerConsentRequest(machine.id, request.id, decision);
    setBusy(false);
    if (!saved) {
      toast.error(t("machines.sharing.answerFailed"));
      setRequests(await fetchConsentRequests(machine.id) ?? []);
      return;
    }
    setPolicy(saved);
    setRequests((current) => current.filter((other) => other.id !== request.id));
    toast.success(t(decision === "allow" ? "machines.sharing.allowed" : "machines.sharing.refused", { agent: request.agent }));
  }, [machine.id]);
  if (policy === null) return null;
  return /* @__PURE__ */ createElement(
    ComputerSharingView,
    {
      machineName: machine.name,
      policy,
      requests,
      busy,
      onShare: (share) => void save({ ...policy, share }),
      onPolicy: (next) => void save(next),
      onAnswer: (request, decision) => void answer(request, decision)
    }
  );
}

// src/settings.tsx
var INPUT2 = "h-8 w-full min-w-0 rounded-md border border-border bg-field-page px-2 text-[12.5px] [@media_(pointer:coarse)]:text-[16px]";
function errorMessage(failure) {
  return t(`machines.errors.${fleetErrorKind(failure)}`);
}
function formatDate(ms) {
  return formatDateTime(ms, { dateStyle: "medium", timeStyle: "short" });
}
function AddMachineForm({ onDone }) {
  const [url, setUrl] = useState2("");
  const [code, setCode] = useState2("");
  const [name, setName] = useState2("");
  const [busy, setBusy] = useState2(false);
  const [error, setError] = useState2(null);
  const cleanName = name.trim() === "" ? void 0 : cleanMachineName(name);
  const ready = url.trim() !== "" && code.trim() !== "" && cleanName !== null;
  const submit = async (event) => {
    event.preventDefault();
    if (!ready) return;
    setBusy(true);
    setError(null);
    const result = await pairMachine({ url: normalizeMachineUrl(url), code: code.trim(), ...cleanName ? { name: cleanName } : {} });
    setBusy(false);
    if (!result.ok) {
      setError(errorMessage(result));
      return;
    }
    toast2.success(t(result.value.created ? "machines.settings.paired" : "machines.settings.repaired", { name: result.value.machine.name }));
    await refreshFleet();
    onDone();
  };
  return /* @__PURE__ */ createElement2("form", { onSubmit: (event) => void submit(event), "aria-label": t("machines.settings.addTitle"), className: "space-y-3 rounded-md bg-muted/30 px-4 py-3" }, /* @__PURE__ */ createElement2("h3", { className: "text-[13px] font-medium" }, t("machines.settings.addTitle")), /* @__PURE__ */ createElement2("p", { className: "max-w-[65ch] text-[12px] leading-snug text-muted-foreground" }, t("machines.settings.addHint", { settingsPath: settingsPath("network", "devices") })), /* @__PURE__ */ createElement2("label", { className: "block space-y-1 text-[12px]" }, /* @__PURE__ */ createElement2("span", null, t("machines.settings.urlLabel")), /* @__PURE__ */ createElement2(
    "input",
    {
      className: INPUT2,
      type: "text",
      inputMode: "url",
      autoComplete: "url",
      spellCheck: false,
      placeholder: t("machines.settings.urlPlaceholder"),
      maxLength: MACHINE_URL_MAX,
      value: url,
      autoFocus: true,
      onChange: (event) => setUrl(event.target.value)
    }
  )), /* @__PURE__ */ createElement2("label", { className: "block space-y-1 text-[12px]" }, /* @__PURE__ */ createElement2("span", null, t("machines.settings.codeLabel")), /* @__PURE__ */ createElement2(
    "input",
    {
      className: `${INPUT2} tracking-[0.15em] tabular-nums`,
      autoComplete: "one-time-code",
      spellCheck: false,
      maxLength: 64,
      value: code,
      onChange: (event) => setCode(event.target.value)
    }
  )), /* @__PURE__ */ createElement2("label", { className: "block space-y-1 text-[12px]" }, /* @__PURE__ */ createElement2("span", null, t("machines.settings.nameLabel")), /* @__PURE__ */ createElement2("input", { className: INPUT2, maxLength: MACHINE_NAME_MAX, value: name, onChange: (event) => setName(event.target.value) })), error && /* @__PURE__ */ createElement2("p", { role: "alert", className: "text-[12px] text-destructive" }, error), /* @__PURE__ */ createElement2("div", { className: "flex flex-wrap gap-2" }, /* @__PURE__ */ createElement2(Button2, { type: "submit", size: "sm", className: "h-7 text-[12px]", disabled: busy || !ready }, busy ? t("machines.settings.pairing") : t("machines.settings.pair")), /* @__PURE__ */ createElement2(Button2, { type: "button", size: "sm", variant: "ghost", className: "h-7 text-[12px]", disabled: busy, onClick: onDone }, t("machines.settings.cancel"))));
}
function RenameForm({ machine, onDone }) {
  const [name, setName] = useState2(machine.name);
  const [busy, setBusy] = useState2(false);
  const clean = cleanMachineName(name);
  const submit = async (event) => {
    event.preventDefault();
    if (clean === null) return;
    if (clean === machine.name) {
      onDone();
      return;
    }
    setBusy(true);
    const result = await renameMachine(machine.id, clean);
    setBusy(false);
    if (!result.ok) {
      toast2.error(errorMessage(result));
      return;
    }
    updateFleetMachine(result.value);
    toast2.success(t("machines.settings.renamed"));
    onDone();
  };
  return /* @__PURE__ */ createElement2("form", { onSubmit: (event) => void submit(event), className: "flex flex-wrap items-center gap-2" }, /* @__PURE__ */ createElement2(
    "input",
    {
      "aria-label": t("machines.settings.renameLabel"),
      className: `${INPUT2} h-7 flex-1`,
      value: name,
      maxLength: MACHINE_NAME_MAX,
      autoFocus: true,
      onChange: (event) => setName(event.target.value),
      onKeyDown: (event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onDone();
        }
      }
    }
  ), /* @__PURE__ */ createElement2(Button2, { type: "submit", size: "sm", className: "h-7 text-[12px]", disabled: busy || clean === null }, t("machines.settings.save")), /* @__PURE__ */ createElement2(Button2, { type: "button", size: "sm", variant: "ghost", className: "h-7 text-[12px]", onClick: onDone }, t("machines.settings.cancel")));
}
function versionLine(machine) {
  const version = machine.version ? t("machines.settings.version", { version: machine.version }) : t("machines.settings.versionUnknown");
  const verdict = apiLevelVerdict(machine.api_level);
  if (machine.status !== "online" && machine.api_level === null) return version;
  if (verdict === "newer") return `${version} · ${t("machines.settings.apiNewer")}`;
  if (verdict === "too_old") return `${version} · ${t("machines.settings.apiTooOld")}`;
  if (verdict === "unknown") return `${version} · ${t("machines.settings.apiUnknown")}`;
  return version;
}
function MachineRow({ machine, active }) {
  const [mode, setMode] = useState2("view");
  const [busy, setBusy] = useState2(null);
  const account = remoteAccountLabel(machine);
  const check = async () => {
    setBusy("check");
    const result = await probeMachine(machine.id);
    setBusy(null);
    if (!result.ok) {
      toast2.error(errorMessage(result));
      return;
    }
    updateFleetMachine(result.value.machine);
    if (result.value.reachable) toast2.success(t("machines.settings.online", { name: machine.name }));
    else toast2.error(t(`machines.errors.${fleetErrorKind({ status: 502, error: "machine_unreachable", detail: result.value.machine.status })}`));
  };
  const go = async () => {
    setBusy("switch");
    const outcome = await switchToMachine(machine.id);
    if (outcome.ok) {
      if (outcome.kept) setBusy(null);
      return;
    }
    setBusy(null);
    toast2.error(errorMessage(outcome));
    void refreshFleet();
  };
  const remove = async () => {
    setBusy("remove");
    const result = await removeMachine(machine.id);
    if (!result.ok) {
      setBusy(null);
      setMode("view");
      toast2.error(errorMessage(result));
      return;
    }
    toast2.success(t(result.value.remoteRevoked ? "machines.settings.removed" : "machines.settings.removedNotRevoked"));
    if (active) {
      const outcome = await switchToLocal();
      if (!outcome.ok || !outcome.kept) return;
    }
    setBusy(null);
    setMode("view");
    await refreshFleet();
  };
  return /* @__PURE__ */ createElement2("li", { className: "space-y-2 rounded-md bg-muted/30 px-3 py-2" }, /* @__PURE__ */ createElement2("div", { className: "flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between" }, /* @__PURE__ */ createElement2("div", { className: "min-w-0 space-y-0.5" }, mode === "rename" ? /* @__PURE__ */ createElement2(RenameForm, { machine, onDone: () => setMode("view") }) : /* @__PURE__ */ createElement2("div", { className: "flex flex-wrap items-center gap-2" }, /* @__PURE__ */ createElement2(StatusDot, { status: machine.status }), /* @__PURE__ */ createElement2("span", { className: "truncate text-[13px] font-medium" }, machine.name), /* @__PURE__ */ createElement2("span", { className: "text-[11px] text-muted-foreground" }, t(`machines.status.${machine.status}`)), active && /* @__PURE__ */ createElement2("span", { className: "rounded-full bg-primary/15 px-2 py-0.5 text-[11px] text-primary" }, t("machines.settings.active"))), /* @__PURE__ */ createElement2("p", { className: "break-all text-[11px] text-muted-foreground" }, machine.url), account && /* @__PURE__ */ createElement2("p", { className: "text-[11px] text-muted-foreground" }, t(machine.remote_user.is_superadmin ? "machines.settings.actingAsAdmin" : "machines.settings.actingAs", { account })), /* @__PURE__ */ createElement2("p", { className: "text-[11px] tabular-nums text-muted-foreground" }, versionLine(machine), " · ", machine.last_ok_at ? t("machines.settings.lastSeen", { date: formatDate(machine.last_ok_at) }) : t("machines.settings.neverSeen"))), mode === "view" && /* @__PURE__ */ createElement2("div", { className: "flex shrink-0 flex-wrap items-center gap-1" }, !active && /* @__PURE__ */ createElement2(Button2, { type: "button", size: "sm", variant: "outline", className: "h-7 text-[12px]", disabled: busy !== null, onClick: () => void go() }, t("machines.settings.switchTo")), /* @__PURE__ */ createElement2(Button2, { type: "button", size: "sm", variant: "ghost", className: "h-7 text-[12px]", disabled: busy !== null, onClick: () => void check() }, busy === "check" ? t("machines.settings.checking") : t("machines.settings.check")), /* @__PURE__ */ createElement2(Button2, { type: "button", size: "sm", variant: "ghost", className: "h-7 text-[12px]", disabled: busy !== null, onClick: () => setMode("rename") }, t("machines.settings.rename")), /* @__PURE__ */ createElement2(Button2, { type: "button", size: "sm", variant: "ghost", className: "h-7 text-[12px] text-destructive", disabled: busy !== null, onClick: () => setMode("confirm") }, t("machines.settings.remove")))), mode !== "confirm" && /* @__PURE__ */ createElement2(ComputerSharing, { machine }), mode === "confirm" && /* @__PURE__ */ createElement2("div", { role: "alertdialog", "aria-label": t("machines.settings.remove"), className: "space-y-2 rounded-md bg-destructive/10 px-3 py-2" }, /* @__PURE__ */ createElement2("p", { className: "text-[12px] leading-snug" }, t("machines.settings.removeConfirm", { name: machine.name })), /* @__PURE__ */ createElement2("div", { className: "flex gap-2" }, /* @__PURE__ */ createElement2(Button2, { type: "button", size: "sm", variant: "destructive", className: "h-7 text-[12px]", disabled: busy !== null, onClick: () => void remove() }, t("machines.settings.removeAction")), /* @__PURE__ */ createElement2(Button2, { type: "button", size: "sm", variant: "ghost", className: "h-7 text-[12px]", disabled: busy !== null, onClick: () => setMode("view") }, t("machines.settings.cancel")))));
}
function MachinesSettings() {
  const fleet = useFleet();
  const [adding, setAdding] = useState2(false);
  const [activeId, setActiveId] = useState2(LOCAL_MACHINE_ID);
  const [leaving, setLeaving] = useState2(false);
  useEffect2(() => {
    setActiveId(activeMachineId());
  }, []);
  const openIfAsked = useCallback2(() => {
    if (takeAddRequest()) setAdding(true);
  }, []);
  useEffect2(() => {
    openIfAsked();
    return onAddRequest(openIfAsked);
  }, [openIfAsked]);
  const local = activeId === LOCAL_MACHINE_ID;
  const backHome = async () => {
    setLeaving(true);
    const outcome = await switchToLocal();
    if (outcome.ok) {
      if (outcome.kept) setLeaving(false);
      return;
    }
    setLeaving(false);
    toast2.error(errorMessage(outcome));
  };
  return /* @__PURE__ */ createElement2("div", { className: "space-y-6" }, /* @__PURE__ */ createElement2("p", { className: "max-w-[65ch] text-[13px] leading-snug text-muted-foreground" }, t("machines.settings.description")), /* @__PURE__ */ createElement2("section", { className: "flex flex-col gap-2 rounded-md bg-muted/30 px-3 py-2 sm:flex-row sm:items-center sm:justify-between" }, /* @__PURE__ */ createElement2("div", { className: "min-w-0 space-y-0.5" }, /* @__PURE__ */ createElement2("div", { className: "flex flex-wrap items-center gap-2" }, /* @__PURE__ */ createElement2(StatusDot, { status: "online" }), /* @__PURE__ */ createElement2("span", { className: "text-[13px] font-medium" }, t("machines.thisComputer")), local && /* @__PURE__ */ createElement2("span", { className: "rounded-full bg-primary/15 px-2 py-0.5 text-[11px] text-primary" }, t("machines.settings.active"))), /* @__PURE__ */ createElement2("p", { className: "text-[11px] text-muted-foreground" }, t("machines.settings.local"))), !local && /* @__PURE__ */ createElement2(Button2, { type: "button", size: "sm", variant: "outline", className: "h-7 text-[12px]", disabled: leaving, onClick: () => void backHome() }, t("machines.backToLocal"))), adding ? /* @__PURE__ */ createElement2(AddMachineForm, { onDone: () => setAdding(false) }) : /* @__PURE__ */ createElement2(Button2, { type: "button", size: "sm", className: "h-8 text-[12px]", onClick: () => setAdding(true) }, t("machines.settings.add")), /* @__PURE__ */ createElement2("section", { className: "space-y-2" }, /* @__PURE__ */ createElement2("h3", { className: "text-[13px] font-medium" }, t("machines.settings.listTitle")), fleet.failed && /* @__PURE__ */ createElement2("p", { role: "alert", className: "text-[12px] text-destructive" }, t("machines.settings.loadError")), fleet.machines !== null && fleet.machines.length === 0 && /* @__PURE__ */ createElement2("p", { className: "text-[12px] text-muted-foreground" }, t("machines.settings.empty")), fleet.machines !== null && fleet.machines.length > 0 && /* @__PURE__ */ createElement2("ul", { className: "space-y-2" }, fleet.machines.map((machine) => /* @__PURE__ */ createElement2(MachineRow, { key: machine.id, machine, active: machine.id === activeId })))));
}
export {
  MachinesSettings
};
