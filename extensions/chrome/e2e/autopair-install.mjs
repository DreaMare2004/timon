// End-to-end check of a profile that does NOT have the extension at the start, through the real chain:
//   an agent's MCP call → the `chrome` MCP server → the daemon's real routes (witness) → Chrome for Testing.
// Two throwaway browsers (one user-data folder each). The first has the extension and is paired by hand. The second
// starts WITHOUT it: list_profiles says "not installed"; switch_profile opens the install page in that profile and waits;
// the extension is then "installed" (the browser restarts with it, its folder appears on disk) and the daemon pairs it
// by itself and answers "Now using", in the same call.
//
// Usage:  CHROMIUM_BIN=/path/to/chrome-for-testing node extensions/chrome/e2e/autopair-install.mjs
// CHROMIUM_NO_SANDBOX=1 adds --no-sandbox (throwaway profiles only). Never point it at a personal profile.
import { spawn } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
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

const home = mkdtempSync(join(tmpdir(), "timon-install-e2e-home-"));
const dirA = mkdtempSync(join(tmpdir(), "timon-install-e2e-a-"));
const dirB = mkdtempSync(join(tmpdir(), "timon-install-e2e-b-"));
const tools = mkdtempSync(join(tmpdir(), "timon-install-e2e-tools-"));
cleanups.push(async () => { for (const d of [home, dirA, dirB, tools]) rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); });
const portA = 9222 + Math.floor(Math.random() * 250);
const portB = portA + 300;
const cdpA = `http://127.0.0.1:${portA}`;
const cdpB = `http://127.0.0.1:${portB}`;
const marker = join(tools, "installed");
const flags = [
  `--remote-debugging-port=${portA}`, `--load-extension=${extension}`, `--disable-extensions-except=${extension}`,
  "--no-first-run", "--no-default-browser-check", "--headless=new", ...(process.env.CHROMIUM_NO_SANDBOX === "1" ? ["--no-sandbox"] : []),
];
// The daemon starts browsers through this launcher. In the second browser it leaves the extension out until the "install"
// marker exists, and gives it its own debugging port: the two browsers are told apart only by their user-data folder.
const launcher = join(tools, "launcher.mjs");
writeFileSync(launcher, `#!${process.execPath}
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
let args = process.argv.slice(2);
if (args.includes(${JSON.stringify(`--user-data-dir=${dirB}`)})) {
  args = args.filter((a) => !a.startsWith("--remote-debugging-port=") && (existsSync(${JSON.stringify(marker)}) || !/^--(load-extension|disable-extensions-except)=/.test(a)));
  args.push("--remote-debugging-port=${portB}");
}
spawn(${JSON.stringify(bin)}, args, { stdio: "ignore", detached: true }).unref();
`);
chmodSync(launcher, 0o755);

const daemon = spawn(process.execPath, ["--import", "tsx", "tests/helpers/chrome-agents-witness.ts"], {
  cwd: orchestrator, stdio: ["ignore", "pipe", "pipe"],
  env: {
    ...process.env, TIMON_HOME: home, NODE_TEST_CONTEXT: "child-v8",
    TIMON_CHROME_USER_DATA_DIRS: `${dirA}:${dirB}`, TIMON_CHROME_LAUNCHER: launcher, TIMON_CHROME_LAUNCH_ARGS: JSON.stringify(flags),
  },
});
cleanups.push(() => stop(daemon));
let out = "", err = "";
daemon.stdout.on("data", (c) => { out += c; });
daemon.stderr.on("data", (c) => { err += c; });

const targets = async (cdp) => (await fetch(`${cdp}/json/list`)).json();
async function closeBrowser(cdp) {
  const version = await (await fetch(`${cdp}/json/version`)).json();
  const ws = await attach(version.webSocketDebuggerUrl);
  await ws.send("Browser.close").catch(() => {});
}

let failed = false;
try {
  const ready = JSON.parse(await until("the witness daemon", () => { check(daemon.exitCode === null, `witness exited: ${err.slice(0, 600)}`); return out.split("\n").find((l) => l.startsWith("{")); }, 60_000));
  const base = `http://127.0.0.1:${ready.port}`;
  step(`witness daemon on ${base}`);
  writeFileSync(join(dirA, "Local State"), JSON.stringify({ profile: { info_cache: { Default: { name: "First" } } } }));
  writeFileSync(join(dirB, "Local State"), JSON.stringify({ profile: { info_cache: { "Profile 2": { name: "Second" } } } }));
  const browser = spawn(bin, [`--user-data-dir=${dirA}`, "--profile-directory=Default", ...flags, "about:blank"], { stdio: "ignore" });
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
    setTimeout(() => rej(new Error(`${method} got no answer in 100 s`)), 100_000).unref();
    mcp.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id: rpcId, method, params })}\n`);
  });
  const tool = async (name, args = {}) => {
    const { result, error } = await rpc("tools/call", { name, arguments: args });
    if (error) return { error: true, text: error.message };
    return { error: result.isError === true, text: result.content.map((c) => c.text ?? `[${c.type}]`).join("\n") };
  };
  await rpc("initialize", { protocolVersion: "2025-06-18" });

  // Browser 1: the extension, paired by hand.
  const first = await until("the service worker of browser 1", async () => (await targets(cdpA)).find((t) => t.type === "service_worker" && t.url.endsWith("/src/background.js")));
  const extId = new URL(first.url).host;
  const sw1 = await attach(first.webSocketDebuggerUrl);
  const authorized = await fetch(`${base}/api/chrome-extension/authorize`, {
    method: "POST", headers: { "content-type": "application/json", cookie: `timon_session=${encodeURIComponent(ready.cookie)}` }, body: JSON.stringify({ extension_id: extId }),
  });
  check(authorized.status === 201, `authorize: ${authorized.status}`);
  const { token } = await authorized.json();
  await sw1.eval(`chrome.storage.local.set({ 'timon.connection': { baseUrl: ${JSON.stringify(base)}, token: ${JSON.stringify(token)} }, 'timon.agents.enabled': true, 'timon.agents.label': 'First' })`);
  await sw1.eval("chrome.offscreen.createDocument({ url: 'src/offscreen.html', reasons: ['WORKERS'], justification: 'e2e' })");
  await until("profile 1 connected", async () => /connected/.test((await tool("list_profiles")).text));
  step("profile 1 has the extension and is paired");

  // Profile 2: the browser knows it, the extension is NOT installed in it.
  const listed = (await tool("list_profiles")).text;
  check(/Second.*extension not installed/.test(listed), `profile 2 must be listed as not installed: ${listed}`);
  check(/switch_profile/.test(listed.split("\n").slice(-1)[0] ?? ""), "the list must tell the agent to call switch_profile");
  step("list_profiles says the extension is not installed in profile 2, and points at switch_profile");

  // The agent calls switch_profile: the install page opens IN profile 2, and the call waits.
  const switching = tool("switch_profile", { profile: "Profile 2" });
  const installPage = await until("the install page in profile 2", async () => (await targets(cdpB)).find((t) => t.type === "page" && t.url.includes("/pages/autopair")), 40_000);
  check(!installPage.url.includes(`:${portA}`), "the page opens in the second browser");
  const text = await until("the page tells that no extension was found", async () => { const t = (await targets(cdpB)).find((p) => p.type === "page" && p.url.includes("/pages/autopair")); return t ? attach(t.webSocketDebuggerUrl).then((c) => c.eval("document.body.innerText")).then((s) => /install/i.test(s) && s) : false; }, 20_000);
  step(`switch_profile opened the install page in profile 2 (${String(text).split("\n")[0].slice(0, 60)})`);

  // The person adds the extension: the browser restarts with it, and its folder appears in the profile.
  await closeBrowser(cdpB);
  mkdirSync(join(dirB, "Profile 2", "Extensions", extId, "1.0"), { recursive: true });
  writeFileSync(join(dirB, "Profile 2", "Extensions", extId, "1.0", "manifest.json"), "{}");
  writeFileSync(marker, "");
  const done = await switching;
  check(!done.error && /Now using/.test(done.text), `switch_profile must pair the profile once the extension is installed: ${done.text}`);
  step("the extension was added while the call waited: the daemon paired it and answered \"Now using\"");
  const profiles = (await tool("list_profiles")).text;
  check(/\* .*Second.*connected/.test(profiles), `the agent is on the second profile: ${profiles}`);
  step("profile 2 is connected and chosen");
} catch (e) {
  failed = true;
  console.error(`fail: ${e.message}`);
} finally {
  await closeBrowser(cdpA).catch(() => {});
  await closeBrowser(cdpB).catch(() => {});
  for (const fn of cleanups.reverse()) await fn().catch(() => {});
}
process.exit(failed ? 1 : 0);
