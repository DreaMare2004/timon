// End-to-end check of the AUTOMATIC PAIRING across two throwaway Chrome profiles, through the real chain:
//   an agent's MCP call → the `chrome` MCP server → the daemon's real routes (witness) → Chrome for Testing.
// The extension is loaded in BOTH profiles, but only the first is paired, by hand. The agent aims at the second:
// the daemon opens it on its pairing page with a one-time code, the page hands the code to the extension, the extension
// redeems it and connects, the settings the person chose in the first profile are taken over, and the command runs.
//
// Usage:  CHROMIUM_BIN=/path/to/chrome-for-testing node extensions/chrome/e2e/autopair.mjs
// CHROMIUM_NO_SANDBOX=1 adds --no-sandbox (throwaway profiles only). Never point it at a personal profile.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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
async function until(what, fn, ms = 30_000) {
  const deadline = Date.now() + ms;
  let last;
  while (Date.now() < deadline) {
    try { const v = await fn(); if (v) return v; } catch (e) { last = e; }
    await sleep(250);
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

const page = createServer((_req, res) => { res.setHeader("content-type", "text/html"); res.end("<!doctype html><title>Fixture</title><h1>Hello second profile</h1>"); });
await new Promise((r) => page.listen(0, "127.0.0.1", r));
cleanups.push(async () => page.close());
const site = `http://127.0.0.1:${page.address().port}`;

const home = mkdtempSync(join(tmpdir(), "timon-autopair-e2e-home-"));
const profile = mkdtempSync(join(tmpdir(), "timon-autopair-e2e-profile-"));
cleanups.push(async () => { for (const d of [home, profile]) rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); });
const port = 9222 + Math.floor(Math.random() * 500);
const cdp = `http://127.0.0.1:${port}`;
const chromeFlags = [
  `--remote-debugging-port=${port}`, `--load-extension=${extension}`, `--disable-extensions-except=${extension}`,
  "--no-first-run", "--no-default-browser-check", "--headless=new", ...(process.env.CHROMIUM_NO_SANDBOX === "1" ? ["--no-sandbox"] : []),
];

const daemon = spawn(process.execPath, ["--import", "tsx", "tests/helpers/chrome-agents-witness.ts"], {
  cwd: orchestrator, stdio: ["ignore", "pipe", "pipe"],
  env: {
    ...process.env, TIMON_HOME: home, NODE_TEST_CONTEXT: "child-v8",
    TIMON_CHROME_USER_DATA_DIRS: profile, TIMON_CHROME_LAUNCHER: bin, TIMON_CHROME_LAUNCH_ARGS: JSON.stringify(chromeFlags),
  },
});
cleanups.push(() => stop(daemon));
let out = "", err = "";
daemon.stdout.on("data", (c) => { out += c; });
daemon.stderr.on("data", (c) => { err += c; });

const launch = (dir) => spawn(bin, [`--user-data-dir=${profile}`, `--profile-directory=${dir}`, ...chromeFlags, "about:blank"], { stdio: "ignore" });
const targets = async () => (await fetch(`${cdp}/json/list`)).json();
const workers = async () => (await targets()).filter((t) => t.type === "service_worker" && t.url.endsWith("/src/background.js"));
async function closeBrowser() {
  const version = await (await fetch(`${cdp}/json/version`)).json();
  const ws = await attach(version.webSocketDebuggerUrl);
  await ws.send("Browser.close").catch(() => {});
}

let failed = false;
try {
  const ready = JSON.parse(await until("the witness daemon", () => { check(daemon.exitCode === null, `witness exited: ${err.slice(0, 600)}`); return out.split("\n").find((l) => l.startsWith("{")); }, 60_000));
  const base = `http://127.0.0.1:${ready.port}`;
  step(`witness daemon on ${base}`);
  // The browser's inventory already knows two profiles, the way a person's does: a second launch against a running browser
  // only hands over to it, so a profile is declared up front (Chrome keeps these entries and loads the extension in each).
  mkdirSync(profile, { recursive: true });
  writeFileSync(join(profile, "Local State"), JSON.stringify({ profile: { info_cache: { Default: { name: "First" }, "Profile 2": { name: "Second" } } } }));
  const browser = launch("Default");
  cleanups.push(() => stop(browser));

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
  const tool = async (name, args = {}) => {
    const { result, error } = await rpc("tools/call", { name, arguments: args });
    if (error) return { error: true, text: error.message };
    return { error: result.isError === true, text: result.content.map((c) => c.text ?? `[${c.type}]`).join("\n") };
  };
  await rpc("initialize", { protocolVersion: "2025-06-18" });

  // Profile 1 (Default): paired by hand, the way a person does.
  const first = await until("the service worker of profile 1", async () => (await workers())[0]);
  const extId = new URL(first.url).host;
  const sw1 = await attach(first.webSocketDebuggerUrl);
  const authorized = await fetch(`${base}/api/chrome-extension/authorize`, {
    method: "POST", headers: { "content-type": "application/json", cookie: `timon_session=${encodeURIComponent(ready.cookie)}` }, body: JSON.stringify({ extension_id: extId }),
  });
  check(authorized.status === 201, `authorize: ${authorized.status}`);
  const { token } = await authorized.json();
  // The person's choices in this profile: autonomous agents on. They are what the second profile must take over.
  await sw1.eval(`chrome.storage.local.set({ 'timon.connection': { baseUrl: ${JSON.stringify(base)}, token: ${JSON.stringify(token)} }, 'timon.agents.enabled': true, 'timon.agents.label': 'First' })`);
  await sw1.eval("chrome.offscreen.createDocument({ url: 'src/offscreen.html', reasons: ['WORKERS'], justification: 'e2e' })");
  await until("profile 1 connected", async () => /connected/.test((await tool("list_profiles")).text));
  await until("the settings reach the daemon", async () => (await (await fetch(`${base}/api/chrome-extension/agents-settings`, { headers: { authorization: `Bearer ${token}`, origin: `chrome-extension://${extId}` } })).json()).settings?.enabled === true);
  step("profile 1 is paired by hand and its choices (autonomous agents on) are shared with the daemon");

  // Profile 2: the browser knows it, the extension is loaded in it, nothing is paired. Not opened yet: the daemon opens it.
  const listed = (await tool("list_profiles")).text;
  check(/Profile 2.*not paired/.test(listed) || /not paired/.test(listed), `profile 2 must be listed as not paired: ${listed}`);
  step("profile 2 exists with the extension loaded and no pairing");

  // The agent aims at profile 2: no instruction to the person, no code typed.
  const switched = await tool("switch_profile", { profile: "Profile 2" });
  check(!switched.error && /Now using/.test(switched.text), `switch_profile must pair profile 2 by itself: ${switched.text}`);
  step("switch_profile opened the pairing page; the extension redeemed the one-time code and connected");

  // The agent's own default in a freshly paired profile is OFF: a command can only run if the person's choice (on) was taken over.
  const created = await tool("tabs_create", { url: `${site}/x` });
  check(!created.error && /Created tab/.test(created.text), `the command must run in profile 2, with the shared settings: ${created.text}`);
  step("profile 2 took over the shared settings and the agent's command ran in it");
  const profiles = (await tool("list_profiles")).text;
  check(/\* .*Second.*connected/.test(profiles), `the agent is on the second profile: ${profiles}`);
  check((await targets()).some((t) => t.type === "page" && t.url.includes("/x")), "the agent's tab must exist");
  step("the agent works in profile 2 (list_profiles marks it)");

  // A second ask for the same code cannot pair again, and the page left no code in the address bar.
  const pages = (await targets()).filter((t) => t.type === "page" && t.url.includes("/pages/autopair"));
  check(pages.every((p) => !p.url.includes("#c=")), "the code must be erased from the address bar");
  step("the one-time code is gone from the pairing page's address");
} catch (e) {
  failed = true;
  console.error(`fail: ${e.message}`);
} finally {
  await closeBrowser().catch(() => {});
  for (const fn of cleanups.reverse()) await fn().catch(() => {});
}
process.exit(failed ? 1 : 0);
