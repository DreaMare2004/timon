import {
  announceIntegrationChanged,
  checkIntegration,
  listRemotes,
  readIntegration,
  resetIntegration,
  saveIntegration
} from "/api/ui/plugin-bundles/kanban/client-chunk-2DJRN5I4.js";
import {
  Scope
} from "/api/ui/plugin-bundles/kanban/client-chunk-QIOVRIUR.js";
import {
  Ellipsis,
  PlugZap,
  Undo2
} from "/api/ui/plugin-bundles/kanban/client-chunk-D7X7F4J5.js";

// src/pull-request-setting.tsx
import { createElement, useCallback, useEffect, useState } from "react";
import { useAccess } from "@timon/system";
import {
  Button,
  cn,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Input,
  t,
  useProjectSettings
} from "@timon/ui";
function checkNotice(check) {
  if (check.code) {
    const text = t(`prSetting.check.code.${check.code}`);
    return { tone: "warn", text: check.code === "gh_failed" && check.reason ? `${text} ${check.reason}` : text };
  }
  if (!check.login) return { tone: "warn", text: t("prSetting.check.code.unexpected_answer") };
  if (!check.expected) return { tone: "warn", text: t("prSetting.check.noAccount", { login: check.login }) };
  if (check.ok) return { tone: "ok", text: t("prSetting.check.matches", { login: check.login }) };
  return { tone: "warn", text: t("prSetting.check.mismatch", { login: check.login, account: check.expected }) };
}
function NoticeLine({ notice, attr }) {
  return /* @__PURE__ */ createElement(
    "p",
    {
      role: "status",
      ...{ [attr]: notice.tone },
      className: cn("text-[11.5px]", notice.tone === "ok" ? "text-emerald-600 dark:text-emerald-400" : "text-warning")
    },
    notice.text
  );
}
function Field({ label, children }) {
  return /* @__PURE__ */ createElement("label", { className: "flex min-w-0 flex-col gap-1" }, /* @__PURE__ */ createElement("span", { className: "text-[11.5px] font-medium text-muted-foreground" }, label), children);
}
var pushUrlOf = (r) => r?.push_url ?? r?.url ?? "";
function PullRequestSetupDialog({ project, current, onClose, onSaved }) {
  const i = current.integration;
  const [remote, setRemote] = useState(i.remote);
  const [remoteUrl, setRemoteUrl] = useState(i.remote_url ?? "");
  const [target, setTarget] = useState(i.target);
  const [account, setAccount] = useState(i.account ?? "");
  const [ghDir, setGhDir] = useState(i.gh_config_dir ?? "");
  const [prefix, setPrefix] = useState(i.branch_prefix);
  const [remotes, setRemotes] = useState(null);
  const [checking, setChecking] = useState(false);
  const [check, setCheck] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => {
    let alive = true;
    void listRemotes(project).then((out) => {
      if (!alive || !out.ok) return;
      setRemotes(out.value);
      if (!i.remote_url) setRemoteUrl((typed) => typed || pushUrlOf(out.value.find((r) => r.name === i.remote)));
    });
    return () => {
      alive = false;
    };
  }, [project, i.remote, i.remote_url]);
  const pickRemote = (name) => {
    const before = pushUrlOf(remotes?.find((r) => r.name === remote));
    setRemote(name);
    if (!remoteUrl || remoteUrl === before) setRemoteUrl(pushUrlOf(remotes?.find((r) => r.name === name)));
  };
  const draft = () => ({
    mode: "pr",
    remote: remote.trim(),
    target: target.trim(),
    account: account.trim() || null,
    gh_config_dir: ghDir.trim() || null,
    branch_prefix: prefix.trim(),
    remote_url: remoteUrl.trim() || null
  });
  const runCheck = async () => {
    setChecking(true);
    setCheck(null);
    const d = draft();
    const out = await checkIntegration(project, { account: d.account, gh_config_dir: d.gh_config_dir });
    setChecking(false);
    setCheck(out.ok ? checkNotice(out.value) : { tone: "warn", text: out.message });
  };
  const save = async () => {
    setSaving(true);
    setError(null);
    const out = await saveIntegration(project, draft());
    setSaving(false);
    if (out.ok) onSaved(out.value);
    else setError(out.message);
  };
  const listed = remotes !== null && remotes.length > 0;
  const enabling = i.mode !== "pr" || !current.configured;
  return /* @__PURE__ */ createElement(Dialog, { open: true, onOpenChange: (open) => {
    if (!open) onClose();
  } }, /* @__PURE__ */ createElement(DialogContent, { "data-pr-setting-dialog": "", className: "max-w-[480px]" }, /* @__PURE__ */ createElement(DialogTitle, { className: "text-sm" }, t("prSetting.dialogTitle", { project })), /* @__PURE__ */ createElement(DialogDescription, { className: "sr-only" }, t("prSetting.title")), /* @__PURE__ */ createElement("div", { className: "grid grid-cols-2 gap-3" }, /* @__PURE__ */ createElement(Field, { label: t("prSetting.field.remote") }, listed ? /* @__PURE__ */ createElement(
    "select",
    {
      "data-pr-setting-remote": "",
      value: remote,
      onChange: (e) => pickRemote(e.target.value),
      className: "h-9 w-full min-w-0 rounded-md border border-input bg-muted/40 px-2 text-base md:text-sm [@media_(pointer:coarse)]:text-[16px]"
    },
    !remotes.some((r) => r.name === remote) && /* @__PURE__ */ createElement("option", { value: remote }, remote),
    remotes.map((r) => /* @__PURE__ */ createElement("option", { key: r.name, value: r.name }, r.name))
  ) : /* @__PURE__ */ createElement(Input, { "data-pr-setting-remote": "", value: remote, onChange: (e) => setRemote(e.target.value) })), /* @__PURE__ */ createElement(Field, { label: t("prSetting.field.target") }, /* @__PURE__ */ createElement(Input, { "data-pr-setting-target": "", value: target, onChange: (e) => setTarget(e.target.value) })), /* @__PURE__ */ createElement("div", { className: "col-span-2" }, /* @__PURE__ */ createElement(Field, { label: t("prSetting.field.remoteUrl") }, /* @__PURE__ */ createElement(
    Input,
    {
      "data-pr-setting-remote-url": "",
      value: remoteUrl,
      placeholder: "git@github.com:owner/repo.git",
      onChange: (e) => setRemoteUrl(e.target.value)
    }
  ))), /* @__PURE__ */ createElement(Field, { label: t("prSetting.field.account") }, /* @__PURE__ */ createElement(Input, { "data-pr-setting-account": "", value: account, placeholder: t("prSetting.field.accountPlaceholder"), onChange: (e) => setAccount(e.target.value) })), /* @__PURE__ */ createElement(Field, { label: t("prSetting.field.branchPrefix") }, /* @__PURE__ */ createElement(Input, { "data-pr-setting-prefix": "", value: prefix, onChange: (e) => setPrefix(e.target.value) })), /* @__PURE__ */ createElement("div", { className: "col-span-2" }, /* @__PURE__ */ createElement(Field, { label: t("prSetting.field.ghConfigDir") }, /* @__PURE__ */ createElement(
    Input,
    {
      "data-pr-setting-gh-dir": "",
      value: ghDir,
      placeholder: t("prSetting.field.ghConfigDirPlaceholder"),
      onChange: (e) => setGhDir(e.target.value)
    }
  )))), check && /* @__PURE__ */ createElement(NoticeLine, { notice: check, attr: "data-pr-setting-check" }), error && /* @__PURE__ */ createElement("p", { "data-pr-setting-error": "", className: "text-[11.5px] text-red-600 dark:text-red-400" }, error), /* @__PURE__ */ createElement("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ createElement(Button, { type: "button", variant: "outline", size: "sm", onClick: () => {
    void runCheck();
  }, disabled: checking }, /* @__PURE__ */ createElement("span", { "data-pr-setting-check-run": "" }, checking ? t("prSetting.checking") : t("prSetting.check.run"))), /* @__PURE__ */ createElement("div", { className: "flex-1" }), /* @__PURE__ */ createElement(Button, { type: "button", variant: "ghost", size: "sm", onClick: onClose }, t("prSetting.cancel")), /* @__PURE__ */ createElement(Button, { type: "button", size: "sm", onClick: () => {
    void save();
  }, disabled: saving || !account.trim() }, /* @__PURE__ */ createElement("span", { "data-pr-setting-save": "" }, saving ? t("prSetting.saving") : enabling ? t("prSetting.enable") : t("prSetting.save"))))));
}
function statusOf(read) {
  if (read.invalid) return { key: "invalid", text: t("prSetting.status.invalid"), title: read.invalid };
  const i = read.integration;
  if (i.mode !== "pr") return { key: "local", text: t("prSetting.status.local") };
  const base = `${i.remote}/${i.target}`;
  return {
    key: "pr",
    text: i.account ? t("prSetting.status.pr", { base, account: i.account }) : t("prSetting.status.prNoAccount", { base })
  };
}
function PullRequestSetting() {
  const settings = useProjectSettings();
  const project = settings?.project ?? null;
  const manage = useAccess("projects:manage");
  const [read, setRead] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const reload = useCallback(async () => {
    setRead(null);
    setLoadError(null);
    if (!project || !manage.allowed) return;
    const out = await readIntegration(project);
    if (out.ok) setRead(out.value);
    else setLoadError(out.message);
  }, [project, manage.allowed]);
  useEffect(() => {
    void reload();
  }, [reload]);
  const applied = (next) => {
    setRead(next);
    if (project) announceIntegrationChanged(project);
  };
  const verify = async () => {
    if (!project) return;
    setBusy(true);
    setNotice(null);
    const out = await checkIntegration(project);
    setBusy(false);
    setNotice(out.ok ? checkNotice(out.value) : { tone: "warn", text: out.message });
  };
  const backToLocal = async () => {
    if (!project) return;
    setBusy(true);
    setNotice(null);
    const out = await resetIntegration(project);
    setBusy(false);
    if (out.ok) applied(out.value);
    else setNotice({ tone: "warn", text: out.message });
  };
  if (!project || !manage.allowed && !manage.denied) return null;
  const status = manage.denied ? { key: "restricted", text: t("prSetting.status.restricted"), title: manage.denied } : loadError ? { key: "error", text: loadError, title: loadError } : read ? statusOf(read) : { key: "loading", text: t("prSetting.status.loading") };
  const enabled = read?.integration.mode === "pr" && !read.invalid;
  const menu = !!read && read.configured;
  return /* @__PURE__ */ createElement(Scope, null, /* @__PURE__ */ createElement("div", { "data-pr-setting": project, className: "flex min-w-0 items-center gap-2 rounded-md px-2.5 py-2" }, /* @__PURE__ */ createElement("div", { className: "min-w-0 flex-1" }, /* @__PURE__ */ createElement("div", { className: "text-[12.5px] font-medium text-foreground" }, t("prSetting.title")), /* @__PURE__ */ createElement("div", { "data-pr-setting-status": status.key, title: status.title, className: "truncate text-[11px] text-muted-foreground" }, status.text), notice && /* @__PURE__ */ createElement(NoticeLine, { notice, attr: "data-pr-setting-notice" })), /* @__PURE__ */ createElement("span", { title: manage.denied ?? void 0, "data-pr-setting-reason": manage.denied ? "" : void 0, className: "shrink-0" }, /* @__PURE__ */ createElement(
    Button,
    {
      type: "button",
      variant: "outline",
      size: "sm",
      onClick: () => setEditing(true),
      disabled: !read || busy,
      "aria-describedby": manage.denied ? `pr-setting-reason-${project}` : void 0
    },
    /* @__PURE__ */ createElement("span", { "data-pr-setting-configure": "" }, enabled ? t("prSetting.configure") : t("prSetting.setUp"))
  ), manage.denied && /* @__PURE__ */ createElement("span", { id: `pr-setting-reason-${project}`, className: "sr-only" }, manage.denied)), menu && /* @__PURE__ */ createElement(DropdownMenu, { modal: false }, /* @__PURE__ */ createElement(DropdownMenuTrigger, { asChild: true }, /* @__PURE__ */ createElement(
    Button,
    {
      type: "button",
      size: "icon",
      variant: "ghost",
      className: "size-8 shrink-0 text-muted-foreground",
      "aria-label": t("prSetting.more"),
      title: t("prSetting.more"),
      disabled: busy,
      "data-pr-setting-menu": ""
    },
    /* @__PURE__ */ createElement(Ellipsis, { "aria-hidden": true, className: "size-4" })
  )), /* @__PURE__ */ createElement(DropdownMenuContent, { align: "end", className: "min-w-48" }, enabled && /* @__PURE__ */ createElement(DropdownMenuItem, { "data-pr-setting-verify": "", onSelect: () => {
    void verify();
  } }, /* @__PURE__ */ createElement(PlugZap, { "aria-hidden": true }), t("prSetting.verify")), /* @__PURE__ */ createElement(DropdownMenuItem, { "data-pr-setting-local": "", onSelect: () => {
    void backToLocal();
  } }, /* @__PURE__ */ createElement(Undo2, { "aria-hidden": true }), t("prSetting.backToLocal")))), editing && read && /* @__PURE__ */ createElement(
    PullRequestSetupDialog,
    {
      project,
      current: read,
      onClose: () => setEditing(false),
      onSaved: (next) => {
        applied(next);
        setNotice(null);
        setEditing(false);
      }
    }
  )));
}

export {
  checkNotice,
  PullRequestSetupDialog,
  PullRequestSetting
};
