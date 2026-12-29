// src/model.ts
var GOOGLE_SERVICES = ["gmail", "calendar", "drive"];
var GOOGLE_LEVELS = ["none", "read", "draft", "organize"];
function connectorAbsent(connector) {
  return connector.client === "none" || connector.client === void 0 && !connector.available;
}
function serviceLevels(service) {
  return service === "gmail" ? GOOGLE_LEVELS : ["none", "read", "draft"];
}
function shownLevel(service, level) {
  return service !== "gmail" && level === "organize" ? "draft" : level;
}
function levelKey(service, level) {
  const shown = shownLevel(service, level);
  if (service !== "gmail" && shown === "draft") return "level.edit";
  return `level.${shown}`;
}
function rank(level) {
  return GOOGLE_LEVELS.indexOf(level);
}
function serviceState(account, service) {
  const asked = shownLevel(service, account.levels[service]);
  const granted = shownLevel(service, account.granted[service]);
  if (asked === "none") return { kind: "off" };
  if (rank(granted) < rank(asked)) return { kind: "partial", level: granted, asked };
  return { kind: "on", level: asked };
}
function servicesAsked(account) {
  return GOOGLE_SERVICES.filter((s) => account.levels[s] !== "none");
}
function accountTone(account) {
  if (account.state === "reconnect_required") return "action";
  return GOOGLE_SERVICES.some((s) => serviceState(account, s).kind === "partial") ? "action" : "ready";
}
function withLevel(levels, service, level) {
  return { ...levels, [service]: level };
}
function assignableAgents(agents) {
  return agents.filter((a) => !a.ephemeral).sort((a, b) => a.name.localeCompare(b.name));
}
function agentsWithServer(agents, serverId) {
  return agents.filter((a) => (a.mcp_servers ?? []).includes(serverId)).map((a) => a.name).sort((a, b) => a.localeCompare(b));
}
function serverAssignments(agents, serverId, chosen) {
  const out = [];
  for (const agent of agents) {
    const list = agent.mcp_servers ?? [];
    const has = list.includes(serverId);
    const wants = chosen.has(agent.name);
    if (has === wants) continue;
    out.push({ name: agent.name, mcp_servers: wants ? [...list, serverId] : list.filter((id) => id !== serverId) });
  }
  return out;
}
function scopeService(scope) {
  const short = scope.replace(/^https:\/\/www\.googleapis\.com\/auth\//, "");
  if (short.startsWith("gmail.")) return "gmail";
  if (short.startsWith("calendar.")) return "calendar";
  if (short.startsWith("drive.")) return "drive";
  return null;
}
function shortScope(scope) {
  return scope.replace(/^https:\/\/www\.googleapis\.com\/auth\//, "");
}
function scopesByService(scopes) {
  const out = /* @__PURE__ */ new Map();
  for (const scope of scopes) {
    const service = scopeService(scope);
    if (!service) continue;
    out.set(service, [...out.get(service) ?? [], shortScope(scope)]);
  }
  return GOOGLE_SERVICES.filter((s) => out.has(s)).map((service) => ({ service, scopes: out.get(service) }));
}
var GOOGLE_CONNECTOR_ROUTE = "/connectors/google";
function accountHref(id) {
  return `${GOOGLE_CONNECTOR_ROUTE}?account=${encodeURIComponent(id)}`;
}

export {
  GOOGLE_SERVICES,
  connectorAbsent,
  serviceLevels,
  shownLevel,
  levelKey,
  serviceState,
  servicesAsked,
  accountTone,
  withLevel,
  assignableAgents,
  agentsWithServer,
  serverAssignments,
  shortScope,
  scopesByService,
  GOOGLE_CONNECTOR_ROUTE,
  accountHref
};
