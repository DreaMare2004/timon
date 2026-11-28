// End-to-end check of the autonomous agents THROUGH THE REAL CHAIN, in a throwaway Chrome profile:
//   an agent's MCP call → the `chrome` MCP server (orchestrator/bin/chrome-mcp.mjs) → the daemon's real routes
//   (a witness process, tests/helpers/chrome-agents-witness.ts) → the extension in Chrome for Testing → a real window.
// It checks: the mode is off by default (refused, nothing opens), navigate + get_page_text + a real click + tabs_close in the
// agent's own window, a blocked site, the mode cut again, and a CLOSED profile that the daemon opens by itself (the
// browser is closed through the DevTools protocol, then an MCP tool is called: the daemon starts it again with
// --profile-directory and the command runs once the extension has reconnected). No npm dependency.
//
// Usage:  CHROMIUM_BIN=/path/to/chrome-for-testing node extensions/chrome/e2e/mcp-agents.mjs
// CHROMIUM_NO_SANDBOX=1 adds --no-sandbox (throwaway profile only). Never point it at a personal profile.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const bin = process.env.CHROMIUM_BIN;
if (!bin) { console.log("skipped: set CHROMIUM_BIN to a Chromium / Chrome for Testing binary"); process.exit(0); }
const extension = resolve(import.meta.dirname, "..");
const orchestrator = resolve(extension, "..", "..", "orchestrator");
if (!existsSync(join(orchestrator, "node_modules", "tsx"))) { console.log("skipped: needs the orchestrator's node_modules (tsx)"); process.exit(0); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cleanups = [];
const step = (msg) => console.log(`ok: ${msg}`);
const check = (cond, msg) => { if (!cond) throw new Error(msg); };
async function until(what, fn, ms = 20_000) {
  const deadline = Date.now() + ms;
  let last;
  while (Date.now() < deadline) {
    try { const v = await fn(); if (v) return v; } catch (e) { last = e; }
    await sleep(200);
  }
  throw new Error(`timed out waiting for ${what}${last ? ` (${last.message})` : ""}`);
}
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

// The page the agent browses: a button that changes the title.
const page = createServer((_req, res) => {
  res.setHeader("content-type", "text/html; charset=utf-8");
  res.end(`<!doctype html><title>Fixture</title><h1>Hello agent</h1><button id=b onclick="document.title='clicked'">Press me</button>`);
});
await new Promise((r) => page.listen(0, "127.0.0.1", r));
cleanups.push(async () => page.close());
const site = `http://127.0.0.1:${page.address().port}`;

const home = mkdtempSync(join(tmpdir(), "timon-mcp-e2e-home-"));
const profile = mkdtempSync(join(tmpdir(), "timon-mcp-e2e-profile-"));
cleanups.push(async () => { for (const d of [home, profile]) rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); });
const port = 9222 + Math.floor(Math.random() * 500);
const cdp = `http://127.0.0.1:${port}`;
const chromeFlags = [
  `--remote-debugging-port=${port}`, `--load-extension=${extension}`, `--disable-extensions-except=${extension}`,
  "--no-first-run", "--no-default-browser-check", "--headless=new", ...(process.env.CHROMIUM_NO_SANDBOX === "1" ? ["--no-sandbox"] : []),
];

// The witness daemon. Its host layer is pointed at THIS browser, so a closed profile can be opened for real.
const daemon = spawn(process.execPath, ["--import", "tsx", "tests/helpers/chrome-agents-witness.ts"], {
  cwd: orchestrator, stdio: ["ignore", "pipe", "pipe"],
  env: {
    // NODE_TEST_CONTEXT: the helper installs a test licence, which the daemon grants only to a test run.
    ...process.env, TIMON_HOME: home, NODE_TEST_CONTEXT: "child-v8",
    TIMON_CHROME_USER_DATA_DIRS: profile, TIMON_CHROME_LAUNCHER: bin, TIMON_CHROME_LAUNCH_ARGS: JSON.stringify(chromeFlags),
  },
});
cleanups.push(() => stop(daemon));
let out = "", err = "";
daemon.stdout.on("data", (c) => { out += c; });
daemon.stderr.on("data", (c) => { err += c; });

// Chrome for Testing, in the profile folder.
const launch = () => spawn(bin, [`--user-data-dir=${profile}`, ...chromeFlags, "about:blank"], { stdio: "ignore" });
const targets = async () => (await fetch(`${cdp}/json/list`)).json();
async function closeBrowser() {
  const version = await (await fetch(`${cdp}/json/version`)).json();
  const ws = await attach(version.webSocketDebuggerUrl);
  await ws.send("Browser.close").catch(() => {});
  await until("the browser to be gone", async () => { try { await fetch(`${cdp}/json/version`); return false; } catch { return true; } }, 20_000);
}

let base = "";
let tool = async () => { throw new Error("not started"); };
let failed = false;
try {
  const ready = JSON.parse(await until("the witness daemon", () => { check(daemon.exitCode === null, `witness exited: ${err.slice(0, 600)}`); return out.split("\n").find((l) => l.startsWith("{")); }, 60_000));
  base = `http://127.0.0.1:${ready.port}`;
  step(`witness daemon on ${base}`);
  const browser = launch();
  cleanups.push(() => stop(browser));

  // The MCP server of an agent, spoken to over stdio like a CLI would.
  const mcp = spawn(process.execPath, [join(orchestrator, "bin", "chrome-mcp.mjs")], {
    stdio: ["pipe", "pipe", "inherit"], env: { ...process.env, TIMON_ORCH_URL: base, TIMON_API_TOKEN: ready.missionToken, TIMON_AGENT: "e2e-agent" },
  });
  cleanups.push(() => stop(mcp));
  const replies = new Map();
  let buffered = "";
  mcp.stdout.on("data", (c) => {
    buffered += c;
    for (let nl = buffered.indexOf("\n"); nl >= 0; nl = buffered.indexOf("\n")) {
      const msg = JSON.parse(buffered.slice(0, nl));
      buffered = buffered.slice(nl + 1);
      replies.get(msg.id)?.(msg);
    }
  });
  let rpcId = 0;
  const rpc = (method, params = {}) => new Promise((res, rej) => {
    rpcId += 1;
    replies.set(rpcId, res);
    setTimeout(() => rej(new Error(`${method} got no answer in 90 s`)), 90_000).unref();
    mcp.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id: rpcId, method, params })}\n`);
  });
  /** One tool call as an agent makes it: { error, text }. */
  tool = async (name, args = {}) => {
    const { result, error } = await rpc("tools/call", { name, arguments: args });
    if (error) return { error: true, text: error.message };
    return { error: result.isError === true, text: result.content.map((c) => c.text ?? `[${c.type}]`).join("\n") };
  };

  await rpc("initialize", { protocolVersion: "2025-06-18" });
  const listed = (await rpc("tools/list")).result.tools.map((t) => t.name);
  check(["list_profiles", "switch_profile", "tabs_context", "tabs_create", "tabs_close", "navigate", "get_page_text", "read_page", "find", "computer", "form_input", "javascript_exec"].every((n) => listed.includes(n)), `tools: ${listed}`);
  step("the MCP server offers the 12 tools of Timon in Chrome");

  // Chrome has written its Local State (the profile inventory the daemon reads) before the extension reports itself.
  await until("Local State", () => /info_cache/.test(readFileSync(join(profile, "Local State"), "utf8")), 30_000);
  const worker = await until("the service worker", async () => (await targets()).find((t) => t.type === "service_worker" && t.url.endsWith("/src/background.js")));
  const extId = new URL(worker.url).host;
  const sw = await attach(worker.webSocketDebuggerUrl);
  const authorized = await fetch(`${base}/api/chrome-extension/authorize`, {
    method: "POST", headers: { "content-type": "application/json", cookie: `timon_session=${encodeURIComponent(ready.cookie)}` }, body: JSON.stringify({ extension_id: extId }),
  });
  check(authorized.status === 201, `authorize: ${authorized.status}`);
  const { token } = await authorized.json();
  await sw.eval(`chrome.storage.local.set({ 'timon.connection': { baseUrl: ${JSON.stringify(base)}, token: ${JSON.stringify(token)} } })`);
  await sw.eval("chrome.offscreen.createDocument({ url: 'src/offscreen.html', reasons: ['WORKERS'], justification: 'e2e' })");
  await until("the extension's stream", async () => !(await tool("tabs_context")).text.includes("No Chrome is connected"), 30_000);

  // 1. Off by default: refused, and nothing opens.
  let r = await tool("tabs_create", { url: `${site}/a` });
  check(r.error && /switched off/.test(r.text), `off by default: ${r.text}`);
  check((await targets()).filter((t) => t.type === "page").length === 1, "a window opened while the mode was off");
  step("mode off (the default): the agent is refused and no window opens");

  // 2. On: a window of its own, navigate, read, a real click, close.
  await sw.eval(`chrome.storage.local.set({ 'timon.agents.enabled': true, 'timon.agents.label': 'Work' })`);
  await until("the mode on", async () => !(await tool("tabs_context")).error);
  r = await tool("tabs_create", { url: `${site}/a` });
  check(!r.error && /Created tab/.test(r.text), `tabs_create: ${r.text}`);
  const tabId = Number(/tabId=(\d+)/.exec(r.text)[1]);
  const groups = await sw.eval("chrome.tabGroups.query({}).then((g) => g.map((x) => x.title))");
  check(groups.join() === "Timon · e2e-agent", `tab group: ${groups}`);
  step("tabs_create opens the agent's own window and tab group");
  r = await tool("navigate", { tabId, url: `${site}/b` });
  check(!r.error && /Loaded: Fixture/.test(r.text), `navigate: ${r.text}`);
  r = await tool("get_page_text", { tabId });
  check(/Hello agent/.test(r.text), `get_page_text: ${r.text}`);
  r = await tool("find", { tabId, query: "Press me" });
  const ref = /ref_\d+/.exec(r.text)?.[0];
  check(ref, `find: ${r.text}`);
  r = await tool("computer", { tabId, action: "left_click", ref });
  check(!r.error, `click: ${r.text}`);
  r = await tool("get_page_text", { tabId });
  check(/^clicked/.test(r.text), `the click must have run the page's handler: ${r.text.slice(0, 80)}`);
  step("navigate, get_page_text and a real mouse click (computer) work in the agent's window");
  r = await tool("tabs_close", { tabId });
  check(!r.error, `tabs_close: ${r.text}`);
  r = await tool("tabs_context");
  check(/No open tab/.test(r.text), `after tabs_close: ${r.text}`);
  step("tabs_close closes the tab");

  // 3. A blocked site is refused, the agent is told.
  await sw.eval("chrome.storage.local.set({ 'timon.agents.blocked': { '127.0.0.1': { agent: 'user', at: 'x' } } })");
  r = await tool("tabs_create", { url: `${site}/c` });
  check(r.error && /blocked/.test(r.text), `blocked site: ${r.text}`);
  await sw.eval("chrome.storage.local.set({ 'timon.agents.blocked': {} })");
  step("a blocked site is refused");

  // 4. The mode cut: the daemon refuses at once.
  await sw.eval("chrome.storage.local.set({ 'timon.agents.enabled': false })");
  await until("the mode off", async () => (await tool("tabs_context")).error);
  r = await tool("tabs_create", { url: `${site}/d` });
  check(r.error && /switched off/.test(r.text), `mode cut: ${r.text}`);
  step("switching the mode off refuses the agent again");
  await sw.eval("chrome.storage.local.set({ 'timon.agents.enabled': true })");
  await until("the mode on again", async () => !(await tool("tabs_context")).error);

  // 5. A CLOSED profile: the agent chooses it, the browser is closed, a tool call makes the daemon open it again.
  const profiles = await tool("list_profiles");
  check(/Chrome for Testing/.test(profiles.text) && /connected/.test(profiles.text), `list_profiles: ${profiles.text}`);
  r = await tool("switch_profile", { profile: "Default" });
  check(!r.error, `switch_profile: ${r.text}`);
  await closeBrowser();
  step("the profile's browser is closed");
  await until("the daemon to see Chrome gone", async () => /closed/.test((await tool("list_profiles")).text), 90_000);
  r = await tool("tabs_create", { url: `${site}/again` }); // the daemon opens the profile, waits for the extension, then runs this
  check(!r.error && /Created tab/.test(r.text), `a tool call must reopen the closed profile: ${r.text}`);
  step("a tool call opened the CLOSED profile (--profile-directory), the extension reconnected, the command ran");
} catch (e) {
  failed = true;
  console.error(`fail: ${e.message}`);
} finally {
  await closeBrowser().catch(() => {});
  for (const fn of cleanups.reverse()) await fn().catch(() => {});
}
process.exit(failed ? 1 : 0);
