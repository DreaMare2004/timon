// src/accounts.ts
import { createHash } from "node:crypto";

// src/timon.ts
var timon;
function useTimon(api) {
  timon = api;
}

// src/scopes.ts
var GOOGLE_SERVICES = ["gmail", "calendar", "drive"];
var GOOGLE_LEVELS = ["none", "read", "draft", "organize"];
var AUTH = "https://www.googleapis.com/auth/";
var IDENTITY_SCOPES = ["openid", `${AUTH}userinfo.email`];
var LEVEL_STEPS = {
  gmail: {
    read: [`${AUTH}gmail.readonly`],
    draft: [`${AUTH}gmail.compose`],
    // `modify` alone may prove enough once each tool's check is known; until
    // then the three Google documents for its MCP server are all requested.
    organize: [`${AUTH}gmail.modify`]
  },
  calendar: {
    read: [`${AUTH}calendar.calendarlist.readonly`, `${AUTH}calendar.events.freebusy`, `${AUTH}calendar.events.readonly`],
    draft: [`${AUTH}calendar.events`],
    organize: []
  },
  drive: {
    read: [`${AUTH}drive.readonly`],
    draft: [`${AUTH}drive.file`],
    organize: []
  }
};
var NO_LEVELS = { gmail: "none", calendar: "none", drive: "none" };
var CONNECT_ALL_LEVELS = { gmail: "organize", calendar: "draft", drive: "draft" };
function fitLevels(levels, granted) {
  const out = { ...NO_LEVELS };
  for (const service of GOOGLE_SERVICES) out[service] = minLevel(levels[service], granted[service]);
  return out;
}
function rank(level) {
  return GOOGLE_LEVELS.indexOf(level);
}
function serviceScopes(service, level) {
  const out = [];
  for (const step of GOOGLE_LEVELS) {
    if (step === "none" || rank(step) > rank(level)) continue;
    out.push(...LEVEL_STEPS[service][step]);
  }
  return out;
}
function scopesForLevels(levels) {
  const all = [...IDENTITY_SCOPES];
  for (const service of GOOGLE_SERVICES) all.push(...serviceScopes(service, levels[service]));
  return [...new Set(all)];
}
var SCOPE_ALIASES = {
  email: `${AUTH}userinfo.email`,
  profile: `${AUTH}userinfo.profile`
};
function parseGrantedScopes(scope) {
  const out = /* @__PURE__ */ new Set();
  for (const raw of (scope ?? "").split(/\s+/)) {
    if (!raw) continue;
    out.add(SCOPE_ALIASES[raw] ?? raw);
  }
  return [...out].sort();
}
function grantedLevels(granted) {
  const have = new Set(granted);
  const out = { ...NO_LEVELS };
  for (const service of GOOGLE_SERVICES) {
    for (const level of GOOGLE_LEVELS) {
      if (level === "none") continue;
      if (serviceScopes(service, level).every((s) => have.has(s))) out[service] = level;
      else break;
    }
  }
  return out;
}
function levelsCovered(levels, granted) {
  const have = new Set(granted);
  return scopesForLevels(levels).every((s) => have.has(s));
}
function minLevel(a, b) {
  return rank(a) <= rank(b) ? a : b;
}
function anyService(levels) {
  return GOOGLE_SERVICES.some((s) => levels[s] !== "none");
}
function levelsSchema() {
  const { z } = timon.kit;
  return z.object({
    gmail: z.enum(GOOGLE_LEVELS).optional(),
    calendar: z.enum(GOOGLE_LEVELS).optional(),
    drive: z.enum(GOOGLE_LEVELS).optional()
  }).strict();
}
function completeLevels(partial) {
  return { gmail: partial.gmail ?? "none", calendar: partial.calendar ?? "none", drive: partial.drive ?? "none" };
}

// src/accounts.ts
function storedSchema() {
  const { z } = timon.kit;
  const levelSchema = z.enum(GOOGLE_LEVELS);
  return z.object({
    sub: z.string().min(1),
    email: z.string(),
    tokens: z.object({
      access_token: z.string(),
      token_type: z.string().optional(),
      refresh_token: z.string().optional(),
      expires_at: z.number().optional(),
      scope: z.string().optional()
    }),
    granted_scopes: z.array(z.string()),
    levels: z.object({ gmail: levelSchema, calendar: levelSchema, drive: levelSchema }),
    state: z.enum(["connected", "reconnect_required"]),
    reconnect_reason: z.enum(["invalid_grant", "no_refresh_token", "unauthorized", "client_changed"]).optional(),
    connected_at: z.number(),
    updated_at: z.number(),
    connected_by: z.string().nullable()
  });
}
var GoogleAccountError = class extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
    this.name = "GoogleAccountError";
  }
  code;
};
function accountId(sub) {
  return createHash("sha256").update(sub).digest("hex").slice(0, 16);
}
function keyOf(hash, sub) {
  return `${hash}/${sub}`;
}
function parseRow(value) {
  if (value === null) return null;
  try {
    const parsed = storedSchema().safeParse(JSON.parse(value));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
function readRow(key) {
  return parseRow(timon.google.getGoogleAccountRow(key));
}
function write(hash, account) {
  if (!timon.google.saveGoogleAccountRow(keyOf(hash, account.sub), JSON.stringify(account))) {
    throw new GoogleAccountError("unavailable", "The secrets vault is unavailable: Google tokens are stored nowhere else.");
  }
}
function allRows() {
  const out = [];
  for (const { key, value } of timon.google.listGoogleAccountRows()) {
    const slash = key.indexOf("/");
    if (slash <= 0) continue;
    const account = parseRow(value);
    if (account) out.push({ hash: key.slice(0, slash), account });
  }
  return out;
}
function currentHash() {
  const client = timon.google.googleAgentClient();
  return client ? timon.google.clientIdHash(client.clientId) : null;
}
function viewOf(account, otherClient) {
  const granted = grantedLevels(account.granted_scopes);
  const effective = { ...granted };
  for (const service of GOOGLE_SERVICES) effective[service] = minLevel(account.levels[service], granted[service]);
  const state = otherClient ? "reconnect_required" : account.state;
  return {
    id: accountId(account.sub),
    email: account.email,
    state,
    reconnect_reason: otherClient ? "client_changed" : account.state === "reconnect_required" ? account.reconnect_reason ?? null : null,
    levels: { ...account.levels },
    granted,
    effective,
    granted_scopes: [...account.granted_scopes],
    connected_at: account.connected_at,
    updated_at: account.updated_at
  };
}
function listGoogleAccounts() {
  const hash = currentHash();
  const bySub = /* @__PURE__ */ new Map();
  for (const row of allRows()) {
    const ours = row.hash === hash;
    if (bySub.has(row.account.sub) && !ours) continue;
    bySub.set(row.account.sub, viewOf(row.account, !ours));
  }
  return [...bySub.values()].sort((a, b) => a.email.localeCompare(b.email));
}
function getGoogleAccount(id) {
  return listGoogleAccounts().find((a) => a.id === id) ?? null;
}
function googleAccountIdentity(id) {
  for (const row of allRows()) {
    if (accountId(row.account.sub) === id) return { sub: row.account.sub, email: row.account.email };
  }
  return null;
}
function googleAccountConnectedBy(id) {
  for (const row of allRows()) {
    if (accountId(row.account.sub) === id) return row.account.connected_by;
  }
  return void 0;
}
function reconnectAnchor(sub) {
  return `google-account:${accountId(sub)}`;
}
function saveGoogleConsent(input) {
  const hash = currentHash();
  if (!hash) throw new GoogleAccountError("unavailable", "This build has no Google client.");
  if (!timon.google.googleAccountsStorable()) throw new GoogleAccountError("unavailable", "The secrets vault is unavailable: Google tokens are stored nowhere else.");
  const key = keyOf(hash, input.identity.sub);
  const previous = readRow(key);
  const granted = parseGrantedScopes(input.tokens.scope);
  const grantedScopes = granted.length > 0 ? granted : parseGrantedScopes(input.requestedScopes.join(" "));
  const now = Date.now();
  const refresh = input.tokens.refresh_token ?? previous?.tokens.refresh_token;
  const account = {
    sub: input.identity.sub,
    email: input.identity.email,
    tokens: { ...input.tokens, ...refresh ? { refresh_token: refresh } : {} },
    granted_scopes: grantedScopes,
    levels: input.fitToGrant ? fitLevels(input.levels, grantedLevels(grantedScopes)) : { ...input.levels },
    state: refresh ? "connected" : "reconnect_required",
    ...refresh ? {} : { reconnect_reason: "no_refresh_token" },
    connected_at: previous?.connected_at ?? now,
    updated_at: now,
    connected_by: input.connectedBy ?? previous?.connected_by ?? null
  };
  write(hash, account);
  if (account.state === "connected") timon.notifications.resolveAnchor(reconnectAnchor(account.sub));
  return viewOf(account, false);
}
function setGoogleAccountLevels(id, levels) {
  const row = ownRow(id);
  const next = { ...row.account, levels: { ...levels }, updated_at: Date.now() };
  write(row.hash, next);
  return viewOf(next, false);
}
function ownRow(id) {
  const hash = currentHash();
  if (!hash) throw new GoogleAccountError("unavailable", "This build has no Google client.");
  if (!timon.google.googleAccountsStorable()) throw new GoogleAccountError("unavailable", "The secrets vault is unavailable: Google tokens are stored nowhere else.");
  const found = allRows().find((r) => accountId(r.account.sub) === id);
  if (!found) throw new GoogleAccountError("not_connected", "This Google account is not connected.");
  if (found.hash !== hash) throw new GoogleAccountError("reconnect_required", "This Google account must be reconnected.");
  return found;
}
function markGoogleReconnectRequired(id, reason) {
  let row;
  try {
    row = ownRow(id);
  } catch {
    return;
  }
  if (row.account.state === "reconnect_required") return;
  write(row.hash, { ...row.account, state: "reconnect_required", reconnect_reason: reason, updated_at: Date.now() });
  timon.google.emitGoogleAccountChanged({ account: id, change: "reconnect_required" });
  const client = timon.google.googleAgentClient();
  timon.notifications.create({
    type: "action_required",
    title: `Reconnect the Google account ${row.account.email}`,
    body: client?.testing ? "Google asks to reconnect every 7 days while Timon's access is in review. Agents cannot use this account until then." : "Google no longer accepts Timon's access to this account. Agents cannot use it until it is reconnected.",
    anchor: reconnectAnchor(row.account.sub),
    ownerUserId: row.account.connected_by
  });
}
var EXPIRY_MARGIN_MS = 6e4;
var refreshing = /* @__PURE__ */ new Map();
async function googleAccessToken(id, opts = {}) {
  const row = ownRow(id);
  if (row.account.state === "reconnect_required") {
    throw new GoogleAccountError("reconnect_required", "This Google account must be reconnected.");
  }
  const { tokens } = row.account;
  const fresh = tokens.expires_at === void 0 || tokens.expires_at - EXPIRY_MARGIN_MS > Date.now();
  const refused = opts.force === true || opts.rejected !== void 0 && opts.rejected === tokens.access_token;
  if (fresh && !refused) return tokens.access_token;
  const lockKey = keyOf(row.hash, row.account.sub);
  const running = refreshing.get(lockKey);
  if (running) return running;
  const next = refreshAccount(id, row).finally(() => refreshing.delete(lockKey));
  refreshing.set(lockKey, next);
  return next;
}
async function refreshAccount(id, row) {
  const client = timon.google.googleAgentClient();
  if (!client) throw new GoogleAccountError("unavailable", "This build has no Google client.");
  const refreshToken = row.account.tokens.refresh_token;
  if (!refreshToken) {
    markGoogleReconnectRequired(id, "no_refresh_token");
    throw new GoogleAccountError("reconnect_required", "This Google account must be reconnected.");
  }
  let next;
  try {
    next = await timon.oauth.refreshTokens(timon.google.GOOGLE_OAUTH_METADATA, timon.google.oauthClientOf(client), refreshToken);
  } catch (err) {
    if (err instanceof timon.oauth.OAuthRefreshError && err.code === "invalid_grant") {
      const key2 = keyOf(row.hash, row.account.sub);
      const current2 = readRow(key2);
      if (!current2) throw new GoogleAccountError("not_connected", "This Google account is not connected.");
      if (current2.tokens.refresh_token !== refreshToken) return current2.tokens.access_token;
      markGoogleReconnectRequired(id, "invalid_grant");
      throw new GoogleAccountError("reconnect_required", "This Google account must be reconnected.");
    }
    const why = err instanceof timon.oauth.OAuthRefreshError ? `HTTP ${err.status}${err.code ? ` ${err.code}` : ""}` : err.name;
    console.warn(`[google-connector] refresh failed for account ${id} (${why})`);
    throw new GoogleAccountError("upstream", "Google could not be reached to refresh the access. Try again.");
  }
  const key = keyOf(row.hash, row.account.sub);
  const current = readRow(key);
  if (!current) throw new GoogleAccountError("not_connected", "This Google account is not connected.");
  if (current.tokens.refresh_token !== refreshToken) return current.tokens.access_token;
  const granted = next.scope ? parseGrantedScopes(next.scope) : current.granted_scopes;
  write(row.hash, { ...current, tokens: next, granted_scopes: granted, updated_at: Date.now() });
  if ([...granted].sort().join(" ") !== [...current.granted_scopes].sort().join(" ")) timon.google.emitGoogleAccountChanged({ account: id, change: "scopes_changed" });
  return next.access_token;
}
function removeGoogleAccount(id) {
  if (!timon.google.googleAccountsStorable()) throw new GoogleAccountError("unavailable", "The secrets vault is unavailable: Google tokens are stored nowhere else.");
  const rows = allRows().filter((r) => accountId(r.account.sub) === id);
  const first = rows[0];
  if (!first) return null;
  const tokens = /* @__PURE__ */ new Set();
  for (const row of rows) {
    const token = row.account.tokens.refresh_token ?? row.account.tokens.access_token;
    if (token) tokens.add(token);
    const key = keyOf(row.hash, row.account.sub);
    timon.google.deleteGoogleAccountRow(key);
    refreshing.delete(key);
  }
  timon.notifications.resolveAnchor(reconnectAnchor(first.account.sub));
  return { email: first.account.email, connectedBy: first.account.connected_by, tokens: [...tokens] };
}

// src/id-token.ts
function claimsSchema() {
  const { z } = timon.kit;
  return z.object({
    iss: z.string(),
    aud: z.union([z.string(), z.array(z.string())]),
    sub: z.string().min(1).max(255),
    email: z.string().min(3).max(320),
    exp: z.number().optional()
  });
}
var SKEW_S = 300;
function payloadOf(idToken) {
  const parts = idToken.split(".");
  if (parts.length !== 3 || !parts[1]) return null;
  try {
    return JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
  } catch {
    return null;
  }
}
function identityFromIdToken(idToken, clientId, now = Date.now()) {
  if (!idToken) throw new timon.oauth.OAuthFlowError("Google did not say which account consented. Start again from Timon.");
  const parsed = claimsSchema().safeParse(payloadOf(idToken));
  if (!parsed.success) throw new timon.oauth.OAuthFlowError("Google did not say which account consented. Start again from Timon.");
  const claims = parsed.data;
  const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!timon.google.GOOGLE_ISSUERS.includes(claims.iss) || !audiences.includes(clientId)) {
    throw new timon.oauth.OAuthFlowError("The answer did not come from Google for this Timon. Start again from Timon.");
  }
  if (claims.exp !== void 0 && claims.exp + SKEW_S < now / 1e3) {
    throw new timon.oauth.OAuthFlowError("The answer from Google has expired. Start again from Timon.");
  }
  return { sub: claims.sub, email: claims.email };
}

// src/tools.ts
var AUTH2 = "https://www.googleapis.com/auth/";
function shortScope(scope) {
  return scope.startsWith(AUTH2) ? scope.slice(AUTH2.length) : null;
}
function fullScope(short) {
  return `${AUTH2}${short}`;
}
var TOOLS = {
  gmail: {
    search_threads: { level: "read" },
    get_thread: { level: "read" },
    get_message: { level: "read" },
    list_labels: { level: "read" },
    list_drafts: { level: "read" },
    get_draft: { level: "read" },
    list_filters: { level: "read" },
    create_draft: { level: "draft" },
    update_draft: { level: "draft" },
    send_message: { level: "draft", v1Only: true },
    reply: { level: "draft", v1Only: true },
    forward: { level: "draft", v1Only: true },
    create_label: { level: "organize" },
    update_label: { level: "organize" },
    apply_sensitive_thread_label: { level: "organize", v1Only: true },
    apply_sensitive_message_label: { level: "organize", v1Only: true }
  },
  calendar: {
    list_events: { level: "read" },
    get_event: { level: "read" },
    search_events: { level: "read" },
    list_calendars: { level: "read" },
    suggest_time: { level: "read" },
    create_event: { level: "draft" },
    update_event: { level: "draft" },
    delete_event: { level: "draft", v1Only: true },
    respond_to_event: { level: "draft" }
  },
  drive: {
    search_files: { level: "read" },
    read_file_content: { level: "read" },
    download_file_content: { level: "read" },
    get_file_metadata: { level: "read" },
    get_file_permissions: { level: "read" },
    list_file_revisions: { level: "read" },
    list_recent_files: { level: "read" },
    list_shared_drives: { level: "read", v1Only: true },
    get_shared_drive_metadata: { level: "read" },
    create_file: { level: "draft" },
    copy_file: { level: "draft" },
    update_file: { level: "draft" },
    upload_file_revision: { level: "draft", v1Only: true },
    trash_file: { level: "draft" },
    share_file: { level: "draft", v1Only: true },
    request_access: { level: "draft", v1Only: true }
  }
};
var NEVER_SERVED = {
  gmail: /* @__PURE__ */ new Set(["create_filter"]),
  calendar: /* @__PURE__ */ new Set(),
  drive: /* @__PURE__ */ new Set(["add_comment_reply", "resolve_comment_thread"])
};
function unknownTools(service, seen) {
  return seen.filter((tool) => !Object.hasOwn(TOOLS[service], tool) && !NEVER_SERVED[service].has(tool));
}
function toolsHiddenAtLevel(service, level, seen = []) {
  const rank2 = (l) => GOOGLE_LEVELS.indexOf(l);
  const hidden = new Set(NEVER_SERVED[service]);
  for (const [tool, entry] of Object.entries(TOOLS[service])) {
    if (rank2(entry.level) > rank2(level)) hidden.add(tool);
  }
  for (const tool of unknownTools(service, seen)) hidden.add(tool);
  return [...hidden].sort();
}
var TOOL_NAME = /^[a-z][a-z0-9_]{0,63}$/;
function toolNeeds(service, tool, endpoint) {
  if (!GOOGLE_SERVICES.includes(service) || !TOOL_NAME.test(tool)) return { ok: false, reason: "invalid" };
  if (NEVER_SERVED[service].has(tool)) return { ok: false, reason: "never_served" };
  const entry = Object.hasOwn(TOOLS[service], tool) ? TOOLS[service][tool] : void 0;
  if (entry?.v1Only && endpoint === "v1self") return { ok: false, reason: "v1_only" };
  const level = entry?.level ?? "organize";
  return { ok: true, scopes: serviceScopes(service, level), level, known: entry !== void 0 };
}

// src/servers.ts
var SERVICE_NAMES = { gmail: "Gmail", calendar: "Google Calendar", drive: "Google Drive" };
function googleServerId(accountId2, service, declared = timon.google.listGoogleMcpServers()) {
  const known = declared.find((s) => s.binding.account === accountId2 && s.binding.service === service);
  return known?.id ?? `google-${service}-${accountId2}`;
}
function served(view, service) {
  return view.effective[service] !== "none";
}
function syncGoogleMcpServers() {
  const wanted = /* @__PURE__ */ new Map();
  const declaredBefore = timon.google.listGoogleMcpServers();
  for (const view of listGoogleAccounts()) {
    for (const service of GOOGLE_SERVICES) {
      if (!served(view, service)) continue;
      wanted.set(googleServerId(view.id, service, declaredBefore), {
        binding: { account: view.id, service },
        name: `${SERVICE_NAMES[service]} (${view.email})`,
        description: `${SERVICE_NAMES[service]} of ${view.email}, through Google's MCP server. Managed by the Google connector.`
      });
    }
  }
  const declared = [];
  const removed = [];
  for (const { id } of declaredBefore) {
    if (wanted.has(id)) continue;
    if (timon.mcp.deleteMcp(id)) removed.push(id);
  }
  for (const [id, entry] of wanted) {
    try {
      if (timon.google.putGoogleMcpServer({ id, ...entry })) declared.push(id);
      else console.warn(`[google-connector] MCP server ${id} already exists and is not the connector's: left as it is`);
    } catch (err) {
      console.warn(`[google-connector] MCP server ${id} could not be written (${err.name})`);
    }
  }
  return { declared, removed };
}
function googleAccountServers(accountId2) {
  const out = {};
  for (const { id, binding } of timon.google.listGoogleMcpServers()) {
    if (binding.account === accountId2) out[binding.service] = id;
  }
  return out;
}
function removeGoogleAccountServers(accountId2) {
  const removed = [];
  for (const { id, binding } of timon.google.listGoogleMcpServers()) {
    if (binding.account === accountId2 && timon.mcp.deleteMcp(id)) removed.push(id);
  }
  return removed;
}
var MAX_PINNED = 2e3;
var pinned = /* @__PURE__ */ new Map();
function chooseVariant(missionId) {
  if (!timon.google.confirmedActions()) return "v1self";
  if (timon.missions.attended(missionId) !== true) return "v1self";
  return timon.missions.answersElicitations(missionId) ? "v1" : "v1self";
}
function googleMcpVariant(missionId) {
  const known = pinned.get(missionId);
  if (known) return known;
  const variant = chooseVariant(missionId);
  if (pinned.size >= MAX_PINNED) {
    const oldest = pinned.keys().next().value;
    if (oldest !== void 0) pinned.delete(oldest);
  }
  pinned.set(missionId, variant);
  return variant;
}
function refusal(text) {
  return { refusal: text };
}
function label(view, service) {
  return `${SERVICE_NAMES[service]} of ${view.email}`;
}
var RECONNECT = "must be reconnected: ask the person to reconnect it on Timon's Google connector page, then start a new conversation.";
async function upstream(binding, caller, rejected) {
  const service = binding.service;
  const view = getGoogleAccount(binding.account);
  if (!view) return refusal(`This Google account is no longer connected to Timon: ${SERVICE_NAMES[service]} cannot be used. The person can connect it again on Timon's Google connector page.`);
  if (view.state === "reconnect_required") return refusal(`The Google account ${view.email} ${RECONNECT}`);
  if (!served(view, service)) {
    return refusal(`${label(view, service)} is not granted to Timon: the person can allow it on Timon's Google connector page.`);
  }
  let token;
  try {
    const bearer = rejected?.replace(/^Bearer /i, "");
    token = await googleAccessToken(binding.account, bearer !== void 0 ? { rejected: bearer } : {});
  } catch (err) {
    if (err instanceof GoogleAccountError) {
      if (err.code === "reconnect_required") return refusal(`The Google account ${view.email} ${RECONNECT}`);
      if (err.code === "upstream") return refusal(`Google could not be reached to renew access to ${label(view, service)}. Try again in a moment.`);
      if (err.code === "unavailable") return refusal(`${label(view, service)} is unavailable: ${err.message}`);
      return refusal(`This Google account is no longer connected to Timon: ${SERVICE_NAMES[service]} cannot be used.`);
    }
    throw err;
  }
  return {
    authorization: `Bearer ${token}`,
    variant: googleMcpVariant(caller.missionId),
    onUnauthorized: () => markGoogleReconnectRequired(binding.account, "unauthorized")
  };
}
var googleMcpProvider = {
  launchable(binding) {
    const view = getGoogleAccount(binding.account);
    return view !== null && served(view, binding.service);
  },
  upstream,
  hiddenTools(binding, seen = []) {
    const view = getGoogleAccount(binding.account);
    if (!view) return [];
    warnUnknownTools(binding.service, seen);
    return toolsHiddenAtLevel(binding.service, view.effective[binding.service], seen);
  },
  variantOf: googleMcpVariant
};
var warnedUnknown = /* @__PURE__ */ new Set();
function warnUnknownTools(service, seen) {
  for (const tool of unknownTools(service, seen)) {
    const key = `${service}:${tool}`;
    if (warnedUnknown.has(key)) continue;
    warnedUnknown.add(key);
    console.warn(`[google] ${SERVICE_NAMES[service]} serves a tool this version does not know (${tool}): hidden from agents until the connector's tool table lists it`);
  }
}

// src/flow.ts
var GOOGLE_FLOW_ID = "google:connector";
var DEFAULT_RETURN_PATH = "/apps";
function payloadSchema() {
  const { z } = timon.kit;
  const level = z.enum(GOOGLE_LEVELS);
  return z.object({
    levels: z.object({ gmail: level, calendar: level, drive: level }),
    scopes: z.array(z.string()),
    connected_by: z.string().nullable(),
    /** "Connect an account" asked everything: the account keeps what Google granted, and nothing reads as missing. */
    fit_to_grant: z.boolean().optional(),
    /** A plugin opened this consent (`ctx.google.requestScopes`): the account is granted to it for these scopes. */
    plugin_grant: z.object({ plugin: z.string(), scopes: z.array(z.string()) }).optional()
  });
}
function startGoogleConsent(input) {
  const found = timon.google.googleAgentClientState();
  if (found.kind === "misconfigured") {
    throw new GoogleAccountError("misconfigured", `The Google client of this Timon is misconfigured: check ${found.setting}.`);
  }
  if (found.kind === "none") throw new GoogleAccountError("unavailable", "Google is not available in this build: it has no Google client.");
  const client = found.client;
  if (!timon.google.googleAccountsStorable()) {
    throw new GoogleAccountError("unavailable", "The secrets vault is unavailable: Google tokens are stored nowhere else.");
  }
  const redirectUri = timon.oauth.loopbackRedirect();
  const scopes = [.../* @__PURE__ */ new Set([
    ...scopesForLevels(input.levels),
    ...input.accountId ? timon.google.googlePluginScopesInUse(input.accountId) : input.anyAccount ? timon.google.googlePluginScopesInUse() : [],
    ...input.pluginGrant?.scopes ?? []
  ])];
  const { verifier, challenge } = timon.oauth.pkcePair();
  const state = timon.oauth.oauthState(GOOGLE_FLOW_ID);
  const payload = {
    levels: { ...input.levels },
    scopes,
    connected_by: input.connectedBy,
    ...input.fitToGrant ? { fit_to_grant: true } : {},
    ...input.pluginGrant ? { plugin_grant: { plugin: input.pluginGrant.pluginId, scopes: [...input.pluginGrant.scopes] } } : {}
  };
  timon.oauth.putPending(state, {
    mcp_id: GOOGLE_FLOW_ID,
    code_verifier: verifier,
    redirect_uri: redirectUri,
    metadata: timon.google.GOOGLE_OAUTH_METADATA,
    // The id only: the secret is read again at the exchange, never kept with the flow.
    client: { client_id: client.clientId },
    created_at: Date.now(),
    ...input.returnTo ? { return_to: input.returnTo } : {},
    return_path: input.returnPath ?? DEFAULT_RETURN_PATH,
    kind: "google",
    payload
  });
  const extra = {
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    ...input.loginHint ? { login_hint: input.loginHint } : {}
  };
  const authorize_url = timon.oauth.buildAuthorizeUrl(
    timon.google.GOOGLE_OAUTH_METADATA,
    { client_id: client.clientId },
    redirectUri,
    state,
    challenge,
    scopes.join(" "),
    extra
  );
  return { authorize_url, redirect_uri: redirectUri };
}
var SERVICE_NAMES2 = { gmail: "Gmail", calendar: "Calendar", drive: "Drive" };
async function completeGoogleConsent(flow, code) {
  const parsed = payloadSchema().safeParse(flow.payload);
  if (!parsed.success) throw new timon.oauth.OAuthFlowError("This authorization is unreadable. Start it again from Timon.");
  const payload = parsed.data;
  const client = timon.google.googleAgentClient();
  if (!client || client.clientId !== flow.client.client_id) {
    throw new timon.oauth.OAuthFlowError("The Google client of this Timon changed since the authorization began. Start it again from Timon.");
  }
  const { tokens, id_token } = await timon.oauth.exchangeCodeWithIdToken(
    timon.google.GOOGLE_OAUTH_METADATA,
    timon.google.oauthClientOf(client),
    flow.redirect_uri,
    code,
    flow.code_verifier
  );
  const identity = identityFromIdToken(id_token, client.clientId);
  const before = getGoogleAccount(accountId(identity.sub));
  let view;
  try {
    view = saveGoogleConsent({
      identity,
      tokens,
      levels: payload.levels,
      requestedScopes: payload.scopes,
      connectedBy: payload.connected_by,
      fitToGrant: payload.fit_to_grant === true
    });
  } catch (err) {
    if (err instanceof GoogleAccountError) throw new timon.oauth.OAuthFlowError(`${err.message} Start again from Timon.`);
    throw err;
  }
  syncGoogleMcpServers();
  announceConsent(before, view, payload);
  const short = payload.fit_to_grant ? [] : GOOGLE_SERVICES.filter((s) => payload.levels[s] !== "none" && view.effective[s] !== payload.levels[s]);
  if (short.length === 0) return { message: `Google account ${view.email} connected. You can close this tab.` };
  return {
    message: `Google account ${view.email} connected, without part of the access asked for (${short.map((s) => SERVICE_NAMES2[s]).join(", ")}): Google did not grant it. You can close this tab.`
  };
}
function announceConsent(before, view, payload) {
  let grantMoved = false;
  if (payload.plugin_grant) {
    const previous = timon.google.getGooglePluginGrant(view.id, payload.plugin_grant.plugin);
    const after = timon.google.addGooglePluginGrant(view.id, payload.plugin_grant.plugin, payload.plugin_grant.scopes, payload.connected_by);
    grantMoved = previous === null || previous.scopes.join(" ") !== after.scopes.join(" ");
  }
  if (view.state !== "connected") return;
  if (!before || before.state !== "connected") {
    timon.google.emitGoogleAccountChanged({ account: view.id, change: "connected" });
  } else if (grantMoved || before.granted_scopes.join(" ") !== view.granted_scopes.join(" ")) {
    timon.google.emitGoogleAccountChanged({ account: view.id, change: "scopes_changed" });
  }
}

// src/elicitations.ts
import { randomUUID } from "node:crypto";
var DEFAULT_TIMEOUT_MS = 15 * 6e4;
function timeoutMs() {
  const v = timon.settings.settingNum("TIMON_ELICITATION_TIMEOUT_MS");
  return Number.isFinite(v) && v > 0 ? v : DEFAULT_TIMEOUT_MS;
}
var pending = /* @__PURE__ */ new Map();
function fieldsOf(schema) {
  const props = schema?.properties;
  if (typeof props !== "object" || props === null || Array.isArray(props)) return null;
  return new Set(Object.keys(props));
}
function openPluginGoogleElicitation(input, request) {
  if (!input.attended || !input.handler) return Promise.resolve({ action: "decline" });
  if (input.signal?.aborted) return Promise.resolve({ action: "cancel" });
  const id = randomUUID();
  const expiresAt = Date.now() + timeoutMs();
  return new Promise((resolve) => {
    let done = false;
    const settle = (answer) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      input.signal?.removeEventListener("abort", onAbort);
      pending.delete(id);
      resolve(answer);
    };
    const onAbort = () => settle({ action: "cancel" });
    const timer = setTimeout(() => settle({ action: "cancel" }), expiresAt - Date.now());
    timer.unref?.();
    input.signal?.addEventListener("abort", onAbort, { once: true });
    pending.set(id, { pluginId: input.pluginId, ownerUserId: input.ownerUserId, fields: fieldsOf(request.requestedSchema), settle });
    const view = Object.freeze({
      id,
      account: input.account,
      server: input.server,
      tool: input.tool,
      message: request.message,
      mode: request.mode,
      requestedSchema: request.requestedSchema ? Object.freeze({ ...request.requestedSchema }) : null,
      url: request.url,
      expiresAt
    });
    Promise.resolve().then(() => input.handler?.(view)).catch((err) => {
      console.warn(`[google-connector] plugin ${input.pluginId} could not show a confirmation (${err.name})`);
      settle({ action: "decline" });
    });
  });
}
var VALUE_OK = (v) => typeof v === "string" || typeof v === "boolean" || typeof v === "number" && Number.isFinite(v) || Array.isArray(v) && v.every((x) => typeof x === "string");
function answerPluginGoogleElicitation(id, answer, caller) {
  const entry = pending.get(id);
  if (!entry || entry.pluginId !== caller.pluginId) return false;
  if (entry.ownerUserId !== null && entry.ownerUserId !== caller.userId) return false;
  if (answer.action !== "accept") {
    entry.settle({ action: answer.action });
    return true;
  }
  if (!caller.person) return false;
  const content = answer.content ?? {};
  for (const [name, value] of Object.entries(content)) {
    if (!VALUE_OK(value) || entry.fields && !entry.fields.has(name)) return false;
  }
  entry.settle({ action: "accept", ...answer.content ? { content: { ...content } } : {} });
  return true;
}

// src/mcp-call.ts
var PROTOCOL_VERSION = "2025-06-18";
var CALL_TIMEOUT_MS = 12e4;
var MAX_BODY_BYTES = 16 * 1024 * 1024;
var Stop = class extends Error {
  constructor(outcome) {
    super(outcome.kind);
    this.outcome = outcome;
  }
  outcome;
};
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function refusal2(res) {
  if (res.status === 401) return { kind: "unauthorized" };
  if (res.status === 403 && /insufficient_scope/i.test(res.headers.get("www-authenticate") ?? "")) {
    return { kind: "insufficient_scope" };
  }
  return { kind: "http", status: res.status };
}
async function* chunks(res) {
  if (!res.body) return;
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let total = 0;
  try {
    for (; ; ) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) throw new Stop({ kind: "protocol" });
      yield decoder.decode(value, { stream: true });
    }
    const tail = decoder.decode();
    if (tail) yield tail;
  } finally {
    reader.releaseLock();
    void res.body.cancel().catch(() => void 0);
  }
}
async function readMessages(res, onMessage) {
  const type = res.headers.get("content-type") ?? "";
  if (type.includes("text/event-stream")) {
    let buffer = "";
    for await (const text of chunks(res)) {
      buffer += text.replace(/\r\n/g, "\n");
      for (let end = buffer.indexOf("\n\n"); end >= 0; end = buffer.indexOf("\n\n")) {
        const block = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        const data = block.split("\n").filter((l) => l.startsWith("data:")).map((l) => l.slice(5).replace(/^ /, "")).join("\n");
        if (!data) continue;
        let parsed;
        try {
          parsed = JSON.parse(data);
        } catch {
          throw new Stop({ kind: "protocol" });
        }
        if (isRecord(parsed) && await onMessage(parsed)) return true;
      }
    }
    return false;
  }
  if (type.includes("application/json")) {
    let text = "";
    for await (const part of chunks(res)) text += part;
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Stop({ kind: "protocol" });
    }
    for (const msg of Array.isArray(parsed) ? parsed : [parsed]) {
      if (isRecord(msg) && await onMessage(msg)) return true;
    }
    return false;
  }
  return false;
}
function elicitRequestOf(params) {
  const p = isRecord(params) ? params : {};
  const mode = p.mode === "url" ? "url" : "form";
  return {
    message: typeof p.message === "string" ? p.message : "",
    mode,
    requestedSchema: mode === "form" && isRecord(p.requestedSchema) ? p.requestedSchema : null,
    url: mode === "url" && typeof p.url === "string" ? p.url : null
  };
}
function toolResultOf(result) {
  if (!isRecord(result) || !Array.isArray(result.content)) return null;
  return {
    content: result.content,
    ...isRecord(result.structuredContent) ? { structuredContent: result.structuredContent } : {},
    isError: result.isError === true
  };
}
async function callMcpTool(input) {
  const timeout = AbortSignal.timeout(CALL_TIMEOUT_MS);
  const signal = input.signal ? AbortSignal.any([input.signal, timeout]) : timeout;
  let session = null;
  let protocol = PROTOCOL_VERSION;
  const post = (body) => fetch(input.url, {
    method: "POST",
    headers: {
      authorization: `Bearer ${input.token}`,
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      ...session ? { "mcp-session-id": session, "mcp-protocol-version": protocol } : {}
    },
    body: JSON.stringify(body),
    signal,
    redirect: "error"
  });
  const answerServer = async (msg) => {
    let reply;
    if (msg.method === "elicitation/create") {
      const answer = input.onElicitation ? await input.onElicitation(elicitRequestOf(msg.params)) : { action: "decline" };
      reply = { jsonrpc: "2.0", id: msg.id, result: answer };
    } else if (msg.method === "ping") {
      reply = { jsonrpc: "2.0", id: msg.id, result: {} };
    } else {
      reply = { jsonrpc: "2.0", id: msg.id, error: { code: -32601, message: "Method not found" } };
    }
    const res = await post(reply);
    void res.body?.cancel().catch(() => void 0);
  };
  try {
    const init = await post({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: input.onElicitation ? { elicitation: {} } : {},
        clientInfo: { name: "timon", version: "1" }
      }
    });
    if (!init.ok) {
      void init.body?.cancel().catch(() => void 0);
      return refusal2(init);
    }
    session = init.headers.get("mcp-session-id");
    let initialized = false;
    await readMessages(init, async (msg) => {
      if (msg.id !== 1) return false;
      if (isRecord(msg.result)) {
        initialized = true;
        if (typeof msg.result.protocolVersion === "string") protocol = msg.result.protocolVersion;
      }
      return true;
    });
    if (!initialized) return { kind: "protocol" };
    const notified = await post({ jsonrpc: "2.0", method: "notifications/initialized" });
    void notified.body?.cancel().catch(() => void 0);
    if (!notified.ok) return refusal2(notified);
    const call = await post({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: input.tool, arguments: input.args } });
    if (!call.ok) {
      void call.body?.cancel().catch(() => void 0);
      return refusal2(call);
    }
    let outcome = { kind: "protocol" };
    await readMessages(call, async (msg) => {
      if (typeof msg.method === "string" && msg.id !== void 0 && msg.result === void 0 && msg.error === void 0) {
        await answerServer(msg);
        return false;
      }
      if (msg.id !== 2) return false;
      if (isRecord(msg.error)) {
        outcome = { kind: "rpc_error", code: typeof msg.error.code === "number" ? msg.error.code : 0 };
        return true;
      }
      const result = toolResultOf(msg.result);
      outcome = result ? { kind: "result", result } : { kind: "protocol" };
      return true;
    });
    return outcome;
  } catch (err) {
    if (err instanceof Stop) return err.outcome;
    throw err;
  } finally {
    if (session) {
      const closing = session;
      void fetch(input.url, {
        method: "DELETE",
        headers: { authorization: `Bearer ${input.token}`, "mcp-session-id": closing, "mcp-protocol-version": protocol },
        signal: AbortSignal.timeout(5e3)
      }).then((r) => r.body?.cancel()).catch(() => void 0);
    }
  }
}

// src/plugin-api.ts
var ACCOUNT_ID = /^[0-9a-f]{16}$/;
var MISSION_ID = /^[A-Za-z0-9_-]{1,80}$/;
var EMAIL = /^[^\s@]{1,128}@[^\s@]{1,253}$/;
var knownScope = (scope) => timon.google.PLUGIN_GOOGLE_SCOPES.includes(scope);
var serverBase = (service) => `https://${service}mcp.googleapis.com`;
function shortScopes(full) {
  const out = [];
  for (const scope of full) {
    const short = shortScope(scope);
    if (short && knownScope(short)) out.push(short);
  }
  return [...new Set(out)].sort();
}
function usableScopes(scope, v) {
  if (v.account.state !== "connected") return [];
  const granted = new Set(shortScopes(v.account.granted_scopes));
  const toPlugin = new Set(shortScopes(v.grant.scopes));
  return scope.declared.filter((s) => granted.has(s) && toPlugin.has(s)).sort();
}
function viewOf2(scope, v) {
  const scopes = usableScopes(scope, v);
  const have = new Set(scopes.map(fullScope));
  const services = GOOGLE_SERVICES.filter((s) => serviceScopes(s, "read").every((x) => have.has(x)));
  return Object.freeze({
    id: v.account.id,
    email: v.account.email,
    state: v.account.state,
    grantedScopes: Object.freeze(shortScopes(v.account.granted_scopes)),
    scopes: Object.freeze(scopes),
    services: Object.freeze(services)
  });
}
function ownedByCaller(scope, accountId2) {
  if (scope.ownerUserId === null) return true;
  const owner = googleAccountConnectedBy(accountId2);
  return owner === null || owner === scope.ownerUserId;
}
function visible(scope) {
  const out = [];
  for (const account of listGoogleAccounts()) {
    const grant = timon.google.getGooglePluginGrant(account.id, scope.pluginId);
    if (grant && ownedByCaller(scope, account.id)) out.push({ account, grant });
  }
  return out;
}
function notConnected() {
  return new timon.google.PluginGoogleError("not_connected", "This Google account is not connected, or was not granted to this plugin.");
}
function fromAccountError(err) {
  if (err instanceof GoogleAccountError) {
    if (err.code === "reconnect_required") throw new timon.google.PluginGoogleError("reconnect_required", "This Google account must be reconnected.");
    if (err.code === "not_connected") throw notConnected();
    if (err.code === "unavailable") throw new timon.google.PluginGoogleError("unavailable", err.message);
    throw new timon.google.PluginGoogleError("upstream", "Google could not be reached. Try again.");
  }
  throw err;
}
function requestedScopes(scope, asked) {
  if (asked === void 0) return [...scope.declared];
  if (!Array.isArray(asked) || asked.length === 0) throw new timon.google.PluginGoogleError("invalid", "`scopes` must be a non-empty list.");
  const declared = new Set(scope.declared);
  for (const s of asked) {
    if (typeof s !== "string" || !knownScope(s)) throw new timon.google.PluginGoogleError("invalid", `Unknown Google scope \`${String(s)}\`.`);
    if (!declared.has(s)) {
      throw new timon.google.PluginGoogleError("forbidden", `The scope \`${s}\` is not declared in this plugin's manifest.`);
    }
  }
  return [...new Set(asked)].sort();
}
function consent(scope, scopes, email, reconsent = false) {
  const client = timon.google.googleAgentClientState();
  if (client.kind === "misconfigured") throw new timon.google.PluginGoogleError("unavailable", `The Google client of this Timon is misconfigured: check ${client.setting}.`);
  if (client.kind === "none") throw new timon.google.PluginGoogleError("unavailable", "Google is not available in this build: it has no Google client.");
  if (!timon.google.googleAccountsStorable()) throw new timon.google.PluginGoogleError("unavailable", "The secrets vault is unavailable: Google tokens are stored nowhere else.");
  const all = listGoogleAccounts();
  const lower = email?.toLowerCase();
  const known = lower ? all.find((a) => a.email.toLowerCase() === lower) : void 0;
  const grant = known ? timon.google.getGooglePluginGrant(known.id, scope.pluginId) : null;
  const mine = known && grant && ownedByCaller(scope, known.id) ? { account: known, grant } : null;
  if (mine && !reconsent) {
    const usable = new Set(usableScopes(scope, mine));
    if (scopes.every((s) => usable.has(s))) return Object.freeze({ url: null, account: viewOf2(scope, mine) });
  }
  const request = timon.google.createGooglePluginConsent({
    plugin: scope.pluginId,
    pluginLabel: scope.pluginLabel,
    email: email ?? null,
    scopes: scopes.map(fullScope),
    ownerUserId: scope.ownerUserId,
    ...reconsent ? { reconsent: true } : {}
  });
  return Object.freeze({ url: timon.google.consentPagePath(request.id), account: mine ? viewOf2(scope, mine) : null });
}
function attendedMission(missionId) {
  const attended = timon.missions.attended(missionId);
  if (attended === null) throw new timon.google.PluginGoogleError("invalid", "Unknown mission.");
  return attended;
}
function isRecord2(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function checkCall(call) {
  if (!isRecord2(call)) throw new timon.google.PluginGoogleError("invalid", "A tool call is an object.");
  if (typeof call.account !== "string" || !ACCOUNT_ID.test(call.account)) throw notConnected();
  if (!GOOGLE_SERVICES.includes(call.server)) throw new timon.google.PluginGoogleError("invalid", "`server` is `gmail`, `calendar` or `drive`.");
  if (call.endpoint !== void 0 && call.endpoint !== "v1" && call.endpoint !== "v1self") {
    throw new timon.google.PluginGoogleError("invalid", "`endpoint` is `v1` or `v1self`.");
  }
  if (call.args !== void 0 && !isRecord2(call.args)) throw new timon.google.PluginGoogleError("invalid", "`args` is an object.");
  if (call.missionId !== void 0 && (typeof call.missionId !== "string" || !MISSION_ID.test(call.missionId))) {
    throw new timon.google.PluginGoogleError("invalid", "Unknown mission.");
  }
  if (call.onElicitation !== void 0 && typeof call.onElicitation !== "function") {
    throw new timon.google.PluginGoogleError("invalid", "`onElicitation` is a function.");
  }
}
function scopeMissing(scope, v, service, missing, reconsent = false) {
  let consentUrl = null;
  try {
    consentUrl = consent(scope, missing, v.account.email, reconsent).url;
  } catch {
    consentUrl = null;
  }
  return new timon.google.PluginGoogleError(
    "scope_missing",
    `This plugin may not use ${missing.join(", ")} on this Google account yet: the person must consent.`,
    { service, missing: Object.freeze([...missing]), consentUrl }
  );
}
async function callTool(scope, call) {
  checkCall(call);
  const endpoint = call.endpoint ?? "v1self";
  const v = visible(scope).find((x) => x.account.id === call.account);
  if (!v) throw notConnected();
  if (v.account.state !== "connected") throw new timon.google.PluginGoogleError("reconnect_required", "This Google account must be reconnected.");
  const needs = toolNeeds(call.server, typeof call.tool === "string" ? call.tool : "", endpoint);
  if (!needs.ok) {
    if (needs.reason === "invalid") throw new timon.google.PluginGoogleError("invalid", "Unknown tool name.");
    if (needs.reason === "v1_only") {
      throw new timon.google.PluginGoogleError("tool_not_allowed", `\`${call.tool}\` needs the person's confirmation: Google serves it on endpoint \`v1\` only.`, { service: call.server });
    }
    throw new timon.google.PluginGoogleError("tool_not_allowed", `Timon does not serve \`${call.tool}\`: no scope it asks for allows it.`, { service: call.server });
  }
  const needed = shortScopes(needs.scopes);
  const declared = new Set(scope.declared);
  const undeclared = needed.filter((s) => !declared.has(s));
  if (undeclared.length > 0) {
    throw new timon.google.PluginGoogleError("forbidden", `\`${call.tool}\` needs ${undeclared.join(", ")}, which this plugin's manifest does not declare.`, { service: call.server });
  }
  const usable = new Set(usableScopes(scope, v));
  const missing = needed.filter((s) => !usable.has(s));
  if (missing.length > 0) throw scopeMissing(scope, v, call.server, missing);
  if (endpoint === "v1") {
    const attended = call.missionId ? attendedMission(call.missionId) : scope.person;
    if (!attended) {
      throw new timon.google.PluginGoogleError("elicitation_unavailable", "Nobody can confirm this call (no person behind it): use endpoint `v1self`.");
    }
  } else if (call.missionId && !timon.missions.exists(call.missionId)) {
    throw new timon.google.PluginGoogleError("invalid", "Unknown mission.");
  }
  timon.google.noteGoogleTouch(v.account.id, call.missionId ? { kind: "mission", id: call.missionId } : { kind: "plugin", id: scope.pluginId });
  const url = `${serverBase(call.server)}/mcp/${endpoint}`;
  const ownerUserId = googleAccountConnectedBy(v.account.id) ?? null;
  const onElicitation = endpoint === "v1" ? (request) => openPluginGoogleElicitation({
    pluginId: scope.pluginId,
    account: v.account.id,
    server: call.server,
    tool: call.tool,
    ownerUserId,
    attended: true,
    handler: call.onElicitation,
    ...call.signal ? { signal: call.signal } : {}
  }, request) : void 0;
  let sent;
  const attempt = async (retry) => {
    let token;
    try {
      token = await googleAccessToken(v.account.id, retry && sent !== void 0 ? { rejected: sent } : {});
    } catch (err) {
      fromAccountError(err);
    }
    sent = token;
    return callMcpTool({
      url,
      token,
      tool: call.tool,
      args: call.args ?? {},
      ...call.signal ? { signal: call.signal } : {},
      ...onElicitation ? { onElicitation } : {}
    });
  };
  let outcome;
  try {
    outcome = await attempt(false);
    if (outcome.kind === "unauthorized") outcome = await attempt(true);
  } catch (err) {
    if (err instanceof timon.google.PluginGoogleError) throw err;
    throw new timon.google.PluginGoogleError("upstream", "Google could not be reached. Try again.");
  }
  switch (outcome.kind) {
    case "result": {
      const mark = timon.google.googleContentMark(v.account.id);
      return Object.freeze({
        content: Object.freeze([...outcome.result.content]),
        ...outcome.result.structuredContent ? { structuredContent: Object.freeze({ ...outcome.result.structuredContent }) } : {},
        isError: outcome.result.isError,
        source: "google",
        account: v.account.id,
        expires_at: mark.expires_at
      });
    }
    case "unauthorized":
      markGoogleReconnectRequired(v.account.id, "unauthorized");
      throw new timon.google.PluginGoogleError("reconnect_required", "This Google account must be reconnected.");
    case "insufficient_scope":
      throw scopeMissing(scope, v, call.server, needed, true);
    case "rpc_error":
      if (outcome.code === -32601 || outcome.code === -32602) {
        throw new timon.google.PluginGoogleError("invalid", `Google refused the call (JSON-RPC ${outcome.code}): check the tool name and its arguments.`, { service: call.server });
      }
      throw new timon.google.PluginGoogleError("upstream", `Google failed the call (JSON-RPC ${outcome.code}).`, { service: call.server });
    case "http":
      throw new timon.google.PluginGoogleError("upstream", `Google answered HTTP ${outcome.status}.`, { service: call.server, status: outcome.status });
    case "protocol":
      throw new timon.google.PluginGoogleError("upstream", "Google's answer could not be read.", { service: call.server });
  }
}
function open(scope) {
  if (timon.google.googleAgentClientState().kind === "none") return timon.google.googleOff();
  return {
    async accounts() {
      return visible(scope).map((v) => viewOf2(scope, v)).sort((a, b) => a.email.localeCompare(b.email));
    },
    async account(email) {
      if (typeof email !== "string" || !EMAIL.test(email)) throw new timon.google.PluginGoogleError("invalid", "An email address is expected.");
      const lower = email.toLowerCase();
      const found = visible(scope).find((v) => v.account.email.toLowerCase() === lower);
      return found ? viewOf2(scope, found) : void 0;
    },
    async requestScopes(request = {}) {
      if (!isRecord2(request)) throw new timon.google.PluginGoogleError("invalid", "A scope request is an object.");
      if (request.email !== void 0 && (typeof request.email !== "string" || !EMAIL.test(request.email))) {
        throw new timon.google.PluginGoogleError("invalid", "An email address is expected.");
      }
      return consent(scope, requestedScopes(scope, request.scopes), request.email);
    },
    async callTool(call) {
      return callTool(scope, call);
    },
    async answerElicitation(id, answer) {
      if (typeof id !== "string" || !isRecord2(answer) || !["accept", "decline", "cancel"].includes(String(answer.action))) {
        throw new timon.google.PluginGoogleError("invalid", "An answer is `{ action: accept | decline | cancel, content? }`.");
      }
      if (answer.content !== void 0 && !isRecord2(answer.content)) throw new timon.google.PluginGoogleError("invalid", "`content` is an object.");
      return answerPluginGoogleElicitation(id, answer, {
        pluginId: scope.pluginId,
        person: scope.person,
        userId: scope.ownerUserId
      });
    }
  };
}
var googlePluginApi = { open };
function relayGoogleEventsToPlugins() {
  const offChanged = timon.google.onGoogleAccountChanged((ev) => {
    const audience = timon.google.googleAccountPlugins(ev.account);
    timon.google.deliverPluginGoogleEvent(audience, { kind: "google.account.changed", account: ev.account, change: ev.change });
    if (ev.change === "removed") timon.google.dropGooglePluginGrants(ev.account);
  });
  const offRetention = timon.google.onGoogleRetentionDue((ev) => {
    timon.google.deliverPluginGoogleEvent(timon.google.googleAccountPlugins(ev.account), { kind: "google.retention.due", account: ev.account, cutoff: ev.cutoff });
  });
  return () => {
    offChanged();
    offRetention();
  };
}
function withdrawGooglePluginGrant(account, plugin) {
  if (!timon.google.revokeGooglePluginGrant(account, plugin)) return false;
  timon.google.deliverPluginGoogleEvent([plugin], { kind: "google.account.changed", account, change: "removed" });
  return true;
}
function approveGooglePluginConsent(request, input) {
  const lower = request.email?.toLowerCase();
  const known = lower ? listGoogleAccounts().find((a) => a.email.toLowerCase() === lower) : void 0;
  const have = new Set(known?.granted_scopes ?? []);
  if (!request.reconsent && known && known.state === "connected" && request.scopes.every((s) => have.has(s))) {
    timon.google.closeGooglePluginConsent(request.id);
    const previous = timon.google.getGooglePluginGrant(known.id, request.plugin);
    const after = timon.google.addGooglePluginGrant(known.id, request.plugin, request.scopes, input.connectedBy);
    if (!previous || previous.scopes.join(" ") !== after.scopes.join(" ")) {
      timon.google.emitGoogleAccountChanged({ account: known.id, change: "scopes_changed" });
    }
    return { authorize_url: null };
  }
  const started = startGoogleConsent({
    levels: known ? known.levels : NO_LEVELS,
    ...request.email ? { loginHint: request.email } : {},
    ...known ? { accountId: known.id } : {},
    connectedBy: input.connectedBy,
    pluginGrant: { pluginId: request.plugin, scopes: request.scopes },
    ...input.returnTo ? { returnTo: input.returnTo } : {},
    ...input.returnPath ? { returnPath: input.returnPath } : {}
  });
  timon.google.closeGooglePluginConsent(request.id);
  return { authorize_url: started.authorize_url };
}

// src/disconnect.ts
function removeServers(account) {
  const gone = new Set(timon.google.listGoogleMcpServers().filter((s) => s.binding.account === account).map((s) => s.id));
  let agents = 0;
  if (gone.size) {
    for (const name of timon.agents.names()) {
      let servers;
      try {
        servers = timon.agents.loadConfig(name).mcp_servers;
      } catch {
        continue;
      }
      if (!servers?.some((id) => gone.has(id))) continue;
      try {
        timon.agents.patchConfig(name, { mcp_servers: servers.filter((id) => !gone.has(id)) });
        agents++;
      } catch (err) {
        console.warn(`[google-connector] agent ${name} kept a Google server: ${err.message}`);
      }
    }
  }
  return { servers: removeGoogleAccountServers(account).length, agents };
}
async function disconnectGoogleAccount(id, deps = timon.google.defaultPurgeDeps) {
  timon.oauth.forgetOAuthFlows(GOOGLE_FLOW_ID);
  const removed = timon.google.transaction(() => {
    const account = removeGoogleAccount(id);
    if (account?.tokens.length) {
      timon.google.sealGoogleRevocation({ account: id, email: account.email, connected_by: account.connectedBy, tokens: account.tokens });
    }
    return account;
  });
  if (!removed) throw new GoogleAccountError("not_connected", "This Google account is not connected.");
  const { left, error } = await timon.google.revokeSealedGoogleTokens(id);
  if (left.length) {
    timon.notifications.create({
      type: "alert",
      title: `Google could not be reached to revoke ${removed.email}`,
      body: "The account is disconnected and its data removed from Timon. Timon keeps trying to revoke its access at Google.",
      anchor: timon.google.revocationAnchor(id),
      ownerUserId: removed.connectedBy
    });
    console.warn(`[google-connector] revocation of account ${id} failed (${error ?? "unknown"}): retried later`);
  }
  const { servers, agents } = removeServers(id);
  const purge = purgeAccountContent(id, deps);
  timon.google.emitGoogleAccountChanged({ account: id, email: removed.email, change: "removed" });
  return {
    account: id,
    email: removed.email,
    revocation: { ok: left.length === 0, error: left.length ? error : null, retrying: left.length > 0 },
    servers,
    agents,
    purge
  };
}
function purgeAccountContent(account, deps) {
  const rows = timon.google.googleTouches(account);
  const missions = rows.filter((r) => r.mission_id).map((r) => r.mission_id);
  const { counts, pending: pending2 } = timon.google.purgeGoogleContent(missions, { account, reason: "disconnected", now: Date.now() }, deps, { allFiles: true });
  for (const row of rows) {
    if (row.mission_id && pending2.has(row.mission_id)) timon.google.setGoogleTouchPurgePending(row.account, row.holder, true);
    else timon.google.deleteGoogleTouch(row.account, row.holder);
  }
  return counts;
}

// src/routes.ts
function schemas() {
  const { z } = timon.kit;
  const return_path = z.enum(timon.oauth.OAUTH_RETURN_PATHS).optional();
  return {
    connectBody: z.object({
      /** Omitted: every service at its highest level, the account keeping what Google grants. */
      levels: levelsSchema().optional(),
      return_path
    }).strict(),
    approveBody: z.object({ return_path }).strict(),
    scopesBody: z.object({
      /** Omitted: the account's current levels, i.e. a reconnect. */
      levels: levelsSchema().optional(),
      return_path
    }).strict()
  };
}
var ACCOUNT_ID2 = /^[0-9a-f]{16}$/;
var PLUGIN_ID = /^[a-z0-9-]{3,40}$/;
var ACCOUNT_ERRORS = {
  unavailable: { status: 409, body: (message) => timon.kit.apiError("google_unavailable", message) },
  misconfigured: { status: 409, body: (message) => timon.kit.apiError("google_client_misconfigured", message) },
  not_connected: { status: 404, body: (message) => timon.kit.apiError("google_not_connected", message) },
  reconnect_required: { status: 409, body: (message) => timon.kit.apiError("google_reconnect_required", message) },
  upstream: { status: 502, body: (message) => timon.kit.apiError("google_upstream", message) }
};
function refuse(req, res) {
  if (!timon.identity.requireAuth(req, res)) return true;
  if (timon.identity.isMissionToken(req)) {
    const reason = "Google accounts are connected by their owner in the browser, not by an agent.";
    res.status(403).json({ ...timon.kit.apiError("mission_refused", reason), reason });
    return true;
  }
  return timon.identity.rejectIfDenied(req, res, "mcp:manage");
}
function refuseUnlessPerson(req, res) {
  if (refuse(req, res)) return true;
  if (timon.identity.isPersonAuth(req.auth)) return false;
  const reason = "Only a person signed in to Timon can grant a Google account to a plugin.";
  res.status(403).json({ ...timon.kit.apiError("person_required", reason), reason });
  return true;
}
function consentFor(req, res) {
  const request = timon.google.getGooglePluginConsent(String(req.params.id ?? ""));
  if (!request || request.owner_user_id !== null && request.owner_user_id !== (req.auth?.user?.id ?? null)) {
    res.status(404).json(timon.kit.apiError("google_consent_not_found", "This request is unknown, expired or already answered."));
    return null;
  }
  return request;
}
function invalid(res, error) {
  const issues = error.issues.map((i) => `${i.path.map(String).join(".") || "body"}: ${i.message}`);
  res.status(400).json({ ...timon.kit.apiError("invalid_detail", "invalid body", { detail: issues.join("; ") }), issues });
}
function sendAccountError(res, err) {
  if (err instanceof GoogleAccountError) {
    const answer = ACCOUNT_ERRORS[err.code];
    res.status(answer.status).json(answer.body(err.message));
    return;
  }
  console.warn(`[google-connector] request failed (${err.name})`);
  res.status(500).json(timon.kit.apiError("google_failed", "The Google connector could not complete the request."));
}
function returnOrigin(req) {
  const origin = typeof req.headers.origin === "string" ? req.headers.origin : "";
  const referer = typeof req.headers.referer === "string" ? req.headers.referer : "";
  return timon.oauth.trustedReturnOrigin(origin) ?? timon.oauth.trustedReturnOrigin(referer) ?? void 0;
}
function browsingRemotely(req) {
  const raw = typeof req.headers.origin === "string" ? req.headers.origin : typeof req.headers.referer === "string" ? req.headers.referer : "";
  if (!raw) return false;
  try {
    return !timon.oauth.isLoopbackHost(new URL(raw).hostname);
  } catch {
    return false;
  }
}
function connector() {
  const state = timon.google.googleAgentClientState();
  const client = state.kind === "ready" ? state.client : null;
  return {
    available: client !== null,
    client: state.kind,
    misconfigured_setting: state.kind === "misconfigured" ? state.setting : null,
    testing: client?.testing ?? false,
    vault: timon.google.googleAccountsStorable(),
    redirect_host: "127.0.0.1"
  };
}
function withServers(account) {
  return { ...account, servers: googleAccountServers(account.id) };
}
function connectedBy(req) {
  return req.auth?.user?.id ?? null;
}
function registerGoogleRoutes(router) {
  const { connectBody, approveBody, scopesBody } = schemas();
  router.get("/api/google/accounts", (req, res) => {
    if (refuse(req, res)) return;
    res.json({ connector: connector(), accounts: listGoogleAccounts().map(withServers) });
  });
  router.get("/api/google/accounts/:id", (req, res) => {
    if (refuse(req, res)) return;
    const id = req.params.id ?? "";
    const account = ACCOUNT_ID2.test(id) ? getGoogleAccount(id) : null;
    if (!account) {
      res.status(404).json(timon.kit.apiError("google_not_connected", "This Google account is not connected."));
      return;
    }
    res.json({ connector: connector(), account: withServers(account) });
  });
  router.post("/api/google/accounts", (req, res) => {
    if (refuse(req, res)) return;
    const parsed = connectBody.safeParse(req.body ?? {});
    if (!parsed.success) {
      invalid(res, parsed.error);
      return;
    }
    const asked = parsed.data.levels;
    const offer = asked === void 0;
    const levels = asked === void 0 ? CONNECT_ALL_LEVELS : completeLevels(asked);
    if (!anyService(levels)) {
      res.status(400).json(timon.kit.apiError("google_no_service", "Choose at least one service to connect."));
      return;
    }
    try {
      const started = startGoogleConsent({
        levels,
        fitToGrant: offer,
        anyAccount: true,
        connectedBy: connectedBy(req),
        returnTo: returnOrigin(req),
        returnPath: timon.oauth.oauthReturnPath(parsed.data.return_path)
      });
      res.json({ authorize_url: started.authorize_url, remote: browsingRemotely(req) });
    } catch (err) {
      sendAccountError(res, err);
    }
  });
  router.get("/api/google/consents/:id", (req, res) => {
    if (refuseUnlessPerson(req, res)) return;
    const request = consentFor(req, res);
    if (!request) return;
    const lower = request.email?.toLowerCase();
    const account = lower ? listGoogleAccounts().find((a) => a.email.toLowerCase() === lower) ?? null : null;
    res.json({
      plugin: { id: request.plugin, name: request.plugin_label },
      email: request.email,
      account: account ? account.id : null,
      scopes: request.scopes.map((s) => shortScope(s) ?? s),
      expires_at: request.expires_at,
      remote: browsingRemotely(req)
    });
  });
  router.post("/api/google/consents/:id", (req, res) => {
    if (refuseUnlessPerson(req, res)) return;
    const parsed = approveBody.safeParse(req.body ?? {});
    if (!parsed.success) {
      invalid(res, parsed.error);
      return;
    }
    const request = consentFor(req, res);
    if (!request) return;
    try {
      const returnTo = returnOrigin(req);
      const out = approveGooglePluginConsent(request, {
        connectedBy: connectedBy(req),
        ...returnTo ? { returnTo } : {},
        returnPath: timon.oauth.oauthReturnPath(parsed.data.return_path)
      });
      res.json({ authorize_url: out.authorize_url, remote: browsingRemotely(req) });
    } catch (err) {
      sendAccountError(res, err);
    }
  });
  router.delete("/api/google/consents/:id", (req, res) => {
    if (refuseUnlessPerson(req, res)) return;
    const request = consentFor(req, res);
    if (!request) return;
    timon.google.closeGooglePluginConsent(request.id);
    res.json({ ok: true });
  });
  router.get("/api/google/accounts/:id/plugins", (req, res) => {
    if (refuse(req, res)) return;
    const id = req.params.id ?? "";
    if (!ACCOUNT_ID2.test(id) || !getGoogleAccount(id)) {
      res.status(404).json(timon.kit.apiError("google_not_connected", "This Google account is not connected."));
      return;
    }
    const plugins = timon.google.listGooglePluginGrants(id).map((g) => ({
      plugin: g.plugin,
      scopes: g.scopes.map((s) => shortScope(s) ?? s),
      granted_at: g.granted_at
    }));
    res.json({ plugins });
  });
  router.delete("/api/google/accounts/:id/plugins/:plugin", (req, res) => {
    if (refuse(req, res)) return;
    const id = req.params.id ?? "";
    const plugin = req.params.plugin ?? "";
    if (!ACCOUNT_ID2.test(id) || !PLUGIN_ID.test(plugin) || !withdrawGooglePluginGrant(id, plugin)) {
      res.status(404).json(timon.kit.apiError("google_grant_not_found", "This plugin was not granted this Google account."));
      return;
    }
    res.json({ ok: true });
  });
  router.post("/api/google/accounts/:id/scopes", (req, res) => {
    if (refuse(req, res)) return;
    const parsed = scopesBody.safeParse(req.body ?? {});
    if (!parsed.success) {
      invalid(res, parsed.error);
      return;
    }
    const id = req.params.id ?? "";
    const account = ACCOUNT_ID2.test(id) ? getGoogleAccount(id) : null;
    const identity = account ? googleAccountIdentity(id) : null;
    if (!account || !identity) {
      res.status(404).json(timon.kit.apiError("google_not_connected", "This Google account is not connected."));
      return;
    }
    const levels = parsed.data.levels ? completeLevels(parsed.data.levels) : account.levels;
    if (!anyService(levels)) {
      res.status(400).json(timon.kit.apiError("google_no_service", "Keep at least one service, or disconnect the account."));
      return;
    }
    try {
      if (account.state === "connected" && levelsCovered(levels, account.granted_scopes)) {
        const updated = setGoogleAccountLevels(id, levels);
        syncGoogleMcpServers();
        res.json({ authorize_url: null, account: withServers(updated) });
        return;
      }
      const started = startGoogleConsent({
        levels,
        loginHint: identity.email,
        accountId: id,
        connectedBy: connectedBy(req),
        returnTo: returnOrigin(req),
        returnPath: timon.oauth.oauthReturnPath(parsed.data.return_path)
      });
      res.json({ authorize_url: started.authorize_url, remote: browsingRemotely(req), account });
    } catch (err) {
      sendAccountError(res, err);
    }
  });
  router.delete("/api/google/accounts/:id", async (req, res) => {
    if (refuse(req, res)) return;
    const id = req.params.id ?? "";
    if (!ACCOUNT_ID2.test(id)) {
      res.status(404).json(timon.kit.apiError("google_not_connected", "This Google account is not connected."));
      return;
    }
    try {
      res.json(await disconnectGoogleAccount(id));
    } catch (err) {
      sendAccountError(res, err);
    }
  });
}

// src/index.ts
function apply(ctx) {
  useTimon(ctx.timon);
  const { google, http, oauth } = timon;
  google.googleAgentClientState();
  registerGoogleRoutes(http.router());
  ctx.effect(() => oauth.registerOAuthFlowCompletion("google", completeGoogleConsent));
  ctx.effect(() => google.registerGoogleAccountResolver((prefix) => listGoogleAccounts().find((a) => a.id.startsWith(prefix))?.id ?? null));
  ctx.effect(() => google.registerGoogleAccountList(() => listGoogleAccounts().map((a) => a.id)));
  ctx.effect(() => google.registerGoogleMcpCredentials(googleMcpProvider));
  try {
    syncGoogleMcpServers();
  } catch (err) {
    console.warn(`[google-connector] MCP servers not synchronised at start (${err.name})`);
  }
  ctx.effect(() => google.registerGooglePluginApi(googlePluginApi));
  ctx.effect(() => relayGoogleEventsToPlugins());
}
export {
  apply
};
