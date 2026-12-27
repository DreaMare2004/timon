import {
  t
} from "/api/ui/plugin-bundles/chrome-extension/client-chunk-CZOG56YB.js";

// src/connect-chrome.tsx
import { createElement as createElement3, useCallback, useEffect as useEffect2, useRef, useState as useState3 } from "react";
import { Button as Button3, Switch } from "@timon/ui";
import { toast as toast3, useSettingsNavigation } from "@timon/system";

// src/pairing.ts
var BASE = "/api/ui/chrome-extension";
var EXTENSION_ID_PATTERN = /^[a-p]{32}$/;
var EXTENSION_NAME_MAX = 80;
var REJECTION_REASONS = /* @__PURE__ */ new Set(["origin", "verify", "unreachable", "existing"]);
function isExtensionId(value) {
  return EXTENSION_ID_PATTERN.test(value);
}
function extensionIdFromSearch(search) {
  const value = new URLSearchParams(search).get("extension_id")?.trim() ?? "";
  return isExtensionId(value) ? value : "";
}
function chromeRuntime() {
  const runtime = globalThis.chrome?.runtime;
  return runtime && typeof runtime.sendMessage === "function" ? runtime : null;
}
function canMessageExtension() {
  return chromeRuntime() !== null;
}
function sendPairToken(extensionId, token, baseUrl) {
  const runtime = chromeRuntime();
  if (!runtime) return Promise.resolve("unavailable");
  return new Promise((resolve) => {
    try {
      runtime.sendMessage(extensionId, { type: "timon-pair", token, base_url: baseUrl }, (response) => {
        if (runtime.lastError) {
          resolve("no_extension");
          return;
        }
        const answer = typeof response === "object" && response !== null ? response : null;
        if (answer?.ok === true) {
          resolve(null);
          return;
        }
        const reason = typeof answer?.reason === "string" && REJECTION_REASONS.has(answer.reason) ? answer.reason : "";
        resolve(reason ? `rejected_${reason}` : "rejected");
      });
    } catch {
      resolve("no_extension");
    }
  });
}
var jsonInit = (method, body) => ({
  method,
  ...body === void 0 ? {} : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }
});
async function call(path, init) {
  try {
    return await fetch(path, { cache: "no-store", ...init });
  } catch {
    return null;
  }
}
async function authorizeExtension(input) {
  if (!isExtensionId(input.extensionId)) return { ok: false, reason: "invalid_id" };
  const name = input.name.trim();
  const response = await call(`${BASE}/authorize`, jsonInit("POST", { extension_id: input.extensionId, ...name ? { name } : {} }));
  if (!response?.ok) return { ok: false, reason: "request" };
  const body = await response.json().catch(() => null);
  if (typeof body?.token !== "string" || typeof body.base_url !== "string" || body.base_url === "") return { ok: false, reason: "request" };
  const failure = await sendPairToken(input.extensionId, body.token, body.base_url);
  return failure ? { ok: false, reason: failure } : { ok: true };
}
async function createPairingCode() {
  const response = await call(`${BASE}/codes`, jsonInit("POST", {}));
  if (!response?.ok) return null;
  const body = await response.json().catch(() => null);
  if (typeof body?.code !== "string" || typeof body.expires_at !== "number" || typeof body.base_url !== "string") return null;
  return { code: body.code, expires_at: body.expires_at, baseUrl: body.base_url };
}
async function listExtensionTokens() {
  const response = await call(`${BASE}/tokens`, {});
  if (!response?.ok) return null;
  const body = await response.json().catch(() => null);
  return (body?.tokens ?? []).filter((row) => row.revoked_at === null);
}
async function revokeExtensionToken(id) {
  const response = await call(`${BASE}/tokens/${encodeURIComponent(id)}`, jsonInit("DELETE"));
  return response?.ok === true;
}
async function listPairRequests() {
  const response = await call(`${BASE}/pair-requests`, {});
  if (!response?.ok) return null;
  return (await response.json().catch(() => null))?.requests ?? [];
}
async function decidePairRequest(id, decision) {
  return (await call(`${BASE}/pair-requests/${encodeURIComponent(id)}`, jsonInit("POST", { decision })))?.ok === true;
}
function actionOf(profile) {
  if (profile.state === "connected" || profile.state === "paired") return null;
  if (profile.adding) return "waiting";
  if (profile.failed) return "retry";
  return profile.state === "installed" ? "pair" : "add";
}
function needsConnectCard(profiles) {
  return profiles !== null && !profiles.some((p) => p.state === "connected" || p.state === "paired");
}
async function getProfiles() {
  const response = await call(`${BASE}/profiles`, {});
  if (!response?.ok) return null;
  const body = await response.json().catch(() => null);
  return body && Array.isArray(body.profiles) && body.install ? { ...body, everywhere: body.everywhere ?? { available: false, placed: false, browsers: [] } } : null;
}
async function setEverywhere(on) {
  const response = await call(`${BASE}/everywhere`, jsonInit(on ? "POST" : "DELETE", on ? {} : void 0));
  return response?.ok ? await response.json().catch(() => null) : null;
}
async function addToProfile(id) {
  return (await call(`${BASE}/profiles/add`, jsonInit("POST", { id })))?.ok === true;
}
async function getAutonomy() {
  const response = await call(`${BASE}/autonomy`, {});
  return response?.ok ? await response.json().catch(() => null) : null;
}
async function setAutonomy(enabled, consent) {
  const response = await call(`${BASE}/autonomy`, jsonInit("PUT", { enabled, ...consent ? { consent: true } : {} }));
  const body = await response?.json().catch(() => null);
  if (response?.ok && body) return { ok: true, state: body };
  return { ok: false, consentRequired: body?.code === "consent_required" };
}

// src/all-profiles.tsx
import { createElement, useEffect, useState } from "react";
import { Button } from "@timon/ui";
import { toast } from "@timon/system";
var POLL_MS = 5e3;
function PairRequests() {
  const [requests, setRequests] = useState([]);
  useEffect(() => {
    const load = () => {
      void listPairRequests().then((list) => {
        if (list) setRequests(list);
      });
    };
    load();
    const timer = setInterval(load, POLL_MS);
    return () => clearInterval(timer);
  }, []);
  const decide = async (id, decision) => {
    if (!await decidePairRequest(id, decision)) toast.error(t("all.requestGone"));
    const list = await listPairRequests();
    if (list) setRequests(list);
  };
  if (requests.length === 0) return null;
  return /* @__PURE__ */ createElement("section", { className: "space-y-2", "aria-label": t("all.requestsTitle") }, /* @__PURE__ */ createElement("h3", { className: "text-[13px] font-medium" }, t("all.requestsTitle")), /* @__PURE__ */ createElement("ul", { className: "space-y-2" }, requests.map((r) => /* @__PURE__ */ createElement("li", { key: r.id, className: "flex flex-col gap-2 rounded-md bg-muted/30 px-3 py-2 sm:flex-row sm:items-center sm:justify-between", "data-testid": "pair-request" }, /* @__PURE__ */ createElement("p", { className: "text-[13px]" }, t("all.requestText", { label: r.label })), /* @__PURE__ */ createElement("span", { className: "flex gap-2" }, /* @__PURE__ */ createElement(Button, { type: "button", size: "sm", className: "h-7 text-[12px]", onClick: () => void decide(r.id, "allow") }, t("all.allow")), /* @__PURE__ */ createElement(Button, { type: "button", size: "sm", variant: "outline", className: "h-7 text-[12px]", onClick: () => void decide(r.id, "deny") }, t("all.deny")))))));
}

// src/connect-browser.tsx
import { createElement as createElement2, useState as useState2 } from "react";
import { Button as Button2 } from "@timon/ui";
import { toast as toast2 } from "@timon/system";

// src/format-date.ts
import { dateTimeFormat } from "@timon/system";
var formatDate = (ms) => dateTimeFormat({ dateStyle: "medium", timeStyle: "short" }).format(new Date(ms));

// src/connect-browser.tsx
function CopyValue({ label, value, big }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      toast2.success(t("pair.copied"));
    } catch {
      toast2.error(t("pair.copyError"));
    }
  };
  return /* @__PURE__ */ createElement2("div", { className: "flex flex-wrap items-center justify-between gap-2" }, /* @__PURE__ */ createElement2("p", { className: "min-w-0 text-[12px]" }, /* @__PURE__ */ createElement2("span", { className: "text-muted-foreground" }, label, " "), /* @__PURE__ */ createElement2("span", { className: big ? "text-[18px] font-medium tracking-[0.15em] tabular-nums select-all" : "break-all font-medium select-all" }, value)), /* @__PURE__ */ createElement2(Button2, { type: "button", size: "sm", variant: "outline", className: "h-7 text-[12px]", onClick: () => void copy() }, t("pair.copy")));
}
function CodeSteps() {
  const [code, setCode] = useState2(null);
  const [failed, setFailed] = useState2(false);
  const generate = async () => {
    setFailed(false);
    const created = await createPairingCode();
    if (created === null) {
      setCode(null);
      setFailed(true);
      return;
    }
    setCode(created);
  };
  return /* @__PURE__ */ createElement2("ol", { className: "space-y-3 text-[12px]", "data-testid": "pair-steps" }, /* @__PURE__ */ createElement2("li", { className: "space-y-2" }, /* @__PURE__ */ createElement2("p", { className: "font-medium" }, t("pair.step1")), /* @__PURE__ */ createElement2(Button2, { type: "button", size: "sm", variant: code ? "outline" : "default", className: "h-7 text-[12px]", onClick: () => void generate() }, t(code ? "pair.regenerate" : "code.generate")), failed && /* @__PURE__ */ createElement2("p", { role: "alert", className: "text-[12px] text-destructive" }, t("code.error"))), /* @__PURE__ */ createElement2("li", { className: "space-y-2" }, /* @__PURE__ */ createElement2("p", { className: "font-medium" }, t("pair.step2")), code ? /* @__PURE__ */ createElement2("div", { className: "space-y-2 rounded-md bg-background px-3 py-2", "data-testid": "pair-code" }, /* @__PURE__ */ createElement2(CopyValue, { label: t("pair.addressLabel"), value: code.baseUrl }), /* @__PURE__ */ createElement2(CopyValue, { label: t("pair.codeLabel"), value: code.code, big: true }), /* @__PURE__ */ createElement2("p", { className: "text-[11px] text-muted-foreground" }, t("code.expires", { date: formatDate(code.expires_at) })), window.location.protocol === "https:" && /* @__PURE__ */ createElement2("div", { className: "space-y-1", "data-testid": "code-remote-address" }, /* @__PURE__ */ createElement2(CopyValue, { label: t("code.remoteAddress"), value: window.location.origin }), /* @__PURE__ */ createElement2("p", { className: "max-w-[65ch] text-[11px] leading-snug text-muted-foreground" }, t("code.remoteHint")))) : /* @__PURE__ */ createElement2("p", { className: "text-[12px] text-muted-foreground" }, t("pair.step2Wait"))));
}
function ConnectBrowserBlock({ profiles }) {
  const connected = profiles.some((p) => p.state === "connected" || p.state === "paired");
  const [more, setMore] = useState2(false);
  const showSteps = !connected || more;
  return /* @__PURE__ */ createElement2("section", { className: "space-y-3 rounded-md bg-muted/30 px-4 py-3", "aria-label": t("pair.title"), "data-testid": "connect-browser", "data-connected": connected }, /* @__PURE__ */ createElement2("h3", { className: "text-[14px] font-medium" }, t("pair.title")), /* @__PURE__ */ createElement2(PairRequests, null), connected && /* @__PURE__ */ createElement2("p", { className: "text-[12px]", role: "status" }, t("pair.connected")), connected && !more && /* @__PURE__ */ createElement2(Button2, { type: "button", size: "sm", variant: "outline", className: "h-7 text-[12px]", onClick: () => setMore(true) }, t("pair.another")), showSteps && /* @__PURE__ */ createElement2(CodeSteps, null));
}

// src/connect-chrome.tsx
var CHROME_SETTINGS_TARGET = { category: "plugins", tab: "chrome-extension" };
var FAST_MS = 2e3;
var SLOW_MS = 8e3;
function useProfiles() {
  const [view, setView] = useState3(null);
  const [failed, setFailed] = useState3(false);
  const refresh = useCallback(async () => {
    const next = await getProfiles();
    setFailed(next === null);
    if (next) setView(next);
  }, []);
  const waiting = view?.profiles.some((p) => p.adding) ?? false;
  useEffect2(() => {
    void refresh();
    const timer = setInterval(() => {
      void refresh();
    }, waiting ? FAST_MS : SLOW_MS);
    return () => clearInterval(timer);
  }, [refresh, waiting]);
  return { view, failed, refresh };
}
function ProfileRow({ profile, onAdd }) {
  const action = actionOf(profile);
  const who = profile.email ? `${profile.name} · ${profile.email}` : profile.name;
  return /* @__PURE__ */ createElement3("li", { className: "flex flex-col gap-2 rounded-md bg-muted/30 px-3 py-2 sm:flex-row sm:items-center sm:justify-between", "data-testid": "chrome-profile", "data-state": profile.state, "data-profile": profile.id }, /* @__PURE__ */ createElement3("div", { className: "min-w-0 space-y-0.5" }, /* @__PURE__ */ createElement3("p", { className: "truncate text-[13px] font-medium" }, profile.remote ? t("connect.remote.label", { name: who, origin: profile.remote }) : t("connect.browserProfile", { name: who, browser: profile.browser })), /* @__PURE__ */ createElement3("p", { className: "text-[12px] text-muted-foreground", role: "status" }, t(profile.removed ? "connect.state.removed" : `connect.state.${profile.state}`), profile.state === "connected" && profile.autonomy !== null && ` · ${t(profile.autonomy ? "connect.autonomy.on" : "connect.autonomy.off")}`), profile.remote && /* @__PURE__ */ createElement3("p", { className: "max-w-[65ch] text-[11px] leading-snug text-muted-foreground", "data-testid": "chrome-remote-note" }, t("connect.remote.note")), action === "waiting" && /* @__PURE__ */ createElement3("p", { className: "text-[11px] text-muted-foreground" }, t("connect.waitingHint")), action === "retry" && /* @__PURE__ */ createElement3("p", { className: "text-[11px] text-destructive" }, t("connect.failedHint"))), action && /* @__PURE__ */ createElement3(Button3, { type: "button", size: "sm", variant: action === "waiting" ? "outline" : "default", className: "h-7 text-[12px]", disabled: action === "waiting", onClick: () => onAdd(profile.id) }, t(`connect.action.${action}`)));
}
function EverywhereBox({ everywhere, pending, onChange }) {
  const [busy, setBusy] = useState3(false);
  const run = async (on) => {
    setBusy(true);
    const result = await setEverywhere(on);
    setBusy(false);
    if (!result) toast3.error(t("connect.everywhere.error"));
    await onChange();
  };
  return /* @__PURE__ */ createElement3("section", { className: "space-y-2 rounded-md bg-muted/30 px-4 py-3", "aria-label": t("connect.everywhere.title"), "data-testid": "chrome-everywhere", "data-available": everywhere.available, "data-placed": everywhere.placed }, /* @__PURE__ */ createElement3("h3", { className: "text-[13px] font-medium" }, t("connect.everywhere.title")), /* @__PURE__ */ createElement3("p", { className: "max-w-[65ch] text-[12px] leading-snug text-muted-foreground" }, t("connect.everywhere.intro")), !everywhere.available && /* @__PURE__ */ createElement3("p", { className: "text-[12px] text-muted-foreground", role: "status" }, t("connect.everywhere.unavailable")), everywhere.available && everywhere.placed && /* @__PURE__ */ createElement3("p", { className: "max-w-[65ch] text-[12px] leading-snug", role: "status" }, t("connect.everywhere.placed"), pending > 0 && ` ${t("connect.everywhere.waiting", { count: String(pending) })}`), /* @__PURE__ */ createElement3("span", { className: "flex flex-wrap gap-2" }, /* @__PURE__ */ createElement3(
    Button3,
    {
      type: "button",
      size: "sm",
      variant: everywhere.available && !everywhere.placed ? "default" : "outline",
      className: "h-7 text-[12px] disabled:cursor-not-allowed disabled:opacity-50",
      disabled: !everywhere.available || busy || everywhere.placed,
      "aria-disabled": !everywhere.available || busy || everywhere.placed,
      onClick: () => void run(true)
    },
    t("connect.everywhere.add")
  ), everywhere.placed && /* @__PURE__ */ createElement3(Button3, { type: "button", size: "sm", variant: "outline", className: "h-7 text-[12px]", disabled: busy, onClick: () => void run(false) }, t("connect.everywhere.remove"))), everywhere.placed && /* @__PURE__ */ createElement3("p", { className: "max-w-[65ch] text-[11px] leading-snug text-muted-foreground" }, t("connect.everywhere.removeHint")));
}
function AutonomySwitch({ profiles }) {
  const [state, setState] = useState3(null);
  const [asking, setAsking] = useState3(false);
  const [agreed, setAgreed] = useState3(false);
  const [busy, setBusy] = useState3(false);
  useEffect2(() => {
    void getAutonomy().then(setState);
  }, []);
  const apply = async (enabled, consent) => {
    setBusy(true);
    const result = await setAutonomy(enabled, consent);
    setBusy(false);
    if (result.ok) {
      setState(result.state);
      setAsking(false);
      setAgreed(false);
      return;
    }
    toast3.error(t("connect.autonomy.error"));
  };
  const connected = profiles.filter((p) => p.state === "connected");
  const applied = connected.filter((p) => p.autonomy === true).length;
  const on = state?.enabled === true;
  return /* @__PURE__ */ createElement3("section", { className: "space-y-3 rounded-md bg-muted/30 px-4 py-3", "aria-label": t("connect.autonomy.title") }, /* @__PURE__ */ createElement3("div", { className: "flex items-center justify-between gap-3" }, /* @__PURE__ */ createElement3("div", { className: "min-w-0 space-y-0.5" }, /* @__PURE__ */ createElement3("h3", { className: "text-[13px] font-medium" }, t("connect.autonomy.title")), /* @__PURE__ */ createElement3("p", { className: "text-[12px] text-muted-foreground" }, t("connect.autonomy.intro"))), /* @__PURE__ */ createElement3(
    Switch,
    {
      "aria-label": t("connect.autonomy.title"),
      checked: on || asking,
      disabled: busy || state === null,
      onCheckedChange: (next) => {
        if (!next) {
          if (asking) setAsking(false);
          else void apply(false, false);
          return;
        }
        if (state?.consented_at) void apply(true, false);
        else setAsking(true);
      }
    }
  )), on && connected.length > 0 && /* @__PURE__ */ createElement3("p", { className: "text-[12px] text-muted-foreground", role: "status" }, t("connect.autonomy.applied", { count: String(applied), total: String(connected.length) })), asking && /* @__PURE__ */ createElement3("div", { className: "space-y-2 rounded-md bg-background px-3 py-3", role: "group", "aria-label": t("connect.autonomy.consentTitle") }, /* @__PURE__ */ createElement3("h4", { className: "text-[13px] font-medium" }, t("connect.autonomy.consentTitle")), /* @__PURE__ */ createElement3("p", { className: "max-w-[65ch] text-[12px] leading-snug" }, t("connect.autonomy.consentBody")), /* @__PURE__ */ createElement3("p", { className: "max-w-[65ch] text-[12px] leading-snug text-muted-foreground" }, t("connect.autonomy.guardrails")), /* @__PURE__ */ createElement3("label", { className: "flex items-center gap-2 text-[12px]" }, /* @__PURE__ */ createElement3("input", { type: "checkbox", checked: agreed, onChange: (event) => setAgreed(event.target.checked) }), /* @__PURE__ */ createElement3("span", null, t("connect.autonomy.agree"))), /* @__PURE__ */ createElement3("span", { className: "flex gap-2" }, /* @__PURE__ */ createElement3(Button3, { type: "button", size: "sm", className: "h-7 text-[12px]", disabled: !agreed || busy, onClick: () => void apply(true, true) }, t("connect.autonomy.confirm")), /* @__PURE__ */ createElement3(Button3, { type: "button", size: "sm", variant: "outline", className: "h-7 text-[12px]", onClick: () => {
    setAsking(false);
    setAgreed(false);
  } }, t("connect.autonomy.cancel")))));
}
function ConnectChromePanel() {
  const { view, failed, refresh } = useProfiles();
  const addOne = async (id) => {
    if (!await addToProfile(id)) toast3.error(t("connect.loadError"));
    await refresh();
  };
  return /* @__PURE__ */ createElement3("div", { className: "space-y-4" }, /* @__PURE__ */ createElement3("p", { className: "max-w-[65ch] text-[13px] leading-snug text-muted-foreground" }, t("connect.intro")), /* @__PURE__ */ createElement3(ConnectBrowserBlock, { profiles: view?.profiles ?? [] }), view && /* @__PURE__ */ createElement3(EverywhereBox, { everywhere: view.everywhere, pending: view.profiles.filter((p) => p.state !== "connected" && p.state !== "paired").length, onChange: refresh }), failed && /* @__PURE__ */ createElement3("p", { role: "alert", className: "text-[12px] text-destructive" }, t("connect.loadError")), view && view.profiles.length === 0 && /* @__PURE__ */ createElement3("p", { className: "text-[12px] text-muted-foreground" }, t("connect.none")), view && view.profiles.length > 0 && /* @__PURE__ */ createElement3("ul", { className: "space-y-2" }, view.profiles.map((p) => /* @__PURE__ */ createElement3(ProfileRow, { key: p.id, profile: p, onAdd: (id) => void addOne(id) }))), view && /* @__PURE__ */ createElement3("p", { className: "max-w-[65ch] text-[12px] leading-snug text-muted-foreground" }, /* @__PURE__ */ createElement3("span", { className: "font-medium" }, t(view.install.store ? "connect.store.title" : "connect.provisional.title"), ". "), t(view.install.store ? "connect.store.body" : "connect.provisional.body")), /* @__PURE__ */ createElement3(AutonomySwitch, { profiles: view?.profiles ?? [] }));
}
function ConnectChromeCard() {
  const { view } = useProfiles();
  const settingsPane = useSettingsNavigation();
  const settled = useRef(false);
  if (view && !needsConnectCard(view.profiles)) settled.current = true;
  if (!view || settled.current) return null;
  return /* @__PURE__ */ createElement3("div", { className: "flex h-full flex-col justify-center gap-3 p-4", "data-testid": "connect-chrome-card" }, /* @__PURE__ */ createElement3("h3", { className: "text-[14px] font-medium" }, t("connect.card.title")), /* @__PURE__ */ createElement3("p", { className: "text-[12.5px] leading-snug text-muted-foreground" }, t("connect.card.body")), /* @__PURE__ */ createElement3(PairRequests, null), /* @__PURE__ */ createElement3(Button3, { type: "button", size: "sm", className: "h-8 w-fit text-[12.5px]", onClick: () => settingsPane.open(CHROME_SETTINGS_TARGET) }, t("connect.card.action")));
}

export {
  formatDate,
  EXTENSION_NAME_MAX,
  isExtensionId,
  extensionIdFromSearch,
  canMessageExtension,
  authorizeExtension,
  listExtensionTokens,
  revokeExtensionToken,
  ConnectChromePanel,
  ConnectChromeCard
};
