// End-to-end check of the one-click authorization with the app and the daemon on TWO different loopback ports, the way every
// normal install runs (app 3100, daemon 3000). A fixture page on its own port plays the app: it sends exactly what the app
// sends, chrome.runtime.sendMessage(id, { type: 'timon-pair', token, base_url }), with the token minted by the witness
// daemon's real /authorize route. The panel, opened before and unpaired, must leave the setup view.
// Refusals are checked too: a token the daemon does not know, and an existing pairing to another daemon.
//
// Usage:  CHROMIUM_BIN=/path/to/chrome-for-testing node extensions/chrome/e2e/pair-two-ports.mjs
// CHROMIUM_NO_SANDBOX=1 adds --no-sandbox (throwaway profile only). Never point it at a personal profile.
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


// The "app": another port than the daemon's, a loopback origin the extension accepts messages from.
const app = createServer((_req, res) => { res.setHeader("content-type", "text/html"); res.end("<!doctype html><title>App</title><h1>Timon app</h1>"); });
await new Promise((r) => app.listen(0, "127.0.0.1", r));
cleanups.push(async () => app.close());
const appOrigin = `http://127.0.0.1:${app.address().port}`;

const home = mkdtempSync(join(tmpdir(), "timon-pair-ports-e2e-home-"));
const profile = mkdtempSync(join(tmpdir(), "timon-pair-ports-e2e-profile-"));
cleanups.push(async () => { for (const d of [home, profile]) rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); });
const port = 9222 + Math.floor(Math.random() * 500);
const cdp = `http://127.0.0.1:${port}`;
const chromeFlags = [
  `--remote-debugging-port=${port}`, `--load-extension=${extension}`, `--disable-extensions-except=${extension}`,
  "--no-first-run", "--no-default-browser-check", "--headless=new", ...(process.env.CHROMIUM_NO_SANDBOX === "1" ? ["--no-sandbox"] : []),
];

const daemon = spawn(process.execPath, ["--import", "tsx", "tests/helpers/chrome-agents-witness.ts"], {
  cwd: orchestrator, stdio: ["ignore", "pipe", "pipe"],
  env: { ...process.env, TIMON_HOME: home, NODE_TEST_CONTEXT: "child-v8" },
});
cleanups.push(() => stop(daemon));
let out = "", err = "";
daemon.stdout.on("data", (c) => { out += c; });
daemon.stderr.on("data", (c) => { err += c; });
const targets = async () => (await fetch(`${cdp}/json/list`)).json();
const newTab = async (url) => attach((await (await fetch(`${cdp}/json/new?${encodeURIComponent(url)}`, { method: "PUT" })).json()).webSocketDebuggerUrl);
async function closeBrowser() {
  const version = await (await fetch(`${cdp}/json/version`)).json();
  const ws = await attach(version.webSocketDebuggerUrl);
  await ws.send("Browser.close").catch(() => {});
}

let failed = false;
try {
  const ready = JSON.parse(await until("the witness daemon", () => { check(daemon.exitCode === null, `witness exited: ${err.slice(0, 600)}`); return out.split("\n").find((l) => l.startsWith("{")); }, 60_000));
  const base = `http://127.0.0.1:${ready.port}`;
  check(new URL(base).origin !== appOrigin, "the app and the daemon must be on two origins");
  step(`daemon on ${base}, the app on ${appOrigin}`);
  const browser = spawn(bin, [`--user-data-dir=${profile}`, ...chromeFlags, "about:blank"], { stdio: "ignore" });
  cleanups.push(() => stop(browser));

  const worker = await until("the service worker", async () => (await targets()).find((t) => t.type === "service_worker" && t.url.endsWith("/src/background.js")));
  const extId = new URL(worker.url).host;
  const sw = await attach(worker.webSocketDebuggerUrl);
  const panel = await newTab(`chrome-extension://${extId}/src/sidepanel.html`);
  await until("the panel's setup view", () => panel.eval("!!document.getElementById('addr')"));
  step("the panel is open and not paired");

  const mint = async () => {
    const r = await fetch(`${base}/api/chrome-extension/authorize`, {
      method: "POST", headers: { "content-type": "application/json", cookie: `timon_session=${encodeURIComponent(ready.cookie)}` }, body: JSON.stringify({ extension_id: extId }),
    });
    check(r.status === 201, `authorize: ${r.status}`);
    return r.json();
  };
  const appTab = await newTab(`${appOrigin}/settings`);
  const send = (token, baseUrl) => appTab.eval(`new Promise((r) => chrome.runtime.sendMessage(${JSON.stringify(extId)}, { type: 'timon-pair', token: ${JSON.stringify(token)}, base_url: ${JSON.stringify(baseUrl)} }, (res) => r(res ?? { error: chrome.runtime.lastError?.message })))`);
  const stored = () => sw.eval("chrome.storage.local.get('timon.connection').then((r) => r['timon.connection'] ?? null)");

  // 1. A token the daemon never issued: refused, nothing stored.
  let r = await send("x".repeat(40), base);
  check(r.ok === false && r.reason === "verify", `a token the daemon does not know must be refused: ${JSON.stringify(r)}`);
  check((await stored()) === null, "nothing may be stored after a refusal");
  step("a token the daemon does not vouch for is refused with a reason, nothing stored");

  // 2. The real thing: base_url is the daemon, the sender is the app on another port.
  const granted = await mint();
  r = await send(granted.token, base);
  check(r.ok === true, `the app's message must pair across two ports: ${JSON.stringify(r)}`);
  check((await stored())?.baseUrl === base, "the connection must point at the daemon, not the app");
  await until("the panel to leave the setup view", () => panel.eval("!document.getElementById('addr')"));
  step("the app's message (another port than the daemon) paired the extension and the panel is connected");

  // 3. Never repointed without a disconnection.
  const other = await mint();
  r = await send(other.token, `http://localhost:${ready.port}`);
  check(r.ok === false && r.reason === "existing", `an existing pairing must not be repointed: ${JSON.stringify(r)}`);
  step("an existing pairing is not repointed to another origin");

  // 4. A non-loopback daemon address is refused outright.
  r = await send(other.token, "http://evil.example:3000");
  check(r.ok === false && r.reason === "base_url", `non-loopback base_url: ${JSON.stringify(r)}`);
  step("a non-loopback daemon address is refused");
} catch (e) {
  failed = true;
  console.error(`fail: ${e.message}`);
} finally {
  await closeBrowser().catch(() => {});
  for (const fn of cleanups.reverse()) await fn().catch(() => {});
}
process.exit(failed ? 1 : 0);
