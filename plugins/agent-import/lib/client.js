// src/client.tsx
import React6 from "react";
import * as ui5 from "@timon/ui";

// src/hooks.ts
import React from "react";

// src/contract.ts
var SOURCE_SLOT = "agentimport.source";
var IMPORT_ELEMENTS = ["soul", "memory", "skills", "mcp", "routines", "team"];
var DEFAULT_IMPORT_ROLE = "research";
var ADD_TEAM_EVENT = "timon:agent-import:add-team";
var PICK_TEAM_EVENT = "timon:agent-import:pick-team";
var PICK_FOLDER_EVENT = "timon:agent-import:pick-folder";
var FOLDER_SOURCE_IDS = ["markdown-agents", "yaml-agents"];

// src/hooks.ts
var CONTEXT_KEY = /* @__PURE__ */ Symbol.for("timon.plugin.agent-import.context");
function agentImportContext() {
  const holder = globalThis;
  holder[CONTEXT_KEY] ??= React.createContext(null);
  return holder[CONTEXT_KEY];
}
function useAgentImport() {
  return React.useContext(agentImportContext());
}

// src/readers/limits.ts
var MiB = 1024 * 1024;
var SOURCE_MAX_BYTES = 500 * MiB;
var SOURCE_MAX_FILES = 5e3;
var FILE_MAX_BYTES = 10 * MiB;
var SKILL_MAX_BYTES = 10 * MiB;
var SKILL_MAX_FILES = 200;
var ZIP_UPLOAD_MAX_BYTES = 50 * MiB;
var ZIP_MAX_RATIO = 200;
var ZIP_RATIO_FLOOR_BYTES = 1 * MiB;
var DIR_MAX_VISITED = 1e5;
var DIR_MAX_DEPTH = 32;
var DEFAULT_READER_LIMITS = Object.freeze({
  maxBytes: SOURCE_MAX_BYTES,
  maxFiles: SOURCE_MAX_FILES,
  maxFileBytes: FILE_MAX_BYTES,
  maxSkillBytes: SKILL_MAX_BYTES,
  maxSkillFiles: SKILL_MAX_FILES,
  maxRatio: ZIP_MAX_RATIO,
  ratioFloorBytes: ZIP_RATIO_FLOOR_BYTES,
  maxVisited: DIR_MAX_VISITED,
  maxDepth: DIR_MAX_DEPTH
});

// src/assistant-state.ts
var IMPORT_ROLES = ["research", "coder", "reviewer", "merger", "librarian", "ops"];
var UPLOAD_MAX_BYTES = ZIP_UPLOAD_MAX_BYTES;
function shownChoice(agent, choice) {
  const elements = {};
  for (const element of IMPORT_ELEMENTS) {
    const shown = agent.elements?.[element];
    if (shown) elements[element] = choice?.elements?.[element] ?? shown.selected;
  }
  return {
    include: choice?.include ?? agent.action !== "skip",
    /** The engine skips this agent on its own (changed by hand, no free name): the user cannot force it. */
    lockedOut: agent.action === "skip" && choice?.include === void 0,
    name: choice?.name ?? agent.finalName ?? agent.displayName,
    role: choice?.role ?? agent.role ?? DEFAULT_IMPORT_ROLE,
    project: choice?.project !== void 0 ? choice.project : agent.project ?? null,
    cwd: choice?.cwd !== void 0 ? choice.cwd : agent.cwd ?? null,
    elements,
    /** Routines on at the source stay on only when the user says so: off by default. */
    keepRoutinesActive: choice?.keepRoutinesActive === true
  };
}
function projectOptions(projects, current) {
  if (!projects || projects.length === 0) return null;
  const names = /* @__PURE__ */ new Map();
  for (const p of projects) if (p.name) names.set(p.name, (names.get(p.name) ?? 0) + 1);
  const options = projects.map((p) => ({
    slug: p.slug,
    label: !p.name ? p.slug : (names.get(p.name) ?? 0) > 1 ? `${p.name} (${p.slug})` : p.name,
    known: true
  }));
  if (current !== null && !projects.some((p) => p.slug === current)) options.push({ slug: current, label: current, known: false });
  return options;
}
function mergeChoices(previous, preview) {
  const next = {};
  for (const agent of preview.agents) next[agent.sourceRef] = previous[agent.sourceRef] ?? { sourceRef: agent.sourceRef };
  return next;
}
function importOptions(sourceId, preview, choices) {
  const agents = (preview?.agents ?? []).map((agent) => choices[agent.sourceRef]).filter((choice) => choice !== void 0).map((choice) => {
    const out = { ...choice };
    if (choice.name !== void 0) out.name = choice.name.trim() || void 0;
    if (out.name === void 0) delete out.name;
    if (choice.cwd !== void 0) out.cwd = choice.cwd?.trim() || null;
    return out;
  });
  return { ...sourceId ? { source: sourceId } : {}, agents };
}
function requestBody(token, ready, options) {
  return ready ? { token, options } : { token };
}
function applySummary(preview, choices) {
  let included = 0;
  let updated = 0;
  for (const agent of preview?.agents ?? []) {
    const choice = choices[agent.sourceRef];
    if (agent.action === "skip" || choice?.include === false) continue;
    included += 1;
    if (agent.action === "update") updated += 1;
  }
  return { included, updated };
}
var KNOWN_CODES = /* @__PURE__ */ new Set([
  "unauthorized",
  "forbidden",
  "invalid",
  "unsupported_media_type",
  "not_a_zip",
  "empty",
  "too_large",
  "too_many",
  "not_found",
  "archive_changed",
  "already_installed",
  "invalid_manifest",
  "not_implemented",
  "internal"
]);
var FOLDER_CODES = /* @__PURE__ */ new Set(["not_found", "too_large", "archive_changed"]);
function failureOf(step, status, body) {
  const record = body !== null && typeof body === "object" ? body : {};
  const code = typeof record.code === "string" ? record.code : "";
  const error = typeof record.error === "string" ? record.error : "";
  if (step === "hermes/stage" && FOLDER_CODES.has(code)) return { key: `errors.hermes.${code}` };
  if (step === "folder/stage" && FOLDER_CODES.has(code)) return { key: `errors.folder.${code}` };
  if (step === "folder/stage" && code === "forbidden") return { key: "errors.folder.forbidden" };
  if (step === "stage" && status === 400 && error === "invalid JSON body") return { key: "errors.uploadUnavailable" };
  if (KNOWN_CODES.has(code)) {
    if (code === "too_large") return { key: "errors.too_large", vars: { size: UPLOAD_MAX_BYTES / (1024 * 1024) } };
    return { key: `errors.${code}` };
  }
  if (status === 401) return { key: "errors.unauthorized" };
  if (status === 403) return { key: "errors.forbidden" };
  if (error) return { text: error };
  return { key: "errors.network" };
}
function fileFailure(file) {
  if (file.size === 0) return { key: "errors.empty" };
  if (file.size > UPLOAD_MAX_BYTES) return { key: "errors.too_large", vars: { size: UPLOAD_MAX_BYTES / (1024 * 1024) } };
  return null;
}

// src/export-state.ts
var EXPORT_DIALOG_MAX = 100;
var EXPORT_ERROR_CODES = ["unauthorized", "forbidden", "invalid", "not_found", "too_many", "too_large"];
function toggled(selected, name) {
  return selected.includes(name) ? selected.filter((n) => n !== name) : [...selected, name];
}
function toggledAll(selected, agents) {
  const all = agents.map((a) => a.name);
  return all.every((name) => selected.includes(name)) ? [] : all;
}
function kept(selected, agents) {
  return agents.map((a) => a.name).filter((name) => selected.includes(name));
}
function exportBody(selected) {
  if (selected.length === 0 || selected.length > EXPORT_DIALOG_MAX) return null;
  return { agents: [...selected] };
}
function exportFileName(now) {
  const p = (n) => String(n).padStart(2, "0");
  return `timon-agents-${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}${p(now.getSeconds())}.zip`;
}
function exportFailureKey(status, body) {
  const record = body !== null && typeof body === "object" ? body : {};
  const code = typeof record.code === "string" ? record.code : "";
  if (EXPORT_ERROR_CODES.includes(code)) return `export.errors.${code}`;
  if (status === 401) return "export.errors.unauthorized";
  if (status === 403) return "export.errors.forbidden";
  if (status === 404) return "export.errors.unavailable";
  return "export.errors.network";
}

// src/team-state.ts
function requestTeamPicker() {
  return !window.dispatchEvent(new Event(PICK_TEAM_EVENT, { cancelable: true }));
}
function addTeamRequest(detail) {
  if (detail === null || typeof detail !== "object") return null;
  const d = detail;
  if (typeof d.plugin !== "string" || !/^[a-z0-9-]{3,40}$/.test(d.plugin) || typeof d.load !== "function") return null;
  const installation = d.installation === "new" || typeof d.installation === "number" && Number.isInteger(d.installation) && d.installation >= 1 ? d.installation : void 0;
  return {
    plugin: d.plugin,
    load: d.load,
    ...typeof d.label === "string" && d.label.trim() ? { label: d.label.trim() } : {},
    ...installation !== void 0 ? { installation } : {}
  };
}
var NO_WHERE = { kind: "project", project: "", name: "", cwd: "", workspace: "", roles: true };
function packRoles(where) {
  return where.kind === "new-project" && where.roles ? void 0 : [];
}
function unknownList(unknown) {
  return unknown.names.join(", ") + (unknown.more ? "\u2026" : "");
}
function withPackChoices(options, target, roles) {
  return { ...options, ...target ? { target } : {}, ...roles ? { roles } : {} };
}
function slugOf(name) {
  return name.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^[-.]+|[-.]+$/g, "").slice(0, 64);
}
function packTarget(where) {
  if (where.kind === "project") return where.project ? { kind: "project", project: where.project } : null;
  if (where.kind === "workspace") {
    const workspace = where.workspace.trim();
    return workspace ? { kind: "workspace", workspace } : null;
  }
  const name = where.name.trim();
  const project = slugOf(name);
  if (!project) return null;
  const cwd = where.cwd.trim();
  return { kind: "new-project", project, name, ...cwd ? { cwd } : {} };
}
function memoryBox(preview, choices) {
  let count = 0;
  let on = true;
  for (const agent of preview?.agents ?? []) {
    const memory = agent.elements?.memory;
    if (!memory || memory.count === 0) continue;
    const shown = shownChoice(agent, choices[agent.sourceRef]);
    if (!shown.include) continue;
    count += memory.count;
    if (shown.elements.memory !== true) on = false;
  }
  return { count, on: count > 0 && on };
}
function withMemories(preview, choices, on) {
  const next = { ...choices };
  for (const agent of preview?.agents ?? []) {
    if (!agent.elements?.memory?.count) continue;
    const before = choices[agent.sourceRef] ?? { sourceRef: agent.sourceRef };
    next[agent.sourceRef] = { ...before, elements: { ...before.elements, memory: on } };
  }
  return next;
}
async function packApplyOptions(options, target, load, roles) {
  const served = await load();
  return { ...withPackChoices(options, target, roles), packSha256: served.sha256 };
}
function leftToDo(result, preview, choices) {
  const out = [];
  const secrets = /* @__PURE__ */ new Set();
  for (const agent of result.agents) {
    if (!agent.agent || agent.status !== "created" && agent.status !== "updated") continue;
    for (const name of agent.secretsToProvide ?? []) {
      if (secrets.has(name)) continue;
      secrets.add(name);
      out.push({ kind: "secret", name, agent: agent.agent });
    }
    const shown = preview?.agents.find((a) => a.sourceRef === agent.sourceRef);
    if (!shown) continue;
    const elements = shownChoice(shown, choices[shown.sourceRef]).elements;
    const mcp = shown.elements?.mcp?.count ?? 0;
    const routines = shown.elements?.routines?.count ?? 0;
    if (mcp > 0 && elements.mcp === true) out.push({ kind: "mcp", agent: agent.agent, count: mcp });
    if (routines > 0 && elements.routines === true) out.push({ kind: "routine", agent: agent.agent, count: routines });
  }
  return out;
}
var PACK_ID_RE = /^[a-z0-9-]{3,40}$/;
var PACK_VERSION_RE = /^\d{1,6}\.\d{1,6}\.\d{1,6}(?:-[0-9A-Za-z.-]{1,40})?$/;
function packIdOf(label) {
  return slugOf(label).replace(/[._]+/g, "-").replace(/-{2,}/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");
}
function packExportBody(selected, label, version, include) {
  const name = label.trim();
  const id = packIdOf(name);
  if (!name || name.length > 100 || !PACK_ID_RE.test(id) || !PACK_VERSION_RE.test(version.trim())) return null;
  if (selected.length === 0 || selected.length > EXPORT_DIALOG_MAX) return null;
  return { agents: [...selected], pack: { id, label: name, version: version.trim() }, include };
}

// src/team-assistant.tsx
import React2 from "react";
import * as ui2 from "@timon/ui";

// src/role-label.ts
import * as ui from "@timon/ui";

// src/messages.json
var messages_default = {
  en: {
    title: "Agent import",
    intro: "Bring the agents you already have in Hermes, Grok Bot, another agent tool or another Timon into this one. You will see what will be created before anything is written.",
    open: "Import agents",
    openOnboarding: "I already have agents elsewhere: import them",
    dialogDescription: "Pick where your agents come from, check the preview, then import.",
    "closeConfirm.title": "Close the import?",
    "closeConfirm.body": "The archive you sent is dropped, and nothing is imported.",
    "closeConfirm.yes": "Close",
    sources: "Where are your agents?",
    noSource: "No source is available yet.",
    "timonSource.label": "Timon agent archive (.zip)",
    "timonSource.description": "Agents exported from another Timon: Export on its Agents page, or timon agent export.",
    "markdownSource.label": "Agent files (Markdown)",
    "markdownSource.description": "One .md file per agent: a header with its name and description, then its instructions. Pick the folder that holds them, or a .zip of it.",
    "yamlSource.label": "Agent definitions (YAML)",
    "yamlSource.description": "An agents.yaml file with one entry per agent (role, goal, backstory), and tasks.yaml if there is one. Pick the folder that holds them, or a .zip of it.",
    pickZip: "Choose a .zip file",
    folderHint: "Agent files are often in a hidden folder named agents, inside your project or your home folder: pick the project, or that folder (turn on Hidden folders in the browser to see it). Only an administrator of this Timon can read a folder of its computer; anyone can send a .zip of it.",
    pickFolder: "Choose a folder",
    readingFolder: "Reading the folder\u2026",
    "folder.path": "Folder: {path}",
    "folder.recognised": "Recognised ({count})",
    "folder.passedOver": "Passed over ({count})",
    "folder.passedOverItem": "{path}: {reason}",
    "folder.empty": "This folder holds none of the files this source reads.",
    "folder.more": "{count} more files are not listed.",
    "folder.nothing.markdown-agents": "No agent file was found in this folder. What was looked for: Markdown files (.md) that start with a header giving the agent a name and a description. Pick another folder, or the project that holds them.",
    "folder.nothing.yaml-agents": "No agent definitions were found in this folder. What was looked for: a file named agents.yaml (or agents.yml), with one entry per agent. Pick another folder, or the project that holds it.",
    "folder.pickerUnavailable": "This version of the app cannot open the folder browser: pick a .zip of the folder instead.",
    "folder.reason.not-agent-file": "no agent header",
    "folder.reason.skill-file": "a skill, not an agent",
    "folder.reason.no-agents-file": "no agents.yaml beside it",
    "folder.reason.blocked": "secrets or tool folders, never read",
    "folder.reason.link": "a link, never followed",
    "folder.reason.hard-link": "a file with several names, not read",
    "folder.reason.special": "not a regular file",
    "folder.reason.nested-archive": "an archive, never opened",
    "folder.reason.unportable-name": "a name a Windows disk cannot hold",
    "folder.reason.too-large": "too large to be read",
    "folder.reason.skill-too-large": "a skill too large to be read",
    "folder.reason.case-collision": "names that differ only by case",
    "errors.folder.not_found": "This folder no longer exists on the machine running Timon, or is not a folder.",
    "errors.folder.forbidden": "Only an administrator of this Timon can read a folder of its computer: send a .zip of the folder instead.",
    "errors.folder.too_large": "This folder holds too many files to be read: pick the folder that holds the agents, not a whole disk.",
    "errors.folder.archive_changed": "Files of this folder changed while they were read: try again.",
    staging: "Sending the archive\u2026",
    previewing: "Reading the archive\u2026",
    applying: "Importing\u2026",
    "hermesSource.label": "Hermes on the machine running Timon",
    "hermesSource.description": "Found in {label}. Pick the profiles to bring over: nothing to export first.",
    "hermesSource.profiles": "Hermes profiles",
    "hermesSource.import": "Import from Hermes",
    "errors.hermes.not_found": "Hermes, or one of these profiles, is no longer on the machine running Timon.",
    "errors.hermes.too_large": "This Hermes profile is too large to import.",
    "errors.hermes.archive_changed": "Hermes changed its files while they were read: try again.",
    "preview.title": "Preview",
    "preview.archive": "Archive of {size}, kept until {time}.",
    "preview.notReady": "The import engine is not installed yet: the archive was received, but nothing can be read or imported from it for now.",
    "preview.empty": "This archive holds no agent to import.",
    "preview.count": "{count} agent(s) found.",
    "preview.refresh": "Update the preview",
    "preview.back": "Start over",
    "preview.apply": "Import {count} agent(s)",
    "preview.warnings": "To know before importing",
    "action.create": "New",
    "action.update": "Replaces an earlier import",
    "action.skip": "Skipped",
    "agent.include": "Import this agent",
    "agent.from": "From: {name}",
    "agent.name": "Name in Timon",
    "agent.role": "Role",
    "agent.project": "Project",
    "agent.projectNone": "No project (bot)",
    "agent.projectUnknown": "{slug} (not on this Timon)",
    "agent.cwd": "Working folder",
    "agent.cwdNone": "None",
    "agent.cwdMissing": "This folder does not exist on this machine: pick another one, or leave it empty.",
    "agent.cwdSuggested": "The folder of the source does not exist here. This one looks like it: {path}",
    "agent.cwdUse": "Use it",
    "agent.elements": "What to bring",
    "agent.routinesActive": "Keep active the {count} routine(s) that run at the source",
    "agent.routinesActiveHint": "Off by default: an active routine starts tasks on its own, on its schedule. Leave it off to check the routines first.",
    "role.research": "Research",
    "role.coder": "Code",
    "role.reviewer": "Review",
    "role.merger": "Merge",
    "role.librarian": "Documentation",
    "role.ops": "Operations",
    "element.soul": "Identity (SOUL)",
    "element.memory": "Memory",
    "element.skills": "Skills",
    "element.mcp": "MCP servers",
    "element.routines": "Routines",
    "element.team": "Team",
    elementCount: "{label} \xB7 {count}",
    "confirm.title": "Import {count} agent(s)?",
    "confirm.body": "The agents are created in Timon with what you selected.",
    "confirm.bodyUpdate": "{updated} of them replace an earlier import of the same agent.",
    "confirm.yes": "Import",
    "result.title": "Import finished",
    "result.created": "Created",
    "result.updated": "Updated",
    "result.skipped": "Skipped",
    "result.failed": "Failed, nothing kept",
    "result.summary": "{ok} imported, {failed} failed.",
    "result.again": "Import more agents",
    "result.done": "Done",
    "errors.unauthorized": "Sign in to import agents.",
    "errors.forbidden": "Your account is not allowed to create agents.",
    "errors.invalid": "The request was refused as malformed.",
    "errors.unsupported_media_type": "Only a .zip archive can be sent.",
    "errors.not_a_zip": "This file is not a zip archive.",
    "errors.empty": "This file is empty.",
    "errors.too_large": "The archive is larger than {size} MiB.",
    "errors.too_many": "Too many imports are waiting: finish or close one, then try again.",
    "errors.not_found": "This archive expired or was already used: send it again.",
    "errors.archive_changed": "The archive changed since it was sent: send it again.",
    "errors.not_implemented": "The import engine is not installed yet: nothing was imported.",
    "errors.internal": "The import failed on the daemon side.",
    "errors.network": "The daemon did not answer. Try again.",
    "errors.uploadUnavailable": "Sending an archive from the browser is not available yet in this version of Timon.",
    "errors.invalid_manifest": "This archive holds no agent Timon can read: check that it is an agent export.",
    "otherAgentSource.label": "Grok Bot, Hermes or another agent",
    "otherAgentSource.description": "Copy Timon's export skill, paste it to the other agent (Hermes, Grok Bot\u2026) and ask it to save it as a skill named timon-export. Then ask it: Export my agents for Timon, and pick the .zip it makes.",
    "otherAgentSource.copySkill": "Copy the export skill",
    "otherAgentSource.skillCopied": "Copied",
    "otherAgentSource.copyFailed": "The export skill could not be copied: check that you are signed in, then try again.",
    "export.open": "Export",
    "export.title": "Export agents",
    "export.description": "Pick the agents to carry to another Timon. You get a .zip to import there.",
    "export.loading": "Loading the agents\u2026",
    "export.empty": "There is no agent to export.",
    "export.all": "All agents ({count})",
    "export.secrets": "Secrets, conversations and logs are not in the archive: only the names of the secrets, to enter again on the other side.",
    "export.tooMany": "An archive holds {max} agents at most: export them in several parts.",
    "export.run": "Export {count} agent(s)",
    "export.running": "Exporting\u2026",
    "export.done": "{count} agent(s) exported: the archive is in your downloads.",
    "export.errors.unauthorized": "Sign in to export agents.",
    "export.errors.forbidden": "Your account is not allowed to read agents.",
    "export.errors.invalid": "The request was refused as malformed.",
    "export.errors.not_found": "An agent of the selection no longer exists: reopen the list.",
    "export.errors.too_many": "An archive holds 100 agents at most: export them in several parts.",
    "export.errors.too_large": "These agents do not fit in one archive: export them in several parts.",
    "export.errors.unavailable": "The export is not available on this Timon.",
    "export.errors.network": "The daemon did not answer. Try again.",
    "export.one": "Export",
    "export.failed": "Could not export {name}",
    "export.ok": "OK",
    openIcon: "Import agents",
    "errors.already_installed": "This team is already installed.",
    "addTeam.open": "Add a team",
    "addTeam.fromFile": "Install a team pack (.zip)\u2026",
    "addTeam.fromFileHint": "Opens Plugins, where Install takes the file",
    "addTeam.installed": "Teams already installed",
    "addTeam.installedHint": "Pick an enabled team pack and install it",
    "team.title": "Add {name}",
    "team.description": "Choose where the team goes, check each agent, then install. Nothing is written before you click Install.",
    "team.loading": "Reading the team\u2026",
    "team.steps": "Steps",
    "team.step.where": "Where",
    "team.step.agents": "Agents",
    "team.step.done": "Done",
    "team.where.project": "An existing project",
    "team.where.projectHint": "The agents work in the project's folder and appear in its team.",
    "team.where.projectNone": "No project is visible to your account: choose another place.",
    "team.where.newProject": "A new project",
    "team.where.newProjectHint": "Name it and pick a folder that already exists on this machine.",
    "team.where.name": "Project name",
    "team.where.cwd": "Folder (optional)",
    "team.where.cwdPlaceholder": "A folder that already exists on this machine",
    "team.where.workspace": "The workspace",
    "team.where.workspaceHint": "A project of its own, with no folder, in the workspace you name.",
    "team.where.workspaceName": "Workspace",
    "team.where.prefix": "Names get the prefix {prefix}, so this team never collides with another installation of the same pack.",
    "team.cancel": "Cancel",
    "team.next": "Next",
    "team.back": "Back",
    "team.memories": "Bring the agents' memories ({count} entries)",
    "team.memoriesHint": "What the author's agents learned. On by default: Settings \u203A Agent import \u203A Import memories by default.",
    "team.count": "{count} agent(s) in the pack.",
    "team.createdOff": "Its MCP servers and routines are created switched off: turn them on in the agent once you have read them.",
    "team.refresh": "Update the preview",
    "team.install": "Install {count} agent(s)",
    "team.installed": "{name} installed: {count} agent(s)",
    "team.installedIn": "In {project}",
    "team.leftOut": "{count} left out",
    "team.leftToDo": "Left to do",
    "team.todo.secret": "Provide {secret}: {agent} needs it.",
    "team.todo.mcp": "Turn on the MCP servers of {agent} ({count}) once you have read them.",
    "team.todo.routine": "Turn on the routines of {agent} ({count}) if you want them.",
    "team.todo.vault": "Add to the vault",
    "team.todo.open": "Open {agent}",
    "team.nothingLeft": "Nothing left to do: the team is ready.",
    "team.done": "Done",
    "team.show": "Show the team",
    "team.already": "{name} is already installed: enabling it again installs nothing.",
    "team.another": "Install in another project",
    "team.retry": "Try again",
    "team.errors.unavailable": "The team pack cannot be read right now. Check that it is still enabled, then try again.",
    "export.kind": "What to export",
    "export.kind.archive": "Agent archive",
    "export.kind.pack": "Team pack",
    "export.packDescription": "Pick the agents to put in a team pack. You get a .zip that installs like a plugin.",
    "export.pack.name": "Pack name",
    "export.pack.version": "Version",
    "export.pack.invalid": "Give the pack a name of at least 3 letters or digits, and a version like 1.0.0.",
    "export.leaves.title": "What leaves this machine",
    "export.leaves.included": "Included",
    "export.leaves.never": "Never",
    "export.leaves.base": "Identity (SOUL.md), instructions, skills as text, roles",
    "export.leaves.paths": "Working folders and absolute paths",
    "export.leaves.history": "Conversation history",
    "export.leaves.memories": "Memories",
    "export.leaves.memoriesHint": "default from Settings",
    "export.leaves.docs": "USER.md and identity docs other than SOUL.md",
    "export.leaves.secretNames": "Names of the secrets the agents use",
    "export.leaves.footer": "Secret values never leave. The pack is unsigned: sign it with the timon plugin sign command before you share it widely.",
    "export.leaves.scrubbed": "Replaced in the texts: {paths} path(s), {emails} email address(es), {tokens} token(s).",
    "export.leaves.loading": "Checking what the pack holds\u2026",
    "export.pack.run": "Export {count} agent(s) as a pack",
    "export.pack.done": "Team pack exported: {file} is in your downloads.",
    "team.role.code": "Coder",
    "team.role.review": "Reviewer",
    "team.role.merge": "Merger",
    "team.role.research": "Researcher",
    "team.role.doc": "Docs writer",
    "team.role.chore": "Chores",
    "team.roles.held": "{role}: {agent}",
    "team.roles.set": "Set the project's roles from the pack",
    "team.roles.notHere": "This pack names project roles ({roles}). They are set only on a project the team creates: here, set them in the project's settings if you want them.",
    "team.variables.title": "Some texts keep a placeholder",
    "team.variables.body": "The pack writes {names}. Timon fills in only the project name and slug, the team name and the agent name: these are left exactly as written.",
    "team.rolesSet": "Project roles set: {roles}.",
    "team.pipelines.title": "Pipelines",
    "team.pipelines.off": "off",
    "team.pipelines.open": "Open",
    "team.pipelines.hint": "Created without a schedule: nothing runs until you run them.",
    "export.leaves.roles": "Project roles the agents hold",
    "export.leaves.pipelines": "Pipelines created by team packs",
    "export.leaves.none": "none here"
  },
  fr: {
    title: "Import d'agents",
    intro: "Faites venir dans ce Timon les agents que vous avez d\xE9j\xE0 dans Hermes, Grok Bot, un autre outil d'agents ou un autre Timon. Vous verrez ce qui sera cr\xE9\xE9 avant que rien ne soit \xE9crit.",
    open: "Importer des agents",
    openOnboarding: "J'ai d\xE9j\xE0 des agents ailleurs : les importer",
    dialogDescription: "Choisissez d'o\xF9 viennent vos agents, v\xE9rifiez l'aper\xE7u, puis importez.",
    "closeConfirm.title": "Fermer l'import ?",
    "closeConfirm.body": "L'archive envoy\xE9e est abandonn\xE9e, et rien n'est import\xE9.",
    "closeConfirm.yes": "Fermer",
    sources: "O\xF9 sont vos agents ?",
    noSource: "Aucune source n'est encore disponible.",
    "timonSource.label": "Archive d'agents Timon (.zip)",
    "timonSource.description": "Des agents export\xE9s d'un autre Timon : Exporter sur sa page Agents, ou timon agent export.",
    "markdownSource.label": "Fichiers d'agents (Markdown)",
    "markdownSource.description": "Un fichier .md par agent : un en-t\xEAte avec son nom et sa description, puis ses instructions. Choisissez le dossier qui les contient, ou un .zip de ce dossier.",
    "yamlSource.label": "D\xE9finitions d'agents (YAML)",
    "yamlSource.description": "Un fichier agents.yaml avec une entr\xE9e par agent (role, goal, backstory), et tasks.yaml s'il y en a un. Choisissez le dossier qui les contient, ou un .zip de ce dossier.",
    pickZip: "Choisir un fichier .zip",
    folderHint: "Les fichiers d'agents sont souvent dans un dossier cach\xE9 nomm\xE9 agents, dans votre projet ou dans votre dossier personnel : choisissez le projet, ou ce dossier (activez Dossiers cach\xE9s dans l'explorateur pour le voir). Seul un administrateur de ce Timon peut lire un dossier de son ordinateur ; tout le monde peut en envoyer un .zip.",
    pickFolder: "Choisir un dossier",
    readingFolder: "Lecture du dossier\u2026",
    "folder.path": "Dossier : {path}",
    "folder.recognised": "Reconnus ({count})",
    "folder.passedOver": "Laiss\xE9s de c\xF4t\xE9 ({count})",
    "folder.passedOverItem": "{path} : {reason}",
    "folder.empty": "Ce dossier ne contient aucun des fichiers que cette source lit.",
    "folder.more": "{count} autres fichiers ne sont pas list\xE9s.",
    "folder.nothing.markdown-agents": "Aucun fichier d'agent n'a \xE9t\xE9 trouv\xE9 dans ce dossier. Ce qui \xE9tait cherch\xE9 : des fichiers Markdown (.md) qui commencent par un en-t\xEAte donnant \xE0 l'agent un nom et une description. Choisissez un autre dossier, ou le projet qui les contient.",
    "folder.nothing.yaml-agents": "Aucune d\xE9finition d'agent n'a \xE9t\xE9 trouv\xE9e dans ce dossier. Ce qui \xE9tait cherch\xE9 : un fichier nomm\xE9 agents.yaml (ou agents.yml), avec une entr\xE9e par agent. Choisissez un autre dossier, ou le projet qui le contient.",
    "folder.pickerUnavailable": "Cette version de l'application ne peut pas ouvrir l'explorateur de dossiers : choisissez plut\xF4t un .zip du dossier.",
    "folder.reason.not-agent-file": "pas d'en-t\xEAte d'agent",
    "folder.reason.skill-file": "une comp\xE9tence, pas un agent",
    "folder.reason.no-agents-file": "pas de agents.yaml \xE0 c\xF4t\xE9",
    "folder.reason.blocked": "secrets ou dossiers d'outils, jamais lus",
    "folder.reason.link": "un lien, jamais suivi",
    "folder.reason.hard-link": "un fichier \xE0 plusieurs noms, non lu",
    "folder.reason.special": "pas un fichier ordinaire",
    "folder.reason.nested-archive": "une archive, jamais ouverte",
    "folder.reason.unportable-name": "un nom impossible sur un disque Windows",
    "folder.reason.too-large": "trop volumineux pour \xEAtre lu",
    "folder.reason.skill-too-large": "une comp\xE9tence trop volumineuse pour \xEAtre lue",
    "folder.reason.case-collision": "des noms qui ne diff\xE8rent que par la casse",
    "errors.folder.not_found": "Ce dossier n'existe plus sur la machine o\xF9 tourne Timon, ou ce n'est pas un dossier.",
    "errors.folder.forbidden": "Seul un administrateur de ce Timon peut lire un dossier de son ordinateur : envoyez plut\xF4t un .zip du dossier.",
    "errors.folder.too_large": "Ce dossier contient trop de fichiers pour \xEAtre lu : choisissez le dossier qui contient les agents, pas un disque entier.",
    "errors.folder.archive_changed": "Des fichiers de ce dossier ont chang\xE9 pendant leur lecture : r\xE9essayez.",
    staging: "Envoi de l'archive\u2026",
    previewing: "Lecture de l'archive\u2026",
    applying: "Import en cours\u2026",
    "hermesSource.label": "Hermes sur la machine o\xF9 tourne Timon",
    "hermesSource.description": "Trouv\xE9 dans {label}. Choisissez les profils \xE0 faire venir : rien \xE0 exporter avant.",
    "hermesSource.profiles": "Profils Hermes",
    "hermesSource.import": "Importer depuis Hermes",
    "errors.hermes.not_found": "Hermes, ou l'un de ces profils, n'est plus sur la machine o\xF9 tourne Timon.",
    "errors.hermes.too_large": "Ce profil Hermes est trop volumineux pour \xEAtre import\xE9.",
    "errors.hermes.archive_changed": "Hermes a modifi\xE9 ses fichiers pendant leur lecture : r\xE9essayez.",
    "preview.title": "Aper\xE7u",
    "preview.archive": "Archive de {size}, conserv\xE9e jusqu'\xE0 {time}.",
    "preview.notReady": "Le moteur d'import n'est pas encore install\xE9 : l'archive est bien re\xE7ue, mais rien ne peut encore en \xEAtre lu ni import\xE9.",
    "preview.empty": "Cette archive ne contient aucun agent \xE0 importer.",
    "preview.count": "{count} agent(s) trouv\xE9(s).",
    "preview.refresh": "Mettre \xE0 jour l'aper\xE7u",
    "preview.back": "Recommencer",
    "preview.apply": "Importer {count} agent(s)",
    "preview.warnings": "\xC0 savoir avant d'importer",
    "action.create": "Nouveau",
    "action.update": "Remplace un import pr\xE9c\xE9dent",
    "action.skip": "Ignor\xE9",
    "agent.include": "Importer cet agent",
    "agent.from": "Source : {name}",
    "agent.name": "Nom dans Timon",
    "agent.role": "R\xF4le",
    "agent.project": "Projet",
    "agent.projectNone": "Sans projet (bot)",
    "agent.projectUnknown": "{slug} (absent de ce Timon)",
    "agent.cwd": "Dossier de travail",
    "agent.cwdNone": "Aucun",
    "agent.cwdMissing": "Ce dossier n'existe pas sur cette machine : choisissez-en un autre, ou laissez vide.",
    "agent.cwdSuggested": "Le dossier de la source n'existe pas ici. Celui-ci lui ressemble : {path}",
    "agent.cwdUse": "Utiliser",
    "agent.elements": "Ce qui est repris",
    "agent.routinesActive": "Garder actives les {count} routine(s) qui tournent \xE0 la source",
    "agent.routinesActiveHint": "D\xE9sactiv\xE9 par d\xE9faut : une routine active lance des t\xE2ches toute seule, \xE0 son horaire. Laissez d\xE9sactiv\xE9 pour v\xE9rifier les routines d'abord.",
    "role.research": "Recherche",
    "role.coder": "Code",
    "role.reviewer": "Relecture",
    "role.merger": "Int\xE9gration",
    "role.librarian": "Documentation",
    "role.ops": "Exploitation",
    "element.soul": "Identit\xE9 (SOUL)",
    "element.memory": "M\xE9moire",
    "element.skills": "Skills",
    "element.mcp": "Serveurs MCP",
    "element.routines": "Routines",
    "element.team": "\xC9quipe",
    elementCount: "{label} \xB7 {count}",
    "confirm.title": "Importer {count} agent(s) ?",
    "confirm.body": "Les agents sont cr\xE9\xE9s dans Timon avec ce que vous avez coch\xE9.",
    "confirm.bodyUpdate": "{updated} d'entre eux remplacent un import pr\xE9c\xE9dent du m\xEAme agent.",
    "confirm.yes": "Importer",
    "result.title": "Import termin\xE9",
    "result.created": "Cr\xE9\xE9",
    "result.updated": "Mis \xE0 jour",
    "result.skipped": "Ignor\xE9",
    "result.failed": "\xC9chec, rien n'a \xE9t\xE9 gard\xE9",
    "result.summary": "{ok} import\xE9(s), {failed} en \xE9chec.",
    "result.again": "Importer d'autres agents",
    "result.done": "Termin\xE9",
    "errors.unauthorized": "Connectez-vous pour importer des agents.",
    "errors.forbidden": "Votre compte n'a pas le droit de cr\xE9er des agents.",
    "errors.invalid": "La requ\xEAte a \xE9t\xE9 refus\xE9e comme mal form\xE9e.",
    "errors.unsupported_media_type": "Seule une archive .zip peut \xEAtre envoy\xE9e.",
    "errors.not_a_zip": "Ce fichier n'est pas une archive zip.",
    "errors.empty": "Ce fichier est vide.",
    "errors.too_large": "L'archive d\xE9passe {size} Mio.",
    "errors.too_many": "Trop d'imports sont en attente : terminez-en ou fermez-en un, puis r\xE9essayez.",
    "errors.not_found": "Cette archive a expir\xE9 ou a d\xE9j\xE0 servi : renvoyez-la.",
    "errors.archive_changed": "L'archive a chang\xE9 depuis son envoi : renvoyez-la.",
    "errors.not_implemented": "Le moteur d'import n'est pas encore install\xE9 : rien n'a \xE9t\xE9 import\xE9.",
    "errors.internal": "L'import a \xE9chou\xE9 c\xF4t\xE9 daemon.",
    "errors.network": "Le daemon n'a pas r\xE9pondu. R\xE9essayez.",
    "errors.uploadUnavailable": "L'envoi d'une archive depuis le navigateur n'est pas encore disponible dans cette version de Timon.",
    "errors.invalid_manifest": "Cette archive ne contient aucun agent lisible par Timon : v\xE9rifiez qu'il s'agit bien d'un export d'agents.",
    "otherAgentSource.label": "Grok Bot, Hermes ou un autre agent",
    "otherAgentSource.description": "Copiez le skill d'export de Timon, collez-le \xE0 l'autre agent (Hermes, Grok Bot\u2026) et demandez-lui de l'enregistrer comme skill nomm\xE9 timon-export. Demandez-lui ensuite : Export my agents for Timon, puis choisissez le .zip qu'il produit.",
    "otherAgentSource.copySkill": "Copier le skill d'export",
    "otherAgentSource.skillCopied": "Copi\xE9",
    "otherAgentSource.copyFailed": "Le skill d'export n'a pas pu \xEAtre copi\xE9 : v\xE9rifiez que vous \xEAtes connect\xE9, puis r\xE9essayez.",
    "export.open": "Exporter",
    "export.title": "Exporter des agents",
    "export.description": "Choisissez les agents \xE0 emporter vers un autre Timon. Vous obtenez un .zip \xE0 importer l\xE0-bas.",
    "export.loading": "Chargement des agents\u2026",
    "export.empty": "Il n'y a aucun agent \xE0 exporter.",
    "export.all": "Tous les agents ({count})",
    "export.secrets": "Les secrets, conversations et journaux ne sont pas dans l'archive : seulement les noms des secrets, \xE0 saisir de nouveau de l'autre c\xF4t\xE9.",
    "export.tooMany": "Une archive contient {max} agents au plus : exportez-les en plusieurs fois.",
    "export.run": "Exporter {count} agent(s)",
    "export.running": "Export en cours\u2026",
    "export.done": "{count} agent(s) export\xE9(s) : l'archive est dans vos t\xE9l\xE9chargements.",
    "export.errors.unauthorized": "Connectez-vous pour exporter des agents.",
    "export.errors.forbidden": "Votre compte n'a pas le droit de lire les agents.",
    "export.errors.invalid": "La demande a \xE9t\xE9 refus\xE9e comme mal form\xE9e.",
    "export.errors.not_found": "Un agent de la s\xE9lection n'existe plus : rouvrez la liste.",
    "export.errors.too_many": "Une archive contient 100 agents au plus : exportez-les en plusieurs fois.",
    "export.errors.too_large": "Ces agents ne tiennent pas dans une seule archive : exportez-les en plusieurs fois.",
    "export.errors.unavailable": "L'export n'est pas disponible sur ce Timon.",
    "export.errors.network": "Le daemon n'a pas r\xE9pondu. R\xE9essayez.",
    "export.one": "Exporter",
    "export.failed": "Impossible d'exporter {name}",
    "export.ok": "OK",
    openIcon: "Importer des agents",
    "errors.already_installed": "Cette \xE9quipe est d\xE9j\xE0 install\xE9e.",
    "addTeam.open": "Ajouter une \xE9quipe",
    "addTeam.fromFile": "Installer un pack d'\xE9quipe (.zip)\u2026",
    "addTeam.fromFileHint": "Ouvre Plugins, o\xF9 Installer prend le fichier",
    "addTeam.installed": "\xC9quipes d\xE9j\xE0 install\xE9es",
    "addTeam.installedHint": "Choisir un pack d'\xE9quipe activ\xE9 et l'installer",
    "team.title": "Ajouter {name}",
    "team.description": "Choisissez o\xF9 va l'\xE9quipe, v\xE9rifiez chaque agent, puis installez. Rien n'est \xE9crit avant que vous cliquiez sur Installer.",
    "team.loading": "Lecture de l'\xE9quipe\u2026",
    "team.steps": "\xC9tapes",
    "team.step.where": "O\xF9",
    "team.step.agents": "Agents",
    "team.step.done": "Termin\xE9",
    "team.where.project": "Un projet existant",
    "team.where.projectHint": "Les agents travaillent dans le dossier du projet et apparaissent dans son \xE9quipe.",
    "team.where.projectNone": "Aucun projet n'est visible pour votre compte : choisissez un autre endroit.",
    "team.where.newProject": "Un nouveau projet",
    "team.where.newProjectHint": "Nommez-le et choisissez un dossier qui existe d\xE9j\xE0 sur cette machine.",
    "team.where.name": "Nom du projet",
    "team.where.cwd": "Dossier (facultatif)",
    "team.where.cwdPlaceholder": "Un dossier qui existe d\xE9j\xE0 sur cette machine",
    "team.where.workspace": "L'espace de travail",
    "team.where.workspaceHint": "Un projet \xE0 part, sans dossier, dans l'espace de travail que vous nommez.",
    "team.where.workspaceName": "Espace de travail",
    "team.where.prefix": "Les noms prennent le pr\xE9fixe {prefix} : cette \xE9quipe ne croise jamais une autre installation du m\xEAme pack.",
    "team.cancel": "Annuler",
    "team.next": "Suivant",
    "team.back": "Retour",
    "team.memories": "Apporter les m\xE9moires des agents ({count} entr\xE9es)",
    "team.memoriesHint": "Ce que les agents de l'auteur ont appris. Activ\xE9 par d\xE9faut : R\xE9glages \u203A Import d'agents \u203A Importer les m\xE9moires par d\xE9faut.",
    "team.count": "{count} agent(s) dans le pack.",
    "team.createdOff": "Ses serveurs MCP et ses routines sont cr\xE9\xE9s \xE9teints : allumez-les dans l'agent une fois que vous les avez lus.",
    "team.refresh": "Mettre \xE0 jour l'aper\xE7u",
    "team.install": "Installer {count} agent(s)",
    "team.installed": "{name} install\xE9e : {count} agent(s)",
    "team.installedIn": "Dans {project}",
    "team.leftOut": "{count} laiss\xE9(s) de c\xF4t\xE9",
    "team.leftToDo": "Reste \xE0 faire",
    "team.todo.secret": "Fournir {secret} : {agent} en a besoin.",
    "team.todo.mcp": "Allumer les serveurs MCP de {agent} ({count}) apr\xE8s les avoir lus.",
    "team.todo.routine": "Allumer les routines de {agent} ({count}) si vous les voulez.",
    "team.todo.vault": "Ajouter au coffre",
    "team.todo.open": "Ouvrir {agent}",
    "team.nothingLeft": "Plus rien \xE0 faire : l'\xE9quipe est pr\xEAte.",
    "team.done": "Termin\xE9",
    "team.show": "Voir l'\xE9quipe",
    "team.already": "{name} est d\xE9j\xE0 install\xE9e : l'activer de nouveau n'installe rien.",
    "team.another": "Installer dans un autre projet",
    "team.retry": "R\xE9essayer",
    "team.errors.unavailable": "Le pack d'\xE9quipe ne peut pas \xEAtre lu pour l'instant. V\xE9rifiez qu'il est toujours activ\xE9, puis r\xE9essayez.",
    "export.kind": "Quoi exporter",
    "export.kind.archive": "Archive d'agents",
    "export.kind.pack": "Pack d'\xE9quipe",
    "export.packDescription": "Choisissez les agents \xE0 mettre dans un pack d'\xE9quipe. Vous obtenez un .zip qui s'installe comme un plugin.",
    "export.pack.name": "Nom du pack",
    "export.pack.version": "Version",
    "export.pack.invalid": "Donnez au pack un nom d'au moins 3 lettres ou chiffres, et une version comme 1.0.0.",
    "export.leaves.title": "Ce qui quitte cette machine",
    "export.leaves.included": "Inclus",
    "export.leaves.never": "Jamais",
    "export.leaves.base": "Identit\xE9 (SOUL.md), instructions, comp\xE9tences en texte, r\xF4les",
    "export.leaves.paths": "Dossiers de travail et chemins absolus",
    "export.leaves.history": "Historique des conversations",
    "export.leaves.memories": "M\xE9moires",
    "export.leaves.memoriesHint": "par d\xE9faut selon les R\xE9glages",
    "export.leaves.docs": "USER.md et documents d'identit\xE9 autres que SOUL.md",
    "export.leaves.secretNames": "Noms des secrets qu'utilisent les agents",
    "export.leaves.footer": "Les valeurs des secrets ne partent jamais. Le pack n'est pas sign\xE9 : signez-le avec la commande timon plugin sign avant de le partager largement.",
    "export.leaves.scrubbed": "Remplac\xE9s dans les textes : {paths} chemin(s), {emails} adresse(s) e-mail, {tokens} jeton(s).",
    "export.leaves.loading": "V\xE9rification du contenu du pack\u2026",
    "export.pack.run": "Exporter {count} agent(s) en pack",
    "export.pack.done": "Pack d'\xE9quipe export\xE9 : {file} est dans vos t\xE9l\xE9chargements.",
    "team.role.code": "Codeur",
    "team.role.review": "Relecteur",
    "team.role.merge": "Int\xE9grateur",
    "team.role.research": "Recherche",
    "team.role.doc": "Documentation",
    "team.role.chore": "T\xE2ches diverses",
    "team.roles.held": "{role} : {agent}",
    "team.roles.set": "Attribuer les r\xF4les du projet selon le pack",
    "team.roles.notHere": "Ce pack nomme des r\xF4les de projet ({roles}). Ils ne sont attribu\xE9s que dans un projet cr\xE9\xE9 par l'\xE9quipe : ici, attribuez-les dans les r\xE9glages du projet si vous le souhaitez.",
    "team.variables.title": "Certains textes gardent un espace r\xE9serv\xE9",
    "team.variables.body": "Le pack \xE9crit {names}. Timon ne remplit que le nom et l'identifiant du projet, le nom de l'\xE9quipe et le nom de l'agent : ceux-ci restent tels qu'\xE9crits.",
    "team.rolesSet": "R\xF4les du projet attribu\xE9s : {roles}.",
    "team.pipelines.title": "Pipelines",
    "team.pipelines.off": "arr\xEAt\xE9",
    "team.pipelines.open": "Ouvrir",
    "team.pipelines.hint": "Cr\xE9\xE9s sans planification : rien ne s'ex\xE9cute tant que vous ne les lancez pas.",
    "export.leaves.roles": "R\xF4les de projet tenus par les agents",
    "export.leaves.pipelines": "Pipelines cr\xE9\xE9s par des packs d'\xE9quipe",
    "export.leaves.none": "aucun ici"
  },
  "zh-CN": {
    title: "\u667A\u80FD\u4F53\u5BFC\u5165",
    intro: "\u5C06 Hermes\u3001Grok Bot\u3001\u5176\u4ED6\u667A\u80FD\u4F53\u5DE5\u5177\u6216\u53E6\u4E00\u4E2A Timon \u4E2D\u5DF2\u6709\u7684\u667A\u80FD\u4F53\u5BFC\u5165\u6B64 Timon\u3002\u5199\u5165\u4EFB\u4F55\u6570\u636E\u4E4B\u524D\uFF0C\u4F60\u53EF\u4EE5\u5148\u9884\u89C8\u5C06\u521B\u5EFA\u7684\u5185\u5BB9\u3002",
    open: "\u5BFC\u5165\u667A\u80FD\u4F53",
    openOnboarding: "\u6211\u5DF2\u6709\u5176\u4ED6\u667A\u80FD\u4F53\uFF0C\u7ACB\u5373\u5BFC\u5165",
    dialogDescription: "\u9009\u62E9\u667A\u80FD\u4F53\u7684\u6765\u6E90\uFF0C\u786E\u8BA4\u9884\u89C8\u5185\u5BB9\u540E\u518D\u5BFC\u5165\u3002",
    "closeConfirm.title": "\u5173\u95ED\u5BFC\u5165\uFF1F",
    "closeConfirm.body": "\u5DF2\u4E0A\u4F20\u7684\u538B\u7F29\u5305\u5C06\u88AB\u4E22\u5F03\uFF0C\u4E0D\u4F1A\u5BFC\u5165\u4EFB\u4F55\u5185\u5BB9\u3002",
    "closeConfirm.yes": "\u5173\u95ED",
    sources: "\u4F60\u7684\u667A\u80FD\u4F53\u5728\u54EA\u91CC\uFF1F",
    noSource: "\u6682\u65E0\u53EF\u7528\u6765\u6E90\u3002",
    "timonSource.label": "Timon \u667A\u80FD\u4F53\u538B\u7F29\u5305\uFF08.zip\uFF09",
    "timonSource.description": "\u4ECE\u53E6\u4E00\u4E2A Timon \u5BFC\u51FA\u7684\u667A\u80FD\u4F53\uFF1A\u5728\u5176\u667A\u80FD\u4F53\u9875\u9762\u9009\u62E9\u300C\u5BFC\u51FA\u300D\uFF0C\u6216\u8FD0\u884C timon agent export\u3002",
    "markdownSource.label": "\u667A\u80FD\u4F53\u6587\u4EF6\uFF08Markdown\uFF09",
    "markdownSource.description": "\u6BCF\u4E2A\u667A\u80FD\u4F53\u4E00\u4E2A .md \u6587\u4EF6\uFF1A\u6587\u4EF6\u5934\u5199\u660E\u540D\u79F0\u548C\u63CF\u8FF0\uFF0C\u4E0B\u9762\u662F\u5B83\u7684\u6307\u4EE4\u3002\u8BF7\u9009\u62E9\u5305\u542B\u8FD9\u4E9B\u6587\u4EF6\u7684\u6587\u4EF6\u5939\uFF0C\u6216\u8BE5\u6587\u4EF6\u5939\u7684 .zip\u3002",
    "yamlSource.label": "\u667A\u80FD\u4F53\u5B9A\u4E49\uFF08YAML\uFF09",
    "yamlSource.description": "\u4E00\u4E2A agents.yaml \u6587\u4EF6\uFF0C\u6BCF\u4E2A\u667A\u80FD\u4F53\u4E00\u9879\uFF08role\u3001goal\u3001backstory\uFF09\uFF0C\u5982\u6709 tasks.yaml \u4E5F\u4E00\u5E76\u5305\u542B\u3002\u8BF7\u9009\u62E9\u5305\u542B\u8FD9\u4E9B\u6587\u4EF6\u7684\u6587\u4EF6\u5939\uFF0C\u6216\u8BE5\u6587\u4EF6\u5939\u7684 .zip\u3002",
    pickZip: "\u9009\u62E9 .zip \u6587\u4EF6",
    folderHint: "\u667A\u80FD\u4F53\u6587\u4EF6\u901A\u5E38\u4F4D\u4E8E\u9879\u76EE\u6216\u4E2A\u4EBA\u4E3B\u6587\u4EF6\u5939\u4E2D\u4E00\u4E2A\u540D\u4E3A agents \u7684\u9690\u85CF\u6587\u4EF6\u5939\u91CC\uFF1A\u8BF7\u9009\u62E9\u8BE5\u9879\u76EE\uFF0C\u6216\u90A3\u4E2A\u6587\u4EF6\u5939\uFF08\u5728\u6D4F\u89C8\u5668\u4E2D\u6253\u5F00\u201C\u663E\u793A\u9690\u85CF\u6587\u4EF6\u5939\u201D\u5373\u53EF\u770B\u5230\uFF09\u3002\u53EA\u6709\u6B64 Timon \u7684\u7BA1\u7406\u5458\u624D\u80FD\u8BFB\u53D6\u5176\u8BA1\u7B97\u673A\u4E0A\u7684\u6587\u4EF6\u5939\uFF1B\u4EFB\u4F55\u4EBA\u90FD\u53EF\u4EE5\u53D1\u9001\u8BE5\u6587\u4EF6\u5939\u7684 .zip\u3002",
    pickFolder: "\u9009\u62E9\u6587\u4EF6\u5939",
    readingFolder: "\u6B63\u5728\u8BFB\u53D6\u6587\u4EF6\u5939\u2026",
    "folder.path": "\u6587\u4EF6\u5939\uFF1A{path}",
    "folder.recognised": "\u5DF2\u8BC6\u522B\uFF08{count}\uFF09",
    "folder.passedOver": "\u5DF2\u8DF3\u8FC7\uFF08{count}\uFF09",
    "folder.passedOverItem": "{path}\uFF1A{reason}",
    "folder.empty": "\u6B64\u6587\u4EF6\u5939\u4E2D\u6CA1\u6709\u8BE5\u6765\u6E90\u53EF\u8BFB\u53D6\u7684\u6587\u4EF6\u3002",
    "folder.more": "\u53E6\u6709 {count} \u4E2A\u6587\u4EF6\u672A\u5217\u51FA\u3002",
    "folder.nothing.markdown-agents": "\u5728\u6B64\u6587\u4EF6\u5939\u4E2D\u672A\u627E\u5230\u667A\u80FD\u4F53\u6587\u4EF6\u3002\u67E5\u627E\u7684\u662F\uFF1A\u4EE5\u6587\u4EF6\u5934\u5199\u660E\u667A\u80FD\u4F53\u540D\u79F0\u548C\u63CF\u8FF0\u7684 Markdown \u6587\u4EF6\uFF08.md\uFF09\u3002\u8BF7\u9009\u62E9\u5176\u4ED6\u6587\u4EF6\u5939\uFF0C\u6216\u5305\u542B\u8FD9\u4E9B\u6587\u4EF6\u7684\u9879\u76EE\u3002",
    "folder.nothing.yaml-agents": "\u5728\u6B64\u6587\u4EF6\u5939\u4E2D\u672A\u627E\u5230\u667A\u80FD\u4F53\u5B9A\u4E49\u3002\u67E5\u627E\u7684\u662F\uFF1A\u540D\u4E3A agents.yaml\uFF08\u6216 agents.yml\uFF09\u7684\u6587\u4EF6\uFF0C\u6BCF\u4E2A\u667A\u80FD\u4F53\u4E00\u9879\u3002\u8BF7\u9009\u62E9\u5176\u4ED6\u6587\u4EF6\u5939\uFF0C\u6216\u5305\u542B\u8BE5\u6587\u4EF6\u7684\u9879\u76EE\u3002",
    "folder.pickerUnavailable": "\u6B64\u7248\u672C\u7684\u5E94\u7528\u65E0\u6CD5\u6253\u5F00\u6587\u4EF6\u5939\u6D4F\u89C8\u5668\uFF1A\u8BF7\u6539\u4E3A\u9009\u62E9\u8BE5\u6587\u4EF6\u5939\u7684 .zip\u3002",
    "folder.reason.not-agent-file": "\u6CA1\u6709\u667A\u80FD\u4F53\u6587\u4EF6\u5934",
    "folder.reason.skill-file": "\u662F\u6280\u80FD\uFF0C\u4E0D\u662F\u667A\u80FD\u4F53",
    "folder.reason.no-agents-file": "\u65C1\u8FB9\u6CA1\u6709 agents.yaml",
    "folder.reason.blocked": "\u5BC6\u94A5\u6216\u5DE5\u5177\u6587\u4EF6\u5939\uFF0C\u4ECE\u4E0D\u8BFB\u53D6",
    "folder.reason.link": "\u94FE\u63A5\uFF0C\u4ECE\u4E0D\u8DDF\u968F",
    "folder.reason.hard-link": "\u6709\u591A\u4E2A\u540D\u79F0\u7684\u6587\u4EF6\uFF0C\u672A\u8BFB\u53D6",
    "folder.reason.special": "\u4E0D\u662F\u666E\u901A\u6587\u4EF6",
    "folder.reason.nested-archive": "\u538B\u7F29\u5305\uFF0C\u4ECE\u4E0D\u6253\u5F00",
    "folder.reason.unportable-name": "Windows \u78C1\u76D8\u65E0\u6CD5\u4FDD\u5B58\u7684\u540D\u79F0",
    "folder.reason.too-large": "\u592A\u5927\uFF0C\u65E0\u6CD5\u8BFB\u53D6",
    "folder.reason.skill-too-large": "\u6280\u80FD\u592A\u5927\uFF0C\u65E0\u6CD5\u8BFB\u53D6",
    "folder.reason.case-collision": "\u4EC5\u5927\u5C0F\u5199\u4E0D\u540C\u7684\u540D\u79F0",
    "errors.folder.not_found": "\u6B64\u6587\u4EF6\u5939\u5728\u8FD0\u884C Timon \u7684\u673A\u5668\u4E0A\u5DF2\u4E0D\u5B58\u5728\uFF0C\u6216\u4E0D\u662F\u6587\u4EF6\u5939\u3002",
    "errors.folder.forbidden": "\u53EA\u6709\u6B64 Timon \u7684\u7BA1\u7406\u5458\u624D\u80FD\u8BFB\u53D6\u5176\u8BA1\u7B97\u673A\u4E0A\u7684\u6587\u4EF6\u5939\uFF1A\u8BF7\u6539\u4E3A\u53D1\u9001\u8BE5\u6587\u4EF6\u5939\u7684 .zip\u3002",
    "errors.folder.too_large": "\u6B64\u6587\u4EF6\u5939\u4E2D\u7684\u6587\u4EF6\u592A\u591A\uFF0C\u65E0\u6CD5\u8BFB\u53D6\uFF1A\u8BF7\u9009\u62E9\u5305\u542B\u667A\u80FD\u4F53\u7684\u6587\u4EF6\u5939\uFF0C\u800C\u4E0D\u662F\u6574\u4E2A\u78C1\u76D8\u3002",
    "errors.folder.archive_changed": "\u8BFB\u53D6\u8FC7\u7A0B\u4E2D\u6B64\u6587\u4EF6\u5939\u7684\u6587\u4EF6\u53D1\u751F\u4E86\u53D8\u5316\uFF0C\u8BF7\u91CD\u8BD5\u3002",
    staging: "\u6B63\u5728\u4E0A\u4F20\u538B\u7F29\u5305\u2026",
    previewing: "\u6B63\u5728\u8BFB\u53D6\u538B\u7F29\u5305\u2026",
    applying: "\u6B63\u5728\u5BFC\u5165\u2026",
    "hermesSource.label": "\u8FD0\u884C Timon \u7684\u673A\u5668\u4E0A\u7684 Hermes",
    "hermesSource.description": "\u5728 {label} \u4E2D\u627E\u5230\u3002\u9009\u62E9\u8981\u5BFC\u5165\u7684\u914D\u7F6E\uFF0C\u65E0\u9700\u5148\u5BFC\u51FA\u3002",
    "hermesSource.profiles": "Hermes \u914D\u7F6E",
    "hermesSource.import": "\u4ECE Hermes \u5BFC\u5165",
    "errors.hermes.not_found": "\u8FD0\u884C Timon \u7684\u673A\u5668\u4E0A\u5DF2\u627E\u4E0D\u5230 Hermes \u6216\u5176\u4E2D\u4E00\u9879\u914D\u7F6E\u3002",
    "errors.hermes.too_large": "\u6B64 Hermes \u914D\u7F6E\u8FC7\u5927\uFF0C\u65E0\u6CD5\u5BFC\u5165\u3002",
    "errors.hermes.archive_changed": "\u8BFB\u53D6\u8FC7\u7A0B\u4E2D Hermes \u6587\u4EF6\u53D1\u751F\u4E86\u53D8\u5316\uFF0C\u8BF7\u91CD\u8BD5\u3002",
    "preview.title": "\u9884\u89C8",
    "preview.archive": "\u538B\u7F29\u5305\u5927\u5C0F\u4E3A {size}\uFF0C\u4FDD\u7559\u81F3 {time}\u3002",
    "preview.notReady": "\u5BFC\u5165\u5F15\u64CE\u5C1A\u672A\u5B89\u88C5\u3002\u5DF2\u6536\u5230\u538B\u7F29\u5305\uFF0C\u4F46\u6682\u65F6\u65E0\u6CD5\u8BFB\u53D6\u6216\u5BFC\u5165\u5176\u4E2D\u7684\u5185\u5BB9\u3002",
    "preview.empty": "\u6B64\u538B\u7F29\u5305\u4E2D\u6CA1\u6709\u53EF\u5BFC\u5165\u7684\u667A\u80FD\u4F53\u3002",
    "preview.count": "\u627E\u5230 {count} \u4E2A\u667A\u80FD\u4F53\u3002",
    "preview.refresh": "\u5237\u65B0\u9884\u89C8",
    "preview.back": "\u91CD\u65B0\u5F00\u59CB",
    "preview.apply": "\u5BFC\u5165 {count} \u4E2A\u667A\u80FD\u4F53",
    "preview.warnings": "\u5BFC\u5165\u524D\u987B\u77E5",
    "action.create": "\u65B0\u5EFA",
    "action.update": "\u66FF\u6362\u5148\u524D\u5BFC\u5165\u7684\u7248\u672C",
    "action.skip": "\u8DF3\u8FC7",
    "agent.include": "\u5BFC\u5165\u6B64\u667A\u80FD\u4F53",
    "agent.from": "\u6765\u6E90\uFF1A{name}",
    "agent.name": "\u5728 Timon \u4E2D\u7684\u540D\u79F0",
    "agent.role": "\u89D2\u8272",
    "agent.project": "\u9879\u76EE",
    "agent.projectNone": "\u65E0\u9879\u76EE\uFF08\u673A\u5668\u4EBA\uFF09",
    "agent.projectUnknown": "{slug}\uFF08\u6B64 Timon \u4E2D\u4E0D\u5B58\u5728\uFF09",
    "agent.cwd": "\u5DE5\u4F5C\u76EE\u5F55",
    "agent.cwdNone": "\u65E0",
    "agent.cwdMissing": "\u6B64\u76EE\u5F55\u5728\u8FD9\u53F0\u673A\u5668\u4E0A\u4E0D\u5B58\u5728\u3002\u8BF7\u9009\u62E9\u5176\u4ED6\u76EE\u5F55\uFF0C\u6216\u7559\u7A7A\u3002",
    "agent.cwdSuggested": "\u6765\u6E90\u4E2D\u7684\u76EE\u5F55\u5728\u6B64\u5904\u4E0D\u5B58\u5728\u3002\u627E\u5230\u4E00\u4E2A\u76F8\u4F3C\u7684\u76EE\u5F55\uFF1A{path}",
    "agent.cwdUse": "\u4F7F\u7528\u6B64\u76EE\u5F55",
    "agent.elements": "\u8981\u5BFC\u5165\u7684\u5185\u5BB9",
    "agent.routinesActive": "\u4FDD\u7559\u6765\u6E90\u4E2D {count} \u4E2A\u5DF2\u542F\u7528\u7684\u4F8B\u884C\u4EFB\u52A1\u7684\u542F\u7528\u72B6\u6001",
    "agent.routinesActiveHint": "\u9ED8\u8BA4\u5173\u95ED\u3002\u542F\u7528\u7684\u4F8B\u884C\u4EFB\u52A1\u4F1A\u6309\u8BA1\u5212\u81EA\u52A8\u542F\u52A8\u4EFB\u52A1\u3002\u5982\u679C\u60F3\u5148\u68C0\u67E5\u4F8B\u884C\u4EFB\u52A1\uFF0C\u8BF7\u4FDD\u6301\u5173\u95ED\u3002",
    "role.research": "\u7814\u7A76",
    "role.coder": "\u7F16\u7A0B",
    "role.reviewer": "\u5BA1\u67E5",
    "role.merger": "\u5408\u5E76",
    "role.librarian": "\u6587\u6863",
    "role.ops": "\u8FD0\u7EF4",
    "element.soul": "\u8EAB\u4EFD\uFF08SOUL\uFF09",
    "element.memory": "\u8BB0\u5FC6",
    "element.skills": "\u6280\u80FD",
    "element.mcp": "MCP \u670D\u52A1\u5668",
    "element.routines": "\u4F8B\u884C\u4EFB\u52A1",
    "element.team": "\u56E2\u961F",
    elementCount: "{label} \xB7 {count}",
    "confirm.title": "\u5BFC\u5165 {count} \u4E2A\u667A\u80FD\u4F53\uFF1F",
    "confirm.body": "Timon \u5C06\u4F7F\u7528\u4F60\u9009\u62E9\u7684\u5185\u5BB9\u521B\u5EFA\u667A\u80FD\u4F53\u3002",
    "confirm.bodyUpdate": "\u5176\u4E2D {updated} \u4E2A\u5C06\u66FF\u6362\u540C\u4E00\u667A\u80FD\u4F53\u5148\u524D\u5BFC\u5165\u7684\u7248\u672C\u3002",
    "confirm.yes": "\u5BFC\u5165",
    "result.title": "\u5BFC\u5165\u5B8C\u6210",
    "result.created": "\u5DF2\u521B\u5EFA",
    "result.updated": "\u5DF2\u66F4\u65B0",
    "result.skipped": "\u5DF2\u8DF3\u8FC7",
    "result.failed": "\u5BFC\u5165\u5931\u8D25\uFF0C\u672A\u4FDD\u7559\u4EFB\u4F55\u5185\u5BB9",
    "result.summary": "\u6210\u529F\u5BFC\u5165 {ok} \u4E2A\uFF0C\u5931\u8D25 {failed} \u4E2A\u3002",
    "result.again": "\u5BFC\u5165\u66F4\u591A\u667A\u80FD\u4F53",
    "result.done": "\u5B8C\u6210",
    "errors.unauthorized": "\u8BF7\u767B\u5F55\u540E\u5BFC\u5165\u667A\u80FD\u4F53\u3002",
    "errors.forbidden": "\u4F60\u7684\u8D26\u53F7\u65E0\u6743\u521B\u5EFA\u667A\u80FD\u4F53\u3002",
    "errors.invalid": "\u8BF7\u6C42\u683C\u5F0F\u4E0D\u6B63\u786E\uFF0C\u5DF2\u88AB\u62D2\u7EDD\u3002",
    "errors.unsupported_media_type": "\u53EA\u80FD\u4E0A\u4F20 .zip \u538B\u7F29\u5305\u3002",
    "errors.not_a_zip": "\u6B64\u6587\u4EF6\u4E0D\u662F ZIP \u538B\u7F29\u5305\u3002",
    "errors.empty": "\u6B64\u6587\u4EF6\u4E3A\u7A7A\u3002",
    "errors.too_large": "\u538B\u7F29\u5305\u5927\u5C0F\u8D85\u8FC7 {size} MiB\u3002",
    "errors.too_many": "\u5F85\u5904\u7406\u7684\u5BFC\u5165\u8FC7\u591A\u3002\u8BF7\u5B8C\u6210\u6216\u5173\u95ED\u4E00\u4E2A\u5BFC\u5165\u540E\u91CD\u8BD5\u3002",
    "errors.not_found": "\u6B64\u538B\u7F29\u5305\u5DF2\u8FC7\u671F\u6216\u5DF2\u4F7F\u7528\uFF0C\u8BF7\u91CD\u65B0\u4E0A\u4F20\u3002",
    "errors.archive_changed": "\u538B\u7F29\u5305\u5728\u4E0A\u4F20\u540E\u53D1\u751F\u4E86\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u4E0A\u4F20\u3002",
    "errors.not_implemented": "\u5BFC\u5165\u5F15\u64CE\u5C1A\u672A\u5B89\u88C5\uFF0C\u672A\u5BFC\u5165\u4EFB\u4F55\u5185\u5BB9\u3002",
    "errors.internal": "\u540E\u53F0\u670D\u52A1\u672A\u80FD\u5B8C\u6210\u5BFC\u5165\u3002",
    "errors.network": "\u540E\u53F0\u670D\u52A1\u65E0\u54CD\u5E94\uFF0C\u8BF7\u91CD\u8BD5\u3002",
    "errors.uploadUnavailable": "\u6B64\u7248\u672C\u7684 Timon \u6682\u4E0D\u652F\u6301\u901A\u8FC7\u6D4F\u89C8\u5668\u4E0A\u4F20\u538B\u7F29\u5305\u3002",
    "errors.invalid_manifest": "\u6B64\u538B\u7F29\u5305\u4E2D\u6CA1\u6709 Timon \u80FD\u8BFB\u53D6\u7684\u667A\u80FD\u4F53\u3002\u8BF7\u786E\u8BA4\u5B83\u662F\u5BFC\u51FA\u7684\u667A\u80FD\u4F53\u538B\u7F29\u5305\u3002",
    "otherAgentSource.label": "Grok Bot\u3001Hermes \u6216\u5176\u4ED6\u667A\u80FD\u4F53",
    "otherAgentSource.description": "\u590D\u5236 Timon \u7684\u5BFC\u51FA\u6280\u80FD\u5E76\u7C98\u8D34\u7ED9\u53E6\u4E00\u4E2A\u667A\u80FD\u4F53\uFF08Hermes\u3001Grok Bot \u7B49\uFF09\uFF0C\u8BA9\u5B83\u5C06\u5185\u5BB9\u4FDD\u5B58\u4E3A\u540D\u4E3A timon-export \u7684\u6280\u80FD\u3002\u7136\u540E\u5BF9\u5B83\u8BF4\uFF1A\u300C\u5BFC\u51FA\u6211\u7684\u667A\u80FD\u4F53\u4F9B Timon \u4F7F\u7528\u300D\uFF0C\u518D\u9009\u62E9\u5B83\u751F\u6210\u7684 .zip \u6587\u4EF6\u3002",
    "otherAgentSource.copySkill": "\u590D\u5236\u5BFC\u51FA\u6280\u80FD",
    "otherAgentSource.skillCopied": "\u5DF2\u590D\u5236",
    "otherAgentSource.copyFailed": "\u65E0\u6CD5\u590D\u5236\u5BFC\u51FA\u6280\u80FD\u3002\u8BF7\u786E\u8BA4\u5DF2\u767B\u5F55\u540E\u91CD\u8BD5\u3002",
    "export.open": "\u5BFC\u51FA",
    "export.title": "\u5BFC\u51FA\u667A\u80FD\u4F53",
    "export.description": "\u9009\u62E9\u8981\u8F6C\u79FB\u5230\u53E6\u4E00\u4E2A Timon \u7684\u667A\u80FD\u4F53\u3002\u5BFC\u51FA\u7684 .zip \u6587\u4EF6\u53EF\u5728\u76EE\u6807 Timon \u4E2D\u5BFC\u5165\u3002",
    "export.loading": "\u6B63\u5728\u52A0\u8F7D\u667A\u80FD\u4F53\u2026",
    "export.empty": "\u6CA1\u6709\u53EF\u5BFC\u51FA\u7684\u667A\u80FD\u4F53\u3002",
    "export.all": "\u6240\u6709\u667A\u80FD\u4F53\uFF08{count} \u4E2A\uFF09",
    "export.secrets": "\u538B\u7F29\u5305\u4E0D\u5305\u542B\u5BC6\u94A5\u503C\u3001\u5BF9\u8BDD\u6216\u65E5\u5FD7\uFF0C\u4EC5\u4FDD\u7559\u5BC6\u94A5\u540D\u79F0\u3002\u8BF7\u5728\u76EE\u6807 Timon \u4E2D\u91CD\u65B0\u8F93\u5165\u5BC6\u94A5\u503C\u3002",
    "export.tooMany": "\u6BCF\u4E2A\u538B\u7F29\u5305\u6700\u591A\u5305\u542B {max} \u4E2A\u667A\u80FD\u4F53\uFF0C\u8BF7\u5206\u6279\u5BFC\u51FA\u3002",
    "export.run": "\u5BFC\u51FA {count} \u4E2A\u667A\u80FD\u4F53",
    "export.running": "\u6B63\u5728\u5BFC\u51FA\u2026",
    "export.done": "\u5DF2\u5BFC\u51FA {count} \u4E2A\u667A\u80FD\u4F53\uFF0C\u53EF\u5728\u4E0B\u8F7D\u5185\u5BB9\u4E2D\u627E\u5230\u538B\u7F29\u5305\u3002",
    "export.errors.unauthorized": "\u8BF7\u767B\u5F55\u540E\u5BFC\u51FA\u667A\u80FD\u4F53\u3002",
    "export.errors.forbidden": "\u4F60\u7684\u8D26\u53F7\u65E0\u6743\u8BFB\u53D6\u667A\u80FD\u4F53\u3002",
    "export.errors.invalid": "\u8BF7\u6C42\u683C\u5F0F\u4E0D\u6B63\u786E\uFF0C\u5DF2\u88AB\u62D2\u7EDD\u3002",
    "export.errors.not_found": "\u6240\u9009\u7684\u67D0\u4E2A\u667A\u80FD\u4F53\u5DF2\u4E0D\u5B58\u5728\uFF0C\u8BF7\u91CD\u65B0\u6253\u5F00\u5217\u8868\u3002",
    "export.errors.too_many": "\u6BCF\u4E2A\u538B\u7F29\u5305\u6700\u591A\u5305\u542B 100 \u4E2A\u667A\u80FD\u4F53\uFF0C\u8BF7\u5206\u6279\u5BFC\u51FA\u3002",
    "export.errors.too_large": "\u8FD9\u4E9B\u667A\u80FD\u4F53\u65E0\u6CD5\u653E\u5165\u540C\u4E00\u4E2A\u538B\u7F29\u5305\uFF0C\u8BF7\u5206\u6279\u5BFC\u51FA\u3002",
    "export.errors.unavailable": "\u6B64 Timon \u5B9E\u4F8B\u4E0D\u652F\u6301\u5BFC\u51FA\u3002",
    "export.errors.network": "\u540E\u53F0\u670D\u52A1\u65E0\u54CD\u5E94\uFF0C\u8BF7\u91CD\u8BD5\u3002",
    "export.one": "\u5BFC\u51FA",
    "export.failed": "\u65E0\u6CD5\u5BFC\u51FA {name}",
    "export.ok": "\u786E\u5B9A",
    openIcon: "\u5BFC\u5165\u667A\u80FD\u4F53",
    "errors.already_installed": "\u8BE5\u56E2\u961F\u5DF2\u5B89\u88C5\u3002",
    "addTeam.open": "\u6DFB\u52A0\u56E2\u961F",
    "addTeam.fromFile": "\u5B89\u88C5\u56E2\u961F\u5305\uFF08.zip\uFF09\u2026",
    "addTeam.fromFileHint": "\u6253\u5F00\u63D2\u4EF6\u9875\u9762\uFF0C\u5728\u201C\u5B89\u88C5\u201D\u4E2D\u9009\u62E9\u6587\u4EF6",
    "addTeam.installed": "\u5DF2\u5B89\u88C5\u7684\u56E2\u961F",
    "addTeam.installedHint": "\u9009\u62E9\u4E00\u4E2A\u5DF2\u542F\u7528\u7684\u56E2\u961F\u5305\u5E76\u5B89\u88C5",
    "team.title": "\u6DFB\u52A0 {name}",
    "team.description": "\u9009\u62E9\u56E2\u961F\u7684\u4F4D\u7F6E\uFF0C\u68C0\u67E5\u6BCF\u4E2A\u667A\u80FD\u4F53\uFF0C\u7136\u540E\u5B89\u88C5\u3002\u70B9\u51FB\u201C\u5B89\u88C5\u201D\u4E4B\u524D\u4E0D\u4F1A\u5199\u5165\u4EFB\u4F55\u5185\u5BB9\u3002",
    "team.loading": "\u6B63\u5728\u8BFB\u53D6\u56E2\u961F\u2026",
    "team.steps": "\u6B65\u9AA4",
    "team.step.where": "\u4F4D\u7F6E",
    "team.step.agents": "\u667A\u80FD\u4F53",
    "team.step.done": "\u5B8C\u6210",
    "team.where.project": "\u73B0\u6709\u9879\u76EE",
    "team.where.projectHint": "\u667A\u80FD\u4F53\u5728\u9879\u76EE\u6587\u4EF6\u5939\u4E2D\u5DE5\u4F5C\uFF0C\u5E76\u51FA\u73B0\u5728\u9879\u76EE\u56E2\u961F\u4E2D\u3002",
    "team.where.projectNone": "\u60A8\u7684\u8D26\u6237\u770B\u4E0D\u5230\u4EFB\u4F55\u9879\u76EE\uFF1A\u8BF7\u9009\u62E9\u5176\u4ED6\u4F4D\u7F6E\u3002",
    "team.where.newProject": "\u65B0\u9879\u76EE",
    "team.where.newProjectHint": "\u4E3A\u5B83\u547D\u540D\uFF0C\u5E76\u9009\u62E9\u672C\u673A\u4E0A\u5DF2\u5B58\u5728\u7684\u6587\u4EF6\u5939\u3002",
    "team.where.name": "\u9879\u76EE\u540D\u79F0",
    "team.where.cwd": "\u6587\u4EF6\u5939\uFF08\u53EF\u9009\uFF09",
    "team.where.cwdPlaceholder": "\u672C\u673A\u4E0A\u5DF2\u5B58\u5728\u7684\u6587\u4EF6\u5939",
    "team.where.workspace": "\u5DE5\u4F5C\u533A",
    "team.where.workspaceHint": "\u5728\u60A8\u6307\u5B9A\u7684\u5DE5\u4F5C\u533A\u4E2D\u521B\u5EFA\u4E00\u4E2A\u72EC\u7ACB\u9879\u76EE\uFF0C\u4E0D\u5E26\u6587\u4EF6\u5939\u3002",
    "team.where.workspaceName": "\u5DE5\u4F5C\u533A",
    "team.where.prefix": "\u540D\u79F0\u4F1A\u52A0\u4E0A\u524D\u7F00 {prefix}\uFF0C\u56E0\u6B64\u8BE5\u56E2\u961F\u4E0D\u4F1A\u4E0E\u540C\u4E00\u56E2\u961F\u5305\u7684\u5176\u4ED6\u5B89\u88C5\u51B2\u7A81\u3002",
    "team.cancel": "\u53D6\u6D88",
    "team.next": "\u4E0B\u4E00\u6B65",
    "team.back": "\u8FD4\u56DE",
    "team.memories": "\u5E26\u4E0A\u667A\u80FD\u4F53\u7684\u8BB0\u5FC6\uFF08{count} \u6761\uFF09",
    "team.memoriesHint": "\u4F5C\u8005\u7684\u667A\u80FD\u4F53\u5B66\u5230\u7684\u5185\u5BB9\u3002\u9ED8\u8BA4\u5F00\u542F\uFF1A\u8BBE\u7F6E \u203A \u667A\u80FD\u4F53\u5BFC\u5165 \u203A \u9ED8\u8BA4\u5BFC\u5165\u8BB0\u5FC6\u3002",
    "team.count": "\u56E2\u961F\u5305\u4E2D\u6709 {count} \u4E2A\u667A\u80FD\u4F53\u3002",
    "team.createdOff": "\u5176 MCP \u670D\u52A1\u5668\u548C\u4F8B\u884C\u4EFB\u52A1\u521B\u5EFA\u540E\u5904\u4E8E\u5173\u95ED\u72B6\u6001\uFF1A\u9605\u8BFB\u540E\u53EF\u5728\u667A\u80FD\u4F53\u4E2D\u5F00\u542F\u3002",
    "team.refresh": "\u66F4\u65B0\u9884\u89C8",
    "team.install": "\u5B89\u88C5 {count} \u4E2A\u667A\u80FD\u4F53",
    "team.installed": "{name} \u5DF2\u5B89\u88C5\uFF1A{count} \u4E2A\u667A\u80FD\u4F53",
    "team.installedIn": "\u4F4D\u4E8E {project}",
    "team.leftOut": "{count} \u4E2A\u672A\u5B89\u88C5",
    "team.leftToDo": "\u5F85\u529E\u4E8B\u9879",
    "team.todo.secret": "\u63D0\u4F9B {secret}\uFF1A{agent} \u9700\u8981\u5B83\u3002",
    "team.todo.mcp": "\u9605\u8BFB\u540E\u5F00\u542F {agent} \u7684 MCP \u670D\u52A1\u5668\uFF08{count} \u4E2A\uFF09\u3002",
    "team.todo.routine": "\u5982\u6709\u9700\u8981\uFF0C\u5F00\u542F {agent} \u7684\u4F8B\u884C\u4EFB\u52A1\uFF08{count} \u4E2A\uFF09\u3002",
    "team.todo.vault": "\u6DFB\u52A0\u5230\u4FDD\u9669\u5E93",
    "team.todo.open": "\u6253\u5F00 {agent}",
    "team.nothingLeft": "\u6CA1\u6709\u5F85\u529E\u4E8B\u9879\uFF1A\u56E2\u961F\u5DF2\u5C31\u7EEA\u3002",
    "team.done": "\u5B8C\u6210",
    "team.show": "\u67E5\u770B\u56E2\u961F",
    "team.already": "{name} \u5DF2\u5B89\u88C5\uFF1A\u518D\u6B21\u542F\u7528\u4E0D\u4F1A\u91CD\u590D\u5B89\u88C5\u3002",
    "team.another": "\u5B89\u88C5\u5230\u53E6\u4E00\u4E2A\u9879\u76EE",
    "team.retry": "\u91CD\u8BD5",
    "team.errors.unavailable": "\u6682\u65F6\u65E0\u6CD5\u8BFB\u53D6\u8BE5\u56E2\u961F\u5305\u3002\u8BF7\u786E\u8BA4\u5B83\u4ECD\u5904\u4E8E\u542F\u7528\u72B6\u6001\uFF0C\u7136\u540E\u91CD\u8BD5\u3002",
    "export.kind": "\u5BFC\u51FA\u5185\u5BB9",
    "export.kind.archive": "\u667A\u80FD\u4F53\u5F52\u6863",
    "export.kind.pack": "\u56E2\u961F\u5305",
    "export.packDescription": "\u9009\u62E9\u8981\u653E\u5165\u56E2\u961F\u5305\u7684\u667A\u80FD\u4F53\u3002\u60A8\u5C06\u5F97\u5230\u4E00\u4E2A\u53EF\u50CF\u63D2\u4EF6\u4E00\u6837\u5B89\u88C5\u7684 .zip \u6587\u4EF6\u3002",
    "export.pack.name": "\u56E2\u961F\u5305\u540D\u79F0",
    "export.pack.version": "\u7248\u672C",
    "export.pack.invalid": "\u8BF7\u4E3A\u56E2\u961F\u5305\u8BBE\u7F6E\u81F3\u5C11 3 \u4E2A\u5B57\u6BCD\u6216\u6570\u5B57\u7684\u540D\u79F0\uFF0C\u4EE5\u53CA\u7C7B\u4F3C 1.0.0 \u7684\u7248\u672C\u53F7\u3002",
    "export.leaves.title": "\u54EA\u4E9B\u5185\u5BB9\u4F1A\u79BB\u5F00\u672C\u673A",
    "export.leaves.included": "\u5305\u542B",
    "export.leaves.never": "\u4ECE\u4E0D",
    "export.leaves.base": "\u8EAB\u4EFD\uFF08SOUL.md\uFF09\u3001\u6307\u4EE4\u3001\u6587\u672C\u5F62\u5F0F\u7684\u6280\u80FD\u3001\u89D2\u8272",
    "export.leaves.paths": "\u5DE5\u4F5C\u6587\u4EF6\u5939\u548C\u7EDD\u5BF9\u8DEF\u5F84",
    "export.leaves.history": "\u5BF9\u8BDD\u5386\u53F2",
    "export.leaves.memories": "\u8BB0\u5FC6",
    "export.leaves.memoriesHint": "\u9ED8\u8BA4\u503C\u53D6\u81EA\u8BBE\u7F6E",
    "export.leaves.docs": "USER.md \u4EE5\u53CA SOUL.md \u4EE5\u5916\u7684\u8EAB\u4EFD\u6587\u6863",
    "export.leaves.secretNames": "\u667A\u80FD\u4F53\u4F7F\u7528\u7684\u5BC6\u94A5\u540D\u79F0",
    "export.leaves.footer": "\u5BC6\u94A5\u7684\u503C\u6C38\u8FDC\u4E0D\u4F1A\u79BB\u5F00\u672C\u673A\u3002\u8BE5\u56E2\u961F\u5305\u672A\u7B7E\u540D\uFF1A\u5E7F\u6CDB\u5206\u4EAB\u524D\uFF0C\u8BF7\u4F7F\u7528 timon plugin sign \u547D\u4EE4\u4E3A\u5176\u7B7E\u540D\u3002",
    "export.leaves.scrubbed": "\u6587\u672C\u4E2D\u5DF2\u66FF\u6362\uFF1A{paths} \u4E2A\u8DEF\u5F84\u3001{emails} \u4E2A\u7535\u5B50\u90AE\u4EF6\u5730\u5740\u3001{tokens} \u4E2A\u4EE4\u724C\u3002",
    "export.leaves.loading": "\u6B63\u5728\u68C0\u67E5\u56E2\u961F\u5305\u7684\u5185\u5BB9\u2026",
    "export.pack.run": "\u5C06 {count} \u4E2A\u667A\u80FD\u4F53\u5BFC\u51FA\u4E3A\u56E2\u961F\u5305",
    "export.pack.done": "\u56E2\u961F\u5305\u5DF2\u5BFC\u51FA\uFF1A{file} \u5728\u60A8\u7684\u4E0B\u8F7D\u6587\u4EF6\u5939\u4E2D\u3002",
    "team.role.code": "\u7F16\u7801",
    "team.role.review": "\u5BA1\u9605",
    "team.role.merge": "\u5408\u5E76",
    "team.role.research": "\u8C03\u7814",
    "team.role.doc": "\u6587\u6863",
    "team.role.chore": "\u6742\u52A1",
    "team.roles.held": "{role}\uFF1A{agent}",
    "team.roles.set": "\u6309\u56E2\u961F\u5305\u8BBE\u7F6E\u9879\u76EE\u89D2\u8272",
    "team.roles.notHere": "\u6B64\u56E2\u961F\u5305\u6307\u5B9A\u4E86\u9879\u76EE\u89D2\u8272\uFF08{roles}\uFF09\u3002\u5B83\u4EEC\u53EA\u4F1A\u5728\u56E2\u961F\u65B0\u5EFA\u7684\u9879\u76EE\u4E2D\u8BBE\u7F6E\uFF1A\u5728\u8FD9\u91CC\uFF0C\u5982\u6709\u9700\u8981\u8BF7\u5728\u9879\u76EE\u8BBE\u7F6E\u4E2D\u81EA\u884C\u8BBE\u7F6E\u3002",
    "team.variables.title": "\u90E8\u5206\u6587\u672C\u4FDD\u7559\u4E86\u5360\u4F4D\u7B26",
    "team.variables.body": "\u56E2\u961F\u5305\u4E2D\u5199\u6709 {names}\u3002Timon \u53EA\u4F1A\u586B\u5165\u9879\u76EE\u540D\u79F0\u548C\u6807\u8BC6\u3001\u56E2\u961F\u540D\u79F0\u4EE5\u53CA\u667A\u80FD\u4F53\u540D\u79F0\uFF1A\u8FD9\u4E9B\u5360\u4F4D\u7B26\u5C06\u6309\u539F\u6837\u4FDD\u7559\u3002",
    "team.rolesSet": "\u5DF2\u8BBE\u7F6E\u7684\u9879\u76EE\u89D2\u8272\uFF1A{roles}\u3002",
    "team.pipelines.title": "\u6D41\u6C34\u7EBF",
    "team.pipelines.off": "\u672A\u542F\u7528",
    "team.pipelines.open": "\u6253\u5F00",
    "team.pipelines.hint": "\u521B\u5EFA\u65F6\u6CA1\u6709\u8BA1\u5212\uFF1A\u5728\u4F60\u8FD0\u884C\u4E4B\u524D\u4E0D\u4F1A\u6267\u884C\u4EFB\u4F55\u5185\u5BB9\u3002",
    "export.leaves.roles": "\u667A\u80FD\u4F53\u62C5\u4EFB\u7684\u9879\u76EE\u89D2\u8272",
    "export.leaves.pipelines": "\u7531\u56E2\u961F\u5305\u521B\u5EFA\u7684\u6D41\u6C34\u7EBF",
    "export.leaves.none": "\u6B64\u5904\u6CA1\u6709"
  },
  de: {
    title: "Agentenimport",
    intro: "Hole die Agenten, die du bereits in Hermes, Grok Bot, einem anderen Agentenwerkzeug oder einem anderen Timon hast, in dieses. Du siehst, was erstellt wird, bevor etwas geschrieben wird.",
    open: "Agenten importieren",
    openOnboarding: "Ich habe schon anderswo Agenten: importieren",
    dialogDescription: "W\xE4hle, woher deine Agenten kommen, pr\xFCfe die Vorschau und importiere dann.",
    "closeConfirm.title": "Import schlie\xDFen?",
    "closeConfirm.body": "Das gesendete Archiv wird verworfen, und nichts wird importiert.",
    "closeConfirm.yes": "Schlie\xDFen",
    sources: "Wo sind deine Agenten?",
    noSource: "Noch keine Quelle verf\xFCgbar.",
    "timonSource.label": "Timon-Agentenarchiv (.zip)",
    "timonSource.description": "Aus einem anderen Timon exportierte Agenten: Exportieren auf dessen Agentenseite oder timon agent export.",
    "markdownSource.label": "Agentendateien (Markdown)",
    "markdownSource.description": "Eine .md-Datei pro Agent: ein Kopf mit Name und Beschreibung, dann seine Anweisungen. W\xE4hle den Ordner, der sie enth\xE4lt, oder ein .zip davon.",
    "yamlSource.label": "Agentendefinitionen (YAML)",
    "yamlSource.description": "Eine Datei agents.yaml mit einem Eintrag pro Agent (role, goal, backstory) und tasks.yaml, falls vorhanden. W\xE4hle den Ordner, der sie enth\xE4lt, oder ein .zip davon.",
    pickZip: ".zip-Datei w\xE4hlen",
    folderHint: "Agentendateien liegen oft in einem versteckten Ordner namens agents, in deinem Projekt oder deinem Benutzerordner: W\xE4hle das Projekt oder diesen Ordner (schalte im Browser \u201EVersteckte Ordner\u201C ein, um ihn zu sehen). Nur ein Administrator dieses Timon kann einen Ordner dieses Rechners lesen; ein .zip davon kann jeder senden.",
    pickFolder: "Ordner w\xE4hlen",
    readingFolder: "Ordner wird gelesen\u2026",
    "folder.path": "Ordner: {path}",
    "folder.recognised": "Erkannt ({count})",
    "folder.passedOver": "\xDCbergangen ({count})",
    "folder.passedOverItem": "{path}: {reason}",
    "folder.empty": "Dieser Ordner enth\xE4lt keine der Dateien, die diese Quelle liest.",
    "folder.more": "{count} weitere Dateien sind nicht aufgef\xFChrt.",
    "folder.nothing.markdown-agents": "In diesem Ordner wurde keine Agentendatei gefunden. Gesucht wurden Markdown-Dateien (.md), die mit einem Kopf beginnen, der dem Agenten einen Namen und eine Beschreibung gibt. W\xE4hle einen anderen Ordner oder das Projekt, das sie enth\xE4lt.",
    "folder.nothing.yaml-agents": "In diesem Ordner wurden keine Agentendefinitionen gefunden. Gesucht wurde eine Datei namens agents.yaml (oder agents.yml) mit einem Eintrag pro Agent. W\xE4hle einen anderen Ordner oder das Projekt, das sie enth\xE4lt.",
    "folder.pickerUnavailable": "Diese Version der App kann den Ordner-Browser nicht \xF6ffnen: W\xE4hle stattdessen ein .zip des Ordners.",
    "folder.reason.not-agent-file": "kein Agentenkopf",
    "folder.reason.skill-file": "ein Skill, kein Agent",
    "folder.reason.no-agents-file": "keine agents.yaml daneben",
    "folder.reason.blocked": "Geheimnisse oder Werkzeugordner, werden nie gelesen",
    "folder.reason.link": "ein Link, dem nie gefolgt wird",
    "folder.reason.hard-link": "eine Datei mit mehreren Namen, nicht gelesen",
    "folder.reason.special": "keine normale Datei",
    "folder.reason.nested-archive": "ein Archiv, wird nie ge\xF6ffnet",
    "folder.reason.unportable-name": "ein Name, den ein Windows-Datentr\xE4ger nicht speichern kann",
    "folder.reason.too-large": "zu gro\xDF zum Lesen",
    "folder.reason.skill-too-large": "ein Skill, der zu gro\xDF zum Lesen ist",
    "folder.reason.case-collision": "Namen, die sich nur in der Gro\xDF- und Kleinschreibung unterscheiden",
    "errors.folder.not_found": "Dieser Ordner existiert auf dem Rechner, auf dem Timon l\xE4uft, nicht mehr oder ist kein Ordner.",
    "errors.folder.forbidden": "Nur ein Administrator dieses Timon kann einen Ordner dieses Rechners lesen: Sende stattdessen ein .zip des Ordners.",
    "errors.folder.too_large": "Dieser Ordner enth\xE4lt zu viele Dateien zum Lesen: W\xE4hle den Ordner mit den Agenten, nicht einen ganzen Datentr\xE4ger.",
    "errors.folder.archive_changed": "Dateien dieses Ordners haben sich beim Lesen ge\xE4ndert: Versuche es erneut.",
    staging: "Archiv wird gesendet\u2026",
    previewing: "Archiv wird gelesen\u2026",
    applying: "Wird importiert\u2026",
    "hermesSource.label": "Hermes auf dem Rechner, auf dem Timon l\xE4uft",
    "hermesSource.description": "Gefunden in {label}. W\xE4hle die Profile, die du \xFCbernehmen willst: Vorher muss nichts exportiert werden.",
    "hermesSource.profiles": "Hermes-Profile",
    "hermesSource.import": "Aus Hermes importieren",
    "errors.hermes.not_found": "Hermes oder eines dieser Profile ist auf dem Rechner, auf dem Timon l\xE4uft, nicht mehr vorhanden.",
    "errors.hermes.too_large": "Dieses Hermes-Profil ist zu gro\xDF f\xFCr den Import.",
    "errors.hermes.archive_changed": "Hermes hat seine Dateien beim Lesen ge\xE4ndert: Versuche es erneut.",
    "preview.title": "Vorschau",
    "preview.archive": "Archiv mit {size}, aufbewahrt bis {time}.",
    "preview.notReady": "Die Import-Engine ist noch nicht installiert: Das Archiv wurde empfangen, aber vorerst kann nichts daraus gelesen oder importiert werden.",
    "preview.empty": "Dieses Archiv enth\xE4lt keinen Agenten zum Importieren.",
    "preview.count": "{count} Agent(en) gefunden.",
    "preview.refresh": "Vorschau aktualisieren",
    "preview.back": "Neu beginnen",
    "preview.apply": "{count} Agent(en) importieren",
    "preview.warnings": "Vor dem Import zu wissen",
    "action.create": "Neu",
    "action.update": "Ersetzt einen fr\xFCheren Import",
    "action.skip": "\xDCbersprungen",
    "agent.include": "Diesen Agenten importieren",
    "agent.from": "Von: {name}",
    "agent.name": "Name in Timon",
    "agent.role": "Rolle",
    "agent.project": "Projekt",
    "agent.projectNone": "Kein Projekt (Bot)",
    "agent.projectUnknown": "{slug} (nicht in diesem Timon)",
    "agent.cwd": "Arbeitsordner",
    "agent.cwdNone": "Keiner",
    "agent.cwdMissing": "Dieser Ordner existiert auf diesem Rechner nicht: W\xE4hle einen anderen oder lass das Feld leer.",
    "agent.cwdSuggested": "Der Ordner der Quelle existiert hier nicht. Dieser sieht ihm \xE4hnlich: {path}",
    "agent.cwdUse": "Verwenden",
    "agent.elements": "Was \xFCbernommen wird",
    "agent.routinesActive": "Die {count} Routine(n), die in der Quelle laufen, aktiv lassen",
    "agent.routinesActiveHint": "Standardm\xE4\xDFig aus: Eine aktive Routine startet Aufgaben von selbst nach ihrem Zeitplan. Lass es aus, um die Routinen zuerst zu pr\xFCfen.",
    "role.research": "Recherche",
    "role.coder": "Code",
    "role.reviewer": "Pr\xFCfung",
    "role.merger": "Merge",
    "role.librarian": "Dokumentation",
    "role.ops": "Betrieb",
    "element.soul": "Identit\xE4t (SOUL)",
    "element.memory": "Ged\xE4chtnis",
    "element.skills": "Skills",
    "element.mcp": "MCP-Server",
    "element.routines": "Routinen",
    "element.team": "Team",
    elementCount: "{label} \xB7 {count}",
    "confirm.title": "{count} Agent(en) importieren?",
    "confirm.body": "Die Agenten werden in Timon mit deiner Auswahl erstellt.",
    "confirm.bodyUpdate": "{updated} davon ersetzen einen fr\xFCheren Import desselben Agenten.",
    "confirm.yes": "Importieren",
    "result.title": "Import abgeschlossen",
    "result.created": "Erstellt",
    "result.updated": "Aktualisiert",
    "result.skipped": "\xDCbersprungen",
    "result.failed": "Fehlgeschlagen, nichts behalten",
    "result.summary": "{ok} importiert, {failed} fehlgeschlagen.",
    "result.again": "Weitere Agenten importieren",
    "result.done": "Fertig",
    "errors.unauthorized": "Melde dich an, um Agenten zu importieren.",
    "errors.forbidden": "Dein Konto darf keine Agenten erstellen.",
    "errors.invalid": "Die Anfrage wurde als fehlerhaft abgelehnt.",
    "errors.unsupported_media_type": "Es kann nur ein .zip-Archiv gesendet werden.",
    "errors.not_a_zip": "Diese Datei ist kein Zip-Archiv.",
    "errors.empty": "Diese Datei ist leer.",
    "errors.too_large": "Das Archiv ist gr\xF6\xDFer als {size} MiB.",
    "errors.too_many": "Zu viele Importe warten: Schlie\xDFe einen ab oder beende ihn und versuche es erneut.",
    "errors.not_found": "Dieses Archiv ist abgelaufen oder wurde bereits verwendet: Sende es erneut.",
    "errors.archive_changed": "Das Archiv hat sich seit dem Senden ge\xE4ndert: Sende es erneut.",
    "errors.not_implemented": "Die Import-Engine ist noch nicht installiert: Es wurde nichts importiert.",
    "errors.internal": "Der Import ist auf der Seite des Daemons fehlgeschlagen.",
    "errors.network": "Der Daemon hat nicht geantwortet. Versuche es erneut.",
    "errors.uploadUnavailable": "Das Senden eines Archivs aus dem Browser ist in dieser Version von Timon noch nicht verf\xFCgbar.",
    "errors.invalid_manifest": "Dieses Archiv enth\xE4lt keinen Agenten, den Timon lesen kann: Pr\xFCfe, ob es ein Agentenexport ist.",
    "otherAgentSource.label": "Grok Bot, Hermes oder ein anderer Agent",
    "otherAgentSource.description": "Kopiere den Export-Skill von Timon, f\xFCge ihn beim anderen Agenten (Hermes, Grok Bot\u2026) ein und bitte ihn, ihn als Skill namens timon-export zu speichern. Bitte ihn dann: Exportiere meine Agenten f\xFCr Timon, und w\xE4hle das .zip, das er erstellt.",
    "otherAgentSource.copySkill": "Export-Skill kopieren",
    "otherAgentSource.skillCopied": "Kopiert",
    "otherAgentSource.copyFailed": "Der Export-Skill konnte nicht kopiert werden: Pr\xFCfe, ob du angemeldet bist, und versuche es erneut.",
    "export.open": "Exportieren",
    "export.title": "Agenten exportieren",
    "export.description": "W\xE4hle die Agenten, die du in ein anderes Timon mitnehmen willst. Du erh\xE4ltst ein .zip, das du dort importierst.",
    "export.loading": "Agenten werden geladen\u2026",
    "export.empty": "Es gibt keinen Agenten zum Exportieren.",
    "export.all": "Alle Agenten ({count})",
    "export.secrets": "Geheimnisse, Unterhaltungen und Logs sind nicht im Archiv: nur die Namen der Geheimnisse, die auf der anderen Seite neu einzugeben sind.",
    "export.tooMany": "Ein Archiv enth\xE4lt h\xF6chstens {max} Agenten: Exportiere sie in mehreren Teilen.",
    "export.run": "{count} Agent(en) exportieren",
    "export.running": "Wird exportiert\u2026",
    "export.done": "{count} Agent(en) exportiert: Das Archiv liegt in deinen Downloads.",
    "export.errors.unauthorized": "Melde dich an, um Agenten zu exportieren.",
    "export.errors.forbidden": "Dein Konto darf keine Agenten lesen.",
    "export.errors.invalid": "Die Anfrage wurde als fehlerhaft abgelehnt.",
    "export.errors.not_found": "Ein Agent der Auswahl existiert nicht mehr: \xD6ffne die Liste erneut.",
    "export.errors.too_many": "Ein Archiv enth\xE4lt h\xF6chstens 100 Agenten: Exportiere sie in mehreren Teilen.",
    "export.errors.too_large": "Diese Agenten passen nicht in ein Archiv: Exportiere sie in mehreren Teilen.",
    "export.errors.unavailable": "Der Export ist in diesem Timon nicht verf\xFCgbar.",
    "export.errors.network": "Der Daemon hat nicht geantwortet. Versuche es erneut.",
    "export.one": "Exportieren",
    "export.failed": "{name} konnte nicht exportiert werden",
    "export.ok": "OK",
    openIcon: "Agenten importieren",
    "errors.already_installed": "Dieses Team ist bereits installiert.",
    "addTeam.open": "Team hinzuf\xFCgen",
    "addTeam.fromFile": "Team-Paket installieren (.zip)\u2026",
    "addTeam.fromFileHint": "\xD6ffnet Plugins, wo \u201EInstallieren\u201C die Datei entgegennimmt",
    "addTeam.installed": "Bereits installierte Teams",
    "addTeam.installedHint": "W\xE4hle ein aktiviertes Team-Paket und installiere es",
    "team.title": "{name} hinzuf\xFCgen",
    "team.description": "W\xE4hle, wohin das Team kommt, pr\xFCfe jeden Agenten und installiere dann. Es wird nichts geschrieben, bevor du auf \u201EInstallieren\u201C klickst.",
    "team.loading": "Team wird gelesen\u2026",
    "team.steps": "Schritte",
    "team.step.where": "Ort",
    "team.step.agents": "Agenten",
    "team.step.done": "Fertig",
    "team.where.project": "Ein bestehendes Projekt",
    "team.where.projectHint": "Die Agenten arbeiten im Ordner des Projekts und erscheinen in seinem Team.",
    "team.where.projectNone": "F\xFCr dein Konto ist kein Projekt sichtbar: W\xE4hle einen anderen Ort.",
    "team.where.newProject": "Ein neues Projekt",
    "team.where.newProjectHint": "Gib ihm einen Namen und w\xE4hle einen Ordner, der auf diesem Rechner bereits existiert.",
    "team.where.name": "Projektname",
    "team.where.cwd": "Ordner (optional)",
    "team.where.cwdPlaceholder": "Ein Ordner, der auf diesem Rechner bereits existiert",
    "team.where.workspace": "Der Arbeitsbereich",
    "team.where.workspaceHint": "Ein eigenes Projekt ohne Ordner, in dem Arbeitsbereich, den du angibst.",
    "team.where.workspaceName": "Arbeitsbereich",
    "team.where.prefix": "Die Namen erhalten das Pr\xE4fix {prefix}, damit dieses Team nie mit einer anderen Installation desselben Pakets kollidiert.",
    "team.cancel": "Abbrechen",
    "team.next": "Weiter",
    "team.back": "Zur\xFCck",
    "team.memories": "Erinnerungen der Agenten \xFCbernehmen ({count} Eintr\xE4ge)",
    "team.memoriesHint": "Was die Agenten des Autors gelernt haben. Standardm\xE4\xDFig an: Einstellungen \u203A Agentenimport \u203A Erinnerungen standardm\xE4\xDFig importieren.",
    "team.count": "{count} Agent(en) im Paket.",
    "team.createdOff": "Seine MCP-Server und Routinen werden ausgeschaltet erstellt: Schalte sie im Agenten ein, sobald du sie gelesen hast.",
    "team.refresh": "Vorschau aktualisieren",
    "team.install": "{count} Agent(en) installieren",
    "team.installed": "{name} installiert: {count} Agent(en)",
    "team.installedIn": "In {project}",
    "team.leftOut": "{count} ausgelassen",
    "team.leftToDo": "Noch zu tun",
    "team.todo.secret": "{secret} angeben: {agent} ben\xF6tigt es.",
    "team.todo.mcp": "Schalte die MCP-Server von {agent} ein ({count}), sobald du sie gelesen hast.",
    "team.todo.routine": "Schalte die Routinen von {agent} ein ({count}), wenn du sie willst.",
    "team.todo.vault": "Zum Tresor hinzuf\xFCgen",
    "team.todo.open": "{agent} \xF6ffnen",
    "team.nothingLeft": "Nichts mehr zu tun: Das Team ist bereit.",
    "team.done": "Fertig",
    "team.show": "Team anzeigen",
    "team.already": "{name} ist bereits installiert: Erneutes Aktivieren installiert nichts.",
    "team.another": "In einem anderen Projekt installieren",
    "team.retry": "Erneut versuchen",
    "team.errors.unavailable": "Das Team-Paket kann gerade nicht gelesen werden. Pr\xFCfe, ob es noch aktiviert ist, und versuche es erneut.",
    "export.kind": "Was exportiert wird",
    "export.kind.archive": "Agentenarchiv",
    "export.kind.pack": "Team-Paket",
    "export.packDescription": "W\xE4hle die Agenten f\xFCr ein Team-Paket. Du erh\xE4ltst ein .zip, das sich wie ein Plugin installieren l\xE4sst.",
    "export.pack.name": "Paketname",
    "export.pack.version": "Version",
    "export.pack.invalid": "Gib dem Paket einen Namen mit mindestens 3 Buchstaben oder Ziffern und eine Version wie 1.0.0.",
    "export.leaves.title": "Was diesen Rechner verl\xE4sst",
    "export.leaves.included": "Enthalten",
    "export.leaves.never": "Niemals",
    "export.leaves.base": "Identit\xE4t (SOUL.md), Anweisungen, Skills als Text, Rollen",
    "export.leaves.paths": "Arbeitsordner und absolute Pfade",
    "export.leaves.history": "Gespr\xE4chsverlauf",
    "export.leaves.memories": "Erinnerungen",
    "export.leaves.memoriesHint": "Standard aus den Einstellungen",
    "export.leaves.docs": "USER.md und andere Identit\xE4tsdokumente als SOUL.md",
    "export.leaves.secretNames": "Namen der Geheimnisse, die die Agenten verwenden",
    "export.leaves.footer": "Die Werte der Geheimnisse verlassen den Rechner nie. Das Paket ist nicht signiert: Signiere es mit dem Befehl timon plugin sign, bevor du es weit verbreitest.",
    "export.leaves.scrubbed": "In den Texten ersetzt: {paths} Pfad(e), {emails} E-Mail-Adresse(n), {tokens} Token.",
    "export.leaves.loading": "Inhalt des Pakets wird gepr\xFCft\u2026",
    "export.pack.run": "{count} Agent(en) als Paket exportieren",
    "export.pack.done": "Team-Paket exportiert: {file} liegt in deinen Downloads.",
    "team.role.code": "Programmierer",
    "team.role.review": "Pr\xFCfer",
    "team.role.merge": "Merge-Verantwortlicher",
    "team.role.research": "Rechercheur",
    "team.role.doc": "Dokumentationsautor",
    "team.role.chore": "Kleine Aufgaben",
    "team.roles.held": "{role}: {agent}",
    "team.roles.set": "Rollen des Projekts aus dem Paket festlegen",
    "team.roles.notHere": "Dieses Paket nennt Projektrollen ({roles}). Sie werden nur in einem Projekt festgelegt, das das Team erstellt: Lege sie hier bei Bedarf in den Projekteinstellungen fest.",
    "team.variables.title": "Einige Texte behalten einen Platzhalter",
    "team.variables.body": "Das Paket schreibt {names}. Timon erg\xE4nzt nur Name und K\xFCrzel des Projekts, den Teamnamen und den Agentennamen: Diese bleiben genau so stehen.",
    "team.rolesSet": "Projektrollen festgelegt: {roles}.",
    "team.pipelines.title": "Pipelines",
    "team.pipelines.off": "aus",
    "team.pipelines.open": "\xD6ffnen",
    "team.pipelines.hint": "Ohne Zeitplan erstellt: Es l\xE4uft nichts, bis du sie startest.",
    "export.leaves.roles": "Projektrollen der Agenten",
    "export.leaves.pipelines": "Von Team-Paketen erstellte Pipelines",
    "export.leaves.none": "hier keine"
  },
  es: {
    title: "Importaci\xF3n de agentes",
    intro: "Trae a este Timon los agentes que ya tienes en Hermes, Grok Bot, otra herramienta de agentes u otro Timon. Ver\xE1s lo que se va a crear antes de que se escriba nada.",
    open: "Importar agentes",
    openOnboarding: "Ya tengo agentes en otro sitio: importarlos",
    dialogDescription: "Elige de d\xF3nde vienen tus agentes, revisa la vista previa y luego importa.",
    "closeConfirm.title": "\xBFCerrar la importaci\xF3n?",
    "closeConfirm.body": "El archivo que enviaste se descarta y no se importa nada.",
    "closeConfirm.yes": "Cerrar",
    sources: "\xBFD\xF3nde est\xE1n tus agentes?",
    noSource: "A\xFAn no hay ninguna fuente disponible.",
    "timonSource.label": "Archivo de agentes de Timon (.zip)",
    "timonSource.description": "Agentes exportados desde otro Timon: Exportar en su p\xE1gina Agentes, o timon agent export.",
    "markdownSource.label": "Archivos de agentes (Markdown)",
    "markdownSource.description": "Un archivo .md por agente: un encabezado con su nombre y su descripci\xF3n, y luego sus instrucciones. Elige la carpeta que los contiene, o un .zip de ella.",
    "yamlSource.label": "Definiciones de agentes (YAML)",
    "yamlSource.description": "Un archivo agents.yaml con una entrada por agente (role, goal, backstory), y tasks.yaml si existe. Elige la carpeta que los contiene, o un .zip de ella.",
    pickZip: "Elegir un archivo .zip",
    folderHint: "Los archivos de agentes suelen estar en una carpeta oculta llamada agents, dentro de tu proyecto o de tu carpeta personal: elige el proyecto, o esa carpeta (activa Carpetas ocultas en el explorador para verla). Solo un administrador de este Timon puede leer una carpeta de su ordenador; cualquiera puede enviar un .zip de ella.",
    pickFolder: "Elegir una carpeta",
    readingFolder: "Leyendo la carpeta\u2026",
    "folder.path": "Carpeta: {path}",
    "folder.recognised": "Reconocidos ({count})",
    "folder.passedOver": "Omitidos ({count})",
    "folder.passedOverItem": "{path}: {reason}",
    "folder.empty": "Esta carpeta no contiene ninguno de los archivos que lee esta fuente.",
    "folder.more": "{count} archivos m\xE1s no aparecen en la lista.",
    "folder.nothing.markdown-agents": "No se encontr\xF3 ning\xFAn archivo de agente en esta carpeta. Se buscaron archivos Markdown (.md) que empiecen con un encabezado que d\xE9 al agente un nombre y una descripci\xF3n. Elige otra carpeta, o el proyecto que los contiene.",
    "folder.nothing.yaml-agents": "No se encontr\xF3 ninguna definici\xF3n de agente en esta carpeta. Se busc\xF3 un archivo llamado agents.yaml (o agents.yml), con una entrada por agente. Elige otra carpeta, o el proyecto que lo contiene.",
    "folder.pickerUnavailable": "Esta versi\xF3n de la app no puede abrir el explorador de carpetas: elige en su lugar un .zip de la carpeta.",
    "folder.reason.not-agent-file": "sin encabezado de agente",
    "folder.reason.skill-file": "una skill, no un agente",
    "folder.reason.no-agents-file": "sin agents.yaml al lado",
    "folder.reason.blocked": "carpetas de secretos o de herramientas, nunca se leen",
    "folder.reason.link": "un enlace, nunca se sigue",
    "folder.reason.hard-link": "un archivo con varios nombres, no se lee",
    "folder.reason.special": "no es un archivo normal",
    "folder.reason.nested-archive": "un archivo comprimido, nunca se abre",
    "folder.reason.unportable-name": "un nombre que un disco de Windows no admite",
    "folder.reason.too-large": "demasiado grande para leerlo",
    "folder.reason.skill-too-large": "una skill demasiado grande para leerla",
    "folder.reason.case-collision": "nombres que solo se distinguen por las may\xFAsculas",
    "errors.folder.not_found": "Esta carpeta ya no existe en la m\xE1quina que ejecuta Timon, o no es una carpeta.",
    "errors.folder.forbidden": "Solo un administrador de este Timon puede leer una carpeta de su ordenador: env\xEDa en su lugar un .zip de la carpeta.",
    "errors.folder.too_large": "Esta carpeta contiene demasiados archivos para leerla: elige la carpeta que contiene los agentes, no un disco entero.",
    "errors.folder.archive_changed": "Algunos archivos de esta carpeta cambiaron mientras se le\xEDan: int\xE9ntalo de nuevo.",
    staging: "Enviando el archivo\u2026",
    previewing: "Leyendo el archivo\u2026",
    applying: "Importando\u2026",
    "hermesSource.label": "Hermes en la m\xE1quina que ejecuta Timon",
    "hermesSource.description": "Encontrado en {label}. Elige los perfiles que quieres traer: no hay que exportar nada antes.",
    "hermesSource.profiles": "Perfiles de Hermes",
    "hermesSource.import": "Importar desde Hermes",
    "errors.hermes.not_found": "Hermes, o uno de estos perfiles, ya no est\xE1 en la m\xE1quina que ejecuta Timon.",
    "errors.hermes.too_large": "Este perfil de Hermes es demasiado grande para importarlo.",
    "errors.hermes.archive_changed": "Hermes cambi\xF3 sus archivos mientras se le\xEDan: int\xE9ntalo de nuevo.",
    "preview.title": "Vista previa",
    "preview.archive": "Archivo de {size}, conservado hasta {time}.",
    "preview.notReady": "El motor de importaci\xF3n a\xFAn no est\xE1 instalado: el archivo se recibi\xF3, pero por ahora no se puede leer ni importar nada de \xE9l.",
    "preview.empty": "Este archivo no contiene ning\xFAn agente que importar.",
    "preview.count": "{count} agente(s) encontrado(s).",
    "preview.refresh": "Actualizar la vista previa",
    "preview.back": "Empezar de nuevo",
    "preview.apply": "Importar {count} agente(s)",
    "preview.warnings": "Qu\xE9 saber antes de importar",
    "action.create": "Nuevo",
    "action.update": "Sustituye una importaci\xF3n anterior",
    "action.skip": "Omitido",
    "agent.include": "Importar este agente",
    "agent.from": "De: {name}",
    "agent.name": "Nombre en Timon",
    "agent.role": "Rol",
    "agent.project": "Proyecto",
    "agent.projectNone": "Sin proyecto (bot)",
    "agent.projectUnknown": "{slug} (no est\xE1 en este Timon)",
    "agent.cwd": "Carpeta de trabajo",
    "agent.cwdNone": "Ninguna",
    "agent.cwdMissing": "Esta carpeta no existe en esta m\xE1quina: elige otra, o d\xE9jala vac\xEDa.",
    "agent.cwdSuggested": "La carpeta de la fuente no existe aqu\xED. Esta se le parece: {path}",
    "agent.cwdUse": "Usarla",
    "agent.elements": "Qu\xE9 traer",
    "agent.routinesActive": "Mantener activas las {count} rutina(s) que se ejecutan en la fuente",
    "agent.routinesActiveHint": "Desactivado por defecto: una rutina activa inicia tareas por s\xED sola, seg\xFAn su horario. D\xE9jalo desactivado para revisar antes las rutinas.",
    "role.research": "Investigaci\xF3n",
    "role.coder": "C\xF3digo",
    "role.reviewer": "Revisi\xF3n",
    "role.merger": "Fusi\xF3n",
    "role.librarian": "Documentaci\xF3n",
    "role.ops": "Operaciones",
    "element.soul": "Identidad (SOUL)",
    "element.memory": "Memoria",
    "element.skills": "Skills",
    "element.mcp": "Servidores MCP",
    "element.routines": "Rutinas",
    "element.team": "Equipo",
    elementCount: "{label} \xB7 {count}",
    "confirm.title": "\xBFImportar {count} agente(s)?",
    "confirm.body": "Los agentes se crean en Timon con lo que has seleccionado.",
    "confirm.bodyUpdate": "{updated} de ellos sustituyen una importaci\xF3n anterior del mismo agente.",
    "confirm.yes": "Importar",
    "result.title": "Importaci\xF3n terminada",
    "result.created": "Creados",
    "result.updated": "Actualizados",
    "result.skipped": "Omitidos",
    "result.failed": "Con error, no se conserv\xF3 nada",
    "result.summary": "{ok} importados, {failed} con error.",
    "result.again": "Importar m\xE1s agentes",
    "result.done": "Listo",
    "errors.unauthorized": "Inicia sesi\xF3n para importar agentes.",
    "errors.forbidden": "Tu cuenta no tiene permiso para crear agentes.",
    "errors.invalid": "La solicitud se rechaz\xF3 por estar mal formada.",
    "errors.unsupported_media_type": "Solo se puede enviar un archivo .zip.",
    "errors.not_a_zip": "Este archivo no es un archivo zip.",
    "errors.empty": "Este archivo est\xE1 vac\xEDo.",
    "errors.too_large": "El archivo supera los {size} MiB.",
    "errors.too_many": "Hay demasiadas importaciones en espera: termina o cierra una e int\xE9ntalo de nuevo.",
    "errors.not_found": "Este archivo caduc\xF3 o ya se us\xF3: env\xEDalo de nuevo.",
    "errors.archive_changed": "El archivo cambi\xF3 desde que se envi\xF3: env\xEDalo de nuevo.",
    "errors.not_implemented": "El motor de importaci\xF3n a\xFAn no est\xE1 instalado: no se import\xF3 nada.",
    "errors.internal": "La importaci\xF3n fall\xF3 en el lado del daemon.",
    "errors.network": "El daemon no respondi\xF3. Int\xE9ntalo de nuevo.",
    "errors.uploadUnavailable": "Enviar un archivo desde el navegador a\xFAn no est\xE1 disponible en esta versi\xF3n de Timon.",
    "errors.invalid_manifest": "Este archivo no contiene ning\xFAn agente que Timon pueda leer: comprueba que sea una exportaci\xF3n de agentes.",
    "otherAgentSource.label": "Grok Bot, Hermes u otro agente",
    "otherAgentSource.description": "Copia la skill de exportaci\xF3n de Timon, p\xE9gasela al otro agente (Hermes, Grok Bot\u2026) y p\xEDdele que la guarde como una skill llamada timon-export. Luego p\xEDdele: Exporta mis agentes para Timon, y elige el .zip que cree.",
    "otherAgentSource.copySkill": "Copiar la skill de exportaci\xF3n",
    "otherAgentSource.skillCopied": "Copiado",
    "otherAgentSource.copyFailed": "No se pudo copiar la skill de exportaci\xF3n: comprueba que has iniciado sesi\xF3n e int\xE9ntalo de nuevo.",
    "export.open": "Exportar",
    "export.title": "Exportar agentes",
    "export.description": "Elige los agentes que quieres llevar a otro Timon. Obtienes un .zip para importarlo all\xED.",
    "export.loading": "Cargando los agentes\u2026",
    "export.empty": "No hay ning\xFAn agente que exportar.",
    "export.all": "Todos los agentes ({count})",
    "export.secrets": "Los secretos, las conversaciones y los registros no est\xE1n en el archivo: solo los nombres de los secretos, para volver a introducirlos en el otro lado.",
    "export.tooMany": "Un archivo contiene como m\xE1ximo {max} agentes: exp\xF3rtalos en varias partes.",
    "export.run": "Exportar {count} agente(s)",
    "export.running": "Exportando\u2026",
    "export.done": "{count} agente(s) exportado(s): el archivo est\xE1 en tus descargas.",
    "export.errors.unauthorized": "Inicia sesi\xF3n para exportar agentes.",
    "export.errors.forbidden": "Tu cuenta no tiene permiso para leer agentes.",
    "export.errors.invalid": "La solicitud se rechaz\xF3 por estar mal formada.",
    "export.errors.not_found": "Un agente de la selecci\xF3n ya no existe: vuelve a abrir la lista.",
    "export.errors.too_many": "Un archivo contiene como m\xE1ximo 100 agentes: exp\xF3rtalos en varias partes.",
    "export.errors.too_large": "Estos agentes no caben en un solo archivo: exp\xF3rtalos en varias partes.",
    "export.errors.unavailable": "La exportaci\xF3n no est\xE1 disponible en este Timon.",
    "export.errors.network": "El daemon no respondi\xF3. Int\xE9ntalo de nuevo.",
    "export.one": "Exportar",
    "export.failed": "No se pudo exportar {name}",
    "export.ok": "OK",
    openIcon: "Importar agentes",
    "errors.already_installed": "Este equipo ya est\xE1 instalado.",
    "addTeam.open": "A\xF1adir un equipo",
    "addTeam.fromFile": "Instalar un paquete de equipo (.zip)\u2026",
    "addTeam.fromFileHint": "Abre Complementos, donde Instalar recibe el archivo",
    "addTeam.installed": "Equipos ya instalados",
    "addTeam.installedHint": "Elige un paquete de equipo activado e inst\xE1lalo",
    "team.title": "A\xF1adir {name}",
    "team.description": "Elige d\xF3nde va el equipo, revisa cada agente y luego instala. No se escribe nada antes de que pulses Instalar.",
    "team.loading": "Leyendo el equipo\u2026",
    "team.steps": "Pasos",
    "team.step.where": "D\xF3nde",
    "team.step.agents": "Agentes",
    "team.step.done": "Listo",
    "team.where.project": "Un proyecto existente",
    "team.where.projectHint": "Los agentes trabajan en la carpeta del proyecto y aparecen en su equipo.",
    "team.where.projectNone": "Tu cuenta no ve ning\xFAn proyecto: elige otro sitio.",
    "team.where.newProject": "Un proyecto nuevo",
    "team.where.newProjectHint": "Ponle un nombre y elige una carpeta que ya exista en esta m\xE1quina.",
    "team.where.name": "Nombre del proyecto",
    "team.where.cwd": "Carpeta (opcional)",
    "team.where.cwdPlaceholder": "Una carpeta que ya existe en esta m\xE1quina",
    "team.where.workspace": "El espacio de trabajo",
    "team.where.workspaceHint": "Un proyecto propio, sin carpeta, en el espacio de trabajo que indiques.",
    "team.where.workspaceName": "Espacio de trabajo",
    "team.where.prefix": "Los nombres llevan el prefijo {prefix}, para que este equipo nunca choque con otra instalaci\xF3n del mismo paquete.",
    "team.cancel": "Cancelar",
    "team.next": "Siguiente",
    "team.back": "Atr\xE1s",
    "team.memories": "Traer las memorias de los agentes ({count} entradas)",
    "team.memoriesHint": "Lo que aprendieron los agentes del autor. Activado por defecto: Ajustes \u203A Importaci\xF3n de agentes \u203A Importar las memorias por defecto.",
    "team.count": "{count} agente(s) en el paquete.",
    "team.createdOff": "Sus servidores MCP y sus rutinas se crean desactivados: act\xEDvalos en el agente cuando los hayas le\xEDdo.",
    "team.refresh": "Actualizar la vista previa",
    "team.install": "Instalar {count} agente(s)",
    "team.installed": "{name} instalado: {count} agente(s)",
    "team.installedIn": "En {project}",
    "team.leftOut": "{count} descartados",
    "team.leftToDo": "Queda por hacer",
    "team.todo.secret": "Proporciona {secret}: {agent} lo necesita.",
    "team.todo.mcp": "Activa los servidores MCP de {agent} ({count}) cuando los hayas le\xEDdo.",
    "team.todo.routine": "Activa las rutinas de {agent} ({count}) si las quieres.",
    "team.todo.vault": "A\xF1adir a la b\xF3veda",
    "team.todo.open": "Abrir {agent}",
    "team.nothingLeft": "No queda nada por hacer: el equipo est\xE1 listo.",
    "team.done": "Listo",
    "team.show": "Mostrar el equipo",
    "team.already": "{name} ya est\xE1 instalado: volver a activarlo no instala nada.",
    "team.another": "Instalar en otro proyecto",
    "team.retry": "Reintentar",
    "team.errors.unavailable": "Ahora mismo no se puede leer el paquete de equipo. Comprueba que sigue activado e int\xE9ntalo de nuevo.",
    "export.kind": "Qu\xE9 exportar",
    "export.kind.archive": "Archivo de agentes",
    "export.kind.pack": "Paquete de equipo",
    "export.packDescription": "Elige los agentes que van en un paquete de equipo. Obtienes un .zip que se instala como un complemento.",
    "export.pack.name": "Nombre del paquete",
    "export.pack.version": "Versi\xF3n",
    "export.pack.invalid": "Dale al paquete un nombre de al menos 3 letras o cifras, y una versi\xF3n como 1.0.0.",
    "export.leaves.title": "Lo que sale de esta m\xE1quina",
    "export.leaves.included": "Incluido",
    "export.leaves.never": "Nunca",
    "export.leaves.base": "Identidad (SOUL.md), instrucciones, skills como texto, roles",
    "export.leaves.paths": "Carpetas de trabajo y rutas absolutas",
    "export.leaves.history": "Historial de conversaciones",
    "export.leaves.memories": "Memorias",
    "export.leaves.memoriesHint": "valor predeterminado de los Ajustes",
    "export.leaves.docs": "USER.md y los documentos de identidad distintos de SOUL.md",
    "export.leaves.secretNames": "Nombres de los secretos que usan los agentes",
    "export.leaves.footer": "Los valores de los secretos nunca salen. El paquete no est\xE1 firmado: f\xEDrmalo con el comando timon plugin sign antes de compartirlo ampliamente.",
    "export.leaves.scrubbed": "Sustituido en los textos: {paths} ruta(s), {emails} direcci\xF3n(es) de correo, {tokens} token(s).",
    "export.leaves.loading": "Comprobando lo que contiene el paquete\u2026",
    "export.pack.run": "Exportar {count} agente(s) como paquete",
    "export.pack.done": "Paquete de equipo exportado: {file} est\xE1 en tus descargas.",
    "team.role.code": "Programador",
    "team.role.review": "Revisor",
    "team.role.merge": "Encargado de fusiones",
    "team.role.research": "Investigador",
    "team.role.doc": "Redactor de documentaci\xF3n",
    "team.role.chore": "Tareas menores",
    "team.roles.held": "{role}: {agent}",
    "team.roles.set": "Definir los roles del proyecto a partir del paquete",
    "team.roles.notHere": "Este paquete nombra roles de proyecto ({roles}). Solo se definen en un proyecto creado por el equipo: aqu\xED, def\xEDnelos en los ajustes del proyecto si los quieres.",
    "team.variables.title": "Algunos textos conservan un marcador",
    "team.variables.body": "El paquete escribe {names}. Timon solo rellena el nombre y el identificador del proyecto, el nombre del equipo y el del agente: estos quedan tal cual.",
    "team.rolesSet": "Roles del proyecto definidos: {roles}.",
    "team.pipelines.title": "Pipelines",
    "team.pipelines.off": "desactivado",
    "team.pipelines.open": "Abrir",
    "team.pipelines.hint": "Creados sin horario: no se ejecuta nada hasta que los lances.",
    "export.leaves.roles": "Roles de proyecto que tienen los agentes",
    "export.leaves.pipelines": "Pipelines creados por paquetes de equipo",
    "export.leaves.none": "ninguno aqu\xED"
  },
  it: {
    title: "Importazione di agenti",
    intro: "Porta in questo Timon gli agenti che hai gi\xE0 in Hermes, Grok Bot, un altro strumento per agenti o un altro Timon. Vedrai che cosa verr\xE0 creato prima che venga scritto qualcosa.",
    open: "Importa agenti",
    openOnboarding: "Ho gi\xE0 degli agenti altrove: importali",
    dialogDescription: "Scegli da dove arrivano i tuoi agenti, controlla l\u2019anteprima, poi importa.",
    "closeConfirm.title": "Chiudere l\u2019importazione?",
    "closeConfirm.body": "L\u2019archivio inviato viene scartato e non viene importato nulla.",
    "closeConfirm.yes": "Chiudi",
    sources: "Dove sono i tuoi agenti?",
    noSource: "Nessuna fonte ancora disponibile.",
    "timonSource.label": "Archivio di agenti Timon (.zip)",
    "timonSource.description": "Agenti esportati da un altro Timon: Esporta nella sua pagina Agenti, oppure timon agent export.",
    "markdownSource.label": "File di agenti (Markdown)",
    "markdownSource.description": "Un file .md per agente: un\u2019intestazione con nome e descrizione, poi le sue istruzioni. Scegli la cartella che li contiene, o un suo .zip.",
    "yamlSource.label": "Definizioni di agenti (YAML)",
    "yamlSource.description": "Un file agents.yaml con una voce per agente (role, goal, backstory), e tasks.yaml se presente. Scegli la cartella che li contiene, o un suo .zip.",
    pickZip: "Scegli un file .zip",
    folderHint: "I file degli agenti si trovano spesso in una cartella nascosta chiamata agents, nel tuo progetto o nella tua cartella personale: scegli il progetto, oppure quella cartella (attiva Cartelle nascoste nel browser per vederla). Solo un amministratore di questo Timon pu\xF2 leggere una cartella del suo computer; chiunque pu\xF2 inviarne un .zip.",
    pickFolder: "Scegli una cartella",
    readingFolder: "Lettura della cartella\u2026",
    "folder.path": "Cartella: {path}",
    "folder.recognised": "Riconosciuti ({count})",
    "folder.passedOver": "Ignorati ({count})",
    "folder.passedOverItem": "{path}: {reason}",
    "folder.empty": "Questa cartella non contiene nessuno dei file letti da questa fonte.",
    "folder.more": "Altri {count} file non sono elencati.",
    "folder.nothing.markdown-agents": "In questa cartella non \xE8 stato trovato alcun file di agente. Sono stati cercati file Markdown (.md) che iniziano con un\u2019intestazione che d\xE0 all\u2019agente un nome e una descrizione. Scegli un\u2019altra cartella, o il progetto che li contiene.",
    "folder.nothing.yaml-agents": "In questa cartella non \xE8 stata trovata alcuna definizione di agente. \xC8 stato cercato un file chiamato agents.yaml (o agents.yml), con una voce per agente. Scegli un\u2019altra cartella, o il progetto che lo contiene.",
    "folder.pickerUnavailable": "Questa versione dell\u2019app non pu\xF2 aprire il browser delle cartelle: scegli invece un .zip della cartella.",
    "folder.reason.not-agent-file": "nessuna intestazione di agente",
    "folder.reason.skill-file": "una skill, non un agente",
    "folder.reason.no-agents-file": "nessun agents.yaml accanto",
    "folder.reason.blocked": "cartelle di segreti o di strumenti, mai lette",
    "folder.reason.link": "un collegamento, mai seguito",
    "folder.reason.hard-link": "un file con pi\xF9 nomi, non letto",
    "folder.reason.special": "non \xE8 un file normale",
    "folder.reason.nested-archive": "un archivio, mai aperto",
    "folder.reason.unportable-name": "un nome che un disco Windows non pu\xF2 contenere",
    "folder.reason.too-large": "troppo grande per essere letto",
    "folder.reason.skill-too-large": "una skill troppo grande per essere letta",
    "folder.reason.case-collision": "nomi che differiscono solo per maiuscole e minuscole",
    "errors.folder.not_found": "Questa cartella non esiste pi\xF9 sulla macchina che esegue Timon, o non \xE8 una cartella.",
    "errors.folder.forbidden": "Solo un amministratore di questo Timon pu\xF2 leggere una cartella del suo computer: invia invece un .zip della cartella.",
    "errors.folder.too_large": "Questa cartella contiene troppi file per essere letta: scegli la cartella che contiene gli agenti, non un intero disco.",
    "errors.folder.archive_changed": "Alcuni file di questa cartella sono cambiati durante la lettura: riprova.",
    staging: "Invio dell\u2019archivio\u2026",
    previewing: "Lettura dell\u2019archivio\u2026",
    applying: "Importazione\u2026",
    "hermesSource.label": "Hermes sulla macchina che esegue Timon",
    "hermesSource.description": "Trovato in {label}. Scegli i profili da portare qui: non c\u2019\xE8 nulla da esportare prima.",
    "hermesSource.profiles": "Profili Hermes",
    "hermesSource.import": "Importa da Hermes",
    "errors.hermes.not_found": "Hermes, o uno di questi profili, non \xE8 pi\xF9 sulla macchina che esegue Timon.",
    "errors.hermes.too_large": "Questo profilo Hermes \xE8 troppo grande per essere importato.",
    "errors.hermes.archive_changed": "Hermes ha modificato i suoi file durante la lettura: riprova.",
    "preview.title": "Anteprima",
    "preview.archive": "Archivio di {size}, conservato fino a {time}.",
    "preview.notReady": "Il motore di importazione non \xE8 ancora installato: l\u2019archivio \xE8 stato ricevuto, ma per ora non se ne pu\xF2 leggere n\xE9 importare nulla.",
    "preview.empty": "Questo archivio non contiene agenti da importare.",
    "preview.count": "{count} agente/i trovato/i.",
    "preview.refresh": "Aggiorna l\u2019anteprima",
    "preview.back": "Ricomincia",
    "preview.apply": "Importa {count} agente/i",
    "preview.warnings": "Da sapere prima di importare",
    "action.create": "Nuovo",
    "action.update": "Sostituisce un\u2019importazione precedente",
    "action.skip": "Saltato",
    "agent.include": "Importa questo agente",
    "agent.from": "Da: {name}",
    "agent.name": "Nome in Timon",
    "agent.role": "Ruolo",
    "agent.project": "Progetto",
    "agent.projectNone": "Nessun progetto (bot)",
    "agent.projectUnknown": "{slug} (non presente in questo Timon)",
    "agent.cwd": "Cartella di lavoro",
    "agent.cwdNone": "Nessuna",
    "agent.cwdMissing": "Questa cartella non esiste su questa macchina: scegline un\u2019altra, o lascia vuoto.",
    "agent.cwdSuggested": "La cartella della fonte non esiste qui. Questa le somiglia: {path}",
    "agent.cwdUse": "Usala",
    "agent.elements": "Che cosa portare",
    "agent.routinesActive": "Mantieni attive le {count} routine in esecuzione nella fonte",
    "agent.routinesActiveHint": "Disattivato per impostazione predefinita: una routine attiva avvia attivit\xE0 da sola, secondo la sua pianificazione. Lascialo disattivato per controllare prima le routine.",
    "role.research": "Ricerca",
    "role.coder": "Codice",
    "role.reviewer": "Revisione",
    "role.merger": "Merge",
    "role.librarian": "Documentazione",
    "role.ops": "Operazioni",
    "element.soul": "Identit\xE0 (SOUL)",
    "element.memory": "Memoria",
    "element.skills": "Skill",
    "element.mcp": "Server MCP",
    "element.routines": "Routine",
    "element.team": "Team",
    elementCount: "{label} \xB7 {count}",
    "confirm.title": "Importare {count} agente/i?",
    "confirm.body": "Gli agenti vengono creati in Timon con ci\xF2 che hai selezionato.",
    "confirm.bodyUpdate": "{updated} di essi sostituiscono un\u2019importazione precedente dello stesso agente.",
    "confirm.yes": "Importa",
    "result.title": "Importazione terminata",
    "result.created": "Creati",
    "result.updated": "Aggiornati",
    "result.skipped": "Saltati",
    "result.failed": "Non riusciti, nulla \xE8 stato conservato",
    "result.summary": "{ok} importati, {failed} non riusciti.",
    "result.again": "Importa altri agenti",
    "result.done": "Fatto",
    "errors.unauthorized": "Accedi per importare agenti.",
    "errors.forbidden": "Il tuo account non \xE8 autorizzato a creare agenti.",
    "errors.invalid": "La richiesta \xE8 stata rifiutata perch\xE9 non valida.",
    "errors.unsupported_media_type": "Si pu\xF2 inviare solo un archivio .zip.",
    "errors.not_a_zip": "Questo file non \xE8 un archivio zip.",
    "errors.empty": "Questo file \xE8 vuoto.",
    "errors.too_large": "L\u2019archivio supera {size} MiB.",
    "errors.too_many": "Troppe importazioni in attesa: completane o chiudine una, poi riprova.",
    "errors.not_found": "Questo archivio \xE8 scaduto o \xE8 gi\xE0 stato usato: invialo di nuovo.",
    "errors.archive_changed": "L\u2019archivio \xE8 cambiato dopo l\u2019invio: invialo di nuovo.",
    "errors.not_implemented": "Il motore di importazione non \xE8 ancora installato: non \xE8 stato importato nulla.",
    "errors.internal": "L\u2019importazione non \xE8 riuscita sul lato del daemon.",
    "errors.network": "Il daemon non ha risposto. Riprova.",
    "errors.uploadUnavailable": "L\u2019invio di un archivio dal browser non \xE8 ancora disponibile in questa versione di Timon.",
    "errors.invalid_manifest": "Questo archivio non contiene agenti che Timon possa leggere: controlla che sia un\u2019esportazione di agenti.",
    "otherAgentSource.label": "Grok Bot, Hermes o un altro agente",
    "otherAgentSource.description": "Copia la skill di esportazione di Timon, incollala all\u2019altro agente (Hermes, Grok Bot\u2026) e chiedigli di salvarla come skill chiamata timon-export. Poi chiedigli: Esporta i miei agenti per Timon, e scegli il .zip che crea.",
    "otherAgentSource.copySkill": "Copia la skill di esportazione",
    "otherAgentSource.skillCopied": "Copiato",
    "otherAgentSource.copyFailed": "Impossibile copiare la skill di esportazione: controlla di aver effettuato l\u2019accesso, poi riprova.",
    "export.open": "Esporta",
    "export.title": "Esporta agenti",
    "export.description": "Scegli gli agenti da portare in un altro Timon. Ottieni un .zip da importare l\xEC.",
    "export.loading": "Caricamento degli agenti\u2026",
    "export.empty": "Non ci sono agenti da esportare.",
    "export.all": "Tutti gli agenti ({count})",
    "export.secrets": "Segreti, conversazioni e log non sono nell\u2019archivio: solo i nomi dei segreti, da reinserire dall\u2019altra parte.",
    "export.tooMany": "Un archivio contiene al massimo {max} agenti: esportali in pi\xF9 parti.",
    "export.run": "Esporta {count} agente/i",
    "export.running": "Esportazione\u2026",
    "export.done": "{count} agente/i esportato/i: l\u2019archivio \xE8 nei tuoi download.",
    "export.errors.unauthorized": "Accedi per esportare agenti.",
    "export.errors.forbidden": "Il tuo account non \xE8 autorizzato a leggere gli agenti.",
    "export.errors.invalid": "La richiesta \xE8 stata rifiutata perch\xE9 non valida.",
    "export.errors.not_found": "Un agente della selezione non esiste pi\xF9: riapri l\u2019elenco.",
    "export.errors.too_many": "Un archivio contiene al massimo 100 agenti: esportali in pi\xF9 parti.",
    "export.errors.too_large": "Questi agenti non entrano in un solo archivio: esportali in pi\xF9 parti.",
    "export.errors.unavailable": "L\u2019esportazione non \xE8 disponibile in questo Timon.",
    "export.errors.network": "Il daemon non ha risposto. Riprova.",
    "export.one": "Esporta",
    "export.failed": "Impossibile esportare {name}",
    "export.ok": "OK",
    openIcon: "Importa agenti",
    "errors.already_installed": "Questo team \xE8 gi\xE0 installato.",
    "addTeam.open": "Aggiungi un team",
    "addTeam.fromFile": "Installa un pacchetto team (.zip)\u2026",
    "addTeam.fromFileHint": "Apre Plugin, dove Installa accetta il file",
    "addTeam.installed": "Team gi\xE0 installati",
    "addTeam.installedHint": "Scegli un pacchetto team attivo e installalo",
    "team.title": "Aggiungi {name}",
    "team.description": "Scegli dove va il team, controlla ogni agente, poi installa. Non viene scritto nulla prima che tu faccia clic su Installa.",
    "team.loading": "Lettura del team\u2026",
    "team.steps": "Passaggi",
    "team.step.where": "Dove",
    "team.step.agents": "Agenti",
    "team.step.done": "Fatto",
    "team.where.project": "Un progetto esistente",
    "team.where.projectHint": "Gli agenti lavorano nella cartella del progetto e appaiono nel suo team.",
    "team.where.projectNone": "Nessun progetto \xE8 visibile al tuo account: scegli un altro posto.",
    "team.where.newProject": "Un nuovo progetto",
    "team.where.newProjectHint": "Dagli un nome e scegli una cartella gi\xE0 esistente su questa macchina.",
    "team.where.name": "Nome del progetto",
    "team.where.cwd": "Cartella (facoltativa)",
    "team.where.cwdPlaceholder": "Una cartella gi\xE0 esistente su questa macchina",
    "team.where.workspace": "L\u2019area di lavoro",
    "team.where.workspaceHint": "Un progetto a s\xE9, senza cartella, nell\u2019area di lavoro che indichi.",
    "team.where.workspaceName": "Area di lavoro",
    "team.where.prefix": "I nomi ricevono il prefisso {prefix}, cos\xEC questo team non entra mai in conflitto con un\u2019altra installazione dello stesso pacchetto.",
    "team.cancel": "Annulla",
    "team.next": "Avanti",
    "team.back": "Indietro",
    "team.memories": "Porta le memorie degli agenti ({count} voci)",
    "team.memoriesHint": "Che cosa hanno imparato gli agenti dell\u2019autore. Attivo per impostazione predefinita: Impostazioni \u203A Importazione di agenti \u203A Importa le memorie per impostazione predefinita.",
    "team.count": "{count} agente/i nel pacchetto.",
    "team.createdOff": "I suoi server MCP e le sue routine vengono creati disattivati: attivali nell\u2019agente dopo averli letti.",
    "team.refresh": "Aggiorna l\u2019anteprima",
    "team.install": "Installa {count} agente/i",
    "team.installed": "{name} installato: {count} agente/i",
    "team.installedIn": "In {project}",
    "team.leftOut": "{count} esclusi",
    "team.leftToDo": "Ancora da fare",
    "team.todo.secret": "Fornisci {secret}: serve a {agent}.",
    "team.todo.mcp": "Attiva i server MCP di {agent} ({count}) dopo averli letti.",
    "team.todo.routine": "Attiva le routine di {agent} ({count}) se le vuoi.",
    "team.todo.vault": "Aggiungi alla cassaforte",
    "team.todo.open": "Apri {agent}",
    "team.nothingLeft": "Non resta nulla da fare: il team \xE8 pronto.",
    "team.done": "Fatto",
    "team.show": "Mostra il team",
    "team.already": "{name} \xE8 gi\xE0 installato: riattivarlo non installa nulla.",
    "team.another": "Installa in un altro progetto",
    "team.retry": "Riprova",
    "team.errors.unavailable": "Al momento il pacchetto team non pu\xF2 essere letto. Controlla che sia ancora attivo, poi riprova.",
    "export.kind": "Che cosa esportare",
    "export.kind.archive": "Archivio di agenti",
    "export.kind.pack": "Pacchetto team",
    "export.packDescription": "Scegli gli agenti da mettere in un pacchetto team. Ottieni un .zip che si installa come un plugin.",
    "export.pack.name": "Nome del pacchetto",
    "export.pack.version": "Versione",
    "export.pack.invalid": "Dai al pacchetto un nome di almeno 3 lettere o cifre, e una versione come 1.0.0.",
    "export.leaves.title": "Che cosa lascia questa macchina",
    "export.leaves.included": "Incluso",
    "export.leaves.never": "Mai",
    "export.leaves.base": "Identit\xE0 (SOUL.md), istruzioni, skill come testo, ruoli",
    "export.leaves.paths": "Cartelle di lavoro e percorsi assoluti",
    "export.leaves.history": "Cronologia delle conversazioni",
    "export.leaves.memories": "Memorie",
    "export.leaves.memoriesHint": "valore predefinito dalle Impostazioni",
    "export.leaves.docs": "USER.md e i documenti di identit\xE0 diversi da SOUL.md",
    "export.leaves.secretNames": "Nomi dei segreti usati dagli agenti",
    "export.leaves.footer": "I valori dei segreti non escono mai. Il pacchetto non \xE8 firmato: firmalo con il comando timon plugin sign prima di condividerlo ampiamente.",
    "export.leaves.scrubbed": "Sostituito nei testi: {paths} percorso/i, {emails} indirizzo/i email, {tokens} token.",
    "export.leaves.loading": "Controllo del contenuto del pacchetto\u2026",
    "export.pack.run": "Esporta {count} agente/i come pacchetto",
    "export.pack.done": "Pacchetto team esportato: {file} \xE8 nei tuoi download.",
    "team.role.code": "Programmatore",
    "team.role.review": "Revisore",
    "team.role.merge": "Responsabile dei merge",
    "team.role.research": "Ricercatore",
    "team.role.doc": "Redattore della documentazione",
    "team.role.chore": "Piccoli lavori",
    "team.roles.held": "{role}: {agent}",
    "team.roles.set": "Imposta i ruoli del progetto dal pacchetto",
    "team.roles.notHere": "Questo pacchetto indica ruoli di progetto ({roles}). Vengono impostati solo in un progetto creato dal team: qui, impostali nelle impostazioni del progetto se li vuoi.",
    "team.variables.title": "Alcuni testi conservano un segnaposto",
    "team.variables.body": "Il pacchetto scrive {names}. Timon compila solo il nome e l\u2019identificativo del progetto, il nome del team e quello dell\u2019agente: questi restano esattamente come sono scritti.",
    "team.rolesSet": "Ruoli del progetto impostati: {roles}.",
    "team.pipelines.title": "Pipeline",
    "team.pipelines.off": "disattivata",
    "team.pipelines.open": "Apri",
    "team.pipelines.hint": "Create senza pianificazione: non parte nulla finch\xE9 non le avvii.",
    "export.leaves.roles": "Ruoli di progetto ricoperti dagli agenti",
    "export.leaves.pipelines": "Pipeline create dai pacchetti team",
    "export.leaves.none": "nessuna qui"
  },
  ja: {
    title: "\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u306E\u30A4\u30F3\u30DD\u30FC\u30C8",
    intro: "Hermes\u3001Grok Bot\u3001\u307B\u304B\u306E\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u30C4\u30FC\u30EB\u3001\u307E\u305F\u306F\u5225\u306ETimon\u306B\u3042\u308B\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3092\u3001\u3053\u306ETimon\u306B\u53D6\u308A\u8FBC\u307F\u307E\u3059\u3002\u4F55\u304B\u304C\u66F8\u304D\u8FBC\u307E\u308C\u308B\u524D\u306B\u3001\u4F5C\u6210\u3055\u308C\u308B\u5185\u5BB9\u3092\u78BA\u8A8D\u3067\u304D\u307E\u3059\u3002",
    open: "\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3092\u30A4\u30F3\u30DD\u30FC\u30C8",
    openOnboarding: "\u307B\u304B\u306E\u5834\u6240\u306B\u3059\u3067\u306B\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u304C\u3042\u308B: \u30A4\u30F3\u30DD\u30FC\u30C8\u3059\u308B",
    dialogDescription: "\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u306E\u53D6\u308A\u8FBC\u307F\u5143\u3092\u9078\u3073\u3001\u30D7\u30EC\u30D3\u30E5\u30FC\u3092\u78BA\u8A8D\u3057\u3066\u304B\u3089\u30A4\u30F3\u30DD\u30FC\u30C8\u3057\u307E\u3059\u3002",
    "closeConfirm.title": "\u30A4\u30F3\u30DD\u30FC\u30C8\u3092\u9589\u3058\u307E\u3059\u304B?",
    "closeConfirm.body": "\u9001\u4FE1\u3057\u305F\u30A2\u30FC\u30AB\u30A4\u30D6\u306F\u7834\u68C4\u3055\u308C\u3001\u4F55\u3082\u30A4\u30F3\u30DD\u30FC\u30C8\u3055\u308C\u307E\u305B\u3093\u3002",
    "closeConfirm.yes": "\u9589\u3058\u308B",
    sources: "\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u306F\u3069\u3053\u306B\u3042\u308A\u307E\u3059\u304B?",
    noSource: "\u5229\u7528\u3067\u304D\u308B\u30BD\u30FC\u30B9\u306F\u307E\u3060\u3042\u308A\u307E\u305B\u3093\u3002",
    "timonSource.label": "Timon\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u306E\u30A2\u30FC\u30AB\u30A4\u30D6(.zip)",
    "timonSource.description": "\u5225\u306ETimon\u304B\u3089\u30A8\u30AF\u30B9\u30DD\u30FC\u30C8\u3057\u305F\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8: \u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u30DA\u30FC\u30B8\u306E\u300C\u30A8\u30AF\u30B9\u30DD\u30FC\u30C8\u300D\u3001\u307E\u305F\u306F timon agent export\u3002",
    "markdownSource.label": "\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u30D5\u30A1\u30A4\u30EB(Markdown)",
    "markdownSource.description": "\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3054\u3068\u306B1\u3064\u306E.md\u30D5\u30A1\u30A4\u30EB: \u540D\u524D\u3068\u8AAC\u660E\u3092\u542B\u3080\u30D8\u30C3\u30C0\u30FC\u3001\u7D9A\u3044\u3066\u6307\u793A\u3002\u30D5\u30A1\u30A4\u30EB\u304C\u5165\u3063\u305F\u30D5\u30A9\u30EB\u30C0\u30FC\u3001\u307E\u305F\u306F\u305D\u306E.zip\u3092\u9078\u3093\u3067\u304F\u3060\u3055\u3044\u3002",
    "yamlSource.label": "\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u5B9A\u7FA9(YAML)",
    "yamlSource.description": "\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3054\u3068\u306B1\u9805\u76EE(role\u3001goal\u3001backstory)\u3092\u6301\u3064agents.yaml\u30D5\u30A1\u30A4\u30EB\u3068\u3001\u3042\u308C\u3070tasks.yaml\u3002\u30D5\u30A1\u30A4\u30EB\u304C\u5165\u3063\u305F\u30D5\u30A9\u30EB\u30C0\u30FC\u3001\u307E\u305F\u306F\u305D\u306E.zip\u3092\u9078\u3093\u3067\u304F\u3060\u3055\u3044\u3002",
    pickZip: ".zip\u30D5\u30A1\u30A4\u30EB\u3092\u9078\u629E",
    folderHint: "\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u30D5\u30A1\u30A4\u30EB\u306F\u3001\u591A\u304F\u306E\u5834\u5408\u3001\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u307E\u305F\u306F\u30DB\u30FC\u30E0\u30D5\u30A9\u30EB\u30C0\u30FC\u5185\u306Eagents\u3068\u3044\u3046\u96A0\u3057\u30D5\u30A9\u30EB\u30C0\u30FC\u306B\u3042\u308A\u307E\u3059\u3002\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u304B\u3001\u305D\u306E\u30D5\u30A9\u30EB\u30C0\u30FC\u3092\u9078\u3093\u3067\u304F\u3060\u3055\u3044(\u8868\u793A\u3059\u308B\u306B\u306F\u30D6\u30E9\u30A6\u30B6\u30FC\u3067\u300C\u96A0\u3057\u30D5\u30A9\u30EB\u30C0\u30FC\u300D\u3092\u30AA\u30F3\u306B\u3057\u307E\u3059)\u3002\u3053\u306E\u30B3\u30F3\u30D4\u30E5\u30FC\u30BF\u30FC\u306E\u30D5\u30A9\u30EB\u30C0\u30FC\u3092\u8AAD\u3081\u308B\u306E\u306F\u3001\u3053\u306ETimon\u306E\u7BA1\u7406\u8005\u3060\u3051\u3067\u3059\u3002.zip\u306F\u8AB0\u3067\u3082\u9001\u4FE1\u3067\u304D\u307E\u3059\u3002",
    pickFolder: "\u30D5\u30A9\u30EB\u30C0\u30FC\u3092\u9078\u629E",
    readingFolder: "\u30D5\u30A9\u30EB\u30C0\u30FC\u3092\u8AAD\u307F\u8FBC\u307F\u4E2D\u2026",
    "folder.path": "\u30D5\u30A9\u30EB\u30C0\u30FC: {path}",
    "folder.recognised": "\u8A8D\u8B58\u6E08\u307F({count})",
    "folder.passedOver": "\u5BFE\u8C61\u5916({count})",
    "folder.passedOverItem": "{path}: {reason}",
    "folder.empty": "\u3053\u306E\u30D5\u30A9\u30EB\u30C0\u30FC\u306B\u306F\u3001\u3053\u306E\u30BD\u30FC\u30B9\u304C\u8AAD\u307F\u53D6\u308B\u30D5\u30A1\u30A4\u30EB\u304C\u3042\u308A\u307E\u305B\u3093\u3002",
    "folder.more": "\u307B\u304B{count}\u4EF6\u306E\u30D5\u30A1\u30A4\u30EB\u306F\u8868\u793A\u3055\u308C\u3066\u3044\u307E\u305B\u3093\u3002",
    "folder.nothing.markdown-agents": "\u3053\u306E\u30D5\u30A9\u30EB\u30C0\u30FC\u306B\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u30D5\u30A1\u30A4\u30EB\u304C\u898B\u3064\u304B\u308A\u307E\u305B\u3093\u3067\u3057\u305F\u3002\u63A2\u3057\u305F\u3082\u306E: \u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u306E\u540D\u524D\u3068\u8AAC\u660E\u3092\u793A\u3059\u30D8\u30C3\u30C0\u30FC\u3067\u59CB\u307E\u308BMarkdown\u30D5\u30A1\u30A4\u30EB(.md)\u3002\u5225\u306E\u30D5\u30A9\u30EB\u30C0\u30FC\u3001\u307E\u305F\u306F\u30D5\u30A1\u30A4\u30EB\u304C\u5165\u3063\u305F\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u3092\u9078\u3093\u3067\u304F\u3060\u3055\u3044\u3002",
    "folder.nothing.yaml-agents": "\u3053\u306E\u30D5\u30A9\u30EB\u30C0\u30FC\u306B\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u5B9A\u7FA9\u304C\u898B\u3064\u304B\u308A\u307E\u305B\u3093\u3067\u3057\u305F\u3002\u63A2\u3057\u305F\u3082\u306E: \u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3054\u3068\u306B1\u9805\u76EE\u3092\u6301\u3064agents.yaml(\u307E\u305F\u306Fagents.yml)\u3068\u3044\u3046\u30D5\u30A1\u30A4\u30EB\u3002\u5225\u306E\u30D5\u30A9\u30EB\u30C0\u30FC\u3001\u307E\u305F\u306F\u30D5\u30A1\u30A4\u30EB\u304C\u5165\u3063\u305F\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u3092\u9078\u3093\u3067\u304F\u3060\u3055\u3044\u3002",
    "folder.pickerUnavailable": "\u3053\u306E\u30D0\u30FC\u30B8\u30E7\u30F3\u306E\u30A2\u30D7\u30EA\u3067\u306F\u30D5\u30A9\u30EB\u30C0\u30FC\u30D6\u30E9\u30A6\u30B6\u30FC\u3092\u958B\u3051\u307E\u305B\u3093\u3002\u4EE3\u308F\u308A\u306B\u30D5\u30A9\u30EB\u30C0\u30FC\u306E.zip\u3092\u9078\u3093\u3067\u304F\u3060\u3055\u3044\u3002",
    "folder.reason.not-agent-file": "\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u306E\u30D8\u30C3\u30C0\u30FC\u306A\u3057",
    "folder.reason.skill-file": "\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3067\u306F\u306A\u304F\u30B9\u30AD\u30EB",
    "folder.reason.no-agents-file": "\u540C\u3058\u5834\u6240\u306Bagents.yaml\u306A\u3057",
    "folder.reason.blocked": "\u30B7\u30FC\u30AF\u30EC\u30C3\u30C8\u307E\u305F\u306F\u30C4\u30FC\u30EB\u306E\u30D5\u30A9\u30EB\u30C0\u30FC(\u8AAD\u307F\u53D6\u308A\u307E\u305B\u3093)",
    "folder.reason.link": "\u30EA\u30F3\u30AF(\u305F\u3069\u308A\u307E\u305B\u3093)",
    "folder.reason.hard-link": "\u8907\u6570\u306E\u540D\u524D\u3092\u6301\u3064\u30D5\u30A1\u30A4\u30EB(\u8AAD\u307F\u53D6\u308A\u307E\u305B\u3093)",
    "folder.reason.special": "\u901A\u5E38\u306E\u30D5\u30A1\u30A4\u30EB\u3067\u306F\u3042\u308A\u307E\u305B\u3093",
    "folder.reason.nested-archive": "\u30A2\u30FC\u30AB\u30A4\u30D6(\u958B\u304D\u307E\u305B\u3093)",
    "folder.reason.unportable-name": "Windows\u306E\u30C7\u30A3\u30B9\u30AF\u3067\u4F7F\u3048\u306A\u3044\u540D\u524D",
    "folder.reason.too-large": "\u5927\u304D\u3059\u304E\u3066\u8AAD\u307F\u53D6\u308C\u307E\u305B\u3093",
    "folder.reason.skill-too-large": "\u30B9\u30AD\u30EB\u304C\u5927\u304D\u3059\u304E\u3066\u8AAD\u307F\u53D6\u308C\u307E\u305B\u3093",
    "folder.reason.case-collision": "\u5927\u6587\u5B57\u3068\u5C0F\u6587\u5B57\u3060\u3051\u304C\u7570\u306A\u308B\u540D\u524D",
    "errors.folder.not_found": "\u3053\u306E\u30D5\u30A9\u30EB\u30C0\u30FC\u306F\u3001Timon\u3092\u5B9F\u884C\u3057\u3066\u3044\u308B\u30DE\u30B7\u30F3\u306B\u3082\u3046\u5B58\u5728\u3057\u306A\u3044\u304B\u3001\u30D5\u30A9\u30EB\u30C0\u30FC\u3067\u306F\u3042\u308A\u307E\u305B\u3093\u3002",
    "errors.folder.forbidden": "\u3053\u306E\u30B3\u30F3\u30D4\u30E5\u30FC\u30BF\u30FC\u306E\u30D5\u30A9\u30EB\u30C0\u30FC\u3092\u8AAD\u3081\u308B\u306E\u306F\u3001\u3053\u306ETimon\u306E\u7BA1\u7406\u8005\u3060\u3051\u3067\u3059\u3002\u4EE3\u308F\u308A\u306B\u30D5\u30A9\u30EB\u30C0\u30FC\u306E.zip\u3092\u9001\u4FE1\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    "errors.folder.too_large": "\u3053\u306E\u30D5\u30A9\u30EB\u30C0\u30FC\u306F\u30D5\u30A1\u30A4\u30EB\u304C\u591A\u3059\u304E\u3066\u8AAD\u307F\u53D6\u308C\u307E\u305B\u3093\u3002\u30C7\u30A3\u30B9\u30AF\u5168\u4F53\u3067\u306F\u306A\u304F\u3001\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u304C\u5165\u3063\u305F\u30D5\u30A9\u30EB\u30C0\u30FC\u3092\u9078\u3093\u3067\u304F\u3060\u3055\u3044\u3002",
    "errors.folder.archive_changed": "\u8AAD\u307F\u53D6\u308A\u4E2D\u306B\u3053\u306E\u30D5\u30A9\u30EB\u30C0\u30FC\u306E\u30D5\u30A1\u30A4\u30EB\u304C\u5909\u66F4\u3055\u308C\u307E\u3057\u305F\u3002\u3082\u3046\u4E00\u5EA6\u304A\u8A66\u3057\u304F\u3060\u3055\u3044\u3002",
    staging: "\u30A2\u30FC\u30AB\u30A4\u30D6\u3092\u9001\u4FE1\u4E2D\u2026",
    previewing: "\u30A2\u30FC\u30AB\u30A4\u30D6\u3092\u8AAD\u307F\u8FBC\u307F\u4E2D\u2026",
    applying: "\u30A4\u30F3\u30DD\u30FC\u30C8\u4E2D\u2026",
    "hermesSource.label": "Timon\u3092\u5B9F\u884C\u3057\u3066\u3044\u308B\u30DE\u30B7\u30F3\u306EHermes",
    "hermesSource.description": "{label}\u3067\u898B\u3064\u304B\u308A\u307E\u3057\u305F\u3002\u53D6\u308A\u8FBC\u3080\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u3092\u9078\u3093\u3067\u304F\u3060\u3055\u3044\u3002\u4E8B\u524D\u306E\u30A8\u30AF\u30B9\u30DD\u30FC\u30C8\u306F\u4E0D\u8981\u3067\u3059\u3002",
    "hermesSource.profiles": "Hermes\u306E\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB",
    "hermesSource.import": "Hermes\u304B\u3089\u30A4\u30F3\u30DD\u30FC\u30C8",
    "errors.hermes.not_found": "Hermes\u3001\u307E\u305F\u306F\u3053\u308C\u3089\u306E\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u306E1\u3064\u304C\u3001Timon\u3092\u5B9F\u884C\u3057\u3066\u3044\u308B\u30DE\u30B7\u30F3\u306B\u3082\u3046\u3042\u308A\u307E\u305B\u3093\u3002",
    "errors.hermes.too_large": "\u3053\u306EHermes\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u306F\u5927\u304D\u3059\u304E\u3066\u30A4\u30F3\u30DD\u30FC\u30C8\u3067\u304D\u307E\u305B\u3093\u3002",
    "errors.hermes.archive_changed": "\u8AAD\u307F\u53D6\u308A\u4E2D\u306BHermes\u304C\u30D5\u30A1\u30A4\u30EB\u3092\u5909\u66F4\u3057\u307E\u3057\u305F\u3002\u3082\u3046\u4E00\u5EA6\u304A\u8A66\u3057\u304F\u3060\u3055\u3044\u3002",
    "preview.title": "\u30D7\u30EC\u30D3\u30E5\u30FC",
    "preview.archive": "{size}\u306E\u30A2\u30FC\u30AB\u30A4\u30D6\u3001{time}\u307E\u3067\u4FDD\u6301\u3055\u308C\u307E\u3059\u3002",
    "preview.notReady": "\u30A4\u30F3\u30DD\u30FC\u30C8\u30A8\u30F3\u30B8\u30F3\u304C\u307E\u3060\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB\u3055\u308C\u3066\u3044\u307E\u305B\u3093\u3002\u30A2\u30FC\u30AB\u30A4\u30D6\u306F\u53D7\u4FE1\u3057\u307E\u3057\u305F\u304C\u3001\u4ECA\u306F\u8AAD\u307F\u53D6\u308A\u3082\u30A4\u30F3\u30DD\u30FC\u30C8\u3082\u3067\u304D\u307E\u305B\u3093\u3002",
    "preview.empty": "\u3053\u306E\u30A2\u30FC\u30AB\u30A4\u30D6\u306B\u306F\u30A4\u30F3\u30DD\u30FC\u30C8\u3059\u308B\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u304C\u3042\u308A\u307E\u305B\u3093\u3002",
    "preview.count": "{count}\u4F53\u306E\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u304C\u898B\u3064\u304B\u308A\u307E\u3057\u305F\u3002",
    "preview.refresh": "\u30D7\u30EC\u30D3\u30E5\u30FC\u3092\u66F4\u65B0",
    "preview.back": "\u6700\u521D\u304B\u3089\u3084\u308A\u76F4\u3059",
    "preview.apply": "{count}\u4F53\u306E\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3092\u30A4\u30F3\u30DD\u30FC\u30C8",
    "preview.warnings": "\u30A4\u30F3\u30DD\u30FC\u30C8\u524D\u306E\u78BA\u8A8D\u4E8B\u9805",
    "action.create": "\u65B0\u898F",
    "action.update": "\u4EE5\u524D\u306E\u30A4\u30F3\u30DD\u30FC\u30C8\u3092\u7F6E\u304D\u63DB\u3048",
    "action.skip": "\u30B9\u30AD\u30C3\u30D7",
    "agent.include": "\u3053\u306E\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3092\u30A4\u30F3\u30DD\u30FC\u30C8",
    "agent.from": "\u5143\u306E\u540D\u524D: {name}",
    "agent.name": "Timon\u3067\u306E\u540D\u524D",
    "agent.role": "\u5F79\u5272",
    "agent.project": "\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8",
    "agent.projectNone": "\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u306A\u3057(\u30DC\u30C3\u30C8)",
    "agent.projectUnknown": "{slug}(\u3053\u306ETimon\u306B\u3042\u308A\u307E\u305B\u3093)",
    "agent.cwd": "\u4F5C\u696D\u30D5\u30A9\u30EB\u30C0\u30FC",
    "agent.cwdNone": "\u306A\u3057",
    "agent.cwdMissing": "\u3053\u306E\u30D5\u30A9\u30EB\u30C0\u30FC\u306F\u3053\u306E\u30DE\u30B7\u30F3\u306B\u5B58\u5728\u3057\u307E\u305B\u3093\u3002\u5225\u306E\u30D5\u30A9\u30EB\u30C0\u30FC\u3092\u9078\u3076\u304B\u3001\u7A7A\u306E\u307E\u307E\u306B\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    "agent.cwdSuggested": "\u53D6\u308A\u8FBC\u307F\u5143\u306E\u30D5\u30A9\u30EB\u30C0\u30FC\u306F\u3053\u3053\u306B\u5B58\u5728\u3057\u307E\u305B\u3093\u3002\u4F3C\u3066\u3044\u308B\u30D5\u30A9\u30EB\u30C0\u30FC: {path}",
    "agent.cwdUse": "\u3053\u308C\u3092\u4F7F\u3046",
    "agent.elements": "\u53D6\u308A\u8FBC\u3080\u5185\u5BB9",
    "agent.routinesActive": "\u53D6\u308A\u8FBC\u307F\u5143\u3067\u52D5\u4F5C\u4E2D\u306E\u30EB\u30FC\u30C6\u30A3\u30F3{count}\u4EF6\u3092\u6709\u52B9\u306E\u307E\u307E\u306B\u3059\u308B",
    "agent.routinesActiveHint": "\u65E2\u5B9A\u3067\u306F\u30AA\u30D5: \u6709\u52B9\u306A\u30EB\u30FC\u30C6\u30A3\u30F3\u306F\u3001\u30B9\u30B1\u30B8\u30E5\u30FC\u30EB\u306B\u5F93\u3063\u3066\u81EA\u52D5\u3067\u30BF\u30B9\u30AF\u3092\u958B\u59CB\u3057\u307E\u3059\u3002\u5148\u306B\u30EB\u30FC\u30C6\u30A3\u30F3\u3092\u78BA\u8A8D\u3057\u305F\u3044\u5834\u5408\u306F\u30AA\u30D5\u306E\u307E\u307E\u306B\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    "role.research": "\u8ABF\u67FB",
    "role.coder": "\u30B3\u30FC\u30C9",
    "role.reviewer": "\u30EC\u30D3\u30E5\u30FC",
    "role.merger": "\u30DE\u30FC\u30B8",
    "role.librarian": "\u30C9\u30AD\u30E5\u30E1\u30F3\u30C8",
    "role.ops": "\u904B\u7528",
    "element.soul": "\u30A2\u30A4\u30C7\u30F3\u30C6\u30A3\u30C6\u30A3(SOUL)",
    "element.memory": "\u30E1\u30E2\u30EA",
    "element.skills": "\u30B9\u30AD\u30EB",
    "element.mcp": "MCP\u30B5\u30FC\u30D0\u30FC",
    "element.routines": "\u30EB\u30FC\u30C6\u30A3\u30F3",
    "element.team": "\u30C1\u30FC\u30E0",
    elementCount: "{label} \xB7 {count}",
    "confirm.title": "{count}\u4F53\u306E\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3092\u30A4\u30F3\u30DD\u30FC\u30C8\u3057\u307E\u3059\u304B?",
    "confirm.body": "\u9078\u629E\u3057\u305F\u5185\u5BB9\u3067Timon\u306B\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u304C\u4F5C\u6210\u3055\u308C\u307E\u3059\u3002",
    "confirm.bodyUpdate": "\u305D\u306E\u3046\u3061{updated}\u4F53\u306F\u3001\u540C\u3058\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u306E\u4EE5\u524D\u306E\u30A4\u30F3\u30DD\u30FC\u30C8\u3092\u7F6E\u304D\u63DB\u3048\u307E\u3059\u3002",
    "confirm.yes": "\u30A4\u30F3\u30DD\u30FC\u30C8",
    "result.title": "\u30A4\u30F3\u30DD\u30FC\u30C8\u304C\u5B8C\u4E86\u3057\u307E\u3057\u305F",
    "result.created": "\u4F5C\u6210\u6E08\u307F",
    "result.updated": "\u66F4\u65B0\u6E08\u307F",
    "result.skipped": "\u30B9\u30AD\u30C3\u30D7",
    "result.failed": "\u5931\u6557(\u4F55\u3082\u6B8B\u3057\u3066\u3044\u307E\u305B\u3093)",
    "result.summary": "{ok}\u4EF6\u30A4\u30F3\u30DD\u30FC\u30C8\u3001{failed}\u4EF6\u5931\u6557\u3002",
    "result.again": "\u3055\u3089\u306B\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3092\u30A4\u30F3\u30DD\u30FC\u30C8",
    "result.done": "\u5B8C\u4E86",
    "errors.unauthorized": "\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3092\u30A4\u30F3\u30DD\u30FC\u30C8\u3059\u308B\u306B\u306F\u30B5\u30A4\u30F3\u30A4\u30F3\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    "errors.forbidden": "\u3042\u306A\u305F\u306E\u30A2\u30AB\u30A6\u30F3\u30C8\u306B\u306F\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3092\u4F5C\u6210\u3059\u308B\u6A29\u9650\u304C\u3042\u308A\u307E\u305B\u3093\u3002",
    "errors.invalid": "\u30EA\u30AF\u30A8\u30B9\u30C8\u306E\u5F62\u5F0F\u304C\u6B63\u3057\u304F\u306A\u3044\u305F\u3081\u62D2\u5426\u3055\u308C\u307E\u3057\u305F\u3002",
    "errors.unsupported_media_type": "\u9001\u4FE1\u3067\u304D\u308B\u306E\u306F.zip\u30A2\u30FC\u30AB\u30A4\u30D6\u3060\u3051\u3067\u3059\u3002",
    "errors.not_a_zip": "\u3053\u306E\u30D5\u30A1\u30A4\u30EB\u306Fzip\u30A2\u30FC\u30AB\u30A4\u30D6\u3067\u306F\u3042\u308A\u307E\u305B\u3093\u3002",
    "errors.empty": "\u3053\u306E\u30D5\u30A1\u30A4\u30EB\u306F\u7A7A\u3067\u3059\u3002",
    "errors.too_large": "\u30A2\u30FC\u30AB\u30A4\u30D6\u304C{size} MiB\u3092\u8D85\u3048\u3066\u3044\u307E\u3059\u3002",
    "errors.too_many": "\u5F85\u6A5F\u4E2D\u306E\u30A4\u30F3\u30DD\u30FC\u30C8\u304C\u591A\u3059\u304E\u307E\u3059\u30021\u3064\u5B8C\u4E86\u3059\u308B\u304B\u9589\u3058\u3066\u304B\u3089\u3001\u3082\u3046\u4E00\u5EA6\u304A\u8A66\u3057\u304F\u3060\u3055\u3044\u3002",
    "errors.not_found": "\u3053\u306E\u30A2\u30FC\u30AB\u30A4\u30D6\u306F\u671F\u9650\u5207\u308C\u304B\u3001\u3059\u3067\u306B\u4F7F\u7528\u3055\u308C\u3066\u3044\u307E\u3059\u3002\u3082\u3046\u4E00\u5EA6\u9001\u4FE1\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    "errors.archive_changed": "\u9001\u4FE1\u5F8C\u306B\u30A2\u30FC\u30AB\u30A4\u30D6\u304C\u5909\u66F4\u3055\u308C\u307E\u3057\u305F\u3002\u3082\u3046\u4E00\u5EA6\u9001\u4FE1\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    "errors.not_implemented": "\u30A4\u30F3\u30DD\u30FC\u30C8\u30A8\u30F3\u30B8\u30F3\u304C\u307E\u3060\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB\u3055\u308C\u3066\u3044\u307E\u305B\u3093\u3002\u4F55\u3082\u30A4\u30F3\u30DD\u30FC\u30C8\u3055\u308C\u307E\u305B\u3093\u3067\u3057\u305F\u3002",
    "errors.internal": "\u30C7\u30FC\u30E2\u30F3\u5074\u3067\u30A4\u30F3\u30DD\u30FC\u30C8\u306B\u5931\u6557\u3057\u307E\u3057\u305F\u3002",
    "errors.network": "\u30C7\u30FC\u30E2\u30F3\u304B\u3089\u5FDC\u7B54\u304C\u3042\u308A\u307E\u305B\u3093\u3067\u3057\u305F\u3002\u3082\u3046\u4E00\u5EA6\u304A\u8A66\u3057\u304F\u3060\u3055\u3044\u3002",
    "errors.uploadUnavailable": "\u30D6\u30E9\u30A6\u30B6\u30FC\u304B\u3089\u306E\u30A2\u30FC\u30AB\u30A4\u30D6\u9001\u4FE1\u306F\u3001\u3053\u306E\u30D0\u30FC\u30B8\u30E7\u30F3\u306ETimon\u3067\u306F\u307E\u3060\u5229\u7528\u3067\u304D\u307E\u305B\u3093\u3002",
    "errors.invalid_manifest": "\u3053\u306E\u30A2\u30FC\u30AB\u30A4\u30D6\u306B\u306F\u3001Timon\u304C\u8AAD\u307F\u53D6\u308C\u308B\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u304C\u3042\u308A\u307E\u305B\u3093\u3002\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u306E\u30A8\u30AF\u30B9\u30DD\u30FC\u30C8\u304B\u3069\u3046\u304B\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    "otherAgentSource.label": "Grok Bot\u3001Hermes\u3001\u307E\u305F\u306F\u307B\u304B\u306E\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8",
    "otherAgentSource.description": "Timon\u306E\u30A8\u30AF\u30B9\u30DD\u30FC\u30C8\u30B9\u30AD\u30EB\u3092\u30B3\u30D4\u30FC\u3057\u3001\u76F8\u624B\u306E\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8(Hermes\u3001Grok Bot\u2026)\u306B\u8CBC\u308A\u4ED8\u3051\u3066\u3001timon-export\u3068\u3044\u3046\u540D\u524D\u306E\u30B9\u30AD\u30EB\u3068\u3057\u3066\u4FDD\u5B58\u3059\u308B\u3088\u3046\u983C\u307F\u307E\u3059\u3002\u6B21\u306B\u300C\u81EA\u5206\u306E\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3092Timon\u7528\u306B\u30A8\u30AF\u30B9\u30DD\u30FC\u30C8\u3057\u3066\u300D\u3068\u983C\u307F\u3001\u4F5C\u6210\u3055\u308C\u305F.zip\u3092\u9078\u3093\u3067\u304F\u3060\u3055\u3044\u3002",
    "otherAgentSource.copySkill": "\u30A8\u30AF\u30B9\u30DD\u30FC\u30C8\u30B9\u30AD\u30EB\u3092\u30B3\u30D4\u30FC",
    "otherAgentSource.skillCopied": "\u30B3\u30D4\u30FC\u3057\u307E\u3057\u305F",
    "otherAgentSource.copyFailed": "\u30A8\u30AF\u30B9\u30DD\u30FC\u30C8\u30B9\u30AD\u30EB\u3092\u30B3\u30D4\u30FC\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F\u3002\u30B5\u30A4\u30F3\u30A4\u30F3\u3057\u3066\u3044\u308B\u304B\u78BA\u8A8D\u3057\u3066\u3001\u3082\u3046\u4E00\u5EA6\u304A\u8A66\u3057\u304F\u3060\u3055\u3044\u3002",
    "export.open": "\u30A8\u30AF\u30B9\u30DD\u30FC\u30C8",
    "export.title": "\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3092\u30A8\u30AF\u30B9\u30DD\u30FC\u30C8",
    "export.description": "\u5225\u306ETimon\u306B\u79FB\u3059\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3092\u9078\u3073\u307E\u3059\u3002\u79FB\u884C\u5148\u3067\u30A4\u30F3\u30DD\u30FC\u30C8\u3059\u308B.zip\u304C\u4F5C\u6210\u3055\u308C\u307E\u3059\u3002",
    "export.loading": "\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3092\u8AAD\u307F\u8FBC\u307F\u4E2D\u2026",
    "export.empty": "\u30A8\u30AF\u30B9\u30DD\u30FC\u30C8\u3059\u308B\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u304C\u3042\u308A\u307E\u305B\u3093\u3002",
    "export.all": "\u3059\u3079\u3066\u306E\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8({count})",
    "export.secrets": "\u30B7\u30FC\u30AF\u30EC\u30C3\u30C8\u3001\u4F1A\u8A71\u3001\u30ED\u30B0\u306F\u30A2\u30FC\u30AB\u30A4\u30D6\u306B\u542B\u307E\u308C\u307E\u305B\u3093\u3002\u542B\u307E\u308C\u308B\u306E\u306F\u30B7\u30FC\u30AF\u30EC\u30C3\u30C8\u306E\u540D\u524D\u3060\u3051\u3067\u3001\u79FB\u884C\u5148\u3067\u5165\u529B\u3057\u76F4\u3057\u307E\u3059\u3002",
    "export.tooMany": "1\u3064\u306E\u30A2\u30FC\u30AB\u30A4\u30D6\u306B\u5165\u308B\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u306F\u6700\u5927{max}\u4F53\u3067\u3059\u3002\u8907\u6570\u56DE\u306B\u5206\u3051\u3066\u30A8\u30AF\u30B9\u30DD\u30FC\u30C8\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    "export.run": "{count}\u4F53\u306E\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3092\u30A8\u30AF\u30B9\u30DD\u30FC\u30C8",
    "export.running": "\u30A8\u30AF\u30B9\u30DD\u30FC\u30C8\u4E2D\u2026",
    "export.done": "{count}\u4F53\u306E\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3092\u30A8\u30AF\u30B9\u30DD\u30FC\u30C8\u3057\u307E\u3057\u305F\u3002\u30A2\u30FC\u30AB\u30A4\u30D6\u306F\u30C0\u30A6\u30F3\u30ED\u30FC\u30C9\u30D5\u30A9\u30EB\u30C0\u30FC\u306B\u3042\u308A\u307E\u3059\u3002",
    "export.errors.unauthorized": "\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3092\u30A8\u30AF\u30B9\u30DD\u30FC\u30C8\u3059\u308B\u306B\u306F\u30B5\u30A4\u30F3\u30A4\u30F3\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    "export.errors.forbidden": "\u3042\u306A\u305F\u306E\u30A2\u30AB\u30A6\u30F3\u30C8\u306B\u306F\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3092\u8AAD\u3080\u6A29\u9650\u304C\u3042\u308A\u307E\u305B\u3093\u3002",
    "export.errors.invalid": "\u30EA\u30AF\u30A8\u30B9\u30C8\u306E\u5F62\u5F0F\u304C\u6B63\u3057\u304F\u306A\u3044\u305F\u3081\u62D2\u5426\u3055\u308C\u307E\u3057\u305F\u3002",
    "export.errors.not_found": "\u9078\u629E\u3057\u305F\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u306E1\u3064\u304C\u3082\u3046\u5B58\u5728\u3057\u307E\u305B\u3093\u3002\u4E00\u89A7\u3092\u958B\u304D\u76F4\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    "export.errors.too_many": "1\u3064\u306E\u30A2\u30FC\u30AB\u30A4\u30D6\u306B\u5165\u308B\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u306F\u6700\u5927100\u4F53\u3067\u3059\u3002\u8907\u6570\u56DE\u306B\u5206\u3051\u3066\u30A8\u30AF\u30B9\u30DD\u30FC\u30C8\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    "export.errors.too_large": "\u3053\u308C\u3089\u306E\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u306F1\u3064\u306E\u30A2\u30FC\u30AB\u30A4\u30D6\u306B\u53CE\u307E\u308A\u307E\u305B\u3093\u3002\u8907\u6570\u56DE\u306B\u5206\u3051\u3066\u30A8\u30AF\u30B9\u30DD\u30FC\u30C8\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    "export.errors.unavailable": "\u3053\u306ETimon\u3067\u306F\u30A8\u30AF\u30B9\u30DD\u30FC\u30C8\u3092\u5229\u7528\u3067\u304D\u307E\u305B\u3093\u3002",
    "export.errors.network": "\u30C7\u30FC\u30E2\u30F3\u304B\u3089\u5FDC\u7B54\u304C\u3042\u308A\u307E\u305B\u3093\u3067\u3057\u305F\u3002\u3082\u3046\u4E00\u5EA6\u304A\u8A66\u3057\u304F\u3060\u3055\u3044\u3002",
    "export.one": "\u30A8\u30AF\u30B9\u30DD\u30FC\u30C8",
    "export.failed": "{name}\u3092\u30A8\u30AF\u30B9\u30DD\u30FC\u30C8\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F",
    "export.ok": "OK",
    openIcon: "\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3092\u30A4\u30F3\u30DD\u30FC\u30C8",
    "errors.already_installed": "\u3053\u306E\u30C1\u30FC\u30E0\u306F\u3059\u3067\u306B\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB\u3055\u308C\u3066\u3044\u307E\u3059\u3002",
    "addTeam.open": "\u30C1\u30FC\u30E0\u3092\u8FFD\u52A0",
    "addTeam.fromFile": "\u30C1\u30FC\u30E0\u30D1\u30C3\u30AF\u3092\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB(.zip)\u2026",
    "addTeam.fromFileHint": "\u30D7\u30E9\u30B0\u30A4\u30F3\u3092\u958B\u304D\u307E\u3059\u3002\u300C\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB\u300D\u3067\u30D5\u30A1\u30A4\u30EB\u3092\u6307\u5B9A\u3057\u307E\u3059",
    "addTeam.installed": "\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB\u6E08\u307F\u306E\u30C1\u30FC\u30E0",
    "addTeam.installedHint": "\u6709\u52B9\u306A\u30C1\u30FC\u30E0\u30D1\u30C3\u30AF\u3092\u9078\u3093\u3067\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB",
    "team.title": "{name}\u3092\u8FFD\u52A0",
    "team.description": "\u30C1\u30FC\u30E0\u306E\u914D\u7F6E\u5148\u3092\u9078\u3073\u3001\u5404\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3092\u78BA\u8A8D\u3057\u3066\u304B\u3089\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB\u3057\u307E\u3059\u3002\u300C\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB\u300D\u3092\u30AF\u30EA\u30C3\u30AF\u3059\u308B\u307E\u3067\u4F55\u3082\u66F8\u304D\u8FBC\u307E\u308C\u307E\u305B\u3093\u3002",
    "team.loading": "\u30C1\u30FC\u30E0\u3092\u8AAD\u307F\u8FBC\u307F\u4E2D\u2026",
    "team.steps": "\u624B\u9806",
    "team.step.where": "\u5834\u6240",
    "team.step.agents": "\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8",
    "team.step.done": "\u5B8C\u4E86",
    "team.where.project": "\u65E2\u5B58\u306E\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8",
    "team.where.projectHint": "\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u306F\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u306E\u30D5\u30A9\u30EB\u30C0\u30FC\u3067\u4F5C\u696D\u3057\u3001\u305D\u306E\u30C1\u30FC\u30E0\u306B\u8868\u793A\u3055\u308C\u307E\u3059\u3002",
    "team.where.projectNone": "\u3042\u306A\u305F\u306E\u30A2\u30AB\u30A6\u30F3\u30C8\u306B\u8868\u793A\u3067\u304D\u308B\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u304C\u3042\u308A\u307E\u305B\u3093\u3002\u5225\u306E\u5834\u6240\u3092\u9078\u3093\u3067\u304F\u3060\u3055\u3044\u3002",
    "team.where.newProject": "\u65B0\u3057\u3044\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8",
    "team.where.newProjectHint": "\u540D\u524D\u3092\u4ED8\u3051\u3001\u3053\u306E\u30DE\u30B7\u30F3\u306B\u3059\u3067\u306B\u3042\u308B\u30D5\u30A9\u30EB\u30C0\u30FC\u3092\u9078\u3093\u3067\u304F\u3060\u3055\u3044\u3002",
    "team.where.name": "\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u540D",
    "team.where.cwd": "\u30D5\u30A9\u30EB\u30C0\u30FC(\u4EFB\u610F)",
    "team.where.cwdPlaceholder": "\u3053\u306E\u30DE\u30B7\u30F3\u306B\u3059\u3067\u306B\u3042\u308B\u30D5\u30A9\u30EB\u30C0\u30FC",
    "team.where.workspace": "\u30EF\u30FC\u30AF\u30B9\u30DA\u30FC\u30B9",
    "team.where.workspaceHint": "\u6307\u5B9A\u3057\u305F\u30EF\u30FC\u30AF\u30B9\u30DA\u30FC\u30B9\u5185\u306E\u3001\u30D5\u30A9\u30EB\u30C0\u30FC\u3092\u6301\u305F\u306A\u3044\u72EC\u7ACB\u3057\u305F\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u3002",
    "team.where.workspaceName": "\u30EF\u30FC\u30AF\u30B9\u30DA\u30FC\u30B9",
    "team.where.prefix": "\u540D\u524D\u306B\u306F\u63A5\u982D\u8F9E{prefix}\u304C\u4ED8\u304F\u305F\u3081\u3001\u540C\u3058\u30D1\u30C3\u30AF\u306E\u5225\u306E\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB\u3068\u885D\u7A81\u3057\u307E\u305B\u3093\u3002",
    "team.cancel": "\u30AD\u30E3\u30F3\u30BB\u30EB",
    "team.next": "\u6B21\u3078",
    "team.back": "\u623B\u308B",
    "team.memories": "\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u306E\u30E1\u30E2\u30EA\u3092\u53D6\u308A\u8FBC\u3080({count}\u4EF6)",
    "team.memoriesHint": "\u4F5C\u8005\u306E\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u304C\u5B66\u3093\u3060\u5185\u5BB9\u3067\u3059\u3002\u65E2\u5B9A\u3067\u30AA\u30F3: \u8A2D\u5B9A \u203A \u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u306E\u30A4\u30F3\u30DD\u30FC\u30C8 \u203A \u65E2\u5B9A\u3067\u30E1\u30E2\u30EA\u3092\u30A4\u30F3\u30DD\u30FC\u30C8\u3002",
    "team.count": "\u30D1\u30C3\u30AF\u5185\u306E\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8: {count}\u4F53\u3002",
    "team.createdOff": "MCP\u30B5\u30FC\u30D0\u30FC\u3068\u30EB\u30FC\u30C6\u30A3\u30F3\u306F\u30AA\u30D5\u306E\u72B6\u614B\u3067\u4F5C\u6210\u3055\u308C\u307E\u3059\u3002\u5185\u5BB9\u3092\u78BA\u8A8D\u3057\u3066\u304B\u3089\u3001\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3067\u30AA\u30F3\u306B\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    "team.refresh": "\u30D7\u30EC\u30D3\u30E5\u30FC\u3092\u66F4\u65B0",
    "team.install": "{count}\u4F53\u306E\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3092\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB",
    "team.installed": "{name}\u3092\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB\u3057\u307E\u3057\u305F: {count}\u4F53\u306E\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8",
    "team.installedIn": "{project}\u5185",
    "team.leftOut": "{count}\u4EF6\u3092\u9664\u5916",
    "team.leftToDo": "\u6B8B\u308A\u306E\u4F5C\u696D",
    "team.todo.secret": "{secret}\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044: {agent}\u306B\u5FC5\u8981\u3067\u3059\u3002",
    "team.todo.mcp": "\u5185\u5BB9\u3092\u78BA\u8A8D\u3057\u3066\u304B\u3089\u3001{agent}\u306EMCP\u30B5\u30FC\u30D0\u30FC({count})\u3092\u30AA\u30F3\u306B\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    "team.todo.routine": "\u5FC5\u8981\u3067\u3042\u308C\u3070\u3001{agent}\u306E\u30EB\u30FC\u30C6\u30A3\u30F3({count})\u3092\u30AA\u30F3\u306B\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    "team.todo.vault": "Vault\u306B\u8FFD\u52A0",
    "team.todo.open": "{agent}\u3092\u958B\u304F",
    "team.nothingLeft": "\u6B8B\u308A\u306E\u4F5C\u696D\u306F\u3042\u308A\u307E\u305B\u3093\u3002\u30C1\u30FC\u30E0\u306E\u6E96\u5099\u304C\u3067\u304D\u307E\u3057\u305F\u3002",
    "team.done": "\u5B8C\u4E86",
    "team.show": "\u30C1\u30FC\u30E0\u3092\u8868\u793A",
    "team.already": "{name}\u306F\u3059\u3067\u306B\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB\u3055\u308C\u3066\u3044\u307E\u3059\u3002\u3082\u3046\u4E00\u5EA6\u6709\u52B9\u306B\u3057\u3066\u3082\u4F55\u3082\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB\u3055\u308C\u307E\u305B\u3093\u3002",
    "team.another": "\u5225\u306E\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u306B\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB",
    "team.retry": "\u518D\u8A66\u884C",
    "team.errors.unavailable": "\u4ECA\u306F\u30C1\u30FC\u30E0\u30D1\u30C3\u30AF\u3092\u8AAD\u307F\u53D6\u308C\u307E\u305B\u3093\u3002\u6709\u52B9\u306B\u306A\u3063\u3066\u3044\u308B\u304B\u78BA\u8A8D\u3057\u3066\u3001\u3082\u3046\u4E00\u5EA6\u304A\u8A66\u3057\u304F\u3060\u3055\u3044\u3002",
    "export.kind": "\u30A8\u30AF\u30B9\u30DD\u30FC\u30C8\u3059\u308B\u5185\u5BB9",
    "export.kind.archive": "\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u306E\u30A2\u30FC\u30AB\u30A4\u30D6",
    "export.kind.pack": "\u30C1\u30FC\u30E0\u30D1\u30C3\u30AF",
    "export.packDescription": "\u30C1\u30FC\u30E0\u30D1\u30C3\u30AF\u306B\u5165\u308C\u308B\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3092\u9078\u3073\u307E\u3059\u3002\u30D7\u30E9\u30B0\u30A4\u30F3\u3068\u540C\u3058\u3088\u3046\u306B\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB\u3067\u304D\u308B.zip\u304C\u4F5C\u6210\u3055\u308C\u307E\u3059\u3002",
    "export.pack.name": "\u30D1\u30C3\u30AF\u540D",
    "export.pack.version": "\u30D0\u30FC\u30B8\u30E7\u30F3",
    "export.pack.invalid": "\u30D1\u30C3\u30AF\u306B\u306F3\u6587\u5B57\u4EE5\u4E0A\u306E\u82F1\u6570\u5B57\u306E\u540D\u524D\u3068\u30011.0.0\u306E\u3088\u3046\u306A\u30D0\u30FC\u30B8\u30E7\u30F3\u3092\u4ED8\u3051\u3066\u304F\u3060\u3055\u3044\u3002",
    "export.leaves.title": "\u3053\u306E\u30DE\u30B7\u30F3\u304B\u3089\u51FA\u308B\u3082\u306E",
    "export.leaves.included": "\u542B\u307E\u308C\u308B",
    "export.leaves.never": "\u542B\u307E\u308C\u306A\u3044",
    "export.leaves.base": "\u30A2\u30A4\u30C7\u30F3\u30C6\u30A3\u30C6\u30A3(SOUL.md)\u3001\u6307\u793A\u3001\u30C6\u30AD\u30B9\u30C8\u3068\u3057\u3066\u306E\u30B9\u30AD\u30EB\u3001\u5F79\u5272",
    "export.leaves.paths": "\u4F5C\u696D\u30D5\u30A9\u30EB\u30C0\u30FC\u3068\u7D76\u5BFE\u30D1\u30B9",
    "export.leaves.history": "\u4F1A\u8A71\u306E\u5C65\u6B74",
    "export.leaves.memories": "\u30E1\u30E2\u30EA",
    "export.leaves.memoriesHint": "\u8A2D\u5B9A\u306E\u65E2\u5B9A\u5024",
    "export.leaves.docs": "USER.md\u3068\u3001SOUL.md\u4EE5\u5916\u306E\u30A2\u30A4\u30C7\u30F3\u30C6\u30A3\u30C6\u30A3\u6587\u66F8",
    "export.leaves.secretNames": "\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u304C\u4F7F\u3046\u30B7\u30FC\u30AF\u30EC\u30C3\u30C8\u306E\u540D\u524D",
    "export.leaves.footer": "\u30B7\u30FC\u30AF\u30EC\u30C3\u30C8\u306E\u5024\u306F\u6C7A\u3057\u3066\u5916\u306B\u51FA\u307E\u305B\u3093\u3002\u30D1\u30C3\u30AF\u306F\u7F72\u540D\u3055\u308C\u3066\u3044\u307E\u305B\u3093\u3002\u5E83\u304F\u5171\u6709\u3059\u308B\u524D\u306B\u3001timon plugin sign\u30B3\u30DE\u30F3\u30C9\u3067\u7F72\u540D\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    "export.leaves.scrubbed": "\u672C\u6587\u5185\u3067\u7F6E\u304D\u63DB\u3048: \u30D1\u30B9 {paths}\u4EF6\u3001\u30E1\u30FC\u30EB\u30A2\u30C9\u30EC\u30B9 {emails}\u4EF6\u3001\u30C8\u30FC\u30AF\u30F3 {tokens}\u4EF6\u3002",
    "export.leaves.loading": "\u30D1\u30C3\u30AF\u306E\u5185\u5BB9\u3092\u78BA\u8A8D\u4E2D\u2026",
    "export.pack.run": "{count}\u4F53\u306E\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u3092\u30D1\u30C3\u30AF\u3068\u3057\u3066\u30A8\u30AF\u30B9\u30DD\u30FC\u30C8",
    "export.pack.done": "\u30C1\u30FC\u30E0\u30D1\u30C3\u30AF\u3092\u30A8\u30AF\u30B9\u30DD\u30FC\u30C8\u3057\u307E\u3057\u305F: {file}\u306F\u30C0\u30A6\u30F3\u30ED\u30FC\u30C9\u30D5\u30A9\u30EB\u30C0\u30FC\u306B\u3042\u308A\u307E\u3059\u3002",
    "team.role.code": "\u30B3\u30FC\u30C0\u30FC",
    "team.role.review": "\u30EC\u30D3\u30E5\u30A2\u30FC",
    "team.role.merge": "\u30DE\u30FC\u30B8\u62C5\u5F53",
    "team.role.research": "\u30EA\u30B5\u30FC\u30C1\u30E3\u30FC",
    "team.role.doc": "\u30C9\u30AD\u30E5\u30E1\u30F3\u30C8\u62C5\u5F53",
    "team.role.chore": "\u96D1\u52D9",
    "team.roles.held": "{role}: {agent}",
    "team.roles.set": "\u30D1\u30C3\u30AF\u304B\u3089\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u306E\u5F79\u5272\u3092\u8A2D\u5B9A",
    "team.roles.notHere": "\u3053\u306E\u30D1\u30C3\u30AF\u306F\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u306E\u5F79\u5272({roles})\u3092\u6307\u5B9A\u3057\u3066\u3044\u307E\u3059\u3002\u8A2D\u5B9A\u3055\u308C\u308B\u306E\u306F\u30C1\u30FC\u30E0\u304C\u4F5C\u6210\u3059\u308B\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u3060\u3051\u3067\u3059\u3002\u3053\u3053\u3067\u4F7F\u3046\u5834\u5408\u306F\u3001\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u306E\u8A2D\u5B9A\u3067\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    "team.variables.title": "\u4E00\u90E8\u306E\u30C6\u30AD\u30B9\u30C8\u306B\u30D7\u30EC\u30FC\u30B9\u30DB\u30EB\u30C0\u30FC\u304C\u6B8B\u308A\u307E\u3059",
    "team.variables.body": "\u30D1\u30C3\u30AF\u306B\u306F{names}\u3068\u66F8\u304B\u308C\u3066\u3044\u307E\u3059\u3002Timon\u304C\u57CB\u3081\u308B\u306E\u306F\u3001\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u306E\u540D\u524D\u3068\u30B9\u30E9\u30C3\u30B0\u3001\u30C1\u30FC\u30E0\u540D\u3001\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u540D\u3060\u3051\u3067\u3059\u3002\u3053\u308C\u3089\u306F\u66F8\u304B\u308C\u305F\u307E\u307E\u6B8B\u308A\u307E\u3059\u3002",
    "team.rolesSet": "\u8A2D\u5B9A\u3057\u305F\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u306E\u5F79\u5272: {roles}\u3002",
    "team.pipelines.title": "\u30D1\u30A4\u30D7\u30E9\u30A4\u30F3",
    "team.pipelines.off": "\u30AA\u30D5",
    "team.pipelines.open": "\u958B\u304F",
    "team.pipelines.hint": "\u30B9\u30B1\u30B8\u30E5\u30FC\u30EB\u306A\u3057\u3067\u4F5C\u6210\u3055\u308C\u307E\u3059\u3002\u5B9F\u884C\u3059\u308B\u307E\u3067\u4F55\u3082\u52D5\u304D\u307E\u305B\u3093\u3002",
    "export.leaves.roles": "\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u304C\u62C5\u3046\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u306E\u5F79\u5272",
    "export.leaves.pipelines": "\u30C1\u30FC\u30E0\u30D1\u30C3\u30AF\u304C\u4F5C\u6210\u3057\u305F\u30D1\u30A4\u30D7\u30E9\u30A4\u30F3",
    "export.leaves.none": "\u3053\u3053\u306B\u306F\u3042\u308A\u307E\u305B\u3093"
  },
  ko: {
    title: "\uC5D0\uC774\uC804\uD2B8 \uAC00\uC838\uC624\uAE30",
    intro: "Hermes, Grok Bot, \uB2E4\uB978 \uC5D0\uC774\uC804\uD2B8 \uB3C4\uAD6C \uB610\uB294 \uB2E4\uB978 Timon\uC5D0 \uC774\uBBF8 \uC788\uB294 \uC5D0\uC774\uC804\uD2B8\uB97C \uC774 Timon\uC73C\uB85C \uAC00\uC838\uC635\uB2C8\uB2E4. \uBB34\uC5C7\uC774 \uB9CC\uB4E4\uC5B4\uC9C0\uB294\uC9C0 \uAE30\uB85D\uB418\uAE30 \uC804\uC5D0 \uBCFC \uC218 \uC788\uC2B5\uB2C8\uB2E4.",
    open: "\uC5D0\uC774\uC804\uD2B8 \uAC00\uC838\uC624\uAE30",
    openOnboarding: "\uB2E4\uB978 \uACF3\uC5D0 \uC774\uBBF8 \uC5D0\uC774\uC804\uD2B8\uAC00 \uC788\uC2B5\uB2C8\uB2E4: \uAC00\uC838\uC624\uAE30",
    dialogDescription: "\uC5D0\uC774\uC804\uD2B8\uC758 \uCD9C\uCC98\uB97C \uACE0\uB974\uACE0 \uBBF8\uB9AC\uBCF4\uAE30\uB97C \uD655\uC778\uD55C \uB2E4\uC74C \uAC00\uC838\uC624\uC138\uC694.",
    "closeConfirm.title": "\uAC00\uC838\uC624\uAE30\uB97C \uB2EB\uC744\uAE4C\uC694?",
    "closeConfirm.body": "\uBCF4\uB0B8 \uC544\uCE74\uC774\uBE0C\uB294 \uD3D0\uAE30\uB418\uACE0 \uC544\uBB34\uAC83\uB3C4 \uAC00\uC838\uC624\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.",
    "closeConfirm.yes": "\uB2EB\uAE30",
    sources: "\uC5D0\uC774\uC804\uD2B8\uAC00 \uC5B4\uB514\uC5D0 \uC788\uB098\uC694?",
    noSource: "\uC544\uC9C1 \uC0AC\uC6A9\uD560 \uC218 \uC788\uB294 \uC18C\uC2A4\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4.",
    "timonSource.label": "Timon \uC5D0\uC774\uC804\uD2B8 \uC544\uCE74\uC774\uBE0C(.zip)",
    "timonSource.description": "\uB2E4\uB978 Timon\uC5D0\uC11C \uB0B4\uBCF4\uB0B8 \uC5D0\uC774\uC804\uD2B8: \uADF8\uCABD \uC5D0\uC774\uC804\uD2B8 \uD398\uC774\uC9C0\uC758 \uB0B4\uBCF4\uB0B4\uAE30 \uB610\uB294 timon agent export.",
    "markdownSource.label": "\uC5D0\uC774\uC804\uD2B8 \uD30C\uC77C(Markdown)",
    "markdownSource.description": "\uC5D0\uC774\uC804\uD2B8\uB9C8\uB2E4 .md \uD30C\uC77C \uD558\uB098: \uC774\uB984\uACFC \uC124\uBA85\uC774 \uB2F4\uAE34 \uD5E4\uB354, \uADF8\uB2E4\uC74C \uC9C0\uCE68. \uD30C\uC77C\uC774 \uC788\uB294 \uD3F4\uB354 \uB610\uB294 \uADF8 \uD3F4\uB354\uC758 .zip\uC744 \uC120\uD0DD\uD558\uC138\uC694.",
    "yamlSource.label": "\uC5D0\uC774\uC804\uD2B8 \uC815\uC758(YAML)",
    "yamlSource.description": "\uC5D0\uC774\uC804\uD2B8\uB9C8\uB2E4 \uD56D\uBAA9 \uD558\uB098(role, goal, backstory)\uAC00 \uC788\uB294 agents.yaml \uD30C\uC77C\uACFC, \uC788\uB2E4\uBA74 tasks.yaml. \uD30C\uC77C\uC774 \uC788\uB294 \uD3F4\uB354 \uB610\uB294 \uADF8 \uD3F4\uB354\uC758 .zip\uC744 \uC120\uD0DD\uD558\uC138\uC694.",
    pickZip: ".zip \uD30C\uC77C \uC120\uD0DD",
    folderHint: "\uC5D0\uC774\uC804\uD2B8 \uD30C\uC77C\uC740 \uD504\uB85C\uC81D\uD2B8\uB098 \uD648 \uD3F4\uB354 \uC548\uC758 agents\uB77C\uB294 \uC228\uAE40 \uD3F4\uB354\uC5D0 \uC788\uB294 \uACBD\uC6B0\uAC00 \uB9CE\uC2B5\uB2C8\uB2E4. \uD504\uB85C\uC81D\uD2B8\uB098 \uADF8 \uD3F4\uB354\uB97C \uC120\uD0DD\uD558\uC138\uC694(\uBCF4\uC774\uAC8C \uD558\uB824\uBA74 \uD3F4\uB354 \uD0D0\uC0C9\uAE30\uC5D0\uC11C \uC228\uAE40 \uD3F4\uB354\uB97C \uCF1C\uC138\uC694). \uC774 Timon\uC758 \uAD00\uB9AC\uC790\uB9CC \uC774 \uCEF4\uD4E8\uD130\uC758 \uD3F4\uB354\uB97C \uC77D\uC744 \uC218 \uC788\uC2B5\uB2C8\uB2E4. .zip\uC740 \uB204\uAD6C\uB098 \uBCF4\uB0BC \uC218 \uC788\uC2B5\uB2C8\uB2E4.",
    pickFolder: "\uD3F4\uB354 \uC120\uD0DD",
    readingFolder: "\uD3F4\uB354\uB97C \uC77D\uB294 \uC911\u2026",
    "folder.path": "\uD3F4\uB354: {path}",
    "folder.recognised": "\uC778\uC2DD\uB428({count})",
    "folder.passedOver": "\uAC74\uB108\uB700({count})",
    "folder.passedOverItem": "{path}: {reason}",
    "folder.empty": "\uC774 \uD3F4\uB354\uC5D0\uB294 \uC774 \uC18C\uC2A4\uAC00 \uC77D\uB294 \uD30C\uC77C\uC774 \uC5C6\uC2B5\uB2C8\uB2E4.",
    "folder.more": "\uD30C\uC77C {count}\uAC1C\uB294 \uBAA9\uB85D\uC5D0 \uC5C6\uC2B5\uB2C8\uB2E4.",
    "folder.nothing.markdown-agents": "\uC774 \uD3F4\uB354\uC5D0\uC11C \uC5D0\uC774\uC804\uD2B8 \uD30C\uC77C\uC744 \uCC3E\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4. \uCC3E\uC740 \uB300\uC0C1: \uC5D0\uC774\uC804\uD2B8\uC758 \uC774\uB984\uACFC \uC124\uBA85\uC744 \uB2F4\uC740 \uD5E4\uB354\uB85C \uC2DC\uC791\uD558\uB294 Markdown \uD30C\uC77C(.md). \uB2E4\uB978 \uD3F4\uB354\uB098 \uD30C\uC77C\uC774 \uC788\uB294 \uD504\uB85C\uC81D\uD2B8\uB97C \uC120\uD0DD\uD558\uC138\uC694.",
    "folder.nothing.yaml-agents": "\uC774 \uD3F4\uB354\uC5D0\uC11C \uC5D0\uC774\uC804\uD2B8 \uC815\uC758\uB97C \uCC3E\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4. \uCC3E\uC740 \uB300\uC0C1: \uC5D0\uC774\uC804\uD2B8\uB9C8\uB2E4 \uD56D\uBAA9 \uD558\uB098\uAC00 \uC788\uB294 agents.yaml(\uB610\uB294 agents.yml) \uD30C\uC77C. \uB2E4\uB978 \uD3F4\uB354\uB098 \uD30C\uC77C\uC774 \uC788\uB294 \uD504\uB85C\uC81D\uD2B8\uB97C \uC120\uD0DD\uD558\uC138\uC694.",
    "folder.pickerUnavailable": "\uC774 \uBC84\uC804\uC758 \uC571\uC5D0\uC11C\uB294 \uD3F4\uB354 \uD0D0\uC0C9\uAE30\uB97C \uC5F4 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. \uB300\uC2E0 \uD3F4\uB354\uC758 .zip\uC744 \uC120\uD0DD\uD558\uC138\uC694.",
    "folder.reason.not-agent-file": "\uC5D0\uC774\uC804\uD2B8 \uD5E4\uB354 \uC5C6\uC74C",
    "folder.reason.skill-file": "\uC5D0\uC774\uC804\uD2B8\uAC00 \uC544\uB2CC \uC2A4\uD0AC",
    "folder.reason.no-agents-file": "\uAC19\uC740 \uC704\uCE58\uC5D0 agents.yaml \uC5C6\uC74C",
    "folder.reason.blocked": "\uC2DC\uD06C\uB9BF \uB610\uB294 \uB3C4\uAD6C \uD3F4\uB354, \uC808\uB300 \uC77D\uC9C0 \uC54A\uC74C",
    "folder.reason.link": "\uB9C1\uD06C, \uC808\uB300 \uB530\uB77C\uAC00\uC9C0 \uC54A\uC74C",
    "folder.reason.hard-link": "\uC774\uB984\uC774 \uC5EC\uB7EC \uAC1C\uC778 \uD30C\uC77C, \uC77D\uC9C0 \uC54A\uC74C",
    "folder.reason.special": "\uC77C\uBC18 \uD30C\uC77C\uC774 \uC544\uB2D8",
    "folder.reason.nested-archive": "\uC544\uCE74\uC774\uBE0C, \uC808\uB300 \uC5F4\uC9C0 \uC54A\uC74C",
    "folder.reason.unportable-name": "Windows \uB514\uC2A4\uD06C\uC5D0 \uC800\uC7A5\uD560 \uC218 \uC5C6\uB294 \uC774\uB984",
    "folder.reason.too-large": "\uB108\uBB34 \uCEE4\uC11C \uC77D\uC744 \uC218 \uC5C6\uC74C",
    "folder.reason.skill-too-large": "\uC2A4\uD0AC\uC774 \uB108\uBB34 \uCEE4\uC11C \uC77D\uC744 \uC218 \uC5C6\uC74C",
    "folder.reason.case-collision": "\uB300\uC18C\uBB38\uC790\uB9CC \uB2E4\uB978 \uC774\uB984",
    "errors.folder.not_found": "\uC774 \uD3F4\uB354\uB294 Timon\uC744 \uC2E4\uD589\uD558\uB294 \uCEF4\uD4E8\uD130\uC5D0 \uB354 \uC774\uC0C1 \uC5C6\uAC70\uB098 \uD3F4\uB354\uAC00 \uC544\uB2D9\uB2C8\uB2E4.",
    "errors.folder.forbidden": "\uC774 Timon\uC758 \uAD00\uB9AC\uC790\uB9CC \uC774 \uCEF4\uD4E8\uD130\uC758 \uD3F4\uB354\uB97C \uC77D\uC744 \uC218 \uC788\uC2B5\uB2C8\uB2E4. \uB300\uC2E0 \uD3F4\uB354\uC758 .zip\uC744 \uBCF4\uB0B4\uC138\uC694.",
    "errors.folder.too_large": "\uC774 \uD3F4\uB354\uC5D0\uB294 \uD30C\uC77C\uC774 \uB108\uBB34 \uB9CE\uC544 \uC77D\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. \uB514\uC2A4\uD06C \uC804\uCCB4\uAC00 \uC544\uB2C8\uB77C \uC5D0\uC774\uC804\uD2B8\uAC00 \uC788\uB294 \uD3F4\uB354\uB97C \uC120\uD0DD\uD558\uC138\uC694.",
    "errors.folder.archive_changed": "\uC77D\uB294 \uB3D9\uC548 \uC774 \uD3F4\uB354\uC758 \uD30C\uC77C\uC774 \uBCC0\uACBD\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uC138\uC694.",
    staging: "\uC544\uCE74\uC774\uBE0C\uB97C \uBCF4\uB0B4\uB294 \uC911\u2026",
    previewing: "\uC544\uCE74\uC774\uBE0C\uB97C \uC77D\uB294 \uC911\u2026",
    applying: "\uAC00\uC838\uC624\uB294 \uC911\u2026",
    "hermesSource.label": "Timon\uC744 \uC2E4\uD589\uD558\uB294 \uCEF4\uD4E8\uD130\uC758 Hermes",
    "hermesSource.description": "{label}\uC5D0\uC11C \uCC3E\uC558\uC2B5\uB2C8\uB2E4. \uAC00\uC838\uC62C \uD504\uB85C\uD544\uC744 \uC120\uD0DD\uD558\uC138\uC694. \uBA3C\uC800 \uB0B4\uBCF4\uB0BC \uD544\uC694\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4.",
    "hermesSource.profiles": "Hermes \uD504\uB85C\uD544",
    "hermesSource.import": "Hermes\uC5D0\uC11C \uAC00\uC838\uC624\uAE30",
    "errors.hermes.not_found": "Hermes \uB610\uB294 \uC774 \uD504\uB85C\uD544 \uC911 \uD558\uB098\uAC00 Timon\uC744 \uC2E4\uD589\uD558\uB294 \uCEF4\uD4E8\uD130\uC5D0 \uB354 \uC774\uC0C1 \uC5C6\uC2B5\uB2C8\uB2E4.",
    "errors.hermes.too_large": "\uC774 Hermes \uD504\uB85C\uD544\uC740 \uB108\uBB34 \uCEE4\uC11C \uAC00\uC838\uC62C \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.",
    "errors.hermes.archive_changed": "\uC77D\uB294 \uB3D9\uC548 Hermes\uAC00 \uD30C\uC77C\uC744 \uBCC0\uACBD\uD588\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uC138\uC694.",
    "preview.title": "\uBBF8\uB9AC\uBCF4\uAE30",
    "preview.archive": "{size} \uC544\uCE74\uC774\uBE0C, {time}\uAE4C\uC9C0 \uBCF4\uAD00\uB429\uB2C8\uB2E4.",
    "preview.notReady": "\uAC00\uC838\uC624\uAE30 \uC5D4\uC9C4\uC774 \uC544\uC9C1 \uC124\uCE58\uB418\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4. \uC544\uCE74\uC774\uBE0C\uB294 \uBC1B\uC558\uC9C0\uB9CC \uC9C0\uAE08\uC740 \uC77D\uAC70\uB098 \uAC00\uC838\uC62C \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.",
    "preview.empty": "\uC774 \uC544\uCE74\uC774\uBE0C\uC5D0\uB294 \uAC00\uC838\uC62C \uC5D0\uC774\uC804\uD2B8\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4.",
    "preview.count": "\uC5D0\uC774\uC804\uD2B8 {count}\uAC1C\uB97C \uCC3E\uC558\uC2B5\uB2C8\uB2E4.",
    "preview.refresh": "\uBBF8\uB9AC\uBCF4\uAE30 \uC5C5\uB370\uC774\uD2B8",
    "preview.back": "\uCC98\uC74C\uBD80\uD130 \uB2E4\uC2DC",
    "preview.apply": "\uC5D0\uC774\uC804\uD2B8 {count}\uAC1C \uAC00\uC838\uC624\uAE30",
    "preview.warnings": "\uAC00\uC838\uC624\uAE30 \uC804\uC5D0 \uC54C\uC544\uB458 \uC810",
    "action.create": "\uC0C8\uB85C \uB9CC\uB4E4\uAE30",
    "action.update": "\uC774\uC804 \uAC00\uC838\uC624\uAE30\uB97C \uB300\uCCB4",
    "action.skip": "\uAC74\uB108\uB700",
    "agent.include": "\uC774 \uC5D0\uC774\uC804\uD2B8 \uAC00\uC838\uC624\uAE30",
    "agent.from": "\uC6D0\uB798 \uC774\uB984: {name}",
    "agent.name": "Timon\uC5D0\uC11C\uC758 \uC774\uB984",
    "agent.role": "\uC5ED\uD560",
    "agent.project": "\uD504\uB85C\uC81D\uD2B8",
    "agent.projectNone": "\uD504\uB85C\uC81D\uD2B8 \uC5C6\uC74C(\uBD07)",
    "agent.projectUnknown": "{slug}(\uC774 Timon\uC5D0 \uC5C6\uC74C)",
    "agent.cwd": "\uC791\uC5C5 \uD3F4\uB354",
    "agent.cwdNone": "\uC5C6\uC74C",
    "agent.cwdMissing": "\uC774 \uD3F4\uB354\uB294 \uC774 \uCEF4\uD4E8\uD130\uC5D0 \uC5C6\uC2B5\uB2C8\uB2E4. \uB2E4\uB978 \uD3F4\uB354\uB97C \uC120\uD0DD\uD558\uAC70\uB098 \uBE44\uC6CC \uB450\uC138\uC694.",
    "agent.cwdSuggested": "\uC6D0\uBCF8\uC758 \uD3F4\uB354\uAC00 \uC5EC\uAE30\uC5D0\uB294 \uC5C6\uC2B5\uB2C8\uB2E4. \uBE44\uC2B7\uD55C \uD3F4\uB354: {path}",
    "agent.cwdUse": "\uC774 \uD3F4\uB354 \uC0AC\uC6A9",
    "agent.elements": "\uAC00\uC838\uC62C \uD56D\uBAA9",
    "agent.routinesActive": "\uC6D0\uBCF8\uC5D0\uC11C \uC2E4\uD589 \uC911\uC778 \uB8E8\uD2F4 {count}\uAC1C\uB97C \uD65C\uC131 \uC0C1\uD0DC\uB85C \uC720\uC9C0",
    "agent.routinesActiveHint": "\uAE30\uBCF8\uAC12\uC740 \uAEBC\uC9D0: \uD65C\uC131 \uB8E8\uD2F4\uC740 \uC77C\uC815\uC5D0 \uB530\uB77C \uC2A4\uC2A4\uB85C \uC791\uC5C5\uC744 \uC2DC\uC791\uD569\uB2C8\uB2E4. \uBA3C\uC800 \uB8E8\uD2F4\uC744 \uD655\uC778\uD558\uB824\uBA74 \uAEBC \uB450\uC138\uC694.",
    "role.research": "\uC870\uC0AC",
    "role.coder": "\uCF54\uB4DC",
    "role.reviewer": "\uB9AC\uBDF0",
    "role.merger": "\uBCD1\uD569",
    "role.librarian": "\uBB38\uC11C",
    "role.ops": "\uC6B4\uC601",
    "element.soul": "\uC815\uCCB4\uC131(SOUL)",
    "element.memory": "\uBA54\uBAA8\uB9AC",
    "element.skills": "\uC2A4\uD0AC",
    "element.mcp": "MCP \uC11C\uBC84",
    "element.routines": "\uB8E8\uD2F4",
    "element.team": "\uD300",
    elementCount: "{label} \xB7 {count}",
    "confirm.title": "\uC5D0\uC774\uC804\uD2B8 {count}\uAC1C\uB97C \uAC00\uC838\uC62C\uAE4C\uC694?",
    "confirm.body": "\uC120\uD0DD\uD55C \uB0B4\uC6A9\uC73C\uB85C Timon\uC5D0 \uC5D0\uC774\uC804\uD2B8\uAC00 \uB9CC\uB4E4\uC5B4\uC9D1\uB2C8\uB2E4.",
    "confirm.bodyUpdate": "\uADF8\uC911 {updated}\uAC1C\uB294 \uAC19\uC740 \uC5D0\uC774\uC804\uD2B8\uC758 \uC774\uC804 \uAC00\uC838\uC624\uAE30\uB97C \uB300\uCCB4\uD569\uB2C8\uB2E4.",
    "confirm.yes": "\uAC00\uC838\uC624\uAE30",
    "result.title": "\uAC00\uC838\uC624\uAE30 \uC644\uB8CC",
    "result.created": "\uC0DD\uC131\uB428",
    "result.updated": "\uC5C5\uB370\uC774\uD2B8\uB428",
    "result.skipped": "\uAC74\uB108\uB700",
    "result.failed": "\uC2E4\uD328, \uB0A8\uC740 \uAC83 \uC5C6\uC74C",
    "result.summary": "{ok}\uAC1C \uAC00\uC838\uC634, {failed}\uAC1C \uC2E4\uD328.",
    "result.again": "\uC5D0\uC774\uC804\uD2B8 \uB354 \uAC00\uC838\uC624\uAE30",
    "result.done": "\uC644\uB8CC",
    "errors.unauthorized": "\uC5D0\uC774\uC804\uD2B8\uB97C \uAC00\uC838\uC624\uB824\uBA74 \uB85C\uADF8\uC778\uD558\uC138\uC694.",
    "errors.forbidden": "\uB0B4 \uACC4\uC815\uC5D0\uB294 \uC5D0\uC774\uC804\uD2B8\uB97C \uB9CC\uB4E4 \uAD8C\uD55C\uC774 \uC5C6\uC2B5\uB2C8\uB2E4.",
    "errors.invalid": "\uC694\uCCAD \uD615\uC2DD\uC774 \uC798\uBABB\uB418\uC5B4 \uAC70\uBD80\uB418\uC5C8\uC2B5\uB2C8\uB2E4.",
    "errors.unsupported_media_type": ".zip \uC544\uCE74\uC774\uBE0C\uB9CC \uBCF4\uB0BC \uC218 \uC788\uC2B5\uB2C8\uB2E4.",
    "errors.not_a_zip": "\uC774 \uD30C\uC77C\uC740 zip \uC544\uCE74\uC774\uBE0C\uAC00 \uC544\uB2D9\uB2C8\uB2E4.",
    "errors.empty": "\uC774 \uD30C\uC77C\uC740 \uBE44\uC5B4 \uC788\uC2B5\uB2C8\uB2E4.",
    "errors.too_large": "\uC544\uCE74\uC774\uBE0C\uAC00 {size} MiB\uBCF4\uB2E4 \uD07D\uB2C8\uB2E4.",
    "errors.too_many": "\uB300\uAE30 \uC911\uC778 \uAC00\uC838\uC624\uAE30\uAC00 \uB108\uBB34 \uB9CE\uC2B5\uB2C8\uB2E4. \uD558\uB098\uB97C \uB9C8\uCE58\uAC70\uB098 \uB2EB\uC740 \uB2E4\uC74C \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uC138\uC694.",
    "errors.not_found": "\uC774 \uC544\uCE74\uC774\uBE0C\uB294 \uB9CC\uB8CC\uB418\uC5C8\uAC70\uB098 \uC774\uBBF8 \uC0AC\uC6A9\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uBCF4\uB0B4\uC138\uC694.",
    "errors.archive_changed": "\uBCF4\uB0B8 \uB4A4\uC5D0 \uC544\uCE74\uC774\uBE0C\uAC00 \uBCC0\uACBD\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uBCF4\uB0B4\uC138\uC694.",
    "errors.not_implemented": "\uAC00\uC838\uC624\uAE30 \uC5D4\uC9C4\uC774 \uC544\uC9C1 \uC124\uCE58\uB418\uC9C0 \uC54A\uC544 \uC544\uBB34\uAC83\uB3C4 \uAC00\uC838\uC624\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4.",
    "errors.internal": "\uB370\uBAAC \uCABD\uC5D0\uC11C \uAC00\uC838\uC624\uAE30\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4.",
    "errors.network": "\uB370\uBAAC\uC774 \uC751\uB2F5\uD558\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uC138\uC694.",
    "errors.uploadUnavailable": "\uBE0C\uB77C\uC6B0\uC800\uC5D0\uC11C \uC544\uCE74\uC774\uBE0C\uB97C \uBCF4\uB0B4\uB294 \uAE30\uB2A5\uC740 \uC774 \uBC84\uC804\uC758 Timon\uC5D0\uC11C \uC544\uC9C1 \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.",
    "errors.invalid_manifest": "\uC774 \uC544\uCE74\uC774\uBE0C\uC5D0\uB294 Timon\uC774 \uC77D\uC744 \uC218 \uC788\uB294 \uC5D0\uC774\uC804\uD2B8\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4. \uC5D0\uC774\uC804\uD2B8 \uB0B4\uBCF4\uB0B4\uAE30 \uD30C\uC77C\uC778\uC9C0 \uD655\uC778\uD558\uC138\uC694.",
    "otherAgentSource.label": "Grok Bot, Hermes \uB610\uB294 \uB2E4\uB978 \uC5D0\uC774\uC804\uD2B8",
    "otherAgentSource.description": 'Timon\uC758 \uB0B4\uBCF4\uB0B4\uAE30 \uC2A4\uD0AC\uC744 \uBCF5\uC0AC\uD574 \uB2E4\uB978 \uC5D0\uC774\uC804\uD2B8(Hermes, Grok Bot\u2026)\uC5D0 \uBD99\uC5EC \uB123\uACE0 timon-export\uB77C\uB294 \uC774\uB984\uC758 \uC2A4\uD0AC\uB85C \uC800\uC7A5\uD574 \uB2EC\uB77C\uACE0 \uD558\uC138\uC694. \uADF8\uB7F0 \uB2E4\uC74C "\uB0B4 \uC5D0\uC774\uC804\uD2B8\uB97C Timon\uC6A9\uC73C\uB85C \uB0B4\uBCF4\uB0B4 \uC918"\uB77C\uACE0 \uC694\uCCAD\uD558\uACE0, \uB9CC\uB4E4\uC5B4\uC9C4 .zip\uC744 \uC120\uD0DD\uD558\uC138\uC694.',
    "otherAgentSource.copySkill": "\uB0B4\uBCF4\uB0B4\uAE30 \uC2A4\uD0AC \uBCF5\uC0AC",
    "otherAgentSource.skillCopied": "\uBCF5\uC0AC\uB428",
    "otherAgentSource.copyFailed": "\uB0B4\uBCF4\uB0B4\uAE30 \uC2A4\uD0AC\uC744 \uBCF5\uC0AC\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. \uB85C\uADF8\uC778\uD588\uB294\uC9C0 \uD655\uC778\uD55C \uB2E4\uC74C \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uC138\uC694.",
    "export.open": "\uB0B4\uBCF4\uB0B4\uAE30",
    "export.title": "\uC5D0\uC774\uC804\uD2B8 \uB0B4\uBCF4\uB0B4\uAE30",
    "export.description": "\uB2E4\uB978 Timon\uC73C\uB85C \uC62E\uAE38 \uC5D0\uC774\uC804\uD2B8\uB97C \uC120\uD0DD\uD558\uC138\uC694. \uADF8\uCABD\uC5D0\uC11C \uAC00\uC838\uC62C .zip\uC744 \uBC1B\uC2B5\uB2C8\uB2E4.",
    "export.loading": "\uC5D0\uC774\uC804\uD2B8\uB97C \uBD88\uB7EC\uC624\uB294 \uC911\u2026",
    "export.empty": "\uB0B4\uBCF4\uB0BC \uC5D0\uC774\uC804\uD2B8\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4.",
    "export.all": "\uBAA8\uB4E0 \uC5D0\uC774\uC804\uD2B8({count})",
    "export.secrets": "\uC2DC\uD06C\uB9BF, \uB300\uD654, \uB85C\uADF8\uB294 \uC544\uCE74\uC774\uBE0C\uC5D0 \uC5C6\uC2B5\uB2C8\uB2E4. \uC2DC\uD06C\uB9BF\uC758 \uC774\uB984\uB9CC \uB4E4\uC5B4 \uC788\uC73C\uBA70 \uC62E\uAE34 \uACF3\uC5D0\uC11C \uB2E4\uC2DC \uC785\uB825\uD574\uC57C \uD569\uB2C8\uB2E4.",
    "export.tooMany": "\uC544\uCE74\uC774\uBE0C \uD558\uB098\uC5D0\uB294 \uC5D0\uC774\uC804\uD2B8\uAC00 \uCD5C\uB300 {max}\uAC1C\uAE4C\uC9C0 \uB4E4\uC5B4\uAC11\uB2C8\uB2E4. \uC5EC\uB7EC \uBC88\uC5D0 \uB098\uB220 \uB0B4\uBCF4\uB0B4\uC138\uC694.",
    "export.run": "\uC5D0\uC774\uC804\uD2B8 {count}\uAC1C \uB0B4\uBCF4\uB0B4\uAE30",
    "export.running": "\uB0B4\uBCF4\uB0B4\uB294 \uC911\u2026",
    "export.done": "\uC5D0\uC774\uC804\uD2B8 {count}\uAC1C\uB97C \uB0B4\uBCF4\uB0C8\uC2B5\uB2C8\uB2E4. \uC544\uCE74\uC774\uBE0C\uB294 \uB2E4\uC6B4\uB85C\uB4DC \uD3F4\uB354\uC5D0 \uC788\uC2B5\uB2C8\uB2E4.",
    "export.errors.unauthorized": "\uC5D0\uC774\uC804\uD2B8\uB97C \uB0B4\uBCF4\uB0B4\uB824\uBA74 \uB85C\uADF8\uC778\uD558\uC138\uC694.",
    "export.errors.forbidden": "\uB0B4 \uACC4\uC815\uC5D0\uB294 \uC5D0\uC774\uC804\uD2B8\uB97C \uC77D\uC744 \uAD8C\uD55C\uC774 \uC5C6\uC2B5\uB2C8\uB2E4.",
    "export.errors.invalid": "\uC694\uCCAD \uD615\uC2DD\uC774 \uC798\uBABB\uB418\uC5B4 \uAC70\uBD80\uB418\uC5C8\uC2B5\uB2C8\uB2E4.",
    "export.errors.not_found": "\uC120\uD0DD\uD55C \uC5D0\uC774\uC804\uD2B8 \uC911 \uD558\uB098\uAC00 \uB354 \uC774\uC0C1 \uC5C6\uC2B5\uB2C8\uB2E4. \uBAA9\uB85D\uC744 \uB2E4\uC2DC \uC5EC\uC138\uC694.",
    "export.errors.too_many": "\uC544\uCE74\uC774\uBE0C \uD558\uB098\uC5D0\uB294 \uC5D0\uC774\uC804\uD2B8\uAC00 \uCD5C\uB300 100\uAC1C\uAE4C\uC9C0 \uB4E4\uC5B4\uAC11\uB2C8\uB2E4. \uC5EC\uB7EC \uBC88\uC5D0 \uB098\uB220 \uB0B4\uBCF4\uB0B4\uC138\uC694.",
    "export.errors.too_large": "\uC774 \uC5D0\uC774\uC804\uD2B8\uB4E4\uC740 \uC544\uCE74\uC774\uBE0C \uD558\uB098\uC5D0 \uB4E4\uC5B4\uAC00\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uC5EC\uB7EC \uBC88\uC5D0 \uB098\uB220 \uB0B4\uBCF4\uB0B4\uC138\uC694.",
    "export.errors.unavailable": "\uC774 Timon\uC5D0\uC11C\uB294 \uB0B4\uBCF4\uB0B4\uAE30\uB97C \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.",
    "export.errors.network": "\uB370\uBAAC\uC774 \uC751\uB2F5\uD558\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uC138\uC694.",
    "export.one": "\uB0B4\uBCF4\uB0B4\uAE30",
    "export.failed": "{name}\uC744(\uB97C) \uB0B4\uBCF4\uB0BC \uC218 \uC5C6\uC2B5\uB2C8\uB2E4",
    "export.ok": "\uD655\uC778",
    openIcon: "\uC5D0\uC774\uC804\uD2B8 \uAC00\uC838\uC624\uAE30",
    "errors.already_installed": "\uC774 \uD300\uC740 \uC774\uBBF8 \uC124\uCE58\uB418\uC5B4 \uC788\uC2B5\uB2C8\uB2E4.",
    "addTeam.open": "\uD300 \uCD94\uAC00",
    "addTeam.fromFile": "\uD300 \uD329 \uC124\uCE58(.zip)\u2026",
    "addTeam.fromFileHint": "\uD50C\uB7EC\uADF8\uC778\uC744 \uC5FD\uB2C8\uB2E4. \uC124\uCE58\uC5D0\uC11C \uD30C\uC77C\uC744 \uBC1B\uC2B5\uB2C8\uB2E4",
    "addTeam.installed": "\uC774\uBBF8 \uC124\uCE58\uB41C \uD300",
    "addTeam.installedHint": "\uD65C\uC131\uD654\uB41C \uD300 \uD329\uC744 \uACE8\uB77C \uC124\uCE58\uD558\uC138\uC694",
    "team.title": "{name} \uCD94\uAC00",
    "team.description": "\uD300\uC744 \uB458 \uACF3\uC744 \uACE0\uB974\uACE0 \uAC01 \uC5D0\uC774\uC804\uD2B8\uB97C \uD655\uC778\uD55C \uB2E4\uC74C \uC124\uCE58\uD558\uC138\uC694. \uC124\uCE58\uB97C \uD074\uB9AD\uD558\uAE30 \uC804\uC5D0\uB294 \uC544\uBB34\uAC83\uB3C4 \uAE30\uB85D\uB418\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.",
    "team.loading": "\uD300\uC744 \uC77D\uB294 \uC911\u2026",
    "team.steps": "\uB2E8\uACC4",
    "team.step.where": "\uC704\uCE58",
    "team.step.agents": "\uC5D0\uC774\uC804\uD2B8",
    "team.step.done": "\uC644\uB8CC",
    "team.where.project": "\uAE30\uC874 \uD504\uB85C\uC81D\uD2B8",
    "team.where.projectHint": "\uC5D0\uC774\uC804\uD2B8\uAC00 \uD504\uB85C\uC81D\uD2B8 \uD3F4\uB354\uC5D0\uC11C \uC791\uC5C5\uD558\uACE0 \uADF8 \uD300\uC5D0 \uD45C\uC2DC\uB429\uB2C8\uB2E4.",
    "team.where.projectNone": "\uB0B4 \uACC4\uC815\uC5D0\uC11C \uBCFC \uC218 \uC788\uB294 \uD504\uB85C\uC81D\uD2B8\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4. \uB2E4\uB978 \uC704\uCE58\uB97C \uC120\uD0DD\uD558\uC138\uC694.",
    "team.where.newProject": "\uC0C8 \uD504\uB85C\uC81D\uD2B8",
    "team.where.newProjectHint": "\uC774\uB984\uC744 \uC815\uD558\uACE0 \uC774 \uCEF4\uD4E8\uD130\uC5D0 \uC774\uBBF8 \uC788\uB294 \uD3F4\uB354\uB97C \uC120\uD0DD\uD558\uC138\uC694.",
    "team.where.name": "\uD504\uB85C\uC81D\uD2B8 \uC774\uB984",
    "team.where.cwd": "\uD3F4\uB354(\uC120\uD0DD \uC0AC\uD56D)",
    "team.where.cwdPlaceholder": "\uC774 \uCEF4\uD4E8\uD130\uC5D0 \uC774\uBBF8 \uC788\uB294 \uD3F4\uB354",
    "team.where.workspace": "\uC6CC\uD06C\uC2A4\uD398\uC774\uC2A4",
    "team.where.workspaceHint": "\uC9C0\uC815\uD55C \uC6CC\uD06C\uC2A4\uD398\uC774\uC2A4 \uC548\uC5D0 \uD3F4\uB354 \uC5C6\uC774 \uB9CC\uB4DC\uB294 \uB3C5\uB9BD \uD504\uB85C\uC81D\uD2B8\uC785\uB2C8\uB2E4.",
    "team.where.workspaceName": "\uC6CC\uD06C\uC2A4\uD398\uC774\uC2A4",
    "team.where.prefix": "\uC774\uB984\uC5D0 \uC811\uB450\uC0AC {prefix}\uC774(\uAC00) \uBD99\uC5B4, \uAC19\uC740 \uD329\uC758 \uB2E4\uB978 \uC124\uCE58\uC640 \uC808\uB300 \uCDA9\uB3CC\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.",
    "team.cancel": "\uCDE8\uC18C",
    "team.next": "\uB2E4\uC74C",
    "team.back": "\uB4A4\uB85C",
    "team.memories": "\uC5D0\uC774\uC804\uD2B8\uC758 \uBA54\uBAA8\uB9AC \uAC00\uC838\uC624\uAE30(\uD56D\uBAA9 {count}\uAC1C)",
    "team.memoriesHint": "\uC81C\uC791\uC790\uC758 \uC5D0\uC774\uC804\uD2B8\uAC00 \uBC30\uC6B4 \uB0B4\uC6A9\uC785\uB2C8\uB2E4. \uAE30\uBCF8\uAC12\uC740 \uCF1C\uC9D0: \uC124\uC815 \u203A \uC5D0\uC774\uC804\uD2B8 \uAC00\uC838\uC624\uAE30 \u203A \uAE30\uBCF8\uC801\uC73C\uB85C \uBA54\uBAA8\uB9AC \uAC00\uC838\uC624\uAE30.",
    "team.count": "\uD329\uC5D0 \uC5D0\uC774\uC804\uD2B8 {count}\uAC1C\uAC00 \uC788\uC2B5\uB2C8\uB2E4.",
    "team.createdOff": "MCP \uC11C\uBC84\uC640 \uB8E8\uD2F4\uC740 \uAEBC\uC9C4 \uC0C1\uD0DC\uB85C \uB9CC\uB4E4\uC5B4\uC9D1\uB2C8\uB2E4. \uB0B4\uC6A9\uC744 \uC77D\uC740 \uB2E4\uC74C \uC5D0\uC774\uC804\uD2B8\uC5D0\uC11C \uCF1C\uC138\uC694.",
    "team.refresh": "\uBBF8\uB9AC\uBCF4\uAE30 \uC5C5\uB370\uC774\uD2B8",
    "team.install": "\uC5D0\uC774\uC804\uD2B8 {count}\uAC1C \uC124\uCE58",
    "team.installed": "{name} \uC124\uCE58\uB428: \uC5D0\uC774\uC804\uD2B8 {count}\uAC1C",
    "team.installedIn": "{project}\uC5D0 \uC788\uC74C",
    "team.leftOut": "{count}\uAC1C \uC81C\uC678\uB428",
    "team.leftToDo": "\uB0A8\uC740 \uD560 \uC77C",
    "team.todo.secret": "{secret}\uC744(\uB97C) \uC81C\uACF5\uD558\uC138\uC694: {agent}\uC5D0 \uD544\uC694\uD569\uB2C8\uB2E4.",
    "team.todo.mcp": "\uB0B4\uC6A9\uC744 \uC77D\uC740 \uB2E4\uC74C {agent}\uC758 MCP \uC11C\uBC84({count})\uB97C \uCF1C\uC138\uC694.",
    "team.todo.routine": "\uC6D0\uD55C\uB2E4\uBA74 {agent}\uC758 \uB8E8\uD2F4({count})\uC744 \uCF1C\uC138\uC694.",
    "team.todo.vault": "\uBCF4\uAD00\uC18C\uC5D0 \uCD94\uAC00",
    "team.todo.open": "{agent} \uC5F4\uAE30",
    "team.nothingLeft": "\uB0A8\uC740 \uD560 \uC77C\uC774 \uC5C6\uC2B5\uB2C8\uB2E4. \uD300\uC774 \uC900\uBE44\uB418\uC5C8\uC2B5\uB2C8\uB2E4.",
    "team.done": "\uC644\uB8CC",
    "team.show": "\uD300 \uD45C\uC2DC",
    "team.already": "{name}\uC740(\uB294) \uC774\uBBF8 \uC124\uCE58\uB418\uC5B4 \uC788\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uD65C\uC131\uD654\uD574\uB3C4 \uC544\uBB34\uAC83\uB3C4 \uC124\uCE58\uB418\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.",
    "team.another": "\uB2E4\uB978 \uD504\uB85C\uC81D\uD2B8\uC5D0 \uC124\uCE58",
    "team.retry": "\uB2E4\uC2DC \uC2DC\uB3C4",
    "team.errors.unavailable": "\uC9C0\uAE08\uC740 \uD300 \uD329\uC744 \uC77D\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. \uC544\uC9C1 \uD65C\uC131\uD654\uB418\uC5B4 \uC788\uB294\uC9C0 \uD655\uC778\uD55C \uB2E4\uC74C \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uC138\uC694.",
    "export.kind": "\uB0B4\uBCF4\uB0BC \uD56D\uBAA9",
    "export.kind.archive": "\uC5D0\uC774\uC804\uD2B8 \uC544\uCE74\uC774\uBE0C",
    "export.kind.pack": "\uD300 \uD329",
    "export.packDescription": "\uD300 \uD329\uC5D0 \uB123\uC744 \uC5D0\uC774\uC804\uD2B8\uB97C \uC120\uD0DD\uD558\uC138\uC694. \uD50C\uB7EC\uADF8\uC778\uCC98\uB7FC \uC124\uCE58\uB418\uB294 .zip\uC744 \uBC1B\uC2B5\uB2C8\uB2E4.",
    "export.pack.name": "\uD329 \uC774\uB984",
    "export.pack.version": "\uBC84\uC804",
    "export.pack.invalid": "\uD329\uC5D0 \uAE00\uC790\uB098 \uC22B\uC790 3\uC790 \uC774\uC0C1\uC758 \uC774\uB984\uACFC 1.0.0 \uAC19\uC740 \uBC84\uC804\uC744 \uC9C0\uC815\uD558\uC138\uC694.",
    "export.leaves.title": "\uC774 \uCEF4\uD4E8\uD130\uC5D0\uC11C \uB098\uAC00\uB294 \uAC83",
    "export.leaves.included": "\uD3EC\uD568\uB428",
    "export.leaves.never": "\uC808\uB300 \uD3EC\uD568 \uC548 \uB428",
    "export.leaves.base": "\uC815\uCCB4\uC131(SOUL.md), \uC9C0\uCE68, \uD14D\uC2A4\uD2B8\uB85C \uB41C \uC2A4\uD0AC, \uC5ED\uD560",
    "export.leaves.paths": "\uC791\uC5C5 \uD3F4\uB354\uC640 \uC808\uB300 \uACBD\uB85C",
    "export.leaves.history": "\uB300\uD654 \uAE30\uB85D",
    "export.leaves.memories": "\uBA54\uBAA8\uB9AC",
    "export.leaves.memoriesHint": "\uC124\uC815\uC758 \uAE30\uBCF8\uAC12",
    "export.leaves.docs": "USER.md\uC640 SOUL.md \uC774\uC678\uC758 \uC815\uCCB4\uC131 \uBB38\uC11C",
    "export.leaves.secretNames": "\uC5D0\uC774\uC804\uD2B8\uAC00 \uC0AC\uC6A9\uD558\uB294 \uC2DC\uD06C\uB9BF\uC758 \uC774\uB984",
    "export.leaves.footer": "\uC2DC\uD06C\uB9BF \uAC12\uC740 \uC808\uB300 \uB098\uAC00\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uD329\uC740 \uC11C\uBA85\uB418\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4. \uB110\uB9AC \uACF5\uC720\uD558\uAE30 \uC804\uC5D0 timon plugin sign \uBA85\uB839\uC73C\uB85C \uC11C\uBA85\uD558\uC138\uC694.",
    "export.leaves.scrubbed": "\uD14D\uC2A4\uD2B8\uC5D0\uC11C \uB300\uCCB4\uB428: \uACBD\uB85C {paths}\uAC1C, \uC774\uBA54\uC77C \uC8FC\uC18C {emails}\uAC1C, \uD1A0\uD070 {tokens}\uAC1C.",
    "export.leaves.loading": "\uD329\uC758 \uB0B4\uC6A9\uC744 \uD655\uC778\uD558\uB294 \uC911\u2026",
    "export.pack.run": "\uC5D0\uC774\uC804\uD2B8 {count}\uAC1C\uB97C \uD329\uC73C\uB85C \uB0B4\uBCF4\uB0B4\uAE30",
    "export.pack.done": "\uD300 \uD329\uC744 \uB0B4\uBCF4\uB0C8\uC2B5\uB2C8\uB2E4: {file}\uC740(\uB294) \uB2E4\uC6B4\uB85C\uB4DC \uD3F4\uB354\uC5D0 \uC788\uC2B5\uB2C8\uB2E4.",
    "team.role.code": "\uCF54\uB354",
    "team.role.review": "\uB9AC\uBDF0\uC5B4",
    "team.role.merge": "\uBCD1\uD569 \uB2F4\uB2F9",
    "team.role.research": "\uC870\uC0AC \uB2F4\uB2F9",
    "team.role.doc": "\uBB38\uC11C \uC791\uC131\uC790",
    "team.role.chore": "\uC7A1\uBB34",
    "team.roles.held": "{role}: {agent}",
    "team.roles.set": "\uD329\uC5D0\uC11C \uD504\uB85C\uC81D\uD2B8 \uC5ED\uD560 \uC124\uC815",
    "team.roles.notHere": "\uC774 \uD329\uC740 \uD504\uB85C\uC81D\uD2B8 \uC5ED\uD560({roles})\uC744 \uC9C0\uC815\uD569\uB2C8\uB2E4. \uD300\uC774 \uB9CC\uB4DC\uB294 \uD504\uB85C\uC81D\uD2B8\uC5D0\uB9CC \uC124\uC815\uB429\uB2C8\uB2E4. \uC5EC\uAE30\uC11C \uC6D0\uD55C\uB2E4\uBA74 \uD504\uB85C\uC81D\uD2B8 \uC124\uC815\uC5D0\uC11C \uC9C0\uC815\uD558\uC138\uC694.",
    "team.variables.title": "\uC77C\uBD80 \uD14D\uC2A4\uD2B8\uC5D0 \uC790\uB9AC \uD45C\uC2DC\uC790\uAC00 \uB0A8\uC2B5\uB2C8\uB2E4",
    "team.variables.body": "\uD329\uC5D0\uB294 {names}(\uC774)\uB77C\uACE0 \uC801\uD600 \uC788\uC2B5\uB2C8\uB2E4. Timon\uC740 \uD504\uB85C\uC81D\uD2B8 \uC774\uB984\uACFC \uC2AC\uB7EC\uADF8, \uD300 \uC774\uB984, \uC5D0\uC774\uC804\uD2B8 \uC774\uB984\uB9CC \uCC44\uC6C1\uB2C8\uB2E4. \uC774\uAC83\uB4E4\uC740 \uC801\uD78C \uADF8\uB300\uB85C \uB0A8\uC2B5\uB2C8\uB2E4.",
    "team.rolesSet": "\uC124\uC815\uB41C \uD504\uB85C\uC81D\uD2B8 \uC5ED\uD560: {roles}.",
    "team.pipelines.title": "\uD30C\uC774\uD504\uB77C\uC778",
    "team.pipelines.off": "\uAEBC\uC9D0",
    "team.pipelines.open": "\uC5F4\uAE30",
    "team.pipelines.hint": "\uC77C\uC815 \uC5C6\uC774 \uB9CC\uB4E4\uC5B4\uC9D1\uB2C8\uB2E4. \uC9C1\uC811 \uC2E4\uD589\uD558\uAE30 \uC804\uC5D0\uB294 \uC544\uBB34\uAC83\uB3C4 \uC2E4\uD589\uB418\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.",
    "export.leaves.roles": "\uC5D0\uC774\uC804\uD2B8\uAC00 \uB9E1\uC740 \uD504\uB85C\uC81D\uD2B8 \uC5ED\uD560",
    "export.leaves.pipelines": "\uD300 \uD329\uC774 \uB9CC\uB4E0 \uD30C\uC774\uD504\uB77C\uC778",
    "export.leaves.none": "\uC5EC\uAE30\uC5D0\uB294 \uC5C6\uC74C"
  },
  nl: {
    title: "Agents importeren",
    intro: "Haal de agents die je al hebt in Hermes, Grok Bot, een andere agenttool of een andere Timon naar deze. Je ziet wat er wordt aangemaakt voordat er iets wordt geschreven.",
    open: "Agents importeren",
    openOnboarding: "Ik heb al ergens anders agents: importeren",
    dialogDescription: "Kies waar je agents vandaan komen, controleer het voorbeeld en importeer dan.",
    "closeConfirm.title": "De import sluiten?",
    "closeConfirm.body": "Het verstuurde archief wordt verwijderd en er wordt niets ge\xEFmporteerd.",
    "closeConfirm.yes": "Sluiten",
    sources: "Waar zijn je agents?",
    noSource: "Nog geen bron beschikbaar.",
    "timonSource.label": "Timon-agentarchief (.zip)",
    "timonSource.description": "Agents ge\xEBxporteerd uit een andere Timon: Exporteren op de pagina Agents daar, of timon agent export.",
    "markdownSource.label": "Agentbestanden (Markdown)",
    "markdownSource.description": "E\xE9n .md-bestand per agent: een kop met naam en beschrijving, daarna de instructies. Kies de map waarin ze staan, of een .zip ervan.",
    "yamlSource.label": "Agentdefinities (YAML)",
    "yamlSource.description": "Een bestand agents.yaml met \xE9\xE9n item per agent (role, goal, backstory), en tasks.yaml als dat er is. Kies de map waarin ze staan, of een .zip ervan.",
    pickZip: "Kies een .zip-bestand",
    folderHint: "Agentbestanden staan vaak in een verborgen map met de naam agents, in je project of je persoonlijke map: kies het project, of die map (zet Verborgen mappen aan in de mapkiezer om die te zien). Alleen een beheerder van deze Timon kan een map van de computer lezen; iedereen kan er een .zip van sturen.",
    pickFolder: "Kies een map",
    readingFolder: "Map wordt gelezen\u2026",
    "folder.path": "Map: {path}",
    "folder.recognised": "Herkend ({count})",
    "folder.passedOver": "Overgeslagen ({count})",
    "folder.passedOverItem": "{path}: {reason}",
    "folder.empty": "Deze map bevat geen van de bestanden die deze bron leest.",
    "folder.more": "Nog {count} bestanden staan niet in de lijst.",
    "folder.nothing.markdown-agents": "In deze map is geen agentbestand gevonden. Gezocht is naar Markdown-bestanden (.md) die beginnen met een kop die de agent een naam en een beschrijving geeft. Kies een andere map, of het project waarin ze staan.",
    "folder.nothing.yaml-agents": "In deze map zijn geen agentdefinities gevonden. Gezocht is naar een bestand met de naam agents.yaml (of agents.yml), met \xE9\xE9n item per agent. Kies een andere map, of het project waarin het staat.",
    "folder.pickerUnavailable": "Deze versie van de app kan de mapkiezer niet openen: kies in plaats daarvan een .zip van de map.",
    "folder.reason.not-agent-file": "geen agentkop",
    "folder.reason.skill-file": "een skill, geen agent",
    "folder.reason.no-agents-file": "geen agents.yaml ernaast",
    "folder.reason.blocked": "mappen met geheimen of tools, nooit gelezen",
    "folder.reason.link": "een koppeling, nooit gevolgd",
    "folder.reason.hard-link": "een bestand met meerdere namen, niet gelezen",
    "folder.reason.special": "geen gewoon bestand",
    "folder.reason.nested-archive": "een archief, nooit geopend",
    "folder.reason.unportable-name": "een naam die niet op een Windows-schijf kan",
    "folder.reason.too-large": "te groot om te lezen",
    "folder.reason.skill-too-large": "een skill die te groot is om te lezen",
    "folder.reason.case-collision": "namen die alleen verschillen in hoofdletters",
    "errors.folder.not_found": "Deze map bestaat niet meer op de machine waarop Timon draait, of is geen map.",
    "errors.folder.forbidden": "Alleen een beheerder van deze Timon kan een map van de computer lezen: stuur in plaats daarvan een .zip van de map.",
    "errors.folder.too_large": "Deze map bevat te veel bestanden om te lezen: kies de map met de agents, geen hele schijf.",
    "errors.folder.archive_changed": "Bestanden in deze map zijn tijdens het lezen gewijzigd: probeer het opnieuw.",
    staging: "Archief wordt verstuurd\u2026",
    previewing: "Archief wordt gelezen\u2026",
    applying: "Importeren\u2026",
    "hermesSource.label": "Hermes op de machine waarop Timon draait",
    "hermesSource.description": "Gevonden in {label}. Kies de profielen die je wilt overnemen: je hoeft vooraf niets te exporteren.",
    "hermesSource.profiles": "Hermes-profielen",
    "hermesSource.import": "Importeren uit Hermes",
    "errors.hermes.not_found": "Hermes, of een van deze profielen, staat niet meer op de machine waarop Timon draait.",
    "errors.hermes.too_large": "Dit Hermes-profiel is te groot om te importeren.",
    "errors.hermes.archive_changed": "Hermes heeft zijn bestanden gewijzigd tijdens het lezen: probeer het opnieuw.",
    "preview.title": "Voorbeeld",
    "preview.archive": "Archief van {size}, bewaard tot {time}.",
    "preview.notReady": "De importengine is nog niet ge\xEFnstalleerd: het archief is ontvangen, maar er kan voorlopig niets uit worden gelezen of ge\xEFmporteerd.",
    "preview.empty": "Dit archief bevat geen agent om te importeren.",
    "preview.count": "{count} agent(s) gevonden.",
    "preview.refresh": "Voorbeeld bijwerken",
    "preview.back": "Opnieuw beginnen",
    "preview.apply": "{count} agent(s) importeren",
    "preview.warnings": "Goed om te weten voor het importeren",
    "action.create": "Nieuw",
    "action.update": "Vervangt een eerdere import",
    "action.skip": "Overgeslagen",
    "agent.include": "Deze agent importeren",
    "agent.from": "Van: {name}",
    "agent.name": "Naam in Timon",
    "agent.role": "Rol",
    "agent.project": "Project",
    "agent.projectNone": "Geen project (bot)",
    "agent.projectUnknown": "{slug} (niet in deze Timon)",
    "agent.cwd": "Werkmap",
    "agent.cwdNone": "Geen",
    "agent.cwdMissing": "Deze map bestaat niet op deze machine: kies een andere, of laat het veld leeg.",
    "agent.cwdSuggested": "De map van de bron bestaat hier niet. Deze lijkt erop: {path}",
    "agent.cwdUse": "Gebruiken",
    "agent.elements": "Wat je meeneemt",
    "agent.routinesActive": "De {count} routine(s) die in de bron draaien actief houden",
    "agent.routinesActiveHint": "Standaard uit: een actieve routine start zelf taken, volgens haar schema. Laat dit uit om de routines eerst te controleren.",
    "role.research": "Onderzoek",
    "role.coder": "Code",
    "role.reviewer": "Review",
    "role.merger": "Merge",
    "role.librarian": "Documentatie",
    "role.ops": "Beheer",
    "element.soul": "Identiteit (SOUL)",
    "element.memory": "Geheugen",
    "element.skills": "Skills",
    "element.mcp": "MCP-servers",
    "element.routines": "Routines",
    "element.team": "Team",
    elementCount: "{label} \xB7 {count}",
    "confirm.title": "{count} agent(s) importeren?",
    "confirm.body": "De agents worden in Timon aangemaakt met wat je hebt geselecteerd.",
    "confirm.bodyUpdate": "{updated} ervan vervangen een eerdere import van dezelfde agent.",
    "confirm.yes": "Importeren",
    "result.title": "Import voltooid",
    "result.created": "Aangemaakt",
    "result.updated": "Bijgewerkt",
    "result.skipped": "Overgeslagen",
    "result.failed": "Mislukt, niets bewaard",
    "result.summary": "{ok} ge\xEFmporteerd, {failed} mislukt.",
    "result.again": "Meer agents importeren",
    "result.done": "Klaar",
    "errors.unauthorized": "Meld je aan om agents te importeren.",
    "errors.forbidden": "Je account mag geen agents aanmaken.",
    "errors.invalid": "Het verzoek is geweigerd omdat het ongeldig is.",
    "errors.unsupported_media_type": "Alleen een .zip-archief kan worden verstuurd.",
    "errors.not_a_zip": "Dit bestand is geen zip-archief.",
    "errors.empty": "Dit bestand is leeg.",
    "errors.too_large": "Het archief is groter dan {size} MiB.",
    "errors.too_many": "Er wachten te veel imports: rond er een af of sluit er een, en probeer het opnieuw.",
    "errors.not_found": "Dit archief is verlopen of al gebruikt: stuur het opnieuw.",
    "errors.archive_changed": "Het archief is gewijzigd sinds het is verstuurd: stuur het opnieuw.",
    "errors.not_implemented": "De importengine is nog niet ge\xEFnstalleerd: er is niets ge\xEFmporteerd.",
    "errors.internal": "De import is mislukt aan de kant van de daemon.",
    "errors.network": "De daemon heeft niet geantwoord. Probeer het opnieuw.",
    "errors.uploadUnavailable": "Een archief versturen vanuit de browser is nog niet beschikbaar in deze versie van Timon.",
    "errors.invalid_manifest": "Dit archief bevat geen agent die Timon kan lezen: controleer of het een agentexport is.",
    "otherAgentSource.label": "Grok Bot, Hermes of een andere agent",
    "otherAgentSource.description": "Kopieer de exportskill van Timon, plak die bij de andere agent (Hermes, Grok Bot\u2026) en vraag hem die op te slaan als een skill met de naam timon-export. Vraag hem daarna: Exporteer mijn agents voor Timon, en kies de .zip die hij maakt.",
    "otherAgentSource.copySkill": "Exportskill kopi\xEBren",
    "otherAgentSource.skillCopied": "Gekopieerd",
    "otherAgentSource.copyFailed": "De exportskill kon niet worden gekopieerd: controleer of je bent aangemeld en probeer het opnieuw.",
    "export.open": "Exporteren",
    "export.title": "Agents exporteren",
    "export.description": "Kies de agents die je naar een andere Timon wilt meenemen. Je krijgt een .zip om daar te importeren.",
    "export.loading": "Agents worden geladen\u2026",
    "export.empty": "Er is geen agent om te exporteren.",
    "export.all": "Alle agents ({count})",
    "export.secrets": "Geheimen, gesprekken en logs zitten niet in het archief: alleen de namen van de geheimen, die je aan de andere kant opnieuw invoert.",
    "export.tooMany": "Een archief bevat maximaal {max} agents: exporteer ze in meerdere delen.",
    "export.run": "{count} agent(s) exporteren",
    "export.running": "Exporteren\u2026",
    "export.done": "{count} agent(s) ge\xEBxporteerd: het archief staat in je downloads.",
    "export.errors.unauthorized": "Meld je aan om agents te exporteren.",
    "export.errors.forbidden": "Je account mag geen agents lezen.",
    "export.errors.invalid": "Het verzoek is geweigerd omdat het ongeldig is.",
    "export.errors.not_found": "Een agent uit de selectie bestaat niet meer: open de lijst opnieuw.",
    "export.errors.too_many": "Een archief bevat maximaal 100 agents: exporteer ze in meerdere delen.",
    "export.errors.too_large": "Deze agents passen niet in \xE9\xE9n archief: exporteer ze in meerdere delen.",
    "export.errors.unavailable": "De export is niet beschikbaar in deze Timon.",
    "export.errors.network": "De daemon heeft niet geantwoord. Probeer het opnieuw.",
    "export.one": "Exporteren",
    "export.failed": "{name} kon niet worden ge\xEBxporteerd",
    "export.ok": "OK",
    openIcon: "Agents importeren",
    "errors.already_installed": "Dit team is al ge\xEFnstalleerd.",
    "addTeam.open": "Team toevoegen",
    "addTeam.fromFile": "Teampakket installeren (.zip)\u2026",
    "addTeam.fromFileHint": "Opent Plug-ins, waar Installeren het bestand aanneemt",
    "addTeam.installed": "Al ge\xEFnstalleerde teams",
    "addTeam.installedHint": "Kies een ingeschakeld teampakket en installeer het",
    "team.title": "{name} toevoegen",
    "team.description": "Kies waar het team komt, controleer elke agent en installeer dan. Er wordt niets geschreven voordat je op Installeren klikt.",
    "team.loading": "Team wordt gelezen\u2026",
    "team.steps": "Stappen",
    "team.step.where": "Waar",
    "team.step.agents": "Agents",
    "team.step.done": "Klaar",
    "team.where.project": "Een bestaand project",
    "team.where.projectHint": "De agents werken in de map van het project en verschijnen in het team ervan.",
    "team.where.projectNone": "Je account ziet geen enkel project: kies een andere plek.",
    "team.where.newProject": "Een nieuw project",
    "team.where.newProjectHint": "Geef het een naam en kies een map die al op deze machine bestaat.",
    "team.where.name": "Projectnaam",
    "team.where.cwd": "Map (optioneel)",
    "team.where.cwdPlaceholder": "Een map die al op deze machine bestaat",
    "team.where.workspace": "De werkruimte",
    "team.where.workspaceHint": "Een eigen project, zonder map, in de werkruimte die je opgeeft.",
    "team.where.workspaceName": "Werkruimte",
    "team.where.prefix": "Namen krijgen het voorvoegsel {prefix}, zodat dit team nooit botst met een andere installatie van hetzelfde pakket.",
    "team.cancel": "Annuleren",
    "team.next": "Volgende",
    "team.back": "Terug",
    "team.memories": "Herinneringen van de agents meenemen ({count} items)",
    "team.memoriesHint": "Wat de agents van de auteur hebben geleerd. Standaard aan: Instellingen \u203A Agents importeren \u203A Herinneringen standaard importeren.",
    "team.count": "{count} agent(s) in het pakket.",
    "team.createdOff": "De MCP-servers en routines worden uitgeschakeld aangemaakt: zet ze aan in de agent zodra je ze hebt gelezen.",
    "team.refresh": "Voorbeeld bijwerken",
    "team.install": "{count} agent(s) installeren",
    "team.installed": "{name} ge\xEFnstalleerd: {count} agent(s)",
    "team.installedIn": "In {project}",
    "team.leftOut": "{count} weggelaten",
    "team.leftToDo": "Nog te doen",
    "team.todo.secret": "Geef {secret} op: {agent} heeft het nodig.",
    "team.todo.mcp": "Zet de MCP-servers van {agent} aan ({count}) zodra je ze hebt gelezen.",
    "team.todo.routine": "Zet de routines van {agent} aan ({count}) als je ze wilt.",
    "team.todo.vault": "Aan de kluis toevoegen",
    "team.todo.open": "{agent} openen",
    "team.nothingLeft": "Er is niets meer te doen: het team is klaar.",
    "team.done": "Klaar",
    "team.show": "Team tonen",
    "team.already": "{name} is al ge\xEFnstalleerd: opnieuw inschakelen installeert niets.",
    "team.another": "In een ander project installeren",
    "team.retry": "Opnieuw proberen",
    "team.errors.unavailable": "Het teampakket kan nu niet worden gelezen. Controleer of het nog is ingeschakeld en probeer het opnieuw.",
    "export.kind": "Wat je exporteert",
    "export.kind.archive": "Agentarchief",
    "export.kind.pack": "Teampakket",
    "export.packDescription": "Kies de agents voor een teampakket. Je krijgt een .zip die je installeert als een plug-in.",
    "export.pack.name": "Pakketnaam",
    "export.pack.version": "Versie",
    "export.pack.invalid": "Geef het pakket een naam van minstens 3 letters of cijfers, en een versie zoals 1.0.0.",
    "export.leaves.title": "Wat deze machine verlaat",
    "export.leaves.included": "Inbegrepen",
    "export.leaves.never": "Nooit",
    "export.leaves.base": "Identiteit (SOUL.md), instructies, skills als tekst, rollen",
    "export.leaves.paths": "Werkmappen en absolute paden",
    "export.leaves.history": "Gespreksgeschiedenis",
    "export.leaves.memories": "Herinneringen",
    "export.leaves.memoriesHint": "standaard uit de Instellingen",
    "export.leaves.docs": "USER.md en andere identiteitsdocumenten dan SOUL.md",
    "export.leaves.secretNames": "Namen van de geheimen die de agents gebruiken",
    "export.leaves.footer": "De waarden van geheimen vertrekken nooit. Het pakket is niet ondertekend: onderteken het met de opdracht timon plugin sign voordat je het breed deelt.",
    "export.leaves.scrubbed": "Vervangen in de teksten: {paths} pad(en), {emails} e-mailadres(sen), {tokens} token(s).",
    "export.leaves.loading": "De inhoud van het pakket wordt gecontroleerd\u2026",
    "export.pack.run": "{count} agent(s) exporteren als pakket",
    "export.pack.done": "Teampakket ge\xEBxporteerd: {file} staat in je downloads.",
    "team.role.code": "Programmeur",
    "team.role.review": "Reviewer",
    "team.role.merge": "Mergebeheerder",
    "team.role.research": "Onderzoeker",
    "team.role.doc": "Documentatieschrijver",
    "team.role.chore": "Klusjes",
    "team.roles.held": "{role}: {agent}",
    "team.roles.set": "De rollen van het project instellen vanuit het pakket",
    "team.roles.notHere": "Dit pakket noemt projectrollen ({roles}). Ze worden alleen ingesteld in een project dat het team aanmaakt: stel ze hier desgewenst in bij de projectinstellingen.",
    "team.variables.title": "Sommige teksten houden een tijdelijke aanduiding",
    "team.variables.body": "Het pakket schrijft {names}. Timon vult alleen de naam en de korte naam van het project, de teamnaam en de agentnaam in: deze blijven precies zoals ze zijn geschreven.",
    "team.rolesSet": "Projectrollen ingesteld: {roles}.",
    "team.pipelines.title": "Pijplijnen",
    "team.pipelines.off": "uit",
    "team.pipelines.open": "Openen",
    "team.pipelines.hint": "Aangemaakt zonder schema: er draait niets totdat je ze start.",
    "export.leaves.roles": "Projectrollen van de agents",
    "export.leaves.pipelines": "Pijplijnen aangemaakt door teampakketten",
    "export.leaves.none": "hier geen"
  },
  pl: {
    title: "Import agent\xF3w",
    intro: "Przenie\u015B do tego Timona agent\xF3w, kt\xF3rych masz ju\u017C w Hermes, Grok Bot, innym narz\u0119dziu do agent\xF3w lub innym Timonie. Zobaczysz, co zostanie utworzone, zanim cokolwiek zostanie zapisane.",
    open: "Importuj agent\xF3w",
    openOnboarding: "Mam ju\u017C agent\xF3w gdzie indziej: zaimportuj ich",
    dialogDescription: "Wybierz, sk\u0105d pochodz\u0105 twoi agenci, sprawd\u017A podgl\u0105d, a potem importuj.",
    "closeConfirm.title": "Zamkn\u0105\u0107 import?",
    "closeConfirm.body": "Wys\u0142ane archiwum zostanie odrzucone i nic nie zostanie zaimportowane.",
    "closeConfirm.yes": "Zamknij",
    sources: "Gdzie s\u0105 twoi agenci?",
    noSource: "\u017Badne \u017Ar\xF3d\u0142o nie jest jeszcze dost\u0119pne.",
    "timonSource.label": "Archiwum agent\xF3w Timona (.zip)",
    "timonSource.description": "Agenci wyeksportowani z innego Timona: Eksportuj na jego stronie Agenci lub timon agent export.",
    "markdownSource.label": "Pliki agent\xF3w (Markdown)",
    "markdownSource.description": "Jeden plik .md na agenta: nag\u0142\xF3wek z nazw\u0105 i opisem, a potem jego instrukcje. Wybierz folder, kt\xF3ry je zawiera, lub jego .zip.",
    "yamlSource.label": "Definicje agent\xF3w (YAML)",
    "yamlSource.description": "Plik agents.yaml z jednym wpisem na agenta (role, goal, backstory) oraz tasks.yaml, je\u015Bli istnieje. Wybierz folder, kt\xF3ry je zawiera, lub jego .zip.",
    pickZip: "Wybierz plik .zip",
    folderHint: "Pliki agent\xF3w cz\u0119sto znajduj\u0105 si\u0119 w ukrytym folderze o nazwie agents, w projekcie lub w folderze domowym: wybierz projekt albo ten folder (w\u0142\u0105cz Ukryte foldery w przegl\u0105darce folder\xF3w, aby go zobaczy\u0107). Tylko administrator tego Timona mo\u017Ce odczyta\u0107 folder jego komputera; ka\u017Cdy mo\u017Ce wys\u0142a\u0107 jego .zip.",
    pickFolder: "Wybierz folder",
    readingFolder: "Odczytywanie folderu\u2026",
    "folder.path": "Folder: {path}",
    "folder.recognised": "Rozpoznane ({count})",
    "folder.passedOver": "Pomini\u0119te ({count})",
    "folder.passedOverItem": "{path}: {reason}",
    "folder.empty": "Ten folder nie zawiera \u017Cadnego z plik\xF3w odczytywanych przez to \u017Ar\xF3d\u0142o.",
    "folder.more": "Plik\xF3w spoza listy: {count}.",
    "folder.nothing.markdown-agents": "W tym folderze nie znaleziono pliku agenta. Szukano plik\xF3w Markdown (.md) zaczynaj\u0105cych si\u0119 od nag\u0142\xF3wka, kt\xF3ry nadaje agentowi nazw\u0119 i opis. Wybierz inny folder lub projekt, kt\xF3ry je zawiera.",
    "folder.nothing.yaml-agents": "W tym folderze nie znaleziono definicji agent\xF3w. Szukano pliku o nazwie agents.yaml (lub agents.yml) z jednym wpisem na agenta. Wybierz inny folder lub projekt, kt\xF3ry go zawiera.",
    "folder.pickerUnavailable": "Ta wersja aplikacji nie mo\u017Ce otworzy\u0107 przegl\u0105darki folder\xF3w: wybierz zamiast tego .zip folderu.",
    "folder.reason.not-agent-file": "brak nag\u0142\xF3wka agenta",
    "folder.reason.skill-file": "umiej\u0119tno\u015B\u0107, nie agent",
    "folder.reason.no-agents-file": "brak agents.yaml obok",
    "folder.reason.blocked": "foldery sekret\xF3w lub narz\u0119dzi, nigdy nieodczytywane",
    "folder.reason.link": "\u0142\u0105cze, nigdy nie\u015Bledzone",
    "folder.reason.hard-link": "plik o kilku nazwach, nieodczytany",
    "folder.reason.special": "to nie jest zwyk\u0142y plik",
    "folder.reason.nested-archive": "archiwum, nigdy nieotwierane",
    "folder.reason.unportable-name": "nazwa niedozwolona na dysku Windows",
    "folder.reason.too-large": "zbyt du\u017Cy, aby go odczyta\u0107",
    "folder.reason.skill-too-large": "umiej\u0119tno\u015B\u0107 zbyt du\u017Ca, aby j\u0105 odczyta\u0107",
    "folder.reason.case-collision": "nazwy r\xF3\u017Cni\u0105ce si\u0119 tylko wielko\u015Bci\u0105 liter",
    "errors.folder.not_found": "Ten folder nie istnieje ju\u017C na maszynie, na kt\xF3rej dzia\u0142a Timon, lub nie jest folderem.",
    "errors.folder.forbidden": "Tylko administrator tego Timona mo\u017Ce odczyta\u0107 folder jego komputera: wy\u015Blij zamiast tego .zip folderu.",
    "errors.folder.too_large": "Ten folder zawiera zbyt wiele plik\xF3w, aby go odczyta\u0107: wybierz folder z agentami, a nie ca\u0142y dysk.",
    "errors.folder.archive_changed": "Pliki w tym folderze zmieni\u0142y si\u0119 podczas odczytu: spr\xF3buj ponownie.",
    staging: "Wysy\u0142anie archiwum\u2026",
    previewing: "Odczytywanie archiwum\u2026",
    applying: "Importowanie\u2026",
    "hermesSource.label": "Hermes na maszynie, na kt\xF3rej dzia\u0142a Timon",
    "hermesSource.description": "Znaleziono w {label}. Wybierz profile do przeniesienia: niczego nie trzeba wcze\u015Bniej eksportowa\u0107.",
    "hermesSource.profiles": "Profile Hermes",
    "hermesSource.import": "Importuj z Hermes",
    "errors.hermes.not_found": "Hermes lub jeden z tych profili nie znajduje si\u0119 ju\u017C na maszynie, na kt\xF3rej dzia\u0142a Timon.",
    "errors.hermes.too_large": "Ten profil Hermes jest zbyt du\u017Cy, aby go zaimportowa\u0107.",
    "errors.hermes.archive_changed": "Hermes zmieni\u0142 swoje pliki podczas odczytu: spr\xF3buj ponownie.",
    "preview.title": "Podgl\u0105d",
    "preview.archive": "Archiwum o rozmiarze {size}, przechowywane do {time}.",
    "preview.notReady": "Silnik importu nie jest jeszcze zainstalowany: archiwum odebrano, ale na razie nie mo\u017Cna z niego nic odczyta\u0107 ani zaimportowa\u0107.",
    "preview.empty": "To archiwum nie zawiera agenta do zaimportowania.",
    "preview.count": "Znalezieni agenci: {count}.",
    "preview.refresh": "Od\u015Bwie\u017C podgl\u0105d",
    "preview.back": "Zacznij od nowa",
    "preview.apply": "Importuj agent\xF3w ({count})",
    "preview.warnings": "Co warto wiedzie\u0107 przed importem",
    "action.create": "Nowy",
    "action.update": "Zast\u0119puje wcze\u015Bniejszy import",
    "action.skip": "Pomini\u0119ty",
    "agent.include": "Importuj tego agenta",
    "agent.from": "Z: {name}",
    "agent.name": "Nazwa w Timonie",
    "agent.role": "Rola",
    "agent.project": "Projekt",
    "agent.projectNone": "Bez projektu (bot)",
    "agent.projectUnknown": "{slug} (nie ma w tym Timonie)",
    "agent.cwd": "Folder roboczy",
    "agent.cwdNone": "Brak",
    "agent.cwdMissing": "Ten folder nie istnieje na tej maszynie: wybierz inny lub zostaw puste pole.",
    "agent.cwdSuggested": "Folder \u017Ar\xF3d\u0142a nie istnieje tutaj. Ten wygl\u0105da podobnie: {path}",
    "agent.cwdUse": "U\u017Cyj go",
    "agent.elements": "Co przenie\u015B\u0107",
    "agent.routinesActive": "Pozostaw aktywne rutyny dzia\u0142aj\u0105ce w \u017Ar\xF3dle ({count})",
    "agent.routinesActiveHint": "Domy\u015Blnie wy\u0142\u0105czone: aktywna rutyna sama uruchamia zadania, zgodnie ze swoim harmonogramem. Zostaw wy\u0142\u0105czone, aby najpierw sprawdzi\u0107 rutyny.",
    "role.research": "Badania",
    "role.coder": "Kod",
    "role.reviewer": "Przegl\u0105d",
    "role.merger": "Scalanie",
    "role.librarian": "Dokumentacja",
    "role.ops": "Operacje",
    "element.soul": "To\u017Csamo\u015B\u0107 (SOUL)",
    "element.memory": "Pami\u0119\u0107",
    "element.skills": "Umiej\u0119tno\u015Bci",
    "element.mcp": "Serwery MCP",
    "element.routines": "Rutyny",
    "element.team": "Zesp\xF3\u0142",
    elementCount: "{label} \xB7 {count}",
    "confirm.title": "Zaimportowa\u0107 agent\xF3w ({count})?",
    "confirm.body": "Agenci zostan\u0105 utworzeni w Timonie z tym, co wybrano.",
    "confirm.bodyUpdate": "Liczba zast\u0119puj\u0105cych wcze\u015Bniejszy import tego samego agenta: {updated}.",
    "confirm.yes": "Importuj",
    "result.title": "Import zako\u0144czony",
    "result.created": "Utworzono",
    "result.updated": "Zaktualizowano",
    "result.skipped": "Pomini\u0119to",
    "result.failed": "Nieudane, nic nie zachowano",
    "result.summary": "Zaimportowano: {ok}, nieudane: {failed}.",
    "result.again": "Importuj kolejnych agent\xF3w",
    "result.done": "Gotowe",
    "errors.unauthorized": "Zaloguj si\u0119, aby importowa\u0107 agent\xF3w.",
    "errors.forbidden": "Twoje konto nie mo\u017Ce tworzy\u0107 agent\xF3w.",
    "errors.invalid": "\u017B\u0105danie odrzucono jako nieprawid\u0142owe.",
    "errors.unsupported_media_type": "Mo\u017Cna wys\u0142a\u0107 tylko archiwum .zip.",
    "errors.not_a_zip": "Ten plik nie jest archiwum zip.",
    "errors.empty": "Ten plik jest pusty.",
    "errors.too_large": "Archiwum jest wi\u0119ksze ni\u017C {size} MiB.",
    "errors.too_many": "Zbyt wiele import\xF3w oczekuje: doko\u0144cz lub zamknij jeden i spr\xF3buj ponownie.",
    "errors.not_found": "To archiwum wygas\u0142o lub zosta\u0142o ju\u017C u\u017Cyte: wy\u015Blij je ponownie.",
    "errors.archive_changed": "Archiwum zmieni\u0142o si\u0119 od czasu wys\u0142ania: wy\u015Blij je ponownie.",
    "errors.not_implemented": "Silnik importu nie jest jeszcze zainstalowany: nic nie zaimportowano.",
    "errors.internal": "Import nie powi\xF3d\u0142 si\u0119 po stronie demona.",
    "errors.network": "Demon nie odpowiedzia\u0142. Spr\xF3buj ponownie.",
    "errors.uploadUnavailable": "Wysy\u0142anie archiwum z przegl\u0105darki nie jest jeszcze dost\u0119pne w tej wersji Timona.",
    "errors.invalid_manifest": "To archiwum nie zawiera agenta, kt\xF3rego Timon potrafi odczyta\u0107: sprawd\u017A, czy to eksport agent\xF3w.",
    "otherAgentSource.label": "Grok Bot, Hermes lub inny agent",
    "otherAgentSource.description": "Skopiuj umiej\u0119tno\u015B\u0107 eksportu Timona, wklej j\u0105 innemu agentowi (Hermes, Grok Bot\u2026) i popro\u015B, aby zapisa\u0142 j\u0105 jako umiej\u0119tno\u015B\u0107 o nazwie timon-export. Potem popro\u015B go: Wyeksportuj moich agent\xF3w do Timona, i wybierz utworzony przez niego .zip.",
    "otherAgentSource.copySkill": "Kopiuj umiej\u0119tno\u015B\u0107 eksportu",
    "otherAgentSource.skillCopied": "Skopiowano",
    "otherAgentSource.copyFailed": "Nie uda\u0142o si\u0119 skopiowa\u0107 umiej\u0119tno\u015Bci eksportu: sprawd\u017A, czy jeste\u015B zalogowany, i spr\xF3buj ponownie.",
    "export.open": "Eksportuj",
    "export.title": "Eksportuj agent\xF3w",
    "export.description": "Wybierz agent\xF3w do przeniesienia do innego Timona. Otrzymasz .zip do zaimportowania tam.",
    "export.loading": "Wczytywanie agent\xF3w\u2026",
    "export.empty": "Nie ma agenta do wyeksportowania.",
    "export.all": "Wszyscy agenci ({count})",
    "export.secrets": "Sekret\xF3w, rozm\xF3w i dziennik\xF3w nie ma w archiwum: s\u0105 tylko nazwy sekret\xF3w, do ponownego wpisania po drugiej stronie.",
    "export.tooMany": "Maksymalna liczba agent\xF3w w archiwum: {max}. Wyeksportuj ich w kilku cz\u0119\u015Bciach.",
    "export.run": "Eksportuj agent\xF3w ({count})",
    "export.running": "Eksportowanie\u2026",
    "export.done": "Wyeksportowani agenci: {count}. Archiwum jest w pobranych plikach.",
    "export.errors.unauthorized": "Zaloguj si\u0119, aby eksportowa\u0107 agent\xF3w.",
    "export.errors.forbidden": "Twoje konto nie mo\u017Ce odczytywa\u0107 agent\xF3w.",
    "export.errors.invalid": "\u017B\u0105danie odrzucono jako nieprawid\u0142owe.",
    "export.errors.not_found": "Agent z zaznaczenia ju\u017C nie istnieje: otw\xF3rz list\u0119 ponownie.",
    "export.errors.too_many": "Archiwum mie\u015Bci najwy\u017Cej 100 agent\xF3w: wyeksportuj ich w kilku cz\u0119\u015Bciach.",
    "export.errors.too_large": "Ci agenci nie mieszcz\u0105 si\u0119 w jednym archiwum: wyeksportuj ich w kilku cz\u0119\u015Bciach.",
    "export.errors.unavailable": "Eksport nie jest dost\u0119pny w tym Timonie.",
    "export.errors.network": "Demon nie odpowiedzia\u0142. Spr\xF3buj ponownie.",
    "export.one": "Eksportuj",
    "export.failed": "Nie uda\u0142o si\u0119 wyeksportowa\u0107 {name}",
    "export.ok": "OK",
    openIcon: "Importuj agent\xF3w",
    "errors.already_installed": "Ten zesp\xF3\u0142 jest ju\u017C zainstalowany.",
    "addTeam.open": "Dodaj zesp\xF3\u0142",
    "addTeam.fromFile": "Zainstaluj pakiet zespo\u0142u (.zip)\u2026",
    "addTeam.fromFileHint": "Otwiera Wtyczki, gdzie Zainstaluj przyjmuje plik",
    "addTeam.installed": "Ju\u017C zainstalowane zespo\u0142y",
    "addTeam.installedHint": "Wybierz w\u0142\u0105czony pakiet zespo\u0142u i zainstaluj go",
    "team.title": "Dodaj {name}",
    "team.description": "Wybierz miejsce dla zespo\u0142u, sprawd\u017A ka\u017Cdego agenta, a potem zainstaluj. Nic nie zostanie zapisane, zanim klikniesz Zainstaluj.",
    "team.loading": "Odczytywanie zespo\u0142u\u2026",
    "team.steps": "Kroki",
    "team.step.where": "Gdzie",
    "team.step.agents": "Agenci",
    "team.step.done": "Gotowe",
    "team.where.project": "Istniej\u0105cy projekt",
    "team.where.projectHint": "Agenci pracuj\u0105 w folderze projektu i pojawiaj\u0105 si\u0119 w jego zespole.",
    "team.where.projectNone": "Twoje konto nie widzi \u017Cadnego projektu: wybierz inne miejsce.",
    "team.where.newProject": "Nowy projekt",
    "team.where.newProjectHint": "Nadaj mu nazw\u0119 i wybierz folder, kt\xF3ry ju\u017C istnieje na tej maszynie.",
    "team.where.name": "Nazwa projektu",
    "team.where.cwd": "Folder (opcjonalnie)",
    "team.where.cwdPlaceholder": "Folder, kt\xF3ry ju\u017C istnieje na tej maszynie",
    "team.where.workspace": "Obszar roboczy",
    "team.where.workspaceHint": "Osobny projekt, bez folderu, w obszarze roboczym, kt\xF3ry wska\u017Cesz.",
    "team.where.workspaceName": "Obszar roboczy",
    "team.where.prefix": "Nazwy otrzymuj\u0105 przedrostek {prefix}, dzi\u0119ki czemu ten zesp\xF3\u0142 nigdy nie koliduje z inn\u0105 instalacj\u0105 tego samego pakietu.",
    "team.cancel": "Anuluj",
    "team.next": "Dalej",
    "team.back": "Wstecz",
    "team.memories": "Przenie\u015B wspomnienia agent\xF3w (wpisy: {count})",
    "team.memoriesHint": "Czego nauczyli si\u0119 agenci autora. Domy\u015Blnie w\u0142\u0105czone: Ustawienia \u203A Import agent\xF3w \u203A Domy\u015Blnie importuj wspomnienia.",
    "team.count": "Agenci w pakiecie: {count}.",
    "team.createdOff": "Jego serwery MCP i rutyny s\u0105 tworzone jako wy\u0142\u0105czone: w\u0142\u0105cz je w agencie, gdy je przeczytasz.",
    "team.refresh": "Od\u015Bwie\u017C podgl\u0105d",
    "team.install": "Zainstaluj agent\xF3w ({count})",
    "team.installed": "Zainstalowano {name}, agenci: {count}",
    "team.installedIn": "W {project}",
    "team.leftOut": "Pomini\u0119to: {count}",
    "team.leftToDo": "Pozosta\u0142o do zrobienia",
    "team.todo.secret": "Podaj {secret}: potrzebuje go {agent}.",
    "team.todo.mcp": "W\u0142\u0105cz serwery MCP agenta {agent} ({count}), gdy je przeczytasz.",
    "team.todo.routine": "W\u0142\u0105cz rutyny agenta {agent} ({count}), je\u015Bli chcesz ich u\u017Cywa\u0107.",
    "team.todo.vault": "Dodaj do sejfu",
    "team.todo.open": "Otw\xF3rz {agent}",
    "team.nothingLeft": "Nie zosta\u0142o nic do zrobienia: zesp\xF3\u0142 jest gotowy.",
    "team.done": "Gotowe",
    "team.show": "Poka\u017C zesp\xF3\u0142",
    "team.already": "{name} jest ju\u017C zainstalowany: ponowne w\u0142\u0105czenie niczego nie instaluje.",
    "team.another": "Zainstaluj w innym projekcie",
    "team.retry": "Spr\xF3buj ponownie",
    "team.errors.unavailable": "Nie mo\u017Cna teraz odczyta\u0107 pakietu zespo\u0142u. Sprawd\u017A, czy nadal jest w\u0142\u0105czony, i spr\xF3buj ponownie.",
    "export.kind": "Co wyeksportowa\u0107",
    "export.kind.archive": "Archiwum agent\xF3w",
    "export.kind.pack": "Pakiet zespo\u0142u",
    "export.packDescription": "Wybierz agent\xF3w do pakietu zespo\u0142u. Otrzymasz .zip, kt\xF3ry instaluje si\u0119 jak wtyczka.",
    "export.pack.name": "Nazwa pakietu",
    "export.pack.version": "Wersja",
    "export.pack.invalid": "Nadaj pakietowi nazw\u0119 z co najmniej 3 liter lub cyfr oraz wersj\u0119, na przyk\u0142ad 1.0.0.",
    "export.leaves.title": "Co opuszcza t\u0119 maszyn\u0119",
    "export.leaves.included": "Do\u0142\u0105czone",
    "export.leaves.never": "Nigdy",
    "export.leaves.base": "To\u017Csamo\u015B\u0107 (SOUL.md), instrukcje, umiej\u0119tno\u015Bci jako tekst, role",
    "export.leaves.paths": "Foldery robocze i \u015Bcie\u017Cki bezwzgl\u0119dne",
    "export.leaves.history": "Historia rozm\xF3w",
    "export.leaves.memories": "Wspomnienia",
    "export.leaves.memoriesHint": "domy\u015Blnie z Ustawie\u0144",
    "export.leaves.docs": "USER.md i dokumenty to\u017Csamo\u015Bci inne ni\u017C SOUL.md",
    "export.leaves.secretNames": "Nazwy sekret\xF3w u\u017Cywanych przez agent\xF3w",
    "export.leaves.footer": "Warto\u015Bci sekret\xF3w nigdy nie opuszczaj\u0105 maszyny. Pakiet nie jest podpisany: podpisz go poleceniem timon plugin sign, zanim szeroko go udost\u0119pnisz.",
    "export.leaves.scrubbed": "Zast\u0105piono w tekstach \u2014 \u015Bcie\u017Cki: {paths}, adresy e-mail: {emails}, tokeny: {tokens}.",
    "export.leaves.loading": "Sprawdzanie zawarto\u015Bci pakietu\u2026",
    "export.pack.run": "Eksportuj agent\xF3w ({count}) jako pakiet",
    "export.pack.done": "Wyeksportowano pakiet zespo\u0142u: {file} jest w pobranych plikach.",
    "team.role.code": "Programista",
    "team.role.review": "Recenzent",
    "team.role.merge": "Scalaj\u0105cy",
    "team.role.research": "Badacz",
    "team.role.doc": "Autor dokumentacji",
    "team.role.chore": "Drobne prace",
    "team.roles.held": "{role}: {agent}",
    "team.roles.set": "Ustaw role projektu z pakietu",
    "team.roles.notHere": "Ten pakiet wymienia role projektu ({roles}). S\u0105 ustawiane tylko w projekcie utworzonym przez zesp\xF3\u0142: tutaj ustaw je w ustawieniach projektu, je\u015Bli chcesz.",
    "team.variables.title": "Niekt\xF3re teksty zachowuj\u0105 symbol zast\u0119pczy",
    "team.variables.body": "Pakiet zapisuje {names}. Timon uzupe\u0142nia tylko nazw\u0119 i identyfikator projektu, nazw\u0119 zespo\u0142u oraz nazw\u0119 agenta: te pozostaj\u0105 dok\u0142adnie tak, jak je zapisano.",
    "team.rolesSet": "Ustawione role projektu: {roles}.",
    "team.pipelines.title": "Potoki",
    "team.pipelines.off": "wy\u0142\u0105czony",
    "team.pipelines.open": "Otw\xF3rz",
    "team.pipelines.hint": "Utworzone bez harmonogramu: nic si\u0119 nie uruchomi, dop\xF3ki ich nie w\u0142\u0105czysz.",
    "export.leaves.roles": "Role projektu pe\u0142nione przez agent\xF3w",
    "export.leaves.pipelines": "Potoki utworzone przez pakiety zespo\u0142\xF3w",
    "export.leaves.none": "brak tutaj"
  },
  "pt-BR": {
    title: "Importa\xE7\xE3o de agentes",
    intro: "Traga para este Timon os agentes que voc\xEA j\xE1 tem no Hermes, no Grok Bot, em outra ferramenta de agentes ou em outro Timon. Voc\xEA ver\xE1 o que ser\xE1 criado antes que algo seja gravado.",
    open: "Importar agentes",
    openOnboarding: "J\xE1 tenho agentes em outro lugar: importar",
    dialogDescription: "Escolha de onde v\xEAm seus agentes, confira a pr\xE9via e depois importe.",
    "closeConfirm.title": "Fechar a importa\xE7\xE3o?",
    "closeConfirm.body": "O arquivo enviado \xE9 descartado e nada \xE9 importado.",
    "closeConfirm.yes": "Fechar",
    sources: "Onde est\xE3o seus agentes?",
    noSource: "Nenhuma fonte dispon\xEDvel ainda.",
    "timonSource.label": "Arquivo de agentes do Timon (.zip)",
    "timonSource.description": "Agentes exportados de outro Timon: Exportar na p\xE1gina Agentes dele, ou timon agent export.",
    "markdownSource.label": "Arquivos de agentes (Markdown)",
    "markdownSource.description": "Um arquivo .md por agente: um cabe\xE7alho com nome e descri\xE7\xE3o, depois as instru\xE7\xF5es. Escolha a pasta que os cont\xE9m, ou um .zip dela.",
    "yamlSource.label": "Defini\xE7\xF5es de agentes (YAML)",
    "yamlSource.description": "Um arquivo agents.yaml com uma entrada por agente (role, goal, backstory), e tasks.yaml se houver. Escolha a pasta que os cont\xE9m, ou um .zip dela.",
    pickZip: "Escolher um arquivo .zip",
    folderHint: "Os arquivos de agentes costumam ficar em uma pasta oculta chamada agents, no seu projeto ou na sua pasta pessoal: escolha o projeto, ou essa pasta (ative Pastas ocultas no navegador de pastas para v\xEA-la). S\xF3 um administrador deste Timon pode ler uma pasta do computador dele; qualquer pessoa pode enviar um .zip dela.",
    pickFolder: "Escolher uma pasta",
    readingFolder: "Lendo a pasta\u2026",
    "folder.path": "Pasta: {path}",
    "folder.recognised": "Reconhecidos ({count})",
    "folder.passedOver": "Ignorados ({count})",
    "folder.passedOverItem": "{path}: {reason}",
    "folder.empty": "Esta pasta n\xE3o cont\xE9m nenhum dos arquivos que esta fonte l\xEA.",
    "folder.more": "Mais {count} arquivos n\xE3o est\xE3o listados.",
    "folder.nothing.markdown-agents": "Nenhum arquivo de agente foi encontrado nesta pasta. Foram procurados arquivos Markdown (.md) que come\xE7am com um cabe\xE7alho que d\xE1 ao agente um nome e uma descri\xE7\xE3o. Escolha outra pasta, ou o projeto que os cont\xE9m.",
    "folder.nothing.yaml-agents": "Nenhuma defini\xE7\xE3o de agente foi encontrada nesta pasta. Foi procurado um arquivo chamado agents.yaml (ou agents.yml), com uma entrada por agente. Escolha outra pasta, ou o projeto que o cont\xE9m.",
    "folder.pickerUnavailable": "Esta vers\xE3o do app n\xE3o consegue abrir o navegador de pastas: escolha em vez disso um .zip da pasta.",
    "folder.reason.not-agent-file": "sem cabe\xE7alho de agente",
    "folder.reason.skill-file": "uma skill, n\xE3o um agente",
    "folder.reason.no-agents-file": "sem agents.yaml ao lado",
    "folder.reason.blocked": "pastas de segredos ou de ferramentas, nunca lidas",
    "folder.reason.link": "um link, nunca seguido",
    "folder.reason.hard-link": "um arquivo com v\xE1rios nomes, n\xE3o lido",
    "folder.reason.special": "n\xE3o \xE9 um arquivo comum",
    "folder.reason.nested-archive": "um arquivo compactado, nunca aberto",
    "folder.reason.unportable-name": "um nome que um disco Windows n\xE3o aceita",
    "folder.reason.too-large": "grande demais para ser lido",
    "folder.reason.skill-too-large": "uma skill grande demais para ser lida",
    "folder.reason.case-collision": "nomes que diferem s\xF3 por mai\xFAsculas e min\xFAsculas",
    "errors.folder.not_found": "Esta pasta n\xE3o existe mais na m\xE1quina que executa o Timon, ou n\xE3o \xE9 uma pasta.",
    "errors.folder.forbidden": "S\xF3 um administrador deste Timon pode ler uma pasta do computador dele: envie em vez disso um .zip da pasta.",
    "errors.folder.too_large": "Esta pasta cont\xE9m arquivos demais para ser lida: escolha a pasta que cont\xE9m os agentes, n\xE3o um disco inteiro.",
    "errors.folder.archive_changed": "Arquivos desta pasta mudaram durante a leitura: tente novamente.",
    staging: "Enviando o arquivo\u2026",
    previewing: "Lendo o arquivo\u2026",
    applying: "Importando\u2026",
    "hermesSource.label": "Hermes na m\xE1quina que executa o Timon",
    "hermesSource.description": "Encontrado em {label}. Escolha os perfis a trazer: n\xE3o \xE9 preciso exportar nada antes.",
    "hermesSource.profiles": "Perfis do Hermes",
    "hermesSource.import": "Importar do Hermes",
    "errors.hermes.not_found": "O Hermes, ou um destes perfis, n\xE3o est\xE1 mais na m\xE1quina que executa o Timon.",
    "errors.hermes.too_large": "Este perfil do Hermes \xE9 grande demais para ser importado.",
    "errors.hermes.archive_changed": "O Hermes mudou seus arquivos durante a leitura: tente novamente.",
    "preview.title": "Pr\xE9via",
    "preview.archive": "Arquivo de {size}, guardado at\xE9 {time}.",
    "preview.notReady": "O motor de importa\xE7\xE3o ainda n\xE3o est\xE1 instalado: o arquivo foi recebido, mas por enquanto nada pode ser lido ou importado dele.",
    "preview.empty": "Este arquivo n\xE3o cont\xE9m nenhum agente para importar.",
    "preview.count": "{count} agente(s) encontrado(s).",
    "preview.refresh": "Atualizar a pr\xE9via",
    "preview.back": "Recome\xE7ar",
    "preview.apply": "Importar {count} agente(s)",
    "preview.warnings": "O que saber antes de importar",
    "action.create": "Novo",
    "action.update": "Substitui uma importa\xE7\xE3o anterior",
    "action.skip": "Ignorado",
    "agent.include": "Importar este agente",
    "agent.from": "De: {name}",
    "agent.name": "Nome no Timon",
    "agent.role": "Fun\xE7\xE3o",
    "agent.project": "Projeto",
    "agent.projectNone": "Nenhum projeto (bot)",
    "agent.projectUnknown": "{slug} (n\xE3o est\xE1 neste Timon)",
    "agent.cwd": "Pasta de trabalho",
    "agent.cwdNone": "Nenhuma",
    "agent.cwdMissing": "Esta pasta n\xE3o existe nesta m\xE1quina: escolha outra, ou deixe vazio.",
    "agent.cwdSuggested": "A pasta da fonte n\xE3o existe aqui. Esta se parece com ela: {path}",
    "agent.cwdUse": "Usar",
    "agent.elements": "O que trazer",
    "agent.routinesActive": "Manter ativas as {count} rotina(s) em execu\xE7\xE3o na fonte",
    "agent.routinesActiveHint": "Desativado por padr\xE3o: uma rotina ativa inicia tarefas sozinha, no hor\xE1rio dela. Deixe desativado para conferir as rotinas primeiro.",
    "role.research": "Pesquisa",
    "role.coder": "C\xF3digo",
    "role.reviewer": "Revis\xE3o",
    "role.merger": "Merge",
    "role.librarian": "Documenta\xE7\xE3o",
    "role.ops": "Opera\xE7\xF5es",
    "element.soul": "Identidade (SOUL)",
    "element.memory": "Mem\xF3ria",
    "element.skills": "Skills",
    "element.mcp": "Servidores MCP",
    "element.routines": "Rotinas",
    "element.team": "Equipe",
    elementCount: "{label} \xB7 {count}",
    "confirm.title": "Importar {count} agente(s)?",
    "confirm.body": "Os agentes s\xE3o criados no Timon com o que voc\xEA selecionou.",
    "confirm.bodyUpdate": "{updated} deles substituem uma importa\xE7\xE3o anterior do mesmo agente.",
    "confirm.yes": "Importar",
    "result.title": "Importa\xE7\xE3o conclu\xEDda",
    "result.created": "Criados",
    "result.updated": "Atualizados",
    "result.skipped": "Ignorados",
    "result.failed": "Com falha, nada foi mantido",
    "result.summary": "{ok} importados, {failed} com falha.",
    "result.again": "Importar mais agentes",
    "result.done": "Conclu\xEDdo",
    "errors.unauthorized": "Entre para importar agentes.",
    "errors.forbidden": "Sua conta n\xE3o tem permiss\xE3o para criar agentes.",
    "errors.invalid": "A solicita\xE7\xE3o foi recusada por estar malformada.",
    "errors.unsupported_media_type": "S\xF3 \xE9 poss\xEDvel enviar um arquivo .zip.",
    "errors.not_a_zip": "Este arquivo n\xE3o \xE9 um arquivo zip.",
    "errors.empty": "Este arquivo est\xE1 vazio.",
    "errors.too_large": "O arquivo \xE9 maior que {size} MiB.",
    "errors.too_many": "H\xE1 importa\xE7\xF5es demais em espera: conclua ou feche uma e tente novamente.",
    "errors.not_found": "Este arquivo expirou ou j\xE1 foi usado: envie-o novamente.",
    "errors.archive_changed": "O arquivo mudou desde o envio: envie-o novamente.",
    "errors.not_implemented": "O motor de importa\xE7\xE3o ainda n\xE3o est\xE1 instalado: nada foi importado.",
    "errors.internal": "A importa\xE7\xE3o falhou no lado do daemon.",
    "errors.network": "O daemon n\xE3o respondeu. Tente novamente.",
    "errors.uploadUnavailable": "O envio de um arquivo pelo navegador ainda n\xE3o est\xE1 dispon\xEDvel nesta vers\xE3o do Timon.",
    "errors.invalid_manifest": "Este arquivo n\xE3o cont\xE9m nenhum agente que o Timon possa ler: verifique se \xE9 uma exporta\xE7\xE3o de agentes.",
    "otherAgentSource.label": "Grok Bot, Hermes ou outro agente",
    "otherAgentSource.description": "Copie a skill de exporta\xE7\xE3o do Timon, cole-a no outro agente (Hermes, Grok Bot\u2026) e pe\xE7a que ele a salve como uma skill chamada timon-export. Depois pe\xE7a: Exporte meus agentes para o Timon, e escolha o .zip que ele criar.",
    "otherAgentSource.copySkill": "Copiar a skill de exporta\xE7\xE3o",
    "otherAgentSource.skillCopied": "Copiado",
    "otherAgentSource.copyFailed": "N\xE3o foi poss\xEDvel copiar a skill de exporta\xE7\xE3o: verifique se voc\xEA entrou na conta e tente novamente.",
    "export.open": "Exportar",
    "export.title": "Exportar agentes",
    "export.description": "Escolha os agentes que quer levar para outro Timon. Voc\xEA recebe um .zip para importar l\xE1.",
    "export.loading": "Carregando os agentes\u2026",
    "export.empty": "N\xE3o h\xE1 nenhum agente para exportar.",
    "export.all": "Todos os agentes ({count})",
    "export.secrets": "Segredos, conversas e logs n\xE3o est\xE3o no arquivo: s\xF3 os nomes dos segredos, a informar novamente do outro lado.",
    "export.tooMany": "Um arquivo cont\xE9m no m\xE1ximo {max} agentes: exporte-os em v\xE1rias partes.",
    "export.run": "Exportar {count} agente(s)",
    "export.running": "Exportando\u2026",
    "export.done": "{count} agente(s) exportado(s): o arquivo est\xE1 nos seus downloads.",
    "export.errors.unauthorized": "Entre para exportar agentes.",
    "export.errors.forbidden": "Sua conta n\xE3o tem permiss\xE3o para ler agentes.",
    "export.errors.invalid": "A solicita\xE7\xE3o foi recusada por estar malformada.",
    "export.errors.not_found": "Um agente da sele\xE7\xE3o n\xE3o existe mais: reabra a lista.",
    "export.errors.too_many": "Um arquivo cont\xE9m no m\xE1ximo 100 agentes: exporte-os em v\xE1rias partes.",
    "export.errors.too_large": "Estes agentes n\xE3o cabem em um \xFAnico arquivo: exporte-os em v\xE1rias partes.",
    "export.errors.unavailable": "A exporta\xE7\xE3o n\xE3o est\xE1 dispon\xEDvel neste Timon.",
    "export.errors.network": "O daemon n\xE3o respondeu. Tente novamente.",
    "export.one": "Exportar",
    "export.failed": "N\xE3o foi poss\xEDvel exportar {name}",
    "export.ok": "OK",
    openIcon: "Importar agentes",
    "errors.already_installed": "Esta equipe j\xE1 est\xE1 instalada.",
    "addTeam.open": "Adicionar uma equipe",
    "addTeam.fromFile": "Instalar um pacote de equipe (.zip)\u2026",
    "addTeam.fromFileHint": "Abre Plugins, onde Instalar recebe o arquivo",
    "addTeam.installed": "Equipes j\xE1 instaladas",
    "addTeam.installedHint": "Escolha um pacote de equipe ativado e instale-o",
    "team.title": "Adicionar {name}",
    "team.description": "Escolha para onde vai a equipe, confira cada agente e depois instale. Nada \xE9 gravado antes de voc\xEA clicar em Instalar.",
    "team.loading": "Lendo a equipe\u2026",
    "team.steps": "Etapas",
    "team.step.where": "Onde",
    "team.step.agents": "Agentes",
    "team.step.done": "Conclu\xEDdo",
    "team.where.project": "Um projeto existente",
    "team.where.projectHint": "Os agentes trabalham na pasta do projeto e aparecem na equipe dele.",
    "team.where.projectNone": "Nenhum projeto \xE9 vis\xEDvel para sua conta: escolha outro lugar.",
    "team.where.newProject": "Um novo projeto",
    "team.where.newProjectHint": "D\xEA um nome a ele e escolha uma pasta que j\xE1 exista nesta m\xE1quina.",
    "team.where.name": "Nome do projeto",
    "team.where.cwd": "Pasta (opcional)",
    "team.where.cwdPlaceholder": "Uma pasta que j\xE1 existe nesta m\xE1quina",
    "team.where.workspace": "O espa\xE7o de trabalho",
    "team.where.workspaceHint": "Um projeto pr\xF3prio, sem pasta, no espa\xE7o de trabalho que voc\xEA indicar.",
    "team.where.workspaceName": "Espa\xE7o de trabalho",
    "team.where.prefix": "Os nomes recebem o prefixo {prefix}, para que esta equipe nunca entre em conflito com outra instala\xE7\xE3o do mesmo pacote.",
    "team.cancel": "Cancelar",
    "team.next": "Avan\xE7ar",
    "team.back": "Voltar",
    "team.memories": "Trazer as mem\xF3rias dos agentes ({count} entradas)",
    "team.memoriesHint": "O que os agentes do autor aprenderam. Ativado por padr\xE3o: Configura\xE7\xF5es \u203A Importa\xE7\xE3o de agentes \u203A Importar as mem\xF3rias por padr\xE3o.",
    "team.count": "{count} agente(s) no pacote.",
    "team.createdOff": "Os servidores MCP e as rotinas s\xE3o criados desativados: ative-os no agente depois de l\xEA-los.",
    "team.refresh": "Atualizar a pr\xE9via",
    "team.install": "Instalar {count} agente(s)",
    "team.installed": "{name} instalado: {count} agente(s)",
    "team.installedIn": "Em {project}",
    "team.leftOut": "{count} deixados de fora",
    "team.leftToDo": "Falta fazer",
    "team.todo.secret": "Forne\xE7a {secret}: {agent} precisa dele.",
    "team.todo.mcp": "Ative os servidores MCP de {agent} ({count}) depois de l\xEA-los.",
    "team.todo.routine": "Ative as rotinas de {agent} ({count}) se quiser us\xE1-las.",
    "team.todo.vault": "Adicionar ao cofre",
    "team.todo.open": "Abrir {agent}",
    "team.nothingLeft": "N\xE3o falta nada: a equipe est\xE1 pronta.",
    "team.done": "Conclu\xEDdo",
    "team.show": "Mostrar a equipe",
    "team.already": "{name} j\xE1 est\xE1 instalado: ativ\xE1-lo de novo n\xE3o instala nada.",
    "team.another": "Instalar em outro projeto",
    "team.retry": "Tentar novamente",
    "team.errors.unavailable": "O pacote de equipe n\xE3o pode ser lido agora. Verifique se ele continua ativado e tente novamente.",
    "export.kind": "O que exportar",
    "export.kind.archive": "Arquivo de agentes",
    "export.kind.pack": "Pacote de equipe",
    "export.packDescription": "Escolha os agentes que v\xE3o em um pacote de equipe. Voc\xEA recebe um .zip que se instala como um plugin.",
    "export.pack.name": "Nome do pacote",
    "export.pack.version": "Vers\xE3o",
    "export.pack.invalid": "D\xEA ao pacote um nome com pelo menos 3 letras ou algarismos, e uma vers\xE3o como 1.0.0.",
    "export.leaves.title": "O que sai desta m\xE1quina",
    "export.leaves.included": "Inclu\xEDdo",
    "export.leaves.never": "Nunca",
    "export.leaves.base": "Identidade (SOUL.md), instru\xE7\xF5es, skills como texto, fun\xE7\xF5es",
    "export.leaves.paths": "Pastas de trabalho e caminhos absolutos",
    "export.leaves.history": "Hist\xF3rico de conversas",
    "export.leaves.memories": "Mem\xF3rias",
    "export.leaves.memoriesHint": "padr\xE3o das Configura\xE7\xF5es",
    "export.leaves.docs": "USER.md e os documentos de identidade al\xE9m de SOUL.md",
    "export.leaves.secretNames": "Nomes dos segredos que os agentes usam",
    "export.leaves.footer": "Os valores dos segredos nunca saem. O pacote n\xE3o \xE9 assinado: assine-o com o comando timon plugin sign antes de compartilh\xE1-lo amplamente.",
    "export.leaves.scrubbed": "Substitu\xEDdo nos textos: {paths} caminho(s), {emails} endere\xE7o(s) de e-mail, {tokens} token(s).",
    "export.leaves.loading": "Verificando o conte\xFAdo do pacote\u2026",
    "export.pack.run": "Exportar {count} agente(s) como pacote",
    "export.pack.done": "Pacote de equipe exportado: {file} est\xE1 nos seus downloads.",
    "team.role.code": "Programador",
    "team.role.review": "Revisor",
    "team.role.merge": "Respons\xE1vel por merges",
    "team.role.research": "Pesquisador",
    "team.role.doc": "Redator de documenta\xE7\xE3o",
    "team.role.chore": "Pequenas tarefas",
    "team.roles.held": "{role}: {agent}",
    "team.roles.set": "Definir as fun\xE7\xF5es do projeto a partir do pacote",
    "team.roles.notHere": "Este pacote cita fun\xE7\xF5es de projeto ({roles}). Elas s\xF3 s\xE3o definidas em um projeto criado pela equipe: aqui, defina-as nas configura\xE7\xF5es do projeto se quiser.",
    "team.variables.title": "Alguns textos mant\xEAm um marcador",
    "team.variables.body": "O pacote escreve {names}. O Timon preenche s\xF3 o nome e o identificador do projeto, o nome da equipe e o do agente: estes ficam exatamente como foram escritos.",
    "team.rolesSet": "Fun\xE7\xF5es do projeto definidas: {roles}.",
    "team.pipelines.title": "Pipelines",
    "team.pipelines.off": "desativado",
    "team.pipelines.open": "Abrir",
    "team.pipelines.hint": "Criados sem hor\xE1rio: nada roda at\xE9 voc\xEA execut\xE1-los.",
    "export.leaves.roles": "Fun\xE7\xF5es de projeto que os agentes exercem",
    "export.leaves.pipelines": "Pipelines criados por pacotes de equipe",
    "export.leaves.none": "nenhum aqui"
  }
};

// src/role-label.ts
var t = ui.createTranslator(messages_default);
var TASK_ROLES = ["code", "review", "merge", "research", "doc", "chore"];
function roleLabel(role) {
  return TASK_ROLES.includes(role) ? t(`team.role.${role}`) : role;
}

// src/team-assistant.tsx
var t2 = ui2.createTranslator(messages_default);
var Button2 = ui2.Button;
var Input2 = ui2.Input;
var Label2 = ui2.Label;
var Select2 = ui2.Select;
var SelectTrigger2 = ui2.SelectTrigger;
var SelectValue2 = ui2.SelectValue;
var SelectContent2 = ui2.SelectContent;
var SelectItem2 = ui2.SelectItem;
var Dialog2 = ui2.Dialog;
var DialogContent2 = ui2.DialogContent;
var DialogHeader2 = ui2.DialogHeader;
var DialogTitle2 = ui2.DialogTitle;
var DialogDescription2 = ui2.DialogDescription;
var DropdownMenu2 = ui2.DropdownMenu;
var MenuActionItem2 = ui2.MenuActionItem;
var DropdownMenuTrigger2 = ui2.DropdownMenuTrigger;
var DropdownMenuContent2 = ui2.DropdownMenuContent;
var DropdownMenuItem2 = ui2.DropdownMenuItem;
var pending = null;
var sequence = 0;
var watchers = /* @__PURE__ */ new Set();
function setPending(next) {
  pending = next ? { request: next, seq: ++sequence } : null;
  for (const watcher of watchers) watcher();
}
function watch(watcher) {
  watchers.add(watcher);
  return () => {
    watchers.delete(watcher);
  };
}
function listenForTeams() {
  const onRequest = (event) => {
    const request = addTeamRequest(event.detail);
    if (request) setPending(request);
  };
  window.addEventListener(ADD_TEAM_EVENT, onRequest);
  return () => {
    window.removeEventListener(ADD_TEAM_EVENT, onRequest);
    setPending(null);
  };
}
var ICON = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
function TeamIcon({ className }) {
  return /* @__PURE__ */ React2.createElement("svg", { ...ICON, className }, /* @__PURE__ */ React2.createElement("path", { d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" }), /* @__PURE__ */ React2.createElement("circle", { cx: "9", cy: "7", r: "4" }), /* @__PURE__ */ React2.createElement("path", { d: "M22 21v-2a4 4 0 0 0-3-3.87" }), /* @__PURE__ */ React2.createElement("path", { d: "M16 3.13a4 4 0 0 1 0 7.75" }));
}
async function stagePack(api, request, installation, onAlready) {
  let document2;
  try {
    document2 = (await request.load()).document;
  } catch {
    throw new CallFailure({ key: "team.errors.unavailable" });
  }
  let response;
  try {
    response = await api("pack/stage", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ plugin: request.plugin, document: document2, ...installation !== void 0 ? { installation } : {} })
    });
  } catch {
    throw new CallFailure({ key: "errors.network" });
  }
  const json = await readJson(response);
  if (!response.ok) {
    if (json?.code === "already_installed") onAlready();
    throw new CallFailure(failureOf("preview", response.status, json));
  }
  return json;
}
var TABS = ["where", "agents", "done"];
function Steps({ current }) {
  const at = TABS.indexOf(current);
  return /* @__PURE__ */ React2.createElement("ol", { "aria-label": t2("team.steps"), className: "inline-flex max-w-full items-center gap-1 self-start overflow-x-auto rounded-lg bg-muted p-1" }, TABS.map((tab, index) => /* @__PURE__ */ React2.createElement(
    "li",
    {
      key: tab,
      "aria-current": tab === current ? "step" : void 0,
      className: ui2.cn(
        "flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-all",
        tab === current ? "bg-background text-foreground shadow" : "text-muted-foreground"
      )
    },
    /* @__PURE__ */ React2.createElement("span", { className: ui2.cn("grid size-4 place-items-center rounded-full text-xs", index < at ? "bg-primary/15 text-primary" : "bg-muted-foreground/15") }, index < at ? /* @__PURE__ */ React2.createElement("svg", { ...ICON, className: "size-2.5" }, /* @__PURE__ */ React2.createElement("path", { d: "M20 6 9 17l-5-5" })) : index + 1),
    t2(`team.step.${tab}`)
  )));
}
function Choice({ kind, where, title, hint, icon, onPick, children }) {
  const picked = where.kind === kind;
  const id = React2.useId();
  return /* @__PURE__ */ React2.createElement("li", { className: ui2.cn("flex flex-col gap-3 rounded-lg p-3 transition-colors", picked ? "bg-primary/10" : "bg-muted/40 hover:bg-muted/60") }, /* @__PURE__ */ React2.createElement("label", { htmlFor: id, className: "flex cursor-pointer items-start gap-3" }, /* @__PURE__ */ React2.createElement("input", { id, type: "radio", name: "team-where", checked: picked, onChange: onPick, className: "mt-1 accent-primary" }), /* @__PURE__ */ React2.createElement("span", { className: "flex min-w-0 flex-col gap-0.5" }, /* @__PURE__ */ React2.createElement("span", { className: "flex items-center gap-2 text-sm font-medium" }, icon, title), /* @__PURE__ */ React2.createElement("span", { className: "text-xs text-muted-foreground" }, hint))), picked && children && /* @__PURE__ */ React2.createElement("div", { className: "flex flex-col gap-3 pl-7" }, children));
}
function RolesBox({ where, roles, disabled, onToggle }) {
  const id = React2.useId();
  const list = roles.map((r) => t2("team.roles.held", { role: roleLabel(r.role), agent: r.agent })).join(" \xB7 ");
  if (where.kind !== "new-project") return /* @__PURE__ */ React2.createElement("p", { className: "text-xs text-muted-foreground" }, t2("team.roles.notHere", { roles: list }));
  return /* @__PURE__ */ React2.createElement("label", { htmlFor: id, className: "flex cursor-pointer items-start gap-3 rounded-lg bg-muted/40 p-3" }, /* @__PURE__ */ React2.createElement("input", { id, type: "checkbox", className: "mt-0.5 accent-primary", checked: where.roles, disabled, onChange: (event) => onToggle(event.target.checked) }), /* @__PURE__ */ React2.createElement("span", { className: "flex min-w-0 flex-col gap-0.5" }, /* @__PURE__ */ React2.createElement("span", { className: "text-sm font-medium" }, t2("team.roles.set")), /* @__PURE__ */ React2.createElement("span", { className: "text-xs text-muted-foreground" }, list)));
}
function WhereStep({ where, onChange, onCancel, onNext }) {
  const { value, controls } = useImport();
  const projects = value.preview?.projects ?? [];
  const roles = value.preview?.roles ?? [];
  const id = React2.useId();
  const set = (patch) => onChange({ ...where, ...patch });
  return /* @__PURE__ */ React2.createElement("div", { className: "flex flex-col gap-4" }, /* @__PURE__ */ React2.createElement("ul", { className: "flex flex-col gap-2" }, /* @__PURE__ */ React2.createElement(
    Choice,
    {
      kind: "project",
      where,
      title: t2("team.where.project"),
      hint: t2("team.where.projectHint"),
      icon: /* @__PURE__ */ React2.createElement("svg", { ...ICON, className: "size-3.5" }, /* @__PURE__ */ React2.createElement("path", { d: "M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" })),
      onPick: () => set({ kind: "project", project: where.project || projects[0]?.slug || "" })
    },
    projects.length > 0 ? /* @__PURE__ */ React2.createElement(Select2, { value: where.project, disabled: value.busy, onValueChange: (project) => set({ project }) }, /* @__PURE__ */ React2.createElement(SelectTrigger2, { "aria-label": t2("team.where.project") }, /* @__PURE__ */ React2.createElement(SelectValue2, null)), /* @__PURE__ */ React2.createElement(SelectContent2, null, projects.map((p) => /* @__PURE__ */ React2.createElement(SelectItem2, { key: p.slug, value: p.slug }, p.name ?? p.slug)))) : /* @__PURE__ */ React2.createElement("p", { className: "text-xs text-muted-foreground" }, t2("team.where.projectNone"))
  ), /* @__PURE__ */ React2.createElement(
    Choice,
    {
      kind: "new-project",
      where,
      title: t2("team.where.newProject"),
      hint: t2("team.where.newProjectHint"),
      icon: /* @__PURE__ */ React2.createElement("svg", { ...ICON, className: "size-3.5" }, /* @__PURE__ */ React2.createElement("path", { d: "M12 10v6M9 13h6" }), /* @__PURE__ */ React2.createElement("path", { d: "M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" })),
      onPick: () => set({ kind: "new-project" })
    },
    /* @__PURE__ */ React2.createElement("div", { className: "grid gap-3 sm:grid-cols-2" }, /* @__PURE__ */ React2.createElement("div", { className: "flex flex-col gap-1.5" }, /* @__PURE__ */ React2.createElement(Label2, { htmlFor: `${id}-name`, className: "text-xs" }, t2("team.where.name")), /* @__PURE__ */ React2.createElement(Input2, { id: `${id}-name`, value: where.name, maxLength: 100, disabled: value.busy, onChange: (e) => set({ name: e.target.value }) })), /* @__PURE__ */ React2.createElement("div", { className: "flex flex-col gap-1.5" }, /* @__PURE__ */ React2.createElement(Label2, { htmlFor: `${id}-cwd`, className: "text-xs" }, t2("team.where.cwd")), /* @__PURE__ */ React2.createElement(
      Input2,
      {
        id: `${id}-cwd`,
        value: where.cwd,
        maxLength: 4096,
        placeholder: t2("team.where.cwdPlaceholder"),
        disabled: value.busy,
        onChange: (e) => set({ cwd: e.target.value })
      }
    )))
  ), /* @__PURE__ */ React2.createElement(
    Choice,
    {
      kind: "workspace",
      where,
      title: t2("team.where.workspace"),
      hint: t2("team.where.workspaceHint"),
      icon: /* @__PURE__ */ React2.createElement("svg", { ...ICON, className: "size-3.5" }, /* @__PURE__ */ React2.createElement("path", { d: "m12 2 10 5-10 5L2 7z" }), /* @__PURE__ */ React2.createElement("path", { d: "m2 17 10 5 10-5" }), /* @__PURE__ */ React2.createElement("path", { d: "m2 12 10 5 10-5" })),
      onPick: () => set({ kind: "workspace" })
    },
    /* @__PURE__ */ React2.createElement("div", { className: "flex flex-col gap-1.5" }, /* @__PURE__ */ React2.createElement(Label2, { htmlFor: `${id}-ws`, className: "text-xs" }, t2("team.where.workspaceName")), /* @__PURE__ */ React2.createElement(Input2, { id: `${id}-ws`, value: where.workspace, maxLength: 64, disabled: value.busy, onChange: (e) => set({ workspace: e.target.value }) }))
  )), roles.length > 0 && /* @__PURE__ */ React2.createElement(RolesBox, { where, roles, disabled: value.busy, onToggle: (on) => set({ roles: on }) }), controls.pack && /* @__PURE__ */ React2.createElement("p", { className: "text-xs text-muted-foreground" }, t2("team.where.prefix", { prefix: `${controls.pack.prefix}.` })), /* @__PURE__ */ React2.createElement("div", { className: "flex flex-wrap items-center justify-end gap-2" }, /* @__PURE__ */ React2.createElement(Button2, { variant: "ghost", disabled: value.busy, onClick: onCancel }, t2("team.cancel")), /* @__PURE__ */ React2.createElement(Button2, { disabled: value.busy || packTarget(where) === null, onClick: onNext }, t2("team.next"))));
}
function AgentsStep({ onBack }) {
  const { value, controls } = useImport();
  const preview = value.preview;
  const { included } = applySummary(preview, value.choices);
  const memories = memoryBox(preview, value.choices);
  const id = React2.useId();
  const unknown = preview?.unknownVariables;
  const warnings = (preview?.warnings ?? []).filter((w) => w !== unknown?.warning);
  return /* @__PURE__ */ React2.createElement("div", { className: "flex flex-col gap-4" }, memories.count > 0 && /* @__PURE__ */ React2.createElement("label", { htmlFor: `${id}-memories`, className: "flex cursor-pointer items-start gap-3 rounded-lg bg-muted/40 p-3" }, /* @__PURE__ */ React2.createElement(
    "input",
    {
      id: `${id}-memories`,
      type: "checkbox",
      className: "mt-0.5 accent-primary",
      checked: memories.on,
      disabled: value.busy,
      onChange: (event) => controls.setChoices(withMemories(preview, value.choices, event.target.checked))
    }
  ), /* @__PURE__ */ React2.createElement("span", { className: "flex min-w-0 flex-col gap-0.5" }, /* @__PURE__ */ React2.createElement("span", { className: "text-sm font-medium" }, t2("team.memories", { count: memories.count })), /* @__PURE__ */ React2.createElement("span", { className: "text-xs text-muted-foreground" }, t2("team.memoriesHint")))), unknown && /* @__PURE__ */ React2.createElement("div", { className: "flex flex-col gap-1 rounded-md bg-warning/10 p-3" }, /* @__PURE__ */ React2.createElement("span", { className: "text-sm font-medium" }, t2("team.variables.title")), /* @__PURE__ */ React2.createElement("span", { className: "text-xs text-muted-foreground" }, t2("team.variables.body", { names: unknownList(unknown) }))), warnings.length > 0 && /* @__PURE__ */ React2.createElement("div", { className: "flex flex-col gap-1.5 rounded-md bg-warning/10 p-3" }, /* @__PURE__ */ React2.createElement("span", { className: "text-sm font-medium" }, t2("preview.warnings")), /* @__PURE__ */ React2.createElement(WarningList, { items: warnings })), preview && /* @__PURE__ */ React2.createElement(React2.Fragment, null, /* @__PURE__ */ React2.createElement("p", { className: "text-xs text-muted-foreground" }, t2("team.count", { count: preview.agents.length })), /* @__PURE__ */ React2.createElement("ul", { className: "flex flex-col gap-3" }, preview.agents.map((agent) => /* @__PURE__ */ React2.createElement(AgentCard, { key: agent.sourceRef, agent, team: true })))), value.busy && /* @__PURE__ */ React2.createElement("p", { role: "status", className: "text-sm text-muted-foreground" }, t2("previewing")), /* @__PURE__ */ React2.createElement("div", { className: "flex flex-wrap items-center justify-end gap-2" }, onBack && /* @__PURE__ */ React2.createElement(Button2, { variant: "ghost", disabled: value.busy, onClick: onBack }, t2("team.back")), controls.dirty && /* @__PURE__ */ React2.createElement(Button2, { variant: "outline", disabled: value.busy, onClick: () => void controls.refresh() }, t2("team.refresh")), /* @__PURE__ */ React2.createElement(Button2, { disabled: value.busy || controls.dirty || included === 0, onClick: () => void controls.apply() }, t2("team.install", { count: included }))));
}
function TodoRow({ item, navigate }) {
  const text = item.kind === "secret" ? t2("team.todo.secret", { secret: item.name, agent: item.agent }) : t2(item.kind === "mcp" ? "team.todo.mcp" : "team.todo.routine", { agent: item.agent, count: item.count });
  return /* @__PURE__ */ React2.createElement("li", { className: "flex flex-wrap items-center gap-3 py-1" }, /* @__PURE__ */ React2.createElement("span", { className: "min-w-0 flex-1 text-sm" }, text), item.kind === "secret" ? /* @__PURE__ */ React2.createElement(Button2, { size: "sm", variant: "outline", onClick: () => navigate("/secrets") }, t2("team.todo.vault")) : /* @__PURE__ */ React2.createElement(Button2, { size: "sm", variant: "outline", onClick: () => navigate(`/edit?agent=${encodeURIComponent(item.agent)}`) }, t2("team.todo.open", { agent: item.agent })));
}
function DoneStep({ name, onClose, navigate }) {
  const { value } = useImport();
  const result = value.result;
  if (!result) return null;
  const installed = result.agents.filter((a) => a.status === "created" || a.status === "updated");
  const leftOut = result.agents.filter((a) => a.status === "skipped").length;
  const failed = result.agents.filter((a) => a.status === "failed");
  const todo = leftToDo(result, value.preview, value.choices);
  const pack = result.pack;
  const where = [
    result.pack ? t2("team.installedIn", { project: result.pack.project }) : null,
    installed.map((a) => a.agent ?? a.displayName).join(", ") || null,
    leftOut > 0 ? t2("team.leftOut", { count: leftOut }) : null
  ].filter(Boolean).join(" \xB7 ");
  return /* @__PURE__ */ React2.createElement("div", { className: "flex flex-col gap-4" }, /* @__PURE__ */ React2.createElement("div", { className: "flex items-center gap-3 rounded-lg bg-muted/40 p-3" }, /* @__PURE__ */ React2.createElement("span", { className: "grid size-9 shrink-0 place-items-center rounded-full bg-primary/15 text-primary" }, /* @__PURE__ */ React2.createElement(TeamIcon, { className: "size-4" })), /* @__PURE__ */ React2.createElement("div", { className: "flex min-w-0 flex-1 flex-col" }, /* @__PURE__ */ React2.createElement("span", { className: "text-sm font-medium" }, t2("team.installed", { name, count: installed.length })), where && /* @__PURE__ */ React2.createElement("span", { className: "truncate text-xs text-muted-foreground" }, where))), failed.length > 0 && /* @__PURE__ */ React2.createElement(Notice, { tone: "error" }, /* @__PURE__ */ React2.createElement("ul", { className: "flex flex-col gap-1" }, failed.map((a) => /* @__PURE__ */ React2.createElement("li", { key: a.sourceRef }, a.displayName, a.error ? `: ${a.error}` : "")))), /* @__PURE__ */ React2.createElement(WarningList, { items: result.warnings }), pack && pack.roles.length > 0 && /* @__PURE__ */ React2.createElement("p", { className: "text-sm" }, t2("team.rolesSet", { roles: pack.roles.map(roleLabel).join(", ") })), pack && pack.pipelines.length > 0 && /* @__PURE__ */ React2.createElement("div", { className: "flex flex-col gap-1.5" }, /* @__PURE__ */ React2.createElement("span", { className: "text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground" }, t2("team.pipelines.title")), /* @__PURE__ */ React2.createElement("ul", { className: "flex flex-col gap-1" }, pack.pipelines.map((pipeline) => /* @__PURE__ */ React2.createElement("li", { key: pipeline.id, className: "flex flex-wrap items-center gap-3 py-1" }, /* @__PURE__ */ React2.createElement("span", { className: "flex min-w-0 flex-1 items-center gap-2 text-sm" }, /* @__PURE__ */ React2.createElement("span", { className: "truncate" }, pipeline.name), /* @__PURE__ */ React2.createElement("span", { className: "shrink-0 rounded bg-muted px-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground" }, t2("team.pipelines.off"))), /* @__PURE__ */ React2.createElement(Button2, { size: "sm", variant: "outline", onClick: () => {
    onClose();
    navigate(`/pipelines?pipeline=${encodeURIComponent(pipeline.id)}`);
  } }, t2("team.pipelines.open"))))), /* @__PURE__ */ React2.createElement("p", { className: "text-xs text-muted-foreground" }, t2("team.pipelines.hint"))), /* @__PURE__ */ React2.createElement("div", { className: "flex flex-col gap-1.5" }, /* @__PURE__ */ React2.createElement("span", { className: "text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground" }, t2("team.leftToDo")), todo.length > 0 ? /* @__PURE__ */ React2.createElement("ul", { className: "flex flex-col gap-1" }, todo.map((item, index) => /* @__PURE__ */ React2.createElement(TodoRow, { key: `${item.kind}:${index}`, item, navigate }))) : /* @__PURE__ */ React2.createElement("p", { className: "text-sm text-muted-foreground" }, t2("team.nothingLeft"))), /* @__PURE__ */ React2.createElement("div", { className: "flex flex-wrap items-center justify-end gap-2" }, /* @__PURE__ */ React2.createElement(Button2, { variant: "ghost", onClick: onClose }, t2("team.done")), /* @__PURE__ */ React2.createElement(Button2, { onClick: () => {
    onClose();
    navigate(result.pack ? `/agents?project=${encodeURIComponent(result.pack.project)}` : "/agents");
  } }, t2("team.show"))));
}
function TeamBody({ api, request, name, navigate, onClose }) {
  const { value, controls } = useImport();
  const [where, setWhere] = React2.useState(NO_WHERE);
  const [tab, setTab] = React2.useState("where");
  const [already, setAlready] = React2.useState(false);
  const started = React2.useRef(false);
  const start = React2.useCallback((installation) => {
    setAlready(false);
    setTab("where");
    controls.setTarget(null);
    void value.submitStaged(`pack:${request.plugin}`, () => stagePack(api, request, installation, () => setAlready(true)));
  }, [api, controls, request, value]);
  React2.useEffect(() => {
    if (started.current) return;
    started.current = true;
    start(request.installation);
  }, [request.installation, start]);
  const pack = controls.pack;
  const shown = value.step === "result" ? "done" : pack && !pack.fresh ? "agents" : tab;
  const projects = value.preview?.projects;
  React2.useEffect(() => {
    if (where.project === "" && projects?.[0]) setWhere((w) => ({ ...w, project: projects[0].slug }));
  }, [projects, where.project]);
  const next = async () => {
    controls.setTarget(packTarget(where), packRoles(where));
    if (await controls.refresh()) setTab("agents");
  };
  if (already) {
    return /* @__PURE__ */ React2.createElement("div", { className: "flex flex-col gap-4" }, /* @__PURE__ */ React2.createElement(Notice, null, t2("team.already", { name })), /* @__PURE__ */ React2.createElement("div", { className: "flex flex-wrap items-center justify-end gap-2" }, /* @__PURE__ */ React2.createElement(Button2, { variant: "ghost", onClick: onClose }, t2("team.done")), /* @__PURE__ */ React2.createElement(Button2, { variant: "outline", onClick: () => start("new") }, t2("team.another")), /* @__PURE__ */ React2.createElement(Button2, { onClick: () => {
      onClose();
      navigate("/agents");
    } }, t2("team.show"))));
  }
  return /* @__PURE__ */ React2.createElement("div", { className: "flex flex-col gap-4" }, /* @__PURE__ */ React2.createElement(Steps, { current: shown }), value.error && /* @__PURE__ */ React2.createElement(Notice, { tone: "error" }, value.error), value.step === "source" && value.busy && /* @__PURE__ */ React2.createElement("p", { role: "status", className: "text-sm text-muted-foreground" }, t2("team.loading")), value.step === "source" && !value.busy && /* @__PURE__ */ React2.createElement("div", { className: "flex flex-wrap items-center justify-end gap-2" }, /* @__PURE__ */ React2.createElement(Button2, { variant: "ghost", onClick: onClose }, t2("team.cancel")), /* @__PURE__ */ React2.createElement(Button2, { onClick: () => start(request.installation) }, t2("team.retry"))), value.step === "preview" && shown === "where" && /* @__PURE__ */ React2.createElement(WhereStep, { where, onChange: setWhere, onCancel: onClose, onNext: () => void next() }), value.step === "preview" && shown === "agents" && /* @__PURE__ */ React2.createElement(AgentsStep, { onBack: pack?.fresh ? () => setTab("where") : void 0 }), shown === "done" && /* @__PURE__ */ React2.createElement(DoneStep, { name, onClose, navigate }));
}
function TeamDialog({ api, request, navigate, onClose }) {
  const name = request.label ?? request.plugin;
  return /* @__PURE__ */ React2.createElement(Dialog2, { open: true, onOpenChange: (open) => {
    if (!open) onClose();
  } }, /* @__PURE__ */ React2.createElement(DialogContent2, { style: { maxWidth: 720, maxHeight: "85vh", overflowY: "auto" } }, /* @__PURE__ */ React2.createElement(DialogHeader2, null, /* @__PURE__ */ React2.createElement(DialogTitle2, null, t2("team.title", { name })), /* @__PURE__ */ React2.createElement(DialogDescription2, null, t2("team.description"))), /* @__PURE__ */ React2.createElement(AgentImportProvider, { api, team: request }, /* @__PURE__ */ React2.createElement(TeamBody, { api, request, name, navigate, onClose }))));
}
function TeamHost({ api, navigate }) {
  const current = React2.useSyncExternalStore(watch, () => pending, () => null);
  if (!current) return null;
  return /* @__PURE__ */ React2.createElement(TeamDialog, { key: current.seq, api, request: current.request, navigate, onClose: () => setPending(null) });
}
function AddTeamEntry({ api, navigate, menuItem = false }) {
  const pickInstalled = () => {
    if (!requestTeamPicker()) navigate("/plugins?t=team");
  };
  if (menuItem) {
    return /* @__PURE__ */ React2.createElement(React2.Fragment, null, /* @__PURE__ */ React2.createElement(MenuActionItem2, { icon: /* @__PURE__ */ React2.createElement("svg", { ...ICON }, /* @__PURE__ */ React2.createElement("path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }), /* @__PURE__ */ React2.createElement("path", { d: "m7 10 5 5 5-5" }), /* @__PURE__ */ React2.createElement("path", { d: "M12 15V3" })), onClick: () => navigate("/plugins?t=team") }, t2("addTeam.fromFile")), /* @__PURE__ */ React2.createElement(MenuActionItem2, { icon: /* @__PURE__ */ React2.createElement(TeamIcon, null), onClick: pickInstalled }, t2("addTeam.installed")), /* @__PURE__ */ React2.createElement(TeamHost, { api, navigate }));
  }
  return /* @__PURE__ */ React2.createElement(React2.Fragment, null, /* @__PURE__ */ React2.createElement(DropdownMenu2, null, /* @__PURE__ */ React2.createElement(DropdownMenuTrigger2, { asChild: true }, /* @__PURE__ */ React2.createElement(Button2, { size: "sm", variant: "outline", className: "h-7 shrink-0 gap-1.5 px-2.5 text-[11.5px] font-medium" }, /* @__PURE__ */ React2.createElement(TeamIcon, { className: "size-3.5" }), t2("addTeam.open"))), /* @__PURE__ */ React2.createElement(DropdownMenuContent2, { align: "center", side: "top" }, /* @__PURE__ */ React2.createElement(DropdownMenuItem2, { onSelect: () => navigate("/plugins?t=team"), className: "items-start gap-2" }, /* @__PURE__ */ React2.createElement("svg", { ...ICON, className: "mt-0.5 size-3.5 shrink-0" }, /* @__PURE__ */ React2.createElement("path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }), /* @__PURE__ */ React2.createElement("path", { d: "m7 10 5 5 5-5" }), /* @__PURE__ */ React2.createElement("path", { d: "M12 15V3" })), /* @__PURE__ */ React2.createElement("span", { className: "flex flex-col" }, /* @__PURE__ */ React2.createElement("span", { className: "text-sm" }, t2("addTeam.fromFile")), /* @__PURE__ */ React2.createElement("span", { className: "text-xs text-muted-foreground" }, t2("addTeam.fromFileHint")))), /* @__PURE__ */ React2.createElement(DropdownMenuItem2, { onSelect: pickInstalled, className: "items-start gap-2" }, /* @__PURE__ */ React2.createElement(TeamIcon, { className: "mt-0.5 size-3.5 shrink-0" }), /* @__PURE__ */ React2.createElement("span", { className: "flex flex-col" }, /* @__PURE__ */ React2.createElement("span", { className: "text-sm" }, t2("addTeam.installed")), /* @__PURE__ */ React2.createElement("span", { className: "text-xs text-muted-foreground" }, t2("addTeam.installedHint")))))), /* @__PURE__ */ React2.createElement(TeamHost, { api, navigate }));
}

// src/export-dialog.tsx
import React3 from "react";
import * as ui3 from "@timon/ui";
var t3 = ui3.createTranslator(messages_default);
var Button4 = ui3.Button;
var MenuActionItem4 = ui3.MenuActionItem;
var Switch2 = ui3.Switch;
var Label4 = ui3.Label;
var Input4 = ui3.Input;
var Dialog4 = ui3.Dialog;
var DialogContent4 = ui3.DialogContent;
var DialogHeader4 = ui3.DialogHeader;
var DialogTitle4 = ui3.DialogTitle;
var DialogDescription4 = ui3.DialogDescription;
async function bodyOf(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}
function save(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1e3);
}
var LOCK = /* @__PURE__ */ React3.createElement("svg", { viewBox: "0 0 24 24", className: "size-3", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true }, /* @__PURE__ */ React3.createElement("rect", { width: "18", height: "11", x: "3", y: "11", rx: "2" }), /* @__PURE__ */ React3.createElement("path", { d: "M7 11V7a5 5 0 0 1 10 0v4" }));
function LeaveRow({ label, hint, fixed, checked, disabled, onChange }) {
  const id = React3.useId();
  return /* @__PURE__ */ React3.createElement("li", { className: "flex items-center gap-3 py-1" }, /* @__PURE__ */ React3.createElement(Label4, { htmlFor: fixed ? void 0 : id, className: "min-w-0 flex-1 text-sm font-normal" }, label, hint && /* @__PURE__ */ React3.createElement("span", { className: "text-xs text-muted-foreground" }, " \xB7 ", hint)), fixed === "included" && /* @__PURE__ */ React3.createElement("span", { className: "shrink-0 text-xs text-muted-foreground" }, "\u2713 ", t3("export.leaves.included")), fixed === "never" && /* @__PURE__ */ React3.createElement("span", { className: "flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground" }, LOCK, t3("export.leaves.never")), !fixed && onChange && /* @__PURE__ */ React3.createElement(Switch2, { id, checked: checked === true, disabled, onCheckedChange: onChange }));
}
function ExportBody({ api, kind }) {
  const [agents, setAgents] = React3.useState(null);
  const [selected, setSelected] = React3.useState([]);
  const [busy, setBusy] = React3.useState(false);
  const [error, setError] = React3.useState(null);
  const [done, setDone] = React3.useState(null);
  const [label, setLabel] = React3.useState("");
  const [version, setVersion] = React3.useState("1.0.0");
  const [include, setInclude] = React3.useState({});
  const [packPreview, setPackPreview] = React3.useState(null);
  const [previewing, setPreviewing] = React3.useState(false);
  const id = React3.useId();
  React3.useEffect(() => {
    let live = true;
    (async () => {
      try {
        const response = await api("agents");
        const json = await bodyOf(response);
        if (!live) return;
        if (!response.ok) {
          setError(t3(exportFailureKey(response.status, json)));
          setAgents([]);
          return;
        }
        const list = json?.agents ?? [];
        setAgents(list);
        setSelected((current) => kept(current, list));
      } catch {
        if (live) {
          setError(t3("export.errors.network"));
          setAgents([]);
        }
      }
    })();
    return () => {
      live = false;
    };
  }, [api]);
  const body = exportBody(selected);
  const packBody = kind === "pack" ? packExportBody(selected, label, version, include) : null;
  const packKey = packBody ? JSON.stringify(packBody) : null;
  React3.useEffect(() => {
    if (!packKey) {
      setPackPreview(null);
      setPreviewing(false);
      setError(null);
      return;
    }
    let live = true;
    setPreviewing(true);
    const timer = setTimeout(() => {
      (async () => {
        try {
          const response = await api("export/pack/preview", { method: "POST", headers: { "content-type": "application/json" }, body: packKey });
          const json = await bodyOf(response);
          if (!live) return;
          if (!response.ok) {
            setError(t3(exportFailureKey(response.status, json)));
            setPackPreview(null);
            return;
          }
          setError(null);
          setPackPreview(json);
        } catch {
          if (live) setError(t3("export.errors.network"));
        } finally {
          if (live) setPreviewing(false);
        }
      })();
    }, 400);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [api, packKey]);
  const runPack = async () => {
    if (!packKey || !packPreview || previewing) return;
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      const response = await api("export/pack", { method: "POST", headers: { "content-type": "application/json" }, body: packKey });
      if (!response.ok) {
        setError(t3(exportFailureKey(response.status, await bodyOf(response))));
        return;
      }
      save(await response.blob(), packPreview.fileName);
      setDone(t3("export.pack.done", { file: packPreview.fileName }));
    } catch {
      setError(t3("export.errors.network"));
    } finally {
      setBusy(false);
    }
  };
  const run = async () => {
    if (kind === "pack") return runPack();
    if (!body) return;
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      const response = await api("export", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      if (!response.ok) {
        setError(t3(exportFailureKey(response.status, await bodyOf(response))));
        return;
      }
      save(await response.blob(), exportFileName(/* @__PURE__ */ new Date()));
      setDone(t3("export.done", { count: body.agents.length }));
    } catch {
      setError(t3("export.errors.network"));
    } finally {
      setBusy(false);
    }
  };
  if (agents === null) return /* @__PURE__ */ React3.createElement("p", { className: "text-sm text-muted-foreground" }, t3("export.loading"));
  const everyone = agents.length > 0 && agents.every((a) => selected.includes(a.name));
  const shownInclude = { memories: false, identityDocs: false, secretNames: false, roles: true, pipelines: true, ...packPreview?.include, ...include };
  const packInvalid = kind === "pack" && selected.length > 0 && selected.length <= EXPORT_DIALOG_MAX && (label.trim() !== "" || version.trim() !== "1.0.0") && packBody === null;
  const switchOf = (key) => (checked) => setInclude((current) => ({ ...current, [key]: checked }));
  const scrubbed = packPreview?.scrubbed;
  return /* @__PURE__ */ React3.createElement("div", { className: "flex flex-col gap-4" }, kind === "pack" && /* @__PURE__ */ React3.createElement("div", { className: "grid gap-3 sm:grid-cols-2" }, /* @__PURE__ */ React3.createElement("div", { className: "flex flex-col gap-1.5" }, /* @__PURE__ */ React3.createElement(Label4, { htmlFor: `${id}-label`, className: "text-xs" }, t3("export.pack.name")), /* @__PURE__ */ React3.createElement(Input4, { id: `${id}-label`, value: label, maxLength: 100, disabled: busy, "aria-invalid": packInvalid, onChange: (e) => setLabel(e.target.value) })), /* @__PURE__ */ React3.createElement("div", { className: "flex flex-col gap-1.5" }, /* @__PURE__ */ React3.createElement(Label4, { htmlFor: `${id}-version`, className: "text-xs" }, t3("export.pack.version")), /* @__PURE__ */ React3.createElement(Input4, { id: `${id}-version`, value: version, maxLength: 60, disabled: busy, "aria-invalid": packInvalid, onChange: (e) => setVersion(e.target.value) }))), agents.length === 0 && !error && /* @__PURE__ */ React3.createElement("p", { className: "text-sm text-muted-foreground" }, t3("export.empty")), agents.length > 0 && /* @__PURE__ */ React3.createElement(React3.Fragment, null, /* @__PURE__ */ React3.createElement("div", { className: "flex items-center gap-3" }, /* @__PURE__ */ React3.createElement(
    Switch2,
    {
      id: `${id}-all`,
      checked: everyone,
      disabled: busy,
      onCheckedChange: () => setSelected((current) => toggledAll(current, agents))
    }
  ), /* @__PURE__ */ React3.createElement(Label4, { htmlFor: `${id}-all`, className: "text-sm font-medium" }, t3("export.all", { count: agents.length }))), /* @__PURE__ */ React3.createElement("ul", { className: "flex max-h-80 flex-col gap-1 overflow-y-auto" }, agents.map((agent, index) => /* @__PURE__ */ React3.createElement("li", { key: agent.name, className: "flex items-center gap-3 rounded-md px-2 py-1.5 hover:bg-muted/40" }, /* @__PURE__ */ React3.createElement(
    Switch2,
    {
      id: `${id}-${index}`,
      checked: selected.includes(agent.name),
      disabled: busy,
      onCheckedChange: () => setSelected((current) => toggled(current, agent.name))
    }
  ), /* @__PURE__ */ React3.createElement(Label4, { htmlFor: `${id}-${index}`, className: "flex min-w-0 flex-1 flex-col" }, /* @__PURE__ */ React3.createElement("span", { className: "truncate text-sm" }, agent.name), (agent.role || agent.project) && /* @__PURE__ */ React3.createElement("span", { className: "truncate text-xs text-muted-foreground" }, [agent.role, agent.project].filter(Boolean).join(" \xB7 "))))))), kind === "archive" && /* @__PURE__ */ React3.createElement("p", { className: "rounded-md bg-muted/40 p-3 text-xs text-muted-foreground" }, t3("export.secrets")), kind === "pack" && /* @__PURE__ */ React3.createElement("section", { "aria-label": t3("export.leaves.title"), className: "flex flex-col gap-1.5 rounded-lg bg-muted/40 p-3" }, /* @__PURE__ */ React3.createElement("h3", { className: "text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground" }, t3("export.leaves.title")), /* @__PURE__ */ React3.createElement("ul", { className: "flex flex-col" }, /* @__PURE__ */ React3.createElement(LeaveRow, { label: t3("export.leaves.base"), fixed: "included" }), /* @__PURE__ */ React3.createElement(LeaveRow, { label: t3("export.leaves.paths"), fixed: "never" }), /* @__PURE__ */ React3.createElement(LeaveRow, { label: t3("export.leaves.history"), fixed: "never" }), /* @__PURE__ */ React3.createElement(LeaveRow, { label: t3("export.leaves.memories"), hint: t3("export.leaves.memoriesHint"), checked: shownInclude.memories, disabled: busy, onChange: switchOf("memories") }), /* @__PURE__ */ React3.createElement(LeaveRow, { label: t3("export.leaves.docs"), checked: shownInclude.identityDocs, disabled: busy, onChange: switchOf("identityDocs") }), /* @__PURE__ */ React3.createElement(LeaveRow, { label: t3("export.leaves.secretNames"), checked: shownInclude.secretNames, disabled: busy, onChange: switchOf("secretNames") }), /* @__PURE__ */ React3.createElement(
    LeaveRow,
    {
      label: t3("export.leaves.roles"),
      hint: shownInclude.roles && packPreview ? Object.keys(packPreview.roles).map(roleLabel).join(", ") || t3("export.leaves.none") : void 0,
      checked: shownInclude.roles,
      disabled: busy,
      onChange: switchOf("roles")
    }
  ), /* @__PURE__ */ React3.createElement(
    LeaveRow,
    {
      label: t3("export.leaves.pipelines"),
      hint: shownInclude.pipelines && packPreview ? packPreview.pipelines.join(", ") || t3("export.leaves.none") : void 0,
      checked: shownInclude.pipelines,
      disabled: busy,
      onChange: switchOf("pipelines")
    }
  )), previewing && /* @__PURE__ */ React3.createElement("p", { role: "status", className: "text-xs text-muted-foreground" }, t3("export.leaves.loading")), !previewing && scrubbed && scrubbed.paths + scrubbed.emails + scrubbed.tokens > 0 && /* @__PURE__ */ React3.createElement("p", { className: "text-xs text-muted-foreground" }, t3("export.leaves.scrubbed", scrubbed)), !previewing && packPreview && packPreview.warnings.length > 0 && /* @__PURE__ */ React3.createElement("ul", { className: "flex list-disc flex-col gap-1 pl-5 text-xs text-muted-foreground" }, packPreview.warnings.map((w, i) => /* @__PURE__ */ React3.createElement("li", { key: `${i}:${w}` }, w))), /* @__PURE__ */ React3.createElement("p", { className: "text-xs text-muted-foreground" }, t3("export.leaves.footer"))), packInvalid && /* @__PURE__ */ React3.createElement("p", { role: "alert", className: "text-sm text-destructive" }, t3("export.pack.invalid")), selected.length > EXPORT_DIALOG_MAX && /* @__PURE__ */ React3.createElement("p", { role: "alert", className: "text-sm text-destructive" }, t3("export.tooMany", { max: EXPORT_DIALOG_MAX })), error && /* @__PURE__ */ React3.createElement("p", { role: "alert", className: "rounded-md bg-destructive/10 p-3 text-sm text-destructive" }, error), done && /* @__PURE__ */ React3.createElement("p", { role: "status", className: "text-sm text-muted-foreground" }, done), /* @__PURE__ */ React3.createElement("div", { className: "flex justify-end" }, kind === "archive" ? /* @__PURE__ */ React3.createElement(Button4, { disabled: busy || body === null, onClick: () => void run() }, busy ? t3("export.running") : t3("export.run", { count: selected.length })) : /* @__PURE__ */ React3.createElement(Button4, { disabled: busy || previewing || packBody === null || packPreview === null, onClick: () => void run() }, busy ? t3("export.running") : t3("export.pack.run", { count: selected.length }))));
}
function ExportDialog({ api, open, onOpenChange }) {
  const [kind, setKind] = React3.useState("archive");
  React3.useEffect(() => {
    if (!open) setKind("archive");
  }, [open]);
  return /* @__PURE__ */ React3.createElement(Dialog4, { open, onOpenChange }, /* @__PURE__ */ React3.createElement(DialogContent4, { style: { maxWidth: 560, maxHeight: "85vh", overflowY: "auto" } }, /* @__PURE__ */ React3.createElement(DialogHeader4, null, /* @__PURE__ */ React3.createElement(DialogTitle4, null, t3("export.title")), /* @__PURE__ */ React3.createElement(DialogDescription4, null, t3(kind === "pack" ? "export.packDescription" : "export.description"))), /* @__PURE__ */ React3.createElement("div", { role: "radiogroup", "aria-label": t3("export.kind"), className: "inline-flex items-center gap-1 self-start rounded-lg bg-muted p-1" }, ["archive", "pack"].map((option) => /* @__PURE__ */ React3.createElement(
    "button",
    {
      key: option,
      type: "button",
      role: "radio",
      "aria-checked": kind === option,
      onClick: () => setKind(option),
      className: ui3.cn(
        "rounded-md px-3 py-1.5 text-xs font-medium transition-all",
        kind === option ? "bg-background text-foreground shadow" : "text-muted-foreground hover:text-foreground"
      )
    },
    t3(`export.kind.${option}`)
  ))), open && /* @__PURE__ */ React3.createElement(ExportBody, { api, kind })));
}
function ExportEntry({ api, menuItem = false }) {
  const [open, setOpen] = React3.useState(false);
  const glyph = /* @__PURE__ */ React3.createElement("svg", { viewBox: "0 0 24 24", className: "size-3.5", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true }, /* @__PURE__ */ React3.createElement("path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }), /* @__PURE__ */ React3.createElement("path", { d: "m17 8-5-5-5 5" }), /* @__PURE__ */ React3.createElement("path", { d: "M12 3v12" }));
  return /* @__PURE__ */ React3.createElement(React3.Fragment, null, menuItem ? /* @__PURE__ */ React3.createElement(MenuActionItem4, { icon: glyph, onClick: () => setOpen(true) }, t3("export.open")) : /* @__PURE__ */ React3.createElement(Button4, { size: "sm", variant: "outline", className: "h-7 shrink-0 gap-1.5 px-2.5 text-[11.5px] font-medium", onClick: () => setOpen(true) }, glyph, t3("export.open")), /* @__PURE__ */ React3.createElement(ExportDialog, { api, open, onOpenChange: setOpen }));
}
var MenuItem = ui3.DropdownMenuItem;
function DownloadGlyph() {
  return /* @__PURE__ */ React3.createElement("svg", { "aria-hidden": "true", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" }, /* @__PURE__ */ React3.createElement("path", { d: "M12 15V3" }), /* @__PURE__ */ React3.createElement("path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }), /* @__PURE__ */ React3.createElement("path", { d: "m7 10 5 5 5-5" }));
}
async function exportOne(api, name) {
  const body = exportBody([name]);
  if (!body) return "export.errors.invalid";
  try {
    const response = await api("export", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (!response.ok) return exportFailureKey(response.status, await bodyOf(response));
    save(await response.blob(), exportFileName(/* @__PURE__ */ new Date()));
    return null;
  } catch {
    return "export.errors.network";
  }
}
function ExportAgentMenuItem({ api }) {
  const agent = ui3.useAgentMenuItem();
  if (!agent) return null;
  return /* @__PURE__ */ React3.createElement(
    MenuItem,
    {
      onSelect: () => {
        void exportOne(api, agent.name).then((failure) => {
          if (failure) void ui3.confirmAction({ title: t3("export.failed", { name: agent.name }), description: t3(failure), confirmLabel: t3("export.ok") });
        });
      }
    },
    /* @__PURE__ */ React3.createElement(DownloadGlyph, null),
    t3("export.one")
  );
}

// src/sources/openbot-client.tsx
import React4 from "react";
async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    area.remove();
  }
}
async function copyExportSkill(api) {
  try {
    const response = await api("export-skill");
    if (!response.ok) return false;
    return await copyText(await response.text());
  } catch {
    return false;
  }
}
var COPIED_MS = 2e3;
function OpenBotSource({ label, description, skillLabel, skillCopied, skillFailed, api }) {
  const value = useAgentImport();
  const register = value?.registerSource;
  const [failed, setFailed] = React4.useState(false);
  const [copied, setCopied] = React4.useState(false);
  const run = React4.useCallback(async () => {
    const ok = await copyExportSkill(api);
    setFailed(!ok);
    setCopied(ok);
  }, [api]);
  React4.useEffect(() => {
    if (!copied) return void 0;
    const timer = setTimeout(() => setCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copied]);
  const actionLabel = copied ? skillCopied : skillLabel;
  React4.useEffect(
    () => register?.({ id: "openbot", label, description, accepts: ["zip"], action: { label: actionLabel, run } }),
    [register, label, description, actionLabel, run]
  );
  return failed ? /* @__PURE__ */ React4.createElement("p", { role: "alert", className: "text-sm text-destructive" }, skillFailed) : null;
}

// src/sources/hermes-client.tsx
import React5 from "react";
import * as ui4 from "@timon/ui";
var t4 = ui4.createTranslator(messages_default);
var Button6 = ui4.Button;
var HERMES_SOURCE_ID = "hermes";
function HermesSource({ detect, stage }) {
  const value = useAgentImport();
  const [found, setFound] = React5.useState(null);
  const [checked, setChecked] = React5.useState(/* @__PURE__ */ new Set());
  const id = React5.useId();
  React5.useEffect(() => {
    let live = true;
    detect().then((answer) => {
      if (!live || !answer?.found || answer.profiles.length === 0) return;
      setFound({ label: answer.label ?? "", profiles: answer.profiles });
      setChecked(new Set(answer.profiles.map((p) => p.name)));
    }).catch(() => void 0);
    return () => {
      live = false;
    };
  }, [detect]);
  if (!value || !found) return null;
  const chosen = found.profiles.map((p) => p.name).filter((name) => checked.has(name));
  const toggle = (name, on) => {
    setChecked((current) => {
      const next = new Set(current);
      if (on) next.add(name);
      else next.delete(name);
      return next;
    });
  };
  return /* @__PURE__ */ React5.createElement("div", { className: "flex flex-col gap-3 rounded-lg bg-muted/40 p-3", "data-source": HERMES_SOURCE_ID }, /* @__PURE__ */ React5.createElement("div", { className: "flex min-w-0 flex-col gap-0.5" }, /* @__PURE__ */ React5.createElement("span", { className: "text-sm font-medium" }, t4("hermesSource.label")), /* @__PURE__ */ React5.createElement("span", { className: "text-xs text-muted-foreground" }, t4("hermesSource.description", { label: found.label }))), /* @__PURE__ */ React5.createElement("fieldset", { className: "flex flex-wrap gap-x-4 gap-y-2", disabled: value.busy }, /* @__PURE__ */ React5.createElement("legend", { className: "sr-only" }, t4("hermesSource.profiles")), found.profiles.map((profile) => /* @__PURE__ */ React5.createElement("label", { key: profile.name, htmlFor: `${id}-${profile.name}`, className: "flex items-center gap-2 text-sm" }, /* @__PURE__ */ React5.createElement(
    "input",
    {
      id: `${id}-${profile.name}`,
      type: "checkbox",
      name: profile.name,
      className: "h-4 w-4 accent-primary",
      checked: checked.has(profile.name),
      onChange: (event) => toggle(profile.name, event.target.checked)
    }
  ), profile.displayName))), /* @__PURE__ */ React5.createElement("div", { className: "flex justify-end" }, /* @__PURE__ */ React5.createElement(
    Button6,
    {
      size: "sm",
      disabled: value.busy || chosen.length === 0,
      onClick: () => void value.submitStaged(HERMES_SOURCE_ID, () => stage(chosen))
    },
    t4("hermesSource.import")
  )));
}

// src/client.tsx
var t5 = ui5.createTranslator(messages_default);
var Slot2 = ui5.Slot;
var Button8 = ui5.Button;
var MenuActionItem6 = ui5.MenuActionItem;
var TooltipProvider2 = ui5.TooltipProvider;
var Tooltip2 = ui5.Tooltip;
var TooltipTrigger2 = ui5.TooltipTrigger;
var TooltipContent2 = ui5.TooltipContent;
var Input6 = ui5.Input;
var Label6 = ui5.Label;
var Switch4 = ui5.Switch;
var Select4 = ui5.Select;
var SelectTrigger4 = ui5.SelectTrigger;
var SelectValue4 = ui5.SelectValue;
var SelectContent4 = ui5.SelectContent;
var SelectItem4 = ui5.SelectItem;
var Dialog6 = ui5.Dialog;
var DialogContent6 = ui5.DialogContent;
var DialogHeader6 = ui5.DialogHeader;
var DialogTitle6 = ui5.DialogTitle;
var DialogDescription6 = ui5.DialogDescription;
var TIMON_SOURCE = {
  id: "timon",
  label: t5("timonSource.label"),
  description: t5("timonSource.description"),
  accepts: ["zip"]
};
var FILE_SOURCES = [
  { id: "markdown-agents", label: t5("markdownSource.label"), description: t5("markdownSource.description"), accepts: ["zip", "dir"] },
  { id: "yaml-agents", label: t5("yamlSource.label"), description: t5("yamlSource.description"), accepts: ["zip", "dir"] }
];
var isFolderSource = (id) => FOLDER_SOURCE_IDS.includes(id);
var INITIAL = {
  step: "source",
  staged: null,
  warnings: [],
  sourceId: null,
  preview: null,
  ready: false,
  choices: {},
  result: null,
  busy: false,
  error: null
};
function say(failure) {
  return "text" in failure ? failure.text : t5(failure.key, failure.vars);
}
var CallFailure = class extends Error {
  constructor(failure) {
    super("agent import call failed");
    this.failure = failure;
    this.name = "CallFailure";
  }
  failure;
};
var networkFailure = { key: "errors.network" };
async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}
async function sendArchive(api, file) {
  let response;
  try {
    response = await api("stage", { method: "POST", headers: { "content-type": "application/zip" }, body: file });
  } catch {
    throw new CallFailure(networkFailure);
  }
  const json = await readJson(response);
  if (!response.ok) throw new CallFailure(failureOf("stage", response.status, json));
  return json;
}
async function detectHermes(api) {
  try {
    const response = await api("hermes", { method: "GET" });
    return response.ok ? await readJson(response) : null;
  } catch {
    return null;
  }
}
async function stageHermes(api, profiles) {
  let response;
  try {
    response = await api("hermes/stage", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ profiles })
    });
  } catch {
    throw new CallFailure(networkFailure);
  }
  const json = await readJson(response);
  if (!response.ok) throw new CallFailure(failureOf("hermes/stage", response.status, json));
  return json;
}
function pickFolder() {
  return new Promise((resolve) => {
    const detail = { respond: resolve };
    if (window.dispatchEvent(new CustomEvent(PICK_FOLDER_EVENT, { cancelable: true, detail }))) resolve(void 0);
  });
}
async function stageFolder(api, source, path) {
  let response;
  try {
    response = await api("folder/stage", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ source, path })
    });
  } catch {
    throw new CallFailure(networkFailure);
  }
  const json = await readJson(response);
  if (!response.ok) throw new CallFailure(failureOf("folder/stage", response.status, json));
  return json;
}
var ControlsContext = React6.createContext(null);
function AgentImportProvider({ api, team, children }) {
  const [state, setState] = React6.useState(INITIAL);
  const [sources, setSources] = React6.useState([TIMON_SOURCE, ...FILE_SOURCES]);
  const [dirty, setDirty] = React6.useState(false);
  const [pack, setPack] = React6.useState(null);
  const [folder, setFolder] = React6.useState(null);
  const target = React6.useRef(null);
  const roles = React6.useRef(void 0);
  const token = React6.useRef(null);
  const latest = React6.useRef(state);
  latest.current = state;
  const post = React6.useCallback(async (path, body) => {
    let response;
    try {
      response = await api(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    } catch {
      throw new CallFailure(networkFailure);
    }
    const json = await readJson(response);
    if (!response.ok) throw new CallFailure(failureOf(path, response.status, json));
    return json;
  }, [api]);
  const discard = React6.useCallback(() => {
    const held = token.current;
    token.current = null;
    if (held) post("discard", { token: held }).catch(() => void 0);
  }, [post]);
  React6.useEffect(() => discard, [discard]);
  const fail = React6.useCallback((err) => {
    const failure = err instanceof CallFailure ? err.failure : networkFailure;
    setState((current) => ({ ...current, busy: false, error: say(failure) }));
  }, []);
  const addWarning = React6.useCallback((text) => {
    setState((current) => ({ ...current, warnings: [...current.warnings, text] }));
  }, []);
  const registerSource = React6.useCallback((source) => {
    setSources((current) => [...current.filter((s) => s.id !== source.id), source]);
    return () => setSources((current) => current.filter((s) => s !== source));
  }, []);
  const stageWith = React6.useCallback(async (sourceId, stage, folderPath) => {
    discard();
    setDirty(false);
    setPack(null);
    setFolder(folderPath === null ? null : { path: folderPath, listing: null });
    setState({ ...INITIAL, sourceId, busy: true });
    try {
      const staged = await stage();
      token.current = staged.token;
      const archive = { sha256: staged.sha256, size: staged.size, expiresAt: staged.expiresAt };
      setState((current) => ({ ...current, staged: archive }));
      const answer = await post("preview", { token: staged.token });
      setPack(answer.pack ?? null);
      setState((current) => ({
        ...current,
        step: "preview",
        busy: false,
        staged: answer.archive,
        preview: answer.preview,
        ready: answer.ready,
        choices: mergeChoices({}, answer.preview)
      }));
    } catch (err) {
      discard();
      fail(err);
    }
  }, [discard, fail, post]);
  const submitStaged = React6.useCallback(
    (sourceId, stage) => stageWith(sourceId, stage, null),
    [stageWith]
  );
  const submitFolder = React6.useCallback(async (sourceId) => {
    const path = await pickFolder();
    if (path === void 0) {
      setState((current) => ({ ...current, error: t5("folder.pickerUnavailable") }));
      return;
    }
    if (path === null) return;
    await stageWith(sourceId, async () => {
      const answer = await stageFolder(api, sourceId, path);
      setFolder({ path, listing: answer.folder });
      if (!answer.staged) throw new CallFailure({ key: `folder.nothing.${sourceId}` });
      return answer.staged;
    }, path);
  }, [api, stageWith]);
  const submitFile = React6.useCallback(async (sourceId, file) => {
    const refused = fileFailure(file);
    if (refused) {
      setState((current) => ({ ...current, error: say(refused) }));
      return;
    }
    await submitStaged(sourceId, () => sendArchive(api, file));
  }, [api, submitStaged]);
  const setChoice = React6.useCallback((sourceRef, patch) => {
    setDirty(true);
    setState((current) => {
      const before = current.choices[sourceRef] ?? { sourceRef };
      return { ...current, choices: { ...current.choices, [sourceRef]: { ...before, ...patch, sourceRef } } };
    });
  }, []);
  const setChoices = React6.useCallback((choices) => {
    setDirty(true);
    setState((current) => ({ ...current, choices }));
  }, []);
  const setTarget = React6.useCallback((next, nextRoles) => {
    target.current = next;
    roles.current = nextRoles;
  }, []);
  const refresh = React6.useCallback(async () => {
    const held = token.current;
    const now = latest.current;
    if (!held || !now.preview) return false;
    setState((current) => ({ ...current, busy: true, error: null }));
    try {
      const options = importOptions(now.sourceId, now.preview, now.choices);
      const body = requestBody(held, now.ready, team && target.current ? withPackChoices(options, target.current, roles.current) : options);
      const answer = await post("preview", body);
      setDirty(false);
      setState((current) => ({
        ...current,
        busy: false,
        staged: answer.archive,
        preview: answer.preview,
        ready: answer.ready,
        choices: mergeChoices(current.choices, answer.preview)
      }));
      return true;
    } catch (err) {
      fail(err);
      return false;
    }
  }, [fail, post, team]);
  const apply2 = React6.useCallback(async () => {
    const held = token.current;
    const now = latest.current;
    if (!held || !now.preview || !now.ready) return;
    const { included, updated } = applySummary(now.preview, now.choices);
    if (included === 0) return;
    if (!team) {
      const description = updated > 0 ? `${t5("confirm.body")} ${t5("confirm.bodyUpdate", { updated })}` : t5("confirm.body");
      const yes = await ui5.confirmAction({
        title: t5("confirm.title", { count: included }),
        description,
        confirmLabel: t5("confirm.yes")
      });
      if (!yes) return;
    }
    setState((current) => ({ ...current, busy: true, error: null }));
    let options = importOptions(now.sourceId, now.preview, now.choices);
    if (team) {
      try {
        options = await packApplyOptions(options, target.current, team.load, roles.current);
      } catch {
        setState((current) => ({ ...current, busy: false, error: t5("team.errors.unavailable") }));
        return;
      }
    }
    token.current = null;
    try {
      const result = await post("apply", requestBody(held, now.ready, options));
      setState((current) => ({ ...current, step: "result", busy: false, staged: null, result }));
    } catch (err) {
      setState((current) => ({ ...INITIAL, sourceId: current.sourceId }));
      fail(err);
    }
  }, [fail, post, team]);
  const reset = React6.useCallback(() => {
    discard();
    setDirty(false);
    setPack(null);
    setFolder(null);
    setState(INITIAL);
  }, [discard]);
  const value = React6.useMemo(
    () => ({ ...state, sources, addWarning, registerSource, submitFile, submitStaged }),
    [state, sources, addWarning, registerSource, submitFile, submitStaged]
  );
  const controls = React6.useMemo(
    () => ({ setChoice, setChoices, pack, setTarget, refresh, apply: apply2, reset, dirty, submitFolder, folder }),
    [setChoice, setChoices, pack, setTarget, refresh, apply2, reset, dirty, submitFolder, folder]
  );
  const Context = agentImportContext();
  return /* @__PURE__ */ React6.createElement(Context.Provider, { value }, /* @__PURE__ */ React6.createElement(ControlsContext.Provider, { value: controls }, children));
}
function useImport() {
  const value = React6.useContext(agentImportContext());
  const controls = React6.useContext(ControlsContext);
  if (!value || !controls) throw new Error("The import assistant is rendered outside of its provider.");
  return { value, controls };
}
function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MiB`;
}
function formatTime(epochMs) {
  return new Date(epochMs).toLocaleTimeString(ui5.getLocale(), { hour: "2-digit", minute: "2-digit" });
}
function Notice({ tone = "muted", children }) {
  const toneClass = tone === "error" ? "bg-destructive/10 text-destructive" : tone === "warning" ? "bg-warning/10 text-foreground" : "bg-muted/40 text-muted-foreground";
  return /* @__PURE__ */ React6.createElement("div", { role: tone === "error" ? "alert" : void 0, className: ui5.cn("rounded-md p-3 text-sm", toneClass) }, children);
}
function WarningList({ items }) {
  if (items.length === 0) return null;
  return /* @__PURE__ */ React6.createElement("ul", { className: "flex list-disc flex-col gap-1 pl-5 text-sm text-muted-foreground" }, items.map((item, index) => /* @__PURE__ */ React6.createElement("li", { key: `${index}:${item}` }, item)));
}
function SourceCard({ source }) {
  const { value, controls } = useImport();
  const picker = React6.useRef(null);
  const takesZip = source.accepts.includes("zip");
  const folderSource = isFolderSource(source.id) ? source.id : null;
  return /* @__PURE__ */ React6.createElement("li", { className: "flex flex-wrap items-center gap-3 rounded-lg bg-muted/40 p-3" }, /* @__PURE__ */ React6.createElement("div", { className: "flex min-w-0 flex-1 flex-col gap-0.5" }, /* @__PURE__ */ React6.createElement("span", { className: "text-sm font-medium" }, source.label), source.description && /* @__PURE__ */ React6.createElement("span", { className: "text-xs text-muted-foreground" }, source.description), folderSource && /* @__PURE__ */ React6.createElement("span", { className: "text-xs text-muted-foreground" }, t5("folderHint"))), /* @__PURE__ */ React6.createElement("div", { className: "flex flex-col items-stretch gap-2" }, source.action && /* @__PURE__ */ React6.createElement(Button8, { size: "sm", variant: "outline", disabled: value.busy, onClick: () => void source.action?.run() }, source.action.label), folderSource && /* @__PURE__ */ React6.createElement(Button8, { size: "sm", variant: "outline", disabled: value.busy, onClick: () => void controls.submitFolder(folderSource) }, t5("pickFolder")), takesZip && /* @__PURE__ */ React6.createElement(React6.Fragment, null, /* @__PURE__ */ React6.createElement(
    "input",
    {
      ref: picker,
      type: "file",
      accept: ".zip,application/zip,application/x-zip-compressed",
      className: "sr-only",
      tabIndex: -1,
      "aria-hidden": true,
      onChange: (event) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (file) void value.submitFile(source.id, file);
      }
    }
  ), /* @__PURE__ */ React6.createElement(Button8, { size: "sm", variant: "outline", disabled: value.busy, onClick: () => picker.current?.click() }, t5("pickZip")))));
}
function SourceStep() {
  const { value } = useImport();
  return /* @__PURE__ */ React6.createElement("div", { className: "flex flex-col gap-3" }, /* @__PURE__ */ React6.createElement("h3", { className: "text-sm font-medium" }, t5("sources")), value.sources.length > 0 ? /* @__PURE__ */ React6.createElement("ul", { className: "flex flex-col gap-2" }, value.sources.map((source) => /* @__PURE__ */ React6.createElement(SourceCard, { key: source.id, source }))) : /* @__PURE__ */ React6.createElement("p", { className: "text-sm text-muted-foreground" }, t5("noSource")), /* @__PURE__ */ React6.createElement(Slot2, { name: SOURCE_SLOT }), value.busy && /* @__PURE__ */ React6.createElement(BusyLine, null));
}
function BusyLine() {
  const { value, controls } = useImport();
  const text = value.staged ? t5("previewing") : controls.folder ? t5("readingFolder") : t5("staging");
  return /* @__PURE__ */ React6.createElement("p", { role: "status", className: "text-sm text-muted-foreground" }, text);
}
function reasonText(reason) {
  const key = `folder.reason.${reason}`;
  return key in messages_default.en ? t5(key) : reason;
}
function FolderFiles() {
  const { controls } = useImport();
  const picked = controls.folder;
  const listing = picked?.listing;
  if (!picked || !listing) return null;
  const list = "flex max-h-40 list-none flex-col gap-0.5 overflow-y-auto p-0 text-xs text-muted-foreground";
  return /* @__PURE__ */ React6.createElement("div", { className: "flex flex-col gap-2 rounded-md bg-muted/40 p-3" }, /* @__PURE__ */ React6.createElement("p", { className: "m-0 break-all text-xs text-muted-foreground" }, t5("folder.path", { path: picked.path })), listing.recognised.length > 0 && /* @__PURE__ */ React6.createElement("div", { className: "flex flex-col gap-1" }, /* @__PURE__ */ React6.createElement("span", { className: "text-sm font-medium" }, t5("folder.recognised", { count: listing.recognised.length })), /* @__PURE__ */ React6.createElement("ul", { className: list }, listing.recognised.map((path) => /* @__PURE__ */ React6.createElement("li", { key: path, className: "break-all" }, path)))), listing.passedOver.length > 0 && /* @__PURE__ */ React6.createElement("div", { className: "flex flex-col gap-1" }, /* @__PURE__ */ React6.createElement("span", { className: "text-sm font-medium" }, t5("folder.passedOver", { count: listing.passedOver.length })), /* @__PURE__ */ React6.createElement("ul", { className: list }, listing.passedOver.map((file) => /* @__PURE__ */ React6.createElement("li", { key: file.path, className: "break-all" }, t5("folder.passedOverItem", { path: file.path, reason: reasonText(file.reason) }))))), listing.recognised.length === 0 && listing.passedOver.length === 0 && /* @__PURE__ */ React6.createElement("p", { className: "m-0 text-xs text-muted-foreground" }, t5("folder.empty")), listing.more > 0 && /* @__PURE__ */ React6.createElement("p", { className: "m-0 text-xs text-muted-foreground" }, t5("folder.more", { count: listing.more })));
}
var ACTION_CLASS = {
  create: "bg-primary/15 text-foreground",
  update: "bg-warning/10 text-foreground",
  skip: "bg-muted text-muted-foreground"
};
function Chip({ className, children }) {
  return /* @__PURE__ */ React6.createElement("span", { className: ui5.cn("shrink-0 rounded-full px-2 py-0.5 text-xs", className) }, children);
}
function ElementToggle({ element, count, on, disabled, onToggle }) {
  const label = t5(`element.${element}`);
  return /* @__PURE__ */ React6.createElement(
    "button",
    {
      type: "button",
      "aria-pressed": on,
      disabled,
      onClick: onToggle,
      className: ui5.cn(
        "rounded-full px-2.5 py-1 text-xs transition-colors disabled:opacity-50",
        on ? "bg-primary/15 text-foreground hover:bg-primary/25" : "bg-muted/60 text-muted-foreground line-through hover:bg-muted"
      )
    },
    count > 0 ? t5("elementCount", { label, count }) : label
  );
}
var NO_PROJECT = ":none";
function AgentCard({ agent, team = false }) {
  const { value, controls } = useImport();
  const choice = value.choices[agent.sourceRef];
  const shown = shownChoice(agent, choice);
  const projects = projectOptions(value.preview?.projects, shown.project);
  const id = React6.useId();
  const included = shown.include;
  const locked = value.busy || !included;
  const elements = IMPORT_ELEMENTS.filter((element) => agent.elements?.[element] !== void 0);
  return /* @__PURE__ */ React6.createElement("li", { className: ui5.cn("flex flex-col gap-3 rounded-lg bg-muted/40 p-3", !included && "opacity-70") }, /* @__PURE__ */ React6.createElement("div", { className: "flex items-center gap-3" }, /* @__PURE__ */ React6.createElement(
    Switch4,
    {
      checked: included,
      disabled: value.busy || shown.lockedOut,
      "aria-label": t5("agent.include"),
      onCheckedChange: (checked) => controls.setChoice(agent.sourceRef, { include: checked })
    }
  ), /* @__PURE__ */ React6.createElement("div", { className: "flex min-w-0 flex-1 flex-col" }, /* @__PURE__ */ React6.createElement("span", { className: "truncate text-sm font-medium" }, shown.name || agent.displayName), /* @__PURE__ */ React6.createElement("span", { className: "truncate text-xs text-muted-foreground" }, t5("agent.from", { name: agent.displayName }))), /* @__PURE__ */ React6.createElement(Chip, { className: ACTION_CLASS[agent.action] }, t5(`action.${agent.action}`))), included && /* @__PURE__ */ React6.createElement("div", { className: "grid gap-3 sm:grid-cols-2" }, /* @__PURE__ */ React6.createElement("div", { className: "flex flex-col gap-1.5" }, /* @__PURE__ */ React6.createElement(Label6, { htmlFor: `${id}-name`, className: "text-xs" }, t5("agent.name")), /* @__PURE__ */ React6.createElement(
    Input6,
    {
      id: `${id}-name`,
      value: shown.name,
      maxLength: 100,
      disabled: locked,
      onChange: (event) => controls.setChoice(agent.sourceRef, { name: event.target.value })
    }
  )), /* @__PURE__ */ React6.createElement("div", { className: "flex flex-col gap-1.5" }, /* @__PURE__ */ React6.createElement(Label6, { htmlFor: `${id}-role`, className: "text-xs" }, t5("agent.role")), /* @__PURE__ */ React6.createElement(
    Select4,
    {
      value: shown.role,
      disabled: locked,
      onValueChange: (role) => controls.setChoice(agent.sourceRef, { role })
    },
    /* @__PURE__ */ React6.createElement(SelectTrigger4, { id: `${id}-role`, "aria-label": t5("agent.role") }, /* @__PURE__ */ React6.createElement(SelectValue4, null)),
    /* @__PURE__ */ React6.createElement(SelectContent4, null, IMPORT_ROLES.map((role) => /* @__PURE__ */ React6.createElement(SelectItem4, { key: role, value: role }, t5(`role.${role}`))), !IMPORT_ROLES.includes(shown.role) && /* @__PURE__ */ React6.createElement(SelectItem4, { value: shown.role }, shown.role))
  )), !team && /* @__PURE__ */ React6.createElement(React6.Fragment, null, /* @__PURE__ */ React6.createElement("div", { className: "flex flex-col gap-1.5" }, /* @__PURE__ */ React6.createElement(Label6, { htmlFor: `${id}-project`, className: "text-xs" }, t5("agent.project")), projects ? /* @__PURE__ */ React6.createElement(
    Select4,
    {
      value: shown.project ?? NO_PROJECT,
      disabled: locked,
      onValueChange: (project) => controls.setChoice(agent.sourceRef, { project: project === NO_PROJECT ? null : project })
    },
    /* @__PURE__ */ React6.createElement(SelectTrigger4, { id: `${id}-project`, "aria-label": t5("agent.project") }, /* @__PURE__ */ React6.createElement(SelectValue4, null)),
    /* @__PURE__ */ React6.createElement(SelectContent4, null, /* @__PURE__ */ React6.createElement(SelectItem4, { value: NO_PROJECT }, t5("agent.projectNone")), projects.map((option) => /* @__PURE__ */ React6.createElement(SelectItem4, { key: option.slug, value: option.slug }, option.known ? option.label : t5("agent.projectUnknown", { slug: option.slug }))))
  ) : (
    // A daemon that lists no project (an older one, or none to list): the slug is typed.
    /* @__PURE__ */ React6.createElement(
      Input6,
      {
        id: `${id}-project`,
        value: shown.project ?? "",
        placeholder: t5("agent.projectNone"),
        maxLength: 64,
        disabled: locked,
        onChange: (event) => controls.setChoice(agent.sourceRef, { project: event.target.value.trim() || null })
      }
    )
  )), /* @__PURE__ */ React6.createElement("div", { className: "flex flex-col gap-1.5" }, /* @__PURE__ */ React6.createElement(Label6, { htmlFor: `${id}-cwd`, className: "text-xs" }, t5("agent.cwd")), /* @__PURE__ */ React6.createElement(
    Input6,
    {
      id: `${id}-cwd`,
      value: shown.cwd ?? "",
      placeholder: t5("agent.cwdNone"),
      maxLength: 1024,
      disabled: locked,
      "aria-invalid": agent.cwdMissing === true,
      onChange: (event) => controls.setChoice(agent.sourceRef, { cwd: event.target.value })
    }
  )))), included && agent.cwdMissing && /* @__PURE__ */ React6.createElement(Notice, { tone: "warning" }, t5("agent.cwdMissing")), included && agent.cwdSuggestion && !shown.cwd && /* @__PURE__ */ React6.createElement(Notice, { tone: "warning" }, /* @__PURE__ */ React6.createElement("div", { className: "flex flex-wrap items-center gap-2" }, /* @__PURE__ */ React6.createElement("span", { className: "min-w-0 break-all" }, t5("agent.cwdSuggested", { path: agent.cwdSuggestion })), /* @__PURE__ */ React6.createElement(
    Button8,
    {
      size: "sm",
      variant: "outline",
      disabled: locked,
      onClick: () => controls.setChoice(agent.sourceRef, { cwd: agent.cwdSuggestion ?? null })
    },
    t5("agent.cwdUse")
  ))), included && elements.length > 0 && /* @__PURE__ */ React6.createElement("div", { className: "flex flex-col gap-1.5" }, /* @__PURE__ */ React6.createElement("span", { className: "text-xs text-muted-foreground" }, t5("agent.elements")), /* @__PURE__ */ React6.createElement("div", { className: "flex flex-wrap gap-1.5" }, elements.map((element) => {
    const on = shown.elements[element] ?? true;
    return /* @__PURE__ */ React6.createElement(
      ElementToggle,
      {
        key: element,
        element,
        count: agent.elements?.[element]?.count ?? 0,
        on,
        disabled: locked,
        onToggle: () => controls.setChoice(agent.sourceRef, { elements: { ...choice?.elements, [element]: !on } })
      }
    );
  }))), team && included && (shown.elements.mcp === true || shown.elements.routines === true) && /* @__PURE__ */ React6.createElement("p", { className: "text-xs text-muted-foreground" }, t5("team.createdOff")), !team && included && (agent.activeRoutines ?? 0) > 0 && shown.elements.routines === true && /* @__PURE__ */ React6.createElement("div", { className: "flex items-start gap-3" }, /* @__PURE__ */ React6.createElement(
    Switch4,
    {
      id: `${id}-routines`,
      checked: shown.keepRoutinesActive,
      disabled: locked,
      onCheckedChange: (checked) => controls.setChoice(agent.sourceRef, { keepRoutinesActive: checked })
    }
  ), /* @__PURE__ */ React6.createElement("div", { className: "flex min-w-0 flex-col gap-0.5" }, /* @__PURE__ */ React6.createElement(Label6, { htmlFor: `${id}-routines`, className: "text-xs" }, t5("agent.routinesActive", { count: agent.activeRoutines ?? 0 })), /* @__PURE__ */ React6.createElement("span", { className: "text-xs text-muted-foreground" }, t5("agent.routinesActiveHint")))), /* @__PURE__ */ React6.createElement(WarningList, { items: agent.warnings }));
}
function PreviewStep() {
  const { value, controls } = useImport();
  const preview = value.preview;
  const { included } = applySummary(preview, value.choices);
  const warnings = [...value.warnings, ...preview?.warnings ?? []];
  return /* @__PURE__ */ React6.createElement("div", { className: "flex flex-col gap-4" }, /* @__PURE__ */ React6.createElement("div", { className: "flex flex-col gap-1" }, /* @__PURE__ */ React6.createElement("h3", { className: "text-sm font-medium" }, t5("preview.title")), value.staged && /* @__PURE__ */ React6.createElement("p", { className: "text-xs text-muted-foreground" }, t5("preview.archive", { size: formatSize(value.staged.size), time: formatTime(value.staged.expiresAt) }))), !value.ready && /* @__PURE__ */ React6.createElement(Notice, { tone: "warning" }, t5("preview.notReady")), value.ready && preview && preview.agents.length === 0 && /* @__PURE__ */ React6.createElement(Notice, null, t5("preview.empty")), warnings.length > 0 && /* @__PURE__ */ React6.createElement("div", { className: "flex flex-col gap-1.5 rounded-md bg-warning/10 p-3" }, /* @__PURE__ */ React6.createElement("span", { className: "text-sm font-medium" }, t5("preview.warnings")), /* @__PURE__ */ React6.createElement(WarningList, { items: warnings })), preview && preview.agents.length > 0 && /* @__PURE__ */ React6.createElement(React6.Fragment, null, /* @__PURE__ */ React6.createElement("p", { className: "text-xs text-muted-foreground" }, t5("preview.count", { count: preview.agents.length })), /* @__PURE__ */ React6.createElement("ul", { className: "flex flex-col gap-3" }, preview.agents.map((agent) => /* @__PURE__ */ React6.createElement(AgentCard, { key: agent.sourceRef, agent })))), value.busy && /* @__PURE__ */ React6.createElement("p", { role: "status", className: "text-sm text-muted-foreground" }, t5("previewing")), /* @__PURE__ */ React6.createElement("div", { className: "flex flex-wrap items-center justify-end gap-2" }, /* @__PURE__ */ React6.createElement(Button8, { variant: "ghost", disabled: value.busy, onClick: controls.reset }, t5("preview.back")), value.ready && controls.dirty && /* @__PURE__ */ React6.createElement(Button8, { variant: "outline", disabled: value.busy, onClick: () => void controls.refresh() }, t5("preview.refresh")), /* @__PURE__ */ React6.createElement(Button8, { disabled: value.busy || !value.ready || controls.dirty || included === 0, onClick: () => void controls.apply() }, t5("preview.apply", { count: included }))));
}
var STATUS_CLASS = {
  created: "bg-primary/15 text-foreground",
  updated: "bg-primary/15 text-foreground",
  skipped: "bg-muted text-muted-foreground",
  failed: "bg-destructive/15 text-destructive"
};
function ResultStep({ onDone }) {
  const { value, controls } = useImport();
  const result = value.result;
  if (!result) return null;
  const ok = result.agents.filter((agent) => agent.status === "created" || agent.status === "updated").length;
  const failed = result.agents.filter((agent) => agent.status === "failed").length;
  return /* @__PURE__ */ React6.createElement("div", { className: "flex flex-col gap-4" }, /* @__PURE__ */ React6.createElement("div", { className: "flex flex-col gap-1" }, /* @__PURE__ */ React6.createElement("h3", { className: "text-sm font-medium" }, t5("result.title")), /* @__PURE__ */ React6.createElement("p", { className: "text-xs text-muted-foreground" }, t5("result.summary", { ok, failed }))), /* @__PURE__ */ React6.createElement(WarningList, { items: result.warnings }), /* @__PURE__ */ React6.createElement("ul", { className: "flex flex-col gap-2" }, result.agents.map((agent) => /* @__PURE__ */ React6.createElement("li", { key: agent.sourceRef, className: "flex flex-col gap-1.5 rounded-lg bg-muted/40 p-3" }, /* @__PURE__ */ React6.createElement("div", { className: "flex items-center gap-3" }, /* @__PURE__ */ React6.createElement("span", { className: "min-w-0 flex-1 truncate text-sm font-medium" }, agent.agent ?? agent.displayName), /* @__PURE__ */ React6.createElement(Chip, { className: STATUS_CLASS[agent.status] }, t5(`result.${agent.status}`))), agent.error && /* @__PURE__ */ React6.createElement("p", { className: "text-xs text-destructive" }, agent.error), /* @__PURE__ */ React6.createElement(WarningList, { items: agent.warnings })))), /* @__PURE__ */ React6.createElement("div", { className: "flex flex-wrap items-center justify-end gap-2" }, /* @__PURE__ */ React6.createElement(Button8, { variant: "outline", onClick: controls.reset }, t5("result.again")), onDone && /* @__PURE__ */ React6.createElement(Button8, { onClick: onDone }, t5("result.done"))));
}
function Assistant({ onDone }) {
  const { value } = useImport();
  return /* @__PURE__ */ React6.createElement("div", { className: "flex flex-col gap-4" }, value.error && /* @__PURE__ */ React6.createElement(Notice, { tone: "error" }, value.error), value.step !== "result" && /* @__PURE__ */ React6.createElement(FolderFiles, null), value.step === "source" && /* @__PURE__ */ React6.createElement(SourceStep, null), value.step === "preview" && /* @__PURE__ */ React6.createElement(PreviewStep, null), value.step === "result" && /* @__PURE__ */ React6.createElement(ResultStep, { onDone }));
}
function AgentImportSettings({ api }) {
  return /* @__PURE__ */ React6.createElement(AgentImportProvider, { api }, /* @__PURE__ */ React6.createElement("section", { className: "flex flex-col gap-5 p-4" }, /* @__PURE__ */ React6.createElement("div", { className: "flex flex-col gap-1" }, /* @__PURE__ */ React6.createElement("h2", { className: "text-base font-semibold" }, t5("title")), /* @__PURE__ */ React6.createElement("p", { className: "text-sm text-muted-foreground" }, t5("intro"))), /* @__PURE__ */ React6.createElement(Assistant, null)));
}
function DialogBody({ onPending, onDone }) {
  const { value } = useImport();
  const pending2 = value.step === "preview" || value.busy;
  React6.useEffect(() => onPending(pending2), [onPending, pending2]);
  return /* @__PURE__ */ React6.createElement(Assistant, { onDone });
}
function ImportDialog({ api, open, onOpenChange }) {
  const pending2 = React6.useRef(false);
  const setPending2 = React6.useCallback((value) => {
    pending2.current = value;
  }, []);
  const close = React6.useCallback(async (ask) => {
    if (ask && pending2.current) {
      const yes = await ui5.confirmAction({
        title: t5("closeConfirm.title"),
        description: t5("closeConfirm.body"),
        confirmLabel: t5("closeConfirm.yes"),
        destructive: true
      });
      if (!yes) return;
    }
    pending2.current = false;
    onOpenChange(false);
  }, [onOpenChange]);
  return /* @__PURE__ */ React6.createElement(Dialog6, { open, onOpenChange: (next) => {
    if (!next) void close(true);
  } }, /* @__PURE__ */ React6.createElement(DialogContent6, { style: { maxWidth: 720, maxHeight: "85vh", overflowY: "auto" } }, /* @__PURE__ */ React6.createElement(DialogHeader6, null, /* @__PURE__ */ React6.createElement(DialogTitle6, null, t5("title")), /* @__PURE__ */ React6.createElement(DialogDescription6, null, t5("dialogDescription"))), open && /* @__PURE__ */ React6.createElement(AgentImportProvider, { api }, /* @__PURE__ */ React6.createElement(DialogBody, { onPending: setPending2, onDone: () => void close(false) }))));
}
function ToolbarEntry({ api, menuItem = false }) {
  const [open, setOpen] = React6.useState(false);
  const glyph = /* @__PURE__ */ React6.createElement("svg", { viewBox: "0 0 24 24", className: "size-3.5", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true }, /* @__PURE__ */ React6.createElement("path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }), /* @__PURE__ */ React6.createElement("path", { d: "m7 10 5 5 5-5" }), /* @__PURE__ */ React6.createElement("path", { d: "M12 15V3" }));
  return /* @__PURE__ */ React6.createElement(React6.Fragment, null, menuItem ? /* @__PURE__ */ React6.createElement(MenuActionItem6, { icon: glyph, onClick: () => setOpen(true) }, t5("open")) : /* @__PURE__ */ React6.createElement(Button8, { size: "sm", variant: "outline", className: "h-7 shrink-0 gap-1.5 px-2.5 text-[11.5px] font-medium", onClick: () => setOpen(true) }, glyph, t5("open")), /* @__PURE__ */ React6.createElement(ImportDialog, { api, open, onOpenChange: setOpen }));
}
function RailEntry({ api }) {
  const [open, setOpen] = React6.useState(false);
  return /* @__PURE__ */ React6.createElement(React6.Fragment, null, /* @__PURE__ */ React6.createElement(TooltipProvider2, { delayDuration: 300 }, /* @__PURE__ */ React6.createElement(Tooltip2, null, /* @__PURE__ */ React6.createElement(TooltipTrigger2, { asChild: true }, /* @__PURE__ */ React6.createElement(
    "button",
    {
      type: "button",
      "aria-label": t5("openIcon"),
      onClick: () => setOpen(true),
      className: "grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    },
    /* @__PURE__ */ React6.createElement("svg", { viewBox: "0 0 24 24", className: "size-4", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true }, /* @__PURE__ */ React6.createElement("path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }), /* @__PURE__ */ React6.createElement("path", { d: "m7 10 5 5 5-5" }), /* @__PURE__ */ React6.createElement("path", { d: "M12 15V3" }))
  )), /* @__PURE__ */ React6.createElement(TooltipContent2, { side: "top", sideOffset: 6, className: "rounded-md bg-popover px-2 py-1 text-[11.5px] font-medium text-popover-foreground shadow-elev-2" }, t5("openIcon")))), /* @__PURE__ */ React6.createElement(ImportDialog, { api, open, onOpenChange: setOpen }));
}
function OnboardingEntry({ api }) {
  const [open, setOpen] = React6.useState(false);
  return /* @__PURE__ */ React6.createElement(React6.Fragment, null, /* @__PURE__ */ React6.createElement(
    "button",
    {
      type: "button",
      className: "text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground",
      onClick: () => setOpen(true)
    },
    t5("openOnboarding")
  ), /* @__PURE__ */ React6.createElement(ImportDialog, { api, open, onOpenChange: setOpen }));
}
function OpenBotEntry({ api }) {
  return /* @__PURE__ */ React6.createElement(
    OpenBotSource,
    {
      label: t5("otherAgentSource.label"),
      description: t5("otherAgentSource.description"),
      skillLabel: t5("otherAgentSource.copySkill"),
      skillCopied: t5("otherAgentSource.skillCopied"),
      skillFailed: t5("otherAgentSource.copyFailed"),
      api
    }
  );
}
var ENTRY_SLOTS = ["agents.toolbar", "onboarding.agent"];
var RAIL_SLOT = "bots.rail.action";
var AGENT_MENU_SLOT = "agent.menu.item";
function apply(ctx) {
  const api = (path, init) => ctx.api(path, init);
  const Settings = () => /* @__PURE__ */ React6.createElement(AgentImportSettings, { api });
  const Toolbar = () => /* @__PURE__ */ React6.createElement(ToolbarEntry, { api });
  const navigate = (href) => ctx.navigate(href);
  const AddTeam = () => /* @__PURE__ */ React6.createElement(AddTeamEntry, { api, navigate });
  const Onboarding = () => /* @__PURE__ */ React6.createElement(OnboardingEntry, { api });
  const Export = () => /* @__PURE__ */ React6.createElement(ExportEntry, { api });
  const MenuImport = () => /* @__PURE__ */ React6.createElement(ToolbarEntry, { api, menuItem: true });
  const MenuExport = () => /* @__PURE__ */ React6.createElement(ExportEntry, { api, menuItem: true });
  const MenuAddTeam = () => /* @__PURE__ */ React6.createElement(AddTeamEntry, { api, navigate, menuItem: true });
  const Rail = () => /* @__PURE__ */ React6.createElement(RailEntry, { api });
  const ExportAgent = () => /* @__PURE__ */ React6.createElement(ExportAgentMenuItem, { api });
  const detect = () => detectHermes(api);
  const stage = (profiles) => stageHermes(api, profiles);
  const HermesEntry = () => /* @__PURE__ */ React6.createElement(HermesSource, { detect, stage });
  const OtherAgents = () => /* @__PURE__ */ React6.createElement(OpenBotEntry, { api });
  ctx.effect(listenForTeams);
  const disposers = [
    ctx.slots.register({ slot: "settings.section", children: { [SOURCE_SLOT]: "list" } }, Settings),
    // After the section: the socket only exists while the section holds it open.
    ctx.slots.register({ slot: SOURCE_SLOT }, OtherAgents),
    ctx.slots.register({ slot: SOURCE_SLOT }, HermesEntry),
    ctx.slots.register({ slot: ENTRY_SLOTS[0] }, Toolbar),
    ctx.slots.register({ slot: ENTRY_SLOTS[0] }, AddTeam),
    ctx.slots.register({ slot: ENTRY_SLOTS[0] }, Export),
    ctx.slots.register({ slot: "agents.action" }, MenuImport),
    ctx.slots.register({ slot: "agents.action" }, MenuAddTeam),
    ctx.slots.register({ slot: "agents.action" }, MenuExport),
    ctx.slots.register({ slot: ENTRY_SLOTS[1] }, Onboarding),
    ctx.slots.register({ slot: RAIL_SLOT }, Rail),
    ctx.slots.register({ slot: AGENT_MENU_SLOT }, ExportAgent)
  ];
  return () => {
    for (const dispose of disposers.reverse()) dispose();
  };
}
export {
  AGENT_MENU_SLOT,
  AgentCard,
  AgentImportProvider,
  CallFailure,
  Chip,
  ENTRY_SLOTS,
  Notice,
  RAIL_SLOT,
  WarningList,
  apply,
  readJson,
  say,
  useImport
};
