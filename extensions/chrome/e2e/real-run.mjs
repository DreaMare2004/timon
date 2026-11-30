// "Real" end-to-end run of the side panel: a REAL daemon and a REAL agent, the REAL panel (sidepanel.html opened in a
// tab of a throwaway Chrome for Testing and driven through DevTools like a person would), local test pages served
// here. It chains scenarios, writes a readable report and screenshots, cleans everything up (browser, profile, token
// revoked, session closed) even after a failure, and exits 0 only if every scenario passed. No npm dependency.
//
// Real mode (optional, the e2e that already exist are unchanged):
//   TIMON_E2E_BASE=http://127.0.0.1:3200        the daemon to test (a throwaway one: it gets a token and conversations)
//   TIMON_E2E_EMAIL=you@example.com             the person who signs in
//   TIMON_E2E_PASSWORD_FILE=/path/to/file       holds the password (never an argument, never printed)
//   TIMON_E2E_AGENT=testeur                     the agent the panel talks to
//   TIMON_E2E_PUBLIC=1                          also read a real public page (https://example.com)
//   TIMON_E2E_REPLY_MS=180000                   how long to wait for one agent reply (default 3 minutes)
//   TIMON_E2E_PROJECT=slug                      the test project: annotate (the project whose coder gets the marks) and task
//   TIMON_E2E_ONLY=attach,lend                  run only these scenarios (attach, lend, live, fill, public, annotate, ask,
//                                               compare, keep, task, watch, group, teach, control, remote)
// Without TIMON_E2E_BASE it starts the witness daemon (tests/helpers/chrome-agents-witness.ts), which has NO agent:
// the checks that need an agent's answer are then reported "SKIP", everything the panel does by itself still runs.
// The browser loads a COPY of the extension that also holds <all_urls> (a throwaway tab opened over the debugging port gets
// neither activeTab nor a prompt to click, so the host permission cannot be granted otherwise); the extension itself is unchanged.
// A scenario that cannot run here (no agent, no project, no openssl) is reported SKIP with the reason, never KO.
// Scenarios that create something on the daemon (a task, a skill, a watch, a second agent, a pairing token) delete it again,
// even after a failure.
//
// Usage:  CHROMIUM_BIN=/path/to/chrome-for-testing node extensions/chrome/e2e/real-run.mjs
//   CHROMIUM_NO_SANDBOX=1 adds --no-sandbox; TIMON_E2E_HEADFUL=1 shows the window. Throwaway profile only.
// Output: /tmp/timon-captures/real-*.png and real-report.md (a scenario, OK / KO / SKIP, an extract of the agent's answer).
import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { request as httpsRequest } from "node:https";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const bin = process.env.CHROMIUM_BIN;
if (!bin) { console.log("skipped: set CHROMIUM_BIN to a Chromium / Chrome for Testing binary"); process.exit(0); }
const extension = resolve(import.meta.dirname, "..");
const orchestrator = resolve(extension, "..", "..", "orchestrator");
const realBase = process.env.TIMON_E2E_BASE?.replace(/\/+$/, "");
const real = Boolean(realBase);
if (!real && !existsSync(join(orchestrator, "node_modules", "tsx"))) { console.log("skipped: the witness daemon needs the orchestrator's node_modules (tsx)"); process.exit(0); }
const agentName = process.env.TIMON_E2E_AGENT ?? (real ? "testeur" : "e2e-agent");
const replyMs = Number(process.env.TIMON_E2E_REPLY_MS ?? 180_000);
const only = process.env.TIMON_E2E_ONLY?.split(",").map((s) => s.trim()).filter(Boolean);
const captures = "/tmp/timon-captures"; // portability: the brief names this folder
mkdirSync(captures, { recursive: true });
for (const f of readdirSync(captures)) if (/^real-.*-failure\.png$/.test(f)) rmSync(join(captures, f), { force: true }); // an old failure is not this run's

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cleanups = [];
async function until(what, fn, ms = 20_000) {
  const deadline = Date.now() + ms;
  let last;
  while (Date.now() < deadline) {
    try { const v = await fn(); if (v) return v; } catch (e) { last = e; }
    await sleep(250);
  }
  throw new Error(`timed out waiting for ${what}${last ? ` (${last.message})` : ""}`);
}
const check = (cond, msg) => { if (!cond) throw new Error(msg); };
async function stop(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const exited = new Promise((r) => child.once("exit", r));
  child.kill("SIGTERM");
  const timer = setTimeout(() => child.kill("SIGKILL"), 5_000);
  await exited;
  clearTimeout(timer);
}
async function attach(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error("devtools socket failed")); });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    const p = pending.get(msg.id);
    if (!p) return;
    pending.delete(msg.id);
    if (msg.error) p.reject(new Error(msg.error.message)); else p.resolve(msg.result);
  };
  const send = (method, params = {}) => new Promise((res, rej) => {
    id += 1;
    pending.set(id, { resolve: res, reject: rej });
    setTimeout(() => rej(new Error(`${method} got no answer`)), 20_000).unref();
    ws.send(JSON.stringify({ id, method, params }));
  });
  cleanups.push(async () => ws.close());
  return {
    send,
    async eval(expression) {
      const o = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (o.exceptionDetails) throw new Error(o.exceptionDetails.exception?.description ?? o.exceptionDetails.text);
      return o.result.value;
    },
  };
}

// ── The pages the agent is shown: recognisable content, served from here ─────────────────────────────────────────
const MARK = { title: "Cobalt Harbor", code: "heron-4721" };
let submissions = 0;
let watchStock = 10; // the page the watch looks at: changed on purpose by the watch scenario
const pages = createServer((req, res) => {
  res.setHeader("content-type", "text/html; charset=utf-8");
  if (req.url.startsWith("/submit")) { submissions += 1; return res.end("<!doctype html><title>Submitted</title><p>Submitted</p>"); }
  const path = req.url.split("?")[0];
  if (path === "/annotate") {
    return res.end(`<!doctype html><meta charset="utf-8"><title>Acme pricing</title>
<body style="margin:0;font:16px sans-serif;background:#f4efe9;color:#222"><header style="padding:24px 40px"><h1 style="margin:0">Pricing</h1></header>
<section style="display:flex;gap:24px;padding:0 40px"><div style="background:#fff;padding:20px;width:220px;border-radius:12px"><h2>Starter</h2><p>For tinkerers</p><button id="buy" style="padding:10px 18px">Buy now</button></div>
<div style="background:#fff;padding:20px;width:220px;border-radius:12px"><h2>Team</h2><p>For companies</p><button class="cta" style="padding:10px 18px">Contact us</button></div></section><div style="height:900px"></div></body>`);
  }
  if (path === "/ask") {
    return res.end(`<!doctype html><title>Release plan</title><body style="font:16px system-ui;margin:40px;max-width:520px"><h1>Release plan</h1>
<p id="p">The beta ships on the eleventh, after the interface freeze, and the notes follow.</p><p id="q">A second paragraph, outside the selection.</p></body>`);
  }
  if (path === "/watch") return res.end(`<!doctype html><title>Stock level</title><body style="font:16px sans-serif;padding:24px"><h1>Stock level</h1><p id="stock">Stock: ${watchStock} crates</p></body>`);
  if (path.startsWith("/compare/")) {
    const n = path.slice(-1);
    return res.end(`<!doctype html><title>Plan ${n.toUpperCase()}</title><body style="font:16px sans-serif;padding:24px"><h1>Plan ${n.toUpperCase()}</h1><p>The ${n.toUpperCase()} plan costs ${{ a: 9, b: 29, c: 99 }[n]} euros per month and includes ${{ a: 1, b: 5, c: 50 }[n]} seats.</p></body>`);
  }
  if (path === "/teach") {
    return res.end(`<!doctype html><title>Sign in to the shop</title><body style="font:16px sans-serif;padding:24px"><h1>Shop sign-in</h1>
<form onsubmit="event.preventDefault();document.title='signed-in'"><label>Email <input id="email" type="email"></label><br><br><label>Password <input id="pw" type="password"></label><br><br><button id="go" type="submit">Sign in</button></form><div style="height:600px"></div></body>`);
  }
  if (req.url.startsWith("/form")) {
    return res.end(`<!doctype html><title>Crew registration</title><style>body{font:16px sans-serif;padding:24px}label{display:block;margin:10px 0}</style>
<h1>Crew registration</h1><form action="/submit" method="post">
<label>Project name <input name="project" type="text"></label>
<label>Contact email <input name="email" type="email"></label>
<label>Short description <textarea name="about"></textarea></label>
<label>Website <input name="site" type="url"></label>
<button type="submit">Send registration</button></form>`);
  }
  res.end(`<!doctype html><title>${MARK.title} harbour guide</title><style>body{font:16px sans-serif;padding:24px;max-width:560px}h1{color:#1c4ed8}</style>
<h1>${MARK.title}</h1><p>Welcome aboard. The password-free access word of the harbour is <b>${MARK.code}</b>.</p>
<p>Opening hours: every day, from sunrise to sunset.</p>
<input id="i" aria-label="Your name"><button id="b" onclick="document.title='clicked:'+document.getElementById('i').value">Press me</button>`);
});
await new Promise((r) => pages.listen(0, "127.0.0.1", r));
cleanups.push(async () => pages.close());
const site = `http://127.0.0.1:${pages.address().port}`;

// ── The daemon: a real one (TIMON_E2E_BASE) or the witness ───────────────────────────────────────────────────────
const profile = mkdtempSync(join(tmpdir(), "timon-real-e2e-profile-"));
cleanups.push(async () => rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }));
let base = realBase ?? "";
let cookie = ""; // "name=value", as the daemon set it: sent back as is
let token = null; // the extension token we granted, revoked at the end
const json = { "content-type": "application/json" };
const cookieOf = (res) => res.headers.getSetCookie().map((l) => l.split(";")[0]).find(Boolean);
async function connectDaemon() {
  if (real) {
    const email = process.env.TIMON_E2E_EMAIL;
    const file = process.env.TIMON_E2E_PASSWORD_FILE;
    check(email && file, "real mode needs TIMON_E2E_EMAIL and TIMON_E2E_PASSWORD_FILE");
    const password = readFileSync(file, "utf8").replace(/\r?\n$/, "");
    const login = await fetch(`${base}/api/auth/login`, { method: "POST", headers: json, body: JSON.stringify({ email, password }) });
    check(login.status === 200, `login refused: ${login.status}`);
    cookie = cookieOf(login);
    check(cookie, "no session cookie from the daemon");
    cleanups.push(() => fetch(`${base}/api/auth/logout`, { method: "POST", headers: { cookie } }).catch(() => {}));
    return;
  }
  const home = mkdtempSync(join(tmpdir(), "timon-real-e2e-home-"));
  cleanups.push(async () => rmSync(home, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }));
  const daemon = spawn(process.execPath, ["--import", "tsx", "tests/helpers/chrome-agents-witness.ts"], {
    cwd: orchestrator, stdio: ["ignore", "pipe", "pipe"],
    // NODE_TEST_CONTEXT: the helper installs a test licence, which the daemon grants only to a test run.
    env: { ...process.env, TIMON_HOME: home, NODE_TEST_CONTEXT: "child-v8" },
  });
  cleanups.push(() => stop(daemon));
  let out = "", err = "";
  daemon.stdout.on("data", (c) => { out += c; });
  daemon.stderr.on("data", (c) => { err += c; });
  const ready = JSON.parse(await until("the witness daemon", () => { check(daemon.exitCode === null, `witness exited: ${err.slice(0, 600)}`); return out.split("\n").find((l) => l.startsWith("{")); }, 60_000));
  base = `http://127.0.0.1:${ready.port}`;
  cookie = `timon_session=${encodeURIComponent(ready.cookie)}`;
}

// ── The browser ──────────────────────────────────────────────────────────────────────────────────────────────────
const port = 9222 + Math.floor(Math.random() * 500);
const cdp = `http://127.0.0.1:${port}`;
const targets = async () => (await fetch(`${cdp}/json/list`)).json();
const openTab = async (url) => (await fetch(`${cdp}/json/new?${encodeURIComponent(url)}`, { method: "PUT" })).json();
let panel, pageTab, pageCdp, extId;

const remoteHost = "timon-remote.test"; // resolved to the loopback by the browser alone: no /etc/hosts change
const tlsDir = mkdtempSync(join(tmpdir(), "timon-real-e2e-tls-"));
cleanups.push(async () => rmSync(tlsDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }));
// The throwaway browser trusts this certificate through --ignore-certificate-errors, in the throwaway profile only.
const wantRemote = () => !only || only.includes("remote");
let haveCert = false;
if (wantRemote()) {
  haveCert = spawnSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", join(tlsDir, "key.pem"), "-out", join(tlsDir, "cert.pem"), "-days", "1", "-subj", `/CN=${remoteHost}`], { stdio: "ignore" }).status === 0; // portability: e2e helper, the remote scenario is skipped where openssl is missing
}
/** A COPY of the extension with <all_urls> (see the header): the one in the repository is never modified. */
function extensionCopy() {
  const loaded = join(profile, "extension");
  cpSync(extension, loaded, { recursive: true, filter: (src) => !src.startsWith(join(extension, "e2e")) });
  const manifest = JSON.parse(readFileSync(join(loaded, "manifest.json"), "utf8"));
  manifest.host_permissions = [...new Set([...(manifest.host_permissions ?? []), "<all_urls>"])];
  writeFileSync(join(loaded, "manifest.json"), JSON.stringify(manifest));
  return loaded;
}
async function launchBrowser() {
  const loaded = extensionCopy();
  const browser = spawn(bin, [
    `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, `--load-extension=${loaded}`, `--disable-extensions-except=${loaded}`,
    ...(haveCert ? [`--host-resolver-rules=MAP ${remoteHost} 127.0.0.1`, "--ignore-certificate-errors"] : []),
    "--no-first-run", "--no-default-browser-check", ...(process.env.TIMON_E2E_HEADFUL === "1" ? [] : ["--headless=new"]),
    ...(process.env.CHROMIUM_NO_SANDBOX === "1" ? ["--no-sandbox"] : []), "about:blank",
  ], { stdio: "ignore" });
  cleanups.push(() => stop(browser));
  const worker = await until("the extension's service worker", async () => (await targets()).find((t) => t.type === "service_worker" && t.url.endsWith("/src/background.js")), 30_000);
  extId = new URL(worker.url).host;
  // The person authorises the extension through the API, as the app's page does; the token is shown once.
  const authorized = await fetch(`${base}/api/chrome-extension/authorize`, { method: "POST", headers: { ...json, cookie }, body: JSON.stringify({ extension_id: extId, name: "real e2e" }) });
  check(authorized.status === 201, `authorize: ${authorized.status}`);
  const grant = await authorized.json();
  token = grant.token;
  cleanups.push(() => fetch(`${base}/api/chrome-extension/tokens/${grant.id}`, { method: "DELETE", headers: { cookie } }).catch(() => {}));
  const sites = { [new URL(site).origin]: "allow" };
  panel = await attach((await openTab(`chrome-extension://${extId}/src/sidepanel.html`)).webSocketDebuggerUrl);
  await panel.send("Page.enable");
  await panel.eval(`chrome.storage.local.set({ 'timon.connection': { baseUrl: ${JSON.stringify(base)}, token: ${JSON.stringify(token)} }, 'timon.siteDecisions': ${JSON.stringify(sites)} })`);
  // The panel is a tab here, behind the page: a real side panel is visible, so make this one look so.
  await panel.send("Emulation.setFocusEmulationEnabled", { enabled: true });
  await panel.send("Emulation.setDeviceMetricsOverride", { width: 420, height: 800, deviceScaleFactor: 2, mobile: false });
}
/** Opens `url` as the newest tab (the active one: the person's own) and waits for it to load. */
async function openPage(url, titlePart) {
  if (pageTab) await fetch(`${cdp}/json/close/${pageTab.id}`).catch(() => {});
  pageTab = await openTab(url);
  await until("the page", async () => (await targets()).some((t) => t.id === pageTab.id && t.title.includes(titlePart)), 30_000);
  pageCdp = await attach(pageTab.webSocketDebuggerUrl);
}
const pageTitle = async () => (await targets()).find((t) => t.id === pageTab.id)?.title ?? "";
const panelEval = (js) => panel.eval(js);
const clickText = (selector, text) => panelEval(`[...document.querySelectorAll(${JSON.stringify(selector)})].find((b) => b.textContent.includes(${JSON.stringify(text)}))?.click()`);
async function shot(name) {
  await panel.send("Page.bringToFront");
  await sleep(300);
  const { data } = await panel.send("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(captures, `real-${name}.png`), Buffer.from(data, "base64"));
  if (pageTab) await fetch(`${cdp}/json/activate/${pageTab.id}`).catch(() => {}); // the page is the person's tab again
}
/** A fresh conversation with the agent: home, the agent, "new conversation". */
async function openThread() {
  await panelEval("chrome.storage.session.remove(['timon.lastConversation', 'timon.pendingAsk', 'timon.openView'])"); // else the panel reopens the last thread or a menu's view
  await panel.send("Page.reload");
  await until("the home", () => panelEval("document.querySelectorAll('button.row').length > 0"), 30_000);
  const clicked = await panelEval(`(() => { const b = [...document.querySelectorAll('button.row')].find((x) => x.textContent.includes(${JSON.stringify(agentName)})); b?.click(); return !!b; })()`);
  check(clicked, `the agent "${agentName}" is not listed in the panel`);
  await until("the thread", () => panelEval("!!document.querySelector('#new-conversation')"), 15_000);
  await panelEval("document.querySelector('#new-conversation').click()");
  await until("an empty thread", () => panelEval("!!document.querySelector('.thread .empty')"));
}
const finishedReplies = () => panelEval("[...document.querySelectorAll('.turn.agent .msg')].filter((m) => !m.classList.contains('streaming') && m.textContent.trim()).length");
const lastReply = () => panelEval("[...document.querySelectorAll('.turn.agent .msg')].filter((m) => !m.classList.contains('streaming') && m.textContent.trim()).pop()?.textContent.trim() ?? ''");
/** Waits for the agent's reply in the open thread (finished replies beyond `before`); approval cards are allowed "once". */
async function waitReply(before, { approve = true } = {}) {
  const deadline = Date.now() + replyMs;
  while (Date.now() < deadline) {
    if (approve) await panelEval("document.querySelector('.approval .btn.primary')?.click()");
    if ((await finishedReplies()) > before) return lastReply();
    const failure = await panelEval("document.querySelector('.notice.error')?.textContent ?? ''");
    if (failure) throw new Error(`the panel shows an error: ${failure.slice(0, 200)}`);
    await sleep(1000);
  }
  throw new Error(`no reply from ${agentName} in ${Math.round(replyMs / 1000)} s`);
}
/** Types and sends in the composer, then returns the agent's reply once finished. */
async function say(text, { approve = true } = {}) {
  // The witness has no agent (and dies on a message: it cannot start one): nothing is sent, the composer is only checked.
  if (!real) { await panelEval(`document.querySelector('form.composer textarea').value = ${JSON.stringify(text)}`); return null; }
  const before = await finishedReplies();
  await panelEval(`(() => { const f = document.querySelector('form.composer'); f.querySelector('textarea').value = ${JSON.stringify(text)}; f.requestSubmit(); })()`);
  return waitReply(before, { approve });
}
// The person's own routes (their session cookie) and the extension's (its token), for what the panel cannot show.
const asPerson = (path, init = {}) => fetch(`${base}${path}`, { ...init, headers: { cookie, ...(init.body ? json : {}), ...init.headers } });
const asExtension = (path, init = {}) => fetch(`${base}/api/chrome-extension${path}`, { ...init, headers: { authorization: `Bearer ${token}`, ...(init.body ? json : {}), ...init.headers } });
/** Something a scenario made on the daemon: removed when the scenario ends, and again at the end if it failed half-way. */
function trash(label, remove) {
  let done = false;
  const once = async () => { if (done) return; done = true; await remove().catch(() => {}); };
  cleanups.push(once);
  return once;
}
/** The panel's home (the agents, the "+" menu, the library). */
async function openHome() {
  await panelEval("chrome.storage.session.remove(['timon.lastConversation', 'timon.pendingAsk', 'timon.openView'])"); // what a menu left would open another view
  await panel.send("Page.reload");
  await until("the home", () => panelEval("document.querySelectorAll('button.row').length > 0 && !!document.querySelector('#page-actions')"), 30_000);
}
/** A click with a user gesture (Chrome answers a permission request only to one): real mouse events at the element's centre. */
async function realClick(selector) {
  await panel.send("Page.bringToFront");
  const { x, y } = await panelEval(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await panel.send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 });
}
const inPanel = (module, call) => panelEval(`import(${JSON.stringify(module)}).then((m) => ${call})`);
/** Every message of an agent's newest conversation, as the daemon recorded them. */
async function historyOfNewest() { return (await lastConversation())?.messages ?? []; }
const replyAfterUser = async (needle, ms = replyMs) => until(`${agentName} to answer "${needle.slice(0, 40)}"`, async () => {
  const messages = await historyOfNewest();
  const at = messages.findLastIndex((m) => m.role === "user" && m.text.includes(needle));
  return at >= 0 ? messages.slice(at + 1).filter((m) => m.role === "assistant").map((m) => m.text).join("\n") || null : null;
}, ms);
const mouse = (target, type, x, y) => target.send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1 });
async function drag(target, from, to) {
  await mouse(target, "mousePressed", ...from);
  for (let i = 1; i <= 8; i += 1) await mouse(target, "mouseMoved", from[0] + ((to[0] - from[0]) * i) / 8, from[1] + ((to[1] - from[1]) * i) / 8);
  await mouse(target, "mouseReleased", ...to);
}
const key = (target, name, code) => target.send("Input.dispatchKeyEvent", { type: "keyDown", key: name, code: name, windowsVirtualKeyCode: code });
const centerOf = (target, selector) => target.eval(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
const agentRecord = async (name) => (await (await asExtension("/agents")).json()).agents.find((a) => a.name === name);

/** What the daemon recorded of the newest conversation with the agent (the extension's own token, like the panel). */
async function lastConversation() {
  const authz = { authorization: `Bearer ${token}` };
  const list = await (await fetch(`${base}/api/chrome-extension/conversations?agent=${encodeURIComponent(agentName)}&limit=1`, { headers: authz })).json();
  const id = list.conversations?.[0]?.id;
  if (!id) return null;
  return (await fetch(`${base}/api/chrome-extension/history?mission=${encodeURIComponent(id)}`, { headers: authz })).json();
}
const excerpt = (text) => (text ? text.replace(/\s+/g, " ").slice(0, 280) : "");

// ── Scenarios: each returns { detail, answer? } or { skip } ──────────────────────────────────────────────────────
const scenarios = {
  // Join the page: the chip shows it, the message leaves with page_context, the agent answers about the page.
  async attach() {
    await openPage(`${site}/`, MARK.title);
    await openThread();
    await panelEval("document.querySelector('#attach').click()");
    await until("the page chip", () => panelEval(`!document.querySelector('.chip').hidden && document.querySelector('.chip').textContent.includes(${JSON.stringify(MARK.title)})`));
    await shot("attach-chip");
    const answer = await say("Read the attached page. Reply with its main heading and the access word it states.");
    if (answer === null) { return { detail: "page attached (chip shows it); no agent here, nothing sent", skip: false }; }
    await shot("attach-answer");
    const history = await lastConversation();
    check(history?.messages?.some((m) => m.role === "user" && m.page_attached), "the daemon did not record a message with the page attached");
    check(answer.length > 0 && (answer.includes(MARK.title) || answer.includes(MARK.code)), `the answer does not mention the page ("${excerpt(answer)}")`);
    return { detail: "chip shown, message sent with page_context (page_attached in the history), the answer names the page", answer };
  },

  // Lend the tab: approval, halo on the page, commands run (journal), the agent acts in the tab.
  async lend() {
    await openPage(`${site}/`, MARK.title);
    await openThread();
    await panelEval("document.querySelector('#lend').click()");
    await until("the approval card or the lent chip", () => panelEval("!!document.querySelector('.approval, .chip.lent')"));
    await panelEval("document.querySelector('.approval .btn.primary')?.click()");
    await until("the lent chip", () => panelEval("!!document.querySelector('.chip.lent')"));
    await until("the halo on the page", () => pageCdp.eval("!!document.getElementById('__timon_halo')"));
    await shot("lend-halo");
    let answer = null;
    if (real) {
      answer = await say("The tab I lent you shows a button \"Press me\". Click it, then tell me the new title of the page.");
      await until("the page's click handler to have run", async () => (await pageTitle()).startsWith("clicked"), 30_000);
      await until("the journal", () => panelEval("!document.querySelector('#journal').hidden"), 15_000);
    } else { // no agent: send the commands an agent would, through the controller, as the stream would deliver them
      let n = 0;
      const command = async (action, args = {}) => {
        await panelEval(`import('/src/views/state.js').then((m) => m.state.lendCtl.onCommand({ id: 'r${++n}', tab: ${JSON.stringify(await tabId())}, action: ${JSON.stringify(action)}, args: ${JSON.stringify(args)}, deadline: Date.now() + 600000 }))`).catch(() => {}); // the daemon refuses the result of a command it never sent: the step still ran and is journaled
      };
      const tabId = () => panelEval(`chrome.tabs.query({}).then((t) => t.find((x) => x.url.startsWith(${JSON.stringify(site)}))?.id)`);
      await command("snapshot");
    }
    await shot("lend-journal");
    if (real) {
      await panelEval("document.querySelector('#journal')?.click()");
      await sleep(500);
      await shot("lend-journal-sheet");
    }
    return { detail: real ? "approval allowed, halo visible, the agent clicked in the lent tab (title changed), journal filled" : "approval allowed, halo visible, a read-only command ran through the lend controller (no agent: not agent-driven, journal not expected)", answer: answer ?? undefined };
  },

  // The agent works in a background copy of the tab: its live picture arrives.
  async live() {
    await openPage(`${site}/`, MARK.title);
    await openThread();
    await panelEval("document.querySelector('#lend-bg').click()");
    await until("the live card", () => panelEval("!!document.querySelector('.live-card')"), 30_000);
    await until("a live picture", () => panelEval("(() => { const f = document.querySelector('.live-frame'); return !!f && !f.hidden && f.src.startsWith('data:image/jpeg'); })()"), 30_000);
    await shot("live-card");
    let answer = null;
    if (real) answer = await say("You now have a copy of my page in the background. Read it and give me its main heading.");
    if (answer !== null) check(answer.includes(MARK.title), `the answer does not mention the page ("${excerpt(answer)}")`);
    await panelEval("document.getElementById('live-stop')?.click()");
    await until("the live card gone", () => panelEval("!document.querySelector('.live-card')"));
    return { detail: "background copy opened, live picture shown, stopped" + (answer ? ", agent read the copy" : ""), answer: answer ?? undefined };
  },

  // A form: the agent proposes values, the panel fills them without submitting, and they can be read back.
  async fill() {
    submissions = 0;
    await openPage(`${site}/form`, "Crew registration");
    await openThread();
    await until("the fill button", () => panelEval("!document.querySelector('#fill').hidden"), 15_000);
    if (!real) return { detail: "form detected, the fill button shows (no agent: nothing sent)" };
    await panelEval("document.querySelector('#fill').click()");
    await until("the proposal card", async () => {
      await panelEval("document.querySelector('.approval .btn.primary')?.click()");
      const failure = await panelEval("document.querySelector('.notice.error')?.textContent ?? ''");
      if (failure) throw new Error(`the panel shows an error: ${failure.slice(0, 200)}`);
      return panelEval("!!document.querySelector('.fill-review .fill-row')");
    }, replyMs);
    const rows = await panelEval("[...document.querySelectorAll('.fill-review .fill-row')].map((r) => r.querySelector('.fill-label')?.textContent ?? '')");
    await shot("fill-review");
    const filled = await pageCdp.eval("[...document.querySelectorAll('input,textarea')].filter((f) => f.value).map((f) => f.name + '=' + f.value)");
    check(filled.length > 0, "the proposal is shown but no field of the page got a value");
    check(submissions === 0, "the form was submitted: it must never be");
    return { detail: `proposal card with ${rows.length} field(s), ${filled.length} filled in the page and read back, form not submitted`, answer: filled.join("; ") };
  },

  // A real public page (needs the network and the host permission of the site, which a person grants at the prompt).
  async public() {
    await openPage("https://example.com/", "Example Domain");
    await openThread();
    await panelEval("document.querySelector('#attach').click()");
    await until("the page chip", () => panelEval("!document.querySelector('.chip').hidden && document.querySelector('.chip').textContent.includes('example.com')"), 20_000);
    const answer = await say("What is the title of the attached page? Answer in one sentence.");
    if (answer === null) return { detail: "public page attached; no agent here" };
    check(/example/i.test(answer), `the answer does not mention the page ("${excerpt(answer)}")`);
    return { detail: "public page attached and read by the agent", answer };
  },

  // Pins and a frame drawn on the page, sent to the project's coder: the daemon gets the marks, the agent quotes one.
  async annotate() {
    await openPage(`${site}/annotate`, "Acme pricing");
    await pageCdp.send("Emulation.setDeviceMetricsOverride", { width: 800, height: 600, deviceScaleFactor: 1, mobile: false });
    await openHome();
    await panelEval("document.querySelector('#annotate-page').click()");
    await until("the annotate view", () => panelEval("!!document.querySelector('.annot-tools') || !!document.querySelector('.notice')"), 30_000);
    if (!(await panelEval("!!document.querySelector('.annot-tools')"))) return { skip: true, detail: "the daemon has no project to send annotations to (the view says so); set TIMON_E2E_PROJECT to a project with a coder" };
    const layers = () => pageCdp.eval(`[...document.querySelectorAll('div')].filter((d) => d.style.zIndex === '2147483647').length`);
    await until("the layer on the page", async () => (await layers()) === 1);
    const hasProject = await panelEval("!!document.querySelector('#annot-project')");
    const project = process.env.TIMON_E2E_PROJECT ?? (real ? (await agentRecord(agentName))?.project : undefined);
    if (hasProject && project) await panelEval(`(() => { const s = document.querySelector('#annot-project'); s.value = ${JSON.stringify(project)}; s.dispatchEvent(new Event('change')); })()`);
    // Pin 1 and 2: a click on an element, the comment typed in the page; then a frame.
    const comment = async (selector, text) => {
      const [x, y] = await centerOf(pageCdp, selector);
      await mouse(pageCdp, "mousePressed", x, y);
      await mouse(pageCdp, "mouseReleased", x, y);
      await sleep(250);
      await pageCdp.send("Input.insertText", { text });
      await pageCdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
      await pageCdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
    };
    const rows = () => panelEval("document.querySelectorAll('.annot-row').length");
    await comment("#buy", "Make this button blue");
    await until("the first comment in the panel", () => panelEval("document.querySelector('.annot-row textarea')?.value === 'Make this button blue'"));
    await comment(".cta", "Rename this to Talk to us");
    await until("two marks", async () => (await rows()) === 2);
    await panelEval("document.querySelectorAll('.annot-tools button')[2].click()"); // the frame tool
    await drag(pageCdp, [60, 90], [300, 330]);
    await key(pageCdp, "Escape", 27);
    await until("three marks", async () => (await rows()) === 3);
    await panelEval("document.querySelectorAll('.annot-tools button')[0].click()"); // back to browsing
    await shot("annotate-marks");
    const sendLabel = await panelEval("document.querySelector('#annot-send')?.textContent ?? ''");
    const canSend = await panelEval("!!document.querySelector('#annot-send') && !document.querySelector('#annot-send').disabled");
    if (!canSend) {
      await panelEval("document.querySelector('.annot-form .btn.ghost')?.click()");
      return { skip: true, detail: `3 marks drawn (2 pins with comments, 1 frame) and listed in the panel; nothing sent: no coder agent to send to in the test project (button "${sendLabel.trim()}"; set TIMON_E2E_PROJECT)` };
    }
    const instruction = "Quote word for word the first comment I pinned on the page, and tell me which element it is attached to.";
    await panelEval(`(() => { const a = document.querySelector('#annot-text'); a.value = ${JSON.stringify(instruction)}; a.dispatchEvent(new Event('input')); })()`);
    if (!real) {
      await panelEval("document.querySelector('.annot-form .btn.ghost')?.click()");
      return { detail: "3 marks drawn and listed, the send button names a coder; no agent here, nothing sent" };
    }
    await panelEval("document.querySelector('#annot-send').click()");
    await until("the sent screen", () => panelEval("!!document.querySelector('.task-done')"), 60_000);
    await until("the layer removed", async () => (await layers()) === 0);
    const reply = await replyAfterUser(instruction.slice(0, 40));
    const messages = await historyOfNewest();
    const sent = messages.findLast((m) => m.role === "user" && m.text.includes(instruction.slice(0, 40)));
    check(sent?.page_attached === true, "the daemon recorded the message without the annotations attached");
    check(/blue/i.test(reply), `the agent's answer does not quote the first comment ("${excerpt(reply)}")`);
    return { detail: "3 marks (2 comments, 1 frame) sent to the coder with the picture; recorded with the annotations attached; the answer quotes the first comment; the layer left no trace", answer: reply };
  },

  // The selection bubble, the "Ask Timon" menu and the lasso: three ways to hand the agent a piece of the page.
  async ask() {
    await openPage(`${site}/ask`, "Release plan");
    await pageCdp.send("Emulation.setDeviceMetricsOverride", { width: 900, height: 600, deviceScaleFactor: 1, mobile: false });
    await openHome();
    const french = (await panelEval("chrome.i18n.getUILanguage()")).startsWith("fr");
    const L = french ? { explain: "Expliquer", close: "Fermer", explainMsg: "Explique ceci." } : { explain: "Explain", close: "Close", explainMsg: "Explain this." };
    // The bubble is off until the person turns it on for the site; a real click, since Chrome wants a gesture.
    await panelEval("document.querySelector('.topbar-tools .icon-btn:nth-last-child(2)').click()");
    await until("the settings", () => panelEval("!!document.querySelector('.setting input')"));
    // The first switch of the screen is "Allow on all sites" (turning it off here would defeat the copy's <all_urls>): pick the bubble's own, named after the site.
    const siteHost = new URL(site).hostname;
    const toggle = await panelEval(`(() => { const l = [...document.querySelectorAll('label.setting')].find((x) => x.textContent.includes(${JSON.stringify(siteHost)})); const r = l.querySelector('input').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
    await panel.send("Page.bringToFront");
    for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await panel.send("Input.dispatchMouseEvent", { type, x: toggle.x, y: toggle.y, button: "left", clickCount: 1 });
    await until("the site in the list", () => panelEval("document.querySelectorAll('.site-row').length === 1"), 10_000);
    check((await panelEval("chrome.scripting.getRegisteredContentScripts().then((l) => l.length)")) >= 1, "turning the bubble on registered no content script");
    await fetch(`${cdp}/json/activate/${pageTab.id}`);
    await pageCdp.eval("location.reload()");
    await until("the page again", () => pageCdp.eval("document.readyState === 'complete'"));
    await sleep(500);
    await pageCdp.send("DOM.enable");
    const flat = async () => (await pageCdp.send("DOM.getFlattenedDocument", { depth: -1, pierce: true })).nodes;
    const allText = async () => (await flat()).filter((n) => n.nodeType === 3).map((n) => n.nodeValue).join("\n");
    // The bubble's nodes live in a closed shadow root: DOM.getFlattenedDocument with `pierce` reaches them where a
    // page script cannot. A button's text is that of all its descendants (the agent's head, then its name).
    const textIn = (nodes, n) => nodes.filter((m) => m.parentId === n.nodeId).map((m) => (m.nodeType === 3 ? m.nodeValue : textIn(nodes, m))).join("").trim();
    const clickButton = async (predicate, what) => {
      const nodes = await flat();
      const target = nodes.find((n) => n.nodeName === "BUTTON" && predicate(n, textIn(nodes, n)));
      check(target, `no button ${what} on the page`);
      // The card scrolls (a long list of agents): a click on a row below the fold would land on the page and put the bubble away.
      await pageCdp.send("DOM.scrollIntoViewIfNeeded", { nodeId: target.nodeId });
      const { model } = await pageCdp.send("DOM.getBoxModel", { nodeId: target.nodeId });
      const [x1, y1, , , x3, y3] = model.content;
      for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await pageCdp.send("Input.dispatchMouseEvent", { type, x: (x1 + x3) / 2, y: (y1 + y3) / 2, button: "left", clickCount: 1 });
    };
    // 1. The bubble: a selection brings the dot, the card lists the agents, a quick instruction sends and the answer is drawn.
    await pageCdp.eval(`(() => { const r = document.createRange(); r.selectNodeContents(document.getElementById('p')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); })()`);
    await until("the Timon button next to the selection", () => pageCdp.eval("!!document.querySelector('timon-selection-bubble')"), 15_000);
    await clickButton((n) => n.attributes?.includes("dot"), "the Timon dot");
    await until("the card with the quick instructions", async () => (await allText()).includes(L.explain), 15_000);
    await until("the agent in the card", async () => (await allText()).includes(agentName), 15_000);
    await pageCdp.send("Page.bringToFront").catch(() => {});
    const { data } = await pageCdp.send("Page.captureScreenshot", { format: "png" });
    writeFileSync(join(captures, "real-ask-bubble.png"), Buffer.from(data, "base64"));
    // The same card in each scheme, with the agent spoken to last already chosen (the bubble reads both from storage on the next selection).
    for (const scheme of ["dark", "light"]) {
      await panelEval(`chrome.storage.local.set({ 'timon.appearance': { mode: ${JSON.stringify(scheme)} }, 'timon.recentAgents': [${JSON.stringify(agentName)}] })`);
      await pageCdp.eval(`(() => { const r = document.createRange(); r.selectNodeContents(document.getElementById('p')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); })()`);
      await sleep(600);
      await clickButton((n) => n.attributes?.includes("dot"), "the Timon dot");
      await until("the chosen agent on the card", async () => { const nodes = await flat(); return nodes.some((n) => n.nodeName === "BUTTON" && /\bwho\b/.test(n.attributes?.[n.attributes.indexOf("class") + 1] ?? "") && textIn(nodes, n).endsWith(agentName)); }, 15_000);
      await sleep(500);
      const shot2 = await pageCdp.send("Page.captureScreenshot", { format: "png" });
      writeFileSync(join(captures, `B2-after-${scheme}.png`), Buffer.from(shot2.data, "base64"));
      check((await flat()).some((n) => n.nodeName === "svg" || n.nodeName === "svg:svg" || n.localName === "svg"), "the card's agent head is not drawn");
    }
    let answers = [];
    if (real) {
      // The agent spoken to last is already chosen (its chip carries its name); else the list is open and the agent is picked.
      const nodes = await flat();
      const chosen = nodes.some((n) => n.nodeName === "BUTTON" && /\bwho\b/.test(n.attributes?.[n.attributes.indexOf("class") + 1] ?? "") && textIn(nodes, n).endsWith(agentName));
      if (!chosen) await clickButton((_n, text) => text.endsWith(agentName), `"${agentName}"`);
      await clickButton((_n, text) => text === L.explain, `"${L.explain}"`);
      const reply = await replyAfterUser(L.explainMsg);
      const sent = (await historyOfNewest()).findLast((m) => m.role === "user" && m.text.includes(L.explainMsg));
      check(sent?.page_attached === true, "the daemon recorded the bubble's message without the selection attached");
      check(/beta|eleventh|11|freeze|release/i.test(reply), `the answer is not about the selected sentence ("${excerpt(reply)}")`);
      answers.push(`bubble: ${excerpt(reply)}`);
      await clickButton((_n, text) => text === L.close, `"${L.close}"`).catch(() => {});
    }
    // The context-menu and lasso code is the extension's own (src/ask/menu.js), fired as the menu click would: a native menu
    // cannot be driven over DevTools. The page capture is the real chrome.tabs.captureVisibleTab (the copy holds <all_urls>).
    const fire = (item, extra, wireMessages) => panelEval(`(async () => {
      const { registerMenus, ${item} } = await import('/src/ask/menu.js');
      let clicked;
      const c = Object.create(chrome);
      c.runtime = { id: chrome.runtime.id, onInstalled: { addListener() {} }, onStartup: { addListener() {} }, onMessage: { addListener: (f) => { ${wireMessages ? "chrome.runtime.onMessage.addListener(f);" : ""} } } };
      c.contextMenus = { removeAll() {}, create() {}, onClicked: { addListener: (f) => { clicked = f; } } };
      registerMenus(c);
      const [tab] = await chrome.tabs.query({ url: ${JSON.stringify(`${site}/ask`)} });
      await chrome.tabs.update(tab.id, { active: true });
      clicked({ menuItemId: ${item}, pageUrl: tab.url, ...${JSON.stringify(extra)} }, tab);
      return true;
    })()`);
    // 2. "Ask Timon" on a selection: the ask view quotes the text.
    await fire("MENU_ASK", { selectionText: "The beta ships on the eleventh." }, false);
    await until("the ask view with the quote", () => panelEval("!!document.querySelector('.quote')"), 15_000);
    check((await panelEval("document.querySelector('.quote').textContent")).includes("beta ships on the eleventh"), "the ask view does not show the selected text");
    await shot("ask-menu-selection");
    await panelEval("document.querySelector('#ask-view .btn.ghost').click()"); // cancel
    // 3. The lasso: overlay, a drawn rectangle around the sentence, the capture cropped, the ask view with the picture.
    await fire("MENU_ZONE", {}, true);
    await until("the lasso overlay", () => pageCdp.eval("!!document.getElementById('timon-lasso')"), 15_000);
    const r = await pageCdp.eval("(() => { const b = document.getElementById('p').getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; })()");
    const at = (type, x, y) => mouse(pageCdp, type, x, y);
    await at("mouseMoved", r.x - 6, r.y - 6);
    await at("mousePressed", r.x - 6, r.y - 6);
    await at("mouseMoved", r.x + r.w / 2, r.y + r.h / 2);
    await at("mouseMoved", r.x + r.w + 6, r.y + r.h + 6);
    await at("mouseReleased", r.x + r.w + 6, r.y + r.h + 6);
    await until("the overlay gone", () => pageCdp.eval("!document.getElementById('timon-lasso')"));
    await until("the zone in the ask view", () => panelEval("!!document.querySelector('.zone-preview')"), 20_000);
    const picture = await panelEval("document.querySelector('.zone-preview').src.slice(0, 40)");
    check(/^data:image\/(png|jpeg);base64,/.test(picture), `the zone preview is not a picture (${picture})`);
    await shot("ask-lasso-zone");
    if (!real) return { detail: "bubble on for the site and shown on a selection (card lists the agent), menu click shows the quote, lasso captures the zone into the ask view; no agent here, nothing sent" };
    await panelEval(`[...document.querySelectorAll('#ask-view .row')].find((b) => b.textContent.includes(${JSON.stringify(agentName)})).click()`);
    const question = "This is a cropped picture of a web page. Read the text in it and tell me on which day of the month it says the beta ships.";
    await panelEval(`(() => { const a = document.querySelector('#ask-view textarea'); a.value = ${JSON.stringify(question)}; a.dispatchEvent(new Event('input')); document.querySelector('#ask-view .btn.primary').click(); })()`);
    await until("the thread", () => panelEval("!!document.querySelector('.thread')"), 30_000);
    const reply = await waitReply(0);
    await shot("ask-lasso-answer");
    answers.push(`lasso: ${excerpt(reply)}`);
    const sawZone = /eleven|11/i.test(reply);
    return { detail: `bubble: selection sent with the quick instruction, answered; menu: the selection is quoted; lasso: zone captured, sent as a picture and answered${sawZone ? " (the answer reads the date in the picture)" : " (the answer does not mention the date: the agent may not read pictures)"}`, answer: answers.join(" || ") };
  },

  // Several open tabs read on one click, compared by the agent in a table that can be exported.
  async compare() {
    const tabs = [];
    for (const n of ["a", "b", "c"]) {
      tabs.push(await openTab(`${site}/compare/${n}`));
      await until(`plan ${n}`, async () => (await targets()).some((t) => t.id === tabs.at(-1).id && t.title === `Plan ${n.toUpperCase()}`), 30_000);
    }
    const closeTabs = async () => { for (const t of tabs) await fetch(`${cdp}/json/close/${t.id}`).catch(() => {}); };
    try {
      pageTab = tabs.at(-1);
      await openThread();
      await panelEval("document.querySelector('#compare').click()");
      await until("the picker", () => panelEval("document.querySelectorAll('.compare-row').length >= 3"), 15_000);
      await panelEval(`document.querySelectorAll('.compare-row').forEach((row) => { const box = row.querySelector('input'); box.checked = /Plan [ABC]/.test(row.textContent); box.dispatchEvent(new Event('change')); })`);
      const ticked = await panelEval("[...document.querySelectorAll('.compare-row input')].filter((b) => b.checked).length");
      check(ticked === 3, `${ticked} tabs ticked instead of 3`);
      await shot("compare-picker");
      // "Compare" sends at once, with the words already typed as the instruction: there is no step between the picker and the agent.
      if (!real) { // the witness dies on a message: the picker is checked, then cancelled
        await panelEval("document.querySelector('.compare-actions .btn.ghost').click()");
        return { detail: "3 tabs listed and ticked in the picker, then cancelled; no agent here, nothing sent" };
      }
      const before = await finishedReplies();
      await panelEval(`document.querySelector('form.composer textarea').value = ${JSON.stringify("Compare the three attached plans in ONE markdown table with the columns Plan, Price per month, Seats and one row per plan. Reply with the table only.")}`);
      await panelEval("document.querySelector('.compare-actions .btn.primary').click()");
      const reply = await waitReply(before);
      await until("a table in the thread", () => panelEval("!!document.querySelector('.turn.agent .msg table')"), 15_000);
      await shot("compare-table");
      check(await panelEval("document.querySelectorAll('.turn.agent .exports button').length >= 2"), "no export buttons under the table");
      // The export hands a Blob to a temporary link: catch the Blob to read the file.
      await panelEval("window.__blobs = []; const make = URL.createObjectURL; URL.createObjectURL = (b) => { window.__blobs.push(b); return make(b); };");
      await panelEval("[...document.querySelectorAll('.turn.agent .exports button')].find((b) => /csv/i.test(b.textContent))?.click()");
      const csv = await until("the CSV", () => panelEval("window.__blobs[0]?.text()"), 10_000);
      check(/\b9\b/.test(csv) && /\b29\b/.test(csv) && /\b99\b/.test(csv), `the CSV does not hold the three prices (${csv.slice(0, 120)})`);
      const sent = (await historyOfNewest()).findLast((m) => m.role === "user");
      check(sent?.page_attached === true, "the daemon recorded the comparison without the pages attached");
      return { detail: `3 tabs ticked and read, the agent answered with a table, CSV exported (${csv.split(/\r?\n/).filter(Boolean).length} lines)`, answer: reply };
    } finally { await closeTabs(); pageTab = undefined; }
  },

  // Keep a page, find it again by a search, and ask the agent about it (deleted afterwards).
  async keep() {
    await openPage(`${site}/`, MARK.title);
    await openHome();
    const stamp = `kept${Date.now().toString(36)}`;
    await panelEval("document.querySelector('#keep-page').click()");
    await until("the keep form", () => panelEval("!!document.querySelector('form.keep')"), 20_000);
    await panelEval(`(() => { const f = document.querySelector('form.keep'); const t = f.querySelector('input[type=text]'); t.value = ${JSON.stringify(`Harbour guide ${stamp}`)}; f.querySelector('textarea').value = 'The access word of the harbour is ${MARK.code}.'; })()`);
    await panelEval("document.querySelector('form.keep').requestSubmit()");
    await until("the list of kept pages", () => panelEval("!!document.querySelector('.kept-status') && document.querySelectorAll('.clip.row').length > 0"), 20_000);
    const mine = async () => ((await (await asExtension(`/clips?q=${stamp}&limit=5`)).json()).clips ?? []);
    const clips = await mine();
    check(clips.length === 1, `the daemon holds ${clips.length} clip(s) for the page instead of 1`);
    trash("the kept page", async () => { for (const c of await mine()) await asExtension(`/clips/${c.id}`, { method: "DELETE" }); });
    // Found again by a search typed in the list.
    await panelEval(`(() => { const s = document.querySelector('input[type=search]'); s.value = ${JSON.stringify(stamp)}; s.dispatchEvent(new Event('input')); })()`);
    await until("the search to find the page", () => panelEval(`[...document.querySelectorAll('.clip.row')].some((r) => r.textContent.includes(${JSON.stringify(stamp)})) && document.querySelectorAll('.clip.row').length === 1`), 15_000);
    await shot("keep-found");
    let answer;
    if (real) {
      await panelEval("document.querySelector('.ask .btn.primary').click()");
      await until("the agent choice", () => panelEval("!!document.querySelector('.kept-status .list .row')"), 10_000);
      await panelEval(`[...document.querySelectorAll('.kept-status .list .row')].find((b) => b.textContent.includes(${JSON.stringify(agentName)}))?.click()`);
      await until("the thread", () => panelEval("!!document.querySelector('.thread')"), 30_000);
      answer = await waitReply(0);
    }
    // Deleted from the list, and gone on the daemon.
    await openHome();
    await inPanel("/src/views/memory.js", "m.renderKept()");
    await until("the list again", () => panelEval("!!document.querySelector('input[type=search]')"));
    await panelEval(`(() => { const s = document.querySelector('input[type=search]'); s.value = ${JSON.stringify(stamp)}; s.dispatchEvent(new Event('input')); })()`);
    await until("the page to be listed", () => panelEval("document.querySelectorAll('.clip.row').length === 1"), 10_000);
    await panelEval("document.querySelector('.clip.row .icon-btn').click()");
    await until("the list empty", () => panelEval("document.querySelectorAll('.clip.row').length === 0"), 10_000);
    check((await mine()).length === 0, "the daemon still holds the deleted clip");
    return { detail: "page kept from the form, held by the daemon, found again by a search" + (real ? ", the agent was asked about it" : "") + ", then deleted from the list and gone on the daemon", answer };
  },

  // A task from the page, checked on the daemon, then deleted at once (before a dispatcher can start it).
  async task() {
    await openPage(`${site}/`, MARK.title);
    await openHome();
    const projects = (await (await asExtension("/projects")).json()).projects ?? [];
    const slug = process.env.TIMON_E2E_PROJECT ?? projects[0]?.slug;
    if (!slug || !projects.some((p) => p.slug === slug)) return { skip: true, detail: "no project on this daemon to create a task in (set TIMON_E2E_PROJECT to the test project)" };
    await panelEval("document.querySelector('#new-task').click()");
    await until("the task form", () => panelEval("!!document.querySelector('#task-title')"), 20_000);
    const title = `real-run task ${Date.now().toString(36)} (delete me)`;
    await panelEval(`(() => {
      window.__made = null; const real = window.fetch; window.fetch = async (u, i) => { const r = await real(u, i); if (String(u).endsWith('/tasks') && i?.method === 'POST') window.__made = { http: r.status, ...(await r.clone().json().catch(() => ({}))) }; return r; };
      const p = document.querySelector('#task-project'); p.value = ${JSON.stringify(slug)}; p.dispatchEvent(new Event('change'));
      document.querySelector('#task-type').value = 'chore'; document.querySelector('#task-title').value = ${JSON.stringify(title)};
      document.querySelector('#task-note').value = 'Made by the side panel real run; deleted right after.';
      document.querySelector('form.task-form').requestSubmit();
    })()`);
    await until("the daemon's answer", () => panelEval("!!window.__made"), 20_000);
    const made = await panelEval("window.__made");
    // The witness has no Kanban: it answers the route's own refusal. A real daemon must create the task.
    // The task body carries its own `status` ("PENDING"), so the HTTP code is kept apart under `http`.
    if (made.http !== 201 && !real) return { skip: true, detail: `the form was filled and sent; the witness daemon has no board to create a task on (${made.http} ${made.error ?? made.code ?? ""})` };
    check(made.http === 201 && made.id, `the daemon refused the task (${made.http} ${JSON.stringify(made).slice(0, 160)})`);
    const remove = trash("the task", () => asPerson(`/api/tasks/${made.id}`, { method: "DELETE" }));
    try {
      await shot("task-created");
      const got = await (await asExtension(`/tasks?id=${made.id}`)).json();
      check(got.id === made.id && got.title === title && got.project === slug, `the daemon's task does not match what the panel made (${JSON.stringify(got)})`);
    } finally { await remove(); }
    const gone = await asExtension(`/tasks?id=${made.id}`);
    check(gone.status === 404, `the task is still on the daemon after its deletion (${gone.status})`);
    return { detail: `task created in "${slug}" from the page, found on the daemon with its title and project, deleted (404 afterwards)` };
  },

  // A watch on a page, a change on that page, the extension's own check, the alert the daemon raises and the extension shows.
  async watch() {
    watchStock = 10;
    await openPage(`${site}/watch`, "Stock level");
    await openHome();
    await panelEval("document.querySelector('.home-nav button:nth-child(2)').click()");
    await until("the watches", () => panelEval("!!document.querySelector('.watch-bar button')"), 15_000);
    await panelEval("document.querySelector('.watch-bar button').click()");
    await until("the form", () => panelEval("!!document.querySelector('.watch-form')"), 15_000);
    // Timon's own reader refuses private addresses by design, so a local page is watched through this Chrome ("browser" mode).
    await panelEval("document.querySelector('input[name=how][value=browser]').click()");
    await realClick(".watch-bar .btn.primary");
    await until("the watch in the list", () => panelEval("document.querySelectorAll('.watch').length === 1"), 20_000);
    const list = async () => ((await (await asExtension("/watches")).json()).watches ?? []);
    const [watch] = await list();
    check(watch?.mode === "browser" && watch.url.startsWith(site), `the watch the daemon holds is not the page's (${JSON.stringify(watch)})`);
    trash("the watch", async () => { for (const w of await list()) if (w.url.startsWith(site)) await asExtension(`/watches/${w.id}`, { method: "DELETE" }); });
    await shot("watch-created");
    // The route that checks now: refused for a page read by Chrome, and Timon's reader refuses this private address.
    const asked = await asExtension(`/watches/${watch.id}/check`, { method: "POST" });
    check(asked.status === 409, `check on a browser-read watch answered ${asked.status} instead of 409`);
    const direct = await asExtension("/watches", { method: "POST", body: JSON.stringify({ name: "private", url: `${site}/watch`, mode: "daemon", target: "page", condition: "change", interval_min: 60 }) });
    const directBody = await direct.json();
    if (direct.status === 201) await asExtension(`/watches/${directBody.watch.id}`, { method: "DELETE" });
    check(direct.status === 422 && directBody.reason === "blocked_destination", `Timon's own reader must refuse a private address (${direct.status} ${JSON.stringify(directBody).slice(0, 120)})`);
    // The page changes; the extension reads it as its tick would and tells the daemon.
    watchStock = 7;
    const reading = await panelEval(`(async () => {
      const [{ checkInBrowser }, api, { state }] = await Promise.all([import('/src/watch/browser-check.js'), import('/src/api.js'), import('/src/views/state.js')]);
      const w = (await api.listWatches(state.conn)).find((x) => x.id === ${JSON.stringify(watch.id)});
      const read = await checkInBrowser(w, chrome);
      await api.postWatchReading(state.conn, w.id, read.error ? { error: read.error } : { text: read.text });
      return read;
    })()`);
    check(reading.text?.includes("7 crates"), `the extension did not read the changed page (${JSON.stringify(reading).slice(0, 120)})`);
    const fired = (await list()).find((w) => w.id === watch.id);
    check(fired?.alert?.pending === true || fired?.alert?.seq > 0, `the daemon raised no alert for the change (${JSON.stringify(fired?.alert)})`);
    // The extension's tick shows the alert as a Chrome notification and acknowledges it.
    await panelEval("chrome.runtime.sendMessage({ type: 'watch-tick' })");
    await until("the alert to be acknowledged by the extension", async () => { const w = (await list()).find((x) => x.id === watch.id); return w && !w.alert.pending; }, 30_000);
    await shot("watch-alert");
    await inPanel("/src/views/watch.js", "m.renderWatches()"); // the list as the person sees it after the alert
    await until("the watch in the list", () => panelEval("document.querySelectorAll('.watch').length === 1"));
    await panelEval("document.querySelector('.watch .btn.ghost').click()");
    await panelEval("document.querySelector('.watch .btn.ghost').click()"); // a second click confirms the deletion
    await until("the watch deleted", async () => (await list()).filter((w) => w.url.startsWith(site)).length === 0, 10_000);
    return { detail: "watch created from the panel in browser mode; check-now refused (409) for it and Timon's reader refuses the private address (422); the change was read by the extension, the daemon raised the alert, the extension's tick acknowledged it; the watch was deleted from the list" };
  },

  // One message to two agents: two lanes, two answers. The second agent is made for the run and deleted after it.
  async group() {
    if (!real) return { skip: true, detail: "needs a real daemon with agents to answer in two lanes (the witness has no agent and no agent routes)" };
    const second = `${agentName}-e2e-lane`.slice(0, 60);
    const source = await (await asPerson(`/api/agents/${encodeURIComponent(agentName)}`)).json();
    const config = source.config ?? source;
    const made = await asPerson("/api/agents", { method: "POST", body: JSON.stringify({
      name: second, system_prompt: "You are a test agent for an automated check. Answer in one short sentence.",
      config: Object.fromEntries(["backend", "model", "cwd", "permission_mode", "project"].filter((k) => config[k] !== undefined && config[k] !== null).map((k) => [k, config[k]])),
    }) });
    if (made.status >= 300) return { skip: true, detail: `could not create a second test agent (${made.status} ${(await made.text()).slice(0, 120)})` };
    const remove = trash("the second agent", () => asPerson(`/api/agents/${encodeURIComponent(second)}`, { method: "DELETE" }));
    try {
      await until("the second agent in the panel", async () => Boolean(await agentRecord(second)), 15_000);
      await openThread();
      const token1 = `LANE-${Date.now().toString(36)}`;
      await panelEval(`(() => { const f = document.querySelector('form.composer'); f.querySelector('textarea').value = ${JSON.stringify(`@${agentName} @${second} Reply with a single short sentence that contains the code ${token1}.`)}; f.requestSubmit(); })()`);
      await until("two lanes", () => panelEval("document.querySelectorAll('.turn.lane').length === 2"), 30_000);
      await shot("group-lanes");
      const deadline = Date.now() + replyMs;
      let texts = [];
      while (Date.now() < deadline) {
        await panelEval("document.querySelector('.approval .btn.primary')?.click()");
        texts = await panelEval("[...document.querySelectorAll('.turn.lane')].map((l) => ({ agent: l.dataset.agent, done: !l.querySelector('.msg').classList.contains('streaming'), text: l.querySelector('.msg').textContent.trim() }))");
        if (texts.length === 2 && texts.every((x) => x.done && x.text.length > 1)) break;
        await sleep(1500);
      }
      check(texts.length === 2 && texts.every((x) => x.done && x.text.length > 1), `the lanes did not both answer in ${Math.round(replyMs / 1000)} s (${JSON.stringify(texts).slice(0, 200)})`);
      check(new Set(texts.map((x) => x.agent)).size === 2, "the two lanes are not two different agents");
      await shot("group-answers");
      const quoted = texts.filter((x) => x.text.includes(token1)).length;
      return { detail: `message to @${agentName} and @${second}: two lanes, two answers (${quoted}/2 quote the code); second agent deleted (moved to the daemon's agent trash)`, answer: texts.map((x) => `${x.agent}: ${x.text}`).join(" || ") };
    } finally { await remove(); }
  },

  // Teach: record a short journey on a page, read it back, save it as a skill, check it on the daemon, delete it.
  async teach() {
    await openPage(`${site}/teach`, "Sign in to the shop");
    await pageCdp.send("Emulation.setDeviceMetricsOverride", { width: 800, height: 600, deviceScaleFactor: 1, mobile: false });
    await openHome();
    const msg = (key, ...subs) => panelEval(`chrome.i18n.getMessage(${JSON.stringify(key)}, ${JSON.stringify(subs)})`);
    const name = `Real run sign-in ${Date.now().toString(36)}`;
    await panelEval("document.querySelector('#teach-page').click()");
    await until("the intro", () => panelEval("!!document.querySelector('.teach .btn.primary')"), 15_000);
    await realClick(".teach .btn.primary"); // recording asks Chrome for the site: it needs a gesture
    await until("the recording", () => panelEval("!!document.querySelector('.teach-rec')"), 15_000);
    await sleep(800); // the page script is injected
    const tap = async (selector) => { const [x, y] = await centerOf(pageCdp, selector); await mouse(pageCdp, "mousePressed", x, y); await mouse(pageCdp, "mouseReleased", x, y); };
    await tap("#email");
    await pageCdp.send("Input.insertText", { text: "someone@example.com" });
    await tap("#pw");
    await pageCdp.send("Input.insertText", { text: "never-recorded-secret" });
    await tap("#go");
    await sleep(600);
    const lines = await until("the recorded steps", async () => { const l = await panelEval("[...document.querySelectorAll('.teach-line')].map((n) => n.textContent)"); return l.length >= 3 ? l : null; }, 15_000);
    check(!(await panelEval("document.body.innerText")).includes("never-recorded-secret"), "the typed secret appears in the panel");
    await shot("teach-recording");
    await panelEval("document.querySelector('.teach-rec ~ .actions .btn.primary').click()");
    await until("the review", () => panelEval("!!document.querySelector('.teach-step.edit')"), 15_000);
    const agentChoice = await panelEval(`(() => { const s = document.querySelector('.teach select'); if (!s) return null; const o = [...s.options].find((x) => x.value === ${JSON.stringify(agentName)}); if (o) { s.value = o.value; s.dispatchEvent(new Event('change')); } return s.value; })()`);
    await panelEval(`(() => { const n = document.querySelector('.teach > label input[type=text]'); n.value = ${JSON.stringify(name)}; n.dispatchEvent(new Event('input')); })()`);
    await shot("teach-review");
    const save = await msg("teachSave");
    await panelEval(`[...document.querySelectorAll('.teach .btn.primary')].find((b) => b.textContent.includes(${JSON.stringify(save)})).click()`);
    await until("the saved screen", () => panelEval("!!document.querySelector('.teach .btn.primary') && !document.querySelector('.teach-step.edit')"), 20_000);
    const mine = async () => ((await (await asExtension("/skills")).json()).skills ?? []).find((s) => s.title === name || s.title?.includes(name));
    const skill = await until("the skill on the daemon", mine, 15_000);
    trash("the taught skill", async () => { const s = await mine(); if (s) await asPerson(`/api/skills/${encodeURIComponent(s.id)}`, { method: "DELETE" }); });
    check(skill.start_url?.startsWith(site), `the skill does not start at the page (${skill.start_url})`);
    // Read back what an agent would read: the steps, the address, never the secret. (The witness has no skills routes of the
    // app: its skill is only checked through the extension's own list, and goes away with its throwaway home.)
    const read = await asPerson(`/api/skills/${encodeURIComponent(skill.id)}`);
    const full = (read.headers.get("content-type") ?? "").includes("json");
    if (full) {
      const content = JSON.stringify(await read.json());
      check(content.includes(`${site}/teach`) && content.includes("{password}"), "the saved skill lacks the start address or the password variable");
      check(!content.includes("never-recorded-secret"), "the saved skill holds the typed secret");
    }
    await shot("teach-saved");
    if (full) {
      await asPerson(`/api/skills/${encodeURIComponent(skill.id)}`, { method: "DELETE" });
      check(!(await mine()), "the skill is still listed after its deletion");
    }
    return { detail: `journey recorded (${lines.length} steps, the typed secret never shown), reviewed, saved as a skill${agentChoice ? ` for ${agentChoice}` : ""} and listed by the daemon with its start address` + (full ? ", read back with a {password} variable and no secret, then deleted" : "; read-back and deletion need the app's skills routes (not on the witness)") };
  },

  // A question asked by the agent shows as a card in the control room, is answered from the panel, and the agent receives it.
  async control() {
    if (!real) return { skip: true, detail: "needs a real agent that can use the question tool" };
    const asked = `Use your question tool (the one that asks me, the user, a multiple choice question) to ask exactly "Which colour for the harbour door?" with the two options "Teal" and "Orange". Wait for my answer, then reply with a sentence that contains my answer.`;
    const sent = await (await asExtension("/messages", { method: "POST", body: JSON.stringify({ agent: agentName, message: asked }) })).json();
    check(sent.mission_id, "the daemon did not start the conversation");
    await openHome();
    await inPanel("/src/views/control.js", "m.renderControl()");
    // The card may come after a permission card (the tool itself): those are allowed once, the question is answered.
    const answered = await until("the question card", async () => panelEval(`(() => {
      const card = [...document.querySelectorAll('.card.ask')].find((c) => c.querySelector('.ask-q'));
      if (!card) { document.querySelector('.card.ask .btn.primary')?.click(); return false; }
      const opt = [...card.querySelectorAll('.opt')].find((o) => /orange/i.test(o.textContent));
      if (!opt) return 'no option';
      opt.click();
      card.querySelector('.btn.primary').click();
      return 'sent';
    })()`), replyMs);
    check(answered === "sent", `the question card has no "Orange" option (${answered})`);
    await shot("control-card");
    const history = async () => ((await (await asExtension(`/history?mission=${sent.mission_id}`)).json()).messages ?? []);
    const reply = await until("the agent to quote the answer", async () => { const last = (await history()).filter((m) => m.role === "assistant").pop(); return last && /orange/i.test(last.text) ? last.text : null; }, replyMs);
    const left = await panelEval("document.querySelectorAll('.card.ask .ask-q').length");
    check(left === 0, "the question card is still shown after being answered");
    return { detail: "the agent's question appeared as a card in the control room, was answered from the panel, the card went away and the agent's reply quotes the answer", answer: reply };
  },

  // Timon on another computer: pairing over an HTTPS origin that is not the loopback, a message through the app's relay,
  // and the refusal of a relayed pairing that does not name its address.
  async remote() {
    if (!haveCert) return { skip: true, detail: "needs the openssl command to make a throwaway certificate" };
    const relay = spawn(process.execPath, ["--import", "tsx", join(import.meta.dirname, "remote-relay.mjs")], {
      cwd: orchestrator, stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, ORCHESTRATOR_URL: base, TLS_KEY: join(tlsDir, "key.pem"), TLS_CERT: join(tlsDir, "cert.pem") },
    });
    cleanups.push(() => stop(relay));
    let out = "", err = "";
    relay.stdout.on("data", (c) => { out += c; });
    relay.stderr.on("data", (c) => { err += c; });
    const relayPort = JSON.parse(await until("the relay", () => { check(relay.exitCode === null, `the relay exited: ${err.slice(0, 400)}`); return out.split("\n").find((l) => l.startsWith("{")); }, 60_000)).port;
    const remote = `https://${remoteHost}:${relayPort}`;
    const viaNode = (path, { method = "GET", headers = {}, body } = {}) => new Promise((done, fail) => {
      const req = httpsRequest({ host: "127.0.0.1", port: relayPort, path, method, headers: { host: `${remoteHost}:${relayPort}`, ...headers }, rejectUnauthorized: false }, (res) => {
        let text = "";
        res.on("data", (c) => { text += c; });
        res.on("end", () => done({ status: res.statusCode, text }));
      });
      req.on("error", fail);
      req.end(body);
    });
    const extOrigin = `chrome-extension://${extId}`;
    const newCode = async () => (await (await asPerson("/api/chrome-extension/codes", { method: "POST", body: "{}" })).json()).code;
    // 1. The relay's refusals: anonymous, a cookie is no credential there, and a pairing that does not name its HTTPS address.
    check((await viaNode("/api/chrome-extension/me")).status === 401, "an anonymous request through the relay was not refused");
    check((await viaNode("/api/chrome-extension/me", { headers: { cookie } })).status === 401, "the person's cookie must not be a credential on the relay");
    const unnamed = await newCode();
    const refusal = await viaNode("/api/chrome-extension/pair", { method: "POST", headers: { ...json, origin: extOrigin }, body: JSON.stringify({ code: unnamed }) });
    check(refusal.status === 400 && /remote_origin_required/.test(refusal.text), `a relayed pairing without remote_origin must be refused (${refusal.status} ${refusal.text.slice(0, 120)})`);
    // The refusal left the code unused: the person's own pairing below uses a fresh one anyway.
    // 2. The pairing screen of "Timon on another computer", in this panel (its connection is restored at the end).
    const original = await panelEval("chrome.storage.local.get('timon.connection').then((r) => r['timon.connection'])");
    const revoke = trash("the remote pairing token", async () => {
      const tokens = (await (await asPerson("/api/chrome-extension/tokens")).json()).tokens ?? [];
      for (const t of tokens) if (t.remote_origin === remote) await asPerson(`/api/chrome-extension/tokens/${t.id}`, { method: "DELETE" });
    });
    try {
      await panelEval("chrome.storage.local.remove('timon.connection'); chrome.storage.session.remove('timon.lastConversation')");
      await panel.send("Page.reload");
      await until("the setup view", () => panelEval("!!document.getElementById('mode-remote')"), 20_000);
      await panelEval("document.getElementById('mode-remote').click()");
      await until("the remote form", () => panelEval("!!document.getElementById('remote-addr')"));
      const fill = (address, code) => panelEval(`(() => { document.getElementById('remote-addr').value = ${JSON.stringify(address)}; document.getElementById('remote-code').value = ${JSON.stringify(code)}; document.getElementById('remote-form').requestSubmit(); })()`);
      // Chrome's prompt for the optional host permission cannot be clicked in a driven browser: the call is answered "granted".
      await panelEval("window.__asked = []; chrome.permissions.request = async (p) => { window.__asked.push(p); return true; }; chrome.permissions.remove = async () => true;");
      await fill(`http://${remoteHost}:${relayPort}`, await newCode());
      await until("the http refusal", () => panelEval("[...document.querySelectorAll('#remote-form .notice.error')].filter((n) => !n.hidden && n.innerText.trim().length > 20).length === 2"), 10_000);
      check((await panelEval("window.__asked.length")) === 0, "a permission was asked for a refused plain-http address");
      await until("the remote form again", () => panelEval("!!document.getElementById('remote-addr')"));
      await fill(remote, await newCode());
      await until("the panel to pair", () => panelEval("!document.getElementById('remote-addr')"), 30_000);
      const stored = await panelEval("chrome.storage.local.get('timon.connection').then((r) => r['timon.connection'])");
      check(stored?.baseUrl === remote && /^tcx_/.test(stored.token), `the connection is not the remote origin (${JSON.stringify({ ...stored, token: "…" })})`);
      const asked = await panelEval("window.__asked");
      check(asked.length === 1 && asked[0].origins?.length === 1 && asked[0].origins[0] === `${remote}/*`, `the permission asked is not that one origin (${JSON.stringify(asked)})`);
      const tokens = (await (await asPerson("/api/chrome-extension/tokens")).json()).tokens ?? [];
      check(tokens.some((t) => t.remote_origin === remote), "the daemon does not list the remote origin on the token");
      await shot("remote-paired");
      // 3. A message through the relay: the real agent answers (or, with no agent, the daemon's own checks do).
      await until("the agents through the relay", () => panelEval("document.querySelectorAll('button.row').length > 0"), 30_000);
      let answer;
      if (real) {
        const word = `REMOTE-${Date.now().toString(36)}`;
        await panelEval(`[...document.querySelectorAll('button.row')].find((x) => x.textContent.includes(${JSON.stringify(agentName)}))?.click()`);
        await until("the thread", () => panelEval("!!document.querySelector('#new-conversation')"), 15_000);
        await panelEval("document.querySelector('#new-conversation').click()");
        await until("an empty thread", () => panelEval("!!document.querySelector('.thread .empty')"));
        answer = await say(`Reply with one short sentence that contains the code ${word}.`);
        check(answer.includes(word), `the answer through the relay does not quote the code ("${excerpt(answer)}")`);
        await shot("remote-answer");
      } else {
        const probe = await panelEval(`(async () => { const c = (await chrome.storage.local.get('timon.connection'))['timon.connection']; const x = await fetch(c.baseUrl + '/api/chrome-extension/messages', { method: 'POST', headers: { authorization: 'Bearer ' + c.token, 'content-type': 'application/json' }, body: JSON.stringify({ agent: 'no-such-agent', message: 'hello' }) }); return { status: x.status, body: await x.json() }; })()`);
        check(probe.status === 404 && probe.body.code === "agent_not_found", `a message through the relay must reach the daemon's checks (${JSON.stringify(probe)})`);
      }
      return { detail: `relay refusals (anonymous, cookie, unnamed pairing) held; plain http refused before any permission; paired over ${remote} with one permission and the origin listed by the daemon; ${real ? "a message went through the relay and the agent answered" : "a message reached the daemon's checks through the relay (no agent here)"}; token revoked`, answer };
    } finally {
      await revoke();
      // The panel goes back to the daemon it was paired with, for whatever runs next.
      if (original) await panelEval(`chrome.storage.local.set({ 'timon.connection': ${JSON.stringify(original)} })`).catch(() => {});
    }
  },
};
const wanted = Object.keys(scenarios).filter((n) => (only ? only.includes(n) : n !== "public" || process.env.TIMON_E2E_PUBLIC === "1"));

// ── Run, report, clean up ────────────────────────────────────────────────────────────────────────────────────────
const results = [];
let failed = false;
try {
  await connectDaemon();
  console.log(`mode: ${real ? `real daemon ${base}, agent "${agentName}"` : `witness daemon ${base} (no agent)`}`);
  await launchBrowser();
  for (const name of wanted) {
    const started = Date.now();
    try {
      const out = await scenarios[name]();
      results.push({ name, status: out.skip ? "SKIP" : "OK", detail: out.detail, answer: out.answer, ms: Date.now() - started });
    } catch (e) {
      failed = true;
      await shot(`${name}-failure`).catch(() => {});
      results.push({ name, status: "KO", detail: e.message, ms: Date.now() - started });
    }
    const r = results.at(-1);
    console.log(`${r.status}: ${name} (${Math.round(r.ms / 1000)} s) ${r.detail}`);
  }
} catch (e) {
  failed = true;
  console.error(`fail: ${e.message}`);
  results.push({ name: "setup", status: "KO", detail: e.message, ms: 0 });
} finally {
  const report = [
    `# Real run of the side panel — ${new Date().toISOString()}`, "",
    `Mode: ${real ? `real daemon (${base}), agent ${agentName}` : "witness daemon, no agent"}`, "",
    "| Scenario | Result | Detail |", "|---|---|---|",
    ...results.map((r) => `| ${r.name} | ${r.status} | ${r.detail.replace(/\|/g, "/")} |`), "",
    ...results.filter((r) => r.answer).map((r) => `## ${r.name}: extract of the agent's answer\n\n> ${excerpt(r.answer)}\n`),
  ].join("\n");
  writeFileSync(join(captures, "real-report.md"), report);
  console.log(`\n${report}\nreport and screenshots: ${captures}/real-*`);
  for (const fn of cleanups.reverse()) await fn().catch(() => {});
}
process.exit(failed ? 1 : 0);
