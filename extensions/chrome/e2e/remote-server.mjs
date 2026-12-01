// End-to-end check of "Timon on a server drives the Chrome of another computer", in a throwaway Chrome profile:
//   the extension (Chrome for Testing) → an HTTPS origin that is NOT the loopback (timon-remote.test, resolved to 127.0.0.1 by
//   --host-resolver-rules, self-signed certificate accepted by --ignore-certificate-errors) → the app's REAL relay
//   (app/src/lib/chrome-extension/relay.ts, served by e2e/remote-relay.mjs) → a witness daemon that only listens on the loopback.
// It checks: the pairing screen's "Timon on another computer" form (plain http refused, the warning shown, the one-time code
// redeemed over HTTPS, the daemon told the origin), the relay's refusals (anonymous, cookie, the person's routes, plain http origin),
// the panel listing the agents through the relay, a message sent through it, and an agent that drives this Chrome through the
// `chrome` MCP server (list_profiles marks the profile as remote and does not list this computer's profiles; tabs_create, navigate,
// get_page_text work over the relay's event stream; a closed remote profile is not opened by the daemon, and the agent is told
// to open it on that computer), then the revocation. No npm dependency.
//
// Chrome's own permission prompt for the optional host permission cannot be clicked in a headless run: the panel's
// chrome.permissions.request is answered "granted" in the test, which is also the harder case for the network path (no host
// permission, so every call is a real CORS request that the daemon's gate, through the relay, must answer).
//
// Usage:  CHROMIUM_BIN=/path/to/chrome-for-testing node extensions/chrome/e2e/remote-server.mjs
// CHROMIUM_NO_SANDBOX=1 adds --no-sandbox (throwaway profile only). Never point it at a personal profile.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { request as httpsRequest } from "node:https";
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
function lines(child) {
  const box = { out: "", err: "" };
  child.stdout.on("data", (c) => { box.out += c; });
  child.stderr.on("data", (c) => { box.err += c; });
  return box;
}
const firstJson = (box, child, what) => until(what, () => { check(child.exitCode === null, `${what} exited: ${box.err.slice(0, 600)}`); return box.out.split("\n").find((l) => l.startsWith("{")); }, 60_000).then(JSON.parse);

// The page the agent browses.
const page = createServer((_req, res) => {
  res.setHeader("content-type", "text/html; charset=utf-8");
  res.end(`<!doctype html><title>Remote fixture</title><h1>Hello from the remote Chrome</h1>`);
});
await new Promise((r) => page.listen(0, "127.0.0.1", r));
cleanups.push(async () => page.close());
const siteHost = "wiki.example.test";
const site = `http://${siteHost}:${page.address().port}`;
const remoteHost = "timon-remote.test";

const home = mkdtempSync(join(tmpdir(), "timon-remote-e2e-home-"));
const profile = mkdtempSync(join(tmpdir(), "timon-remote-e2e-profile-"));
// The daemon's own machine: no browser at all (an empty folder), so nothing local can be listed or opened.
const serverBrowsers = mkdtempSync(join(tmpdir(), "timon-remote-e2e-server-"));
const tls = mkdtempSync(join(tmpdir(), "timon-remote-e2e-tls-"));
cleanups.push(async () => { for (const d of [home, profile, serverBrowsers, tls]) rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); });

// A self-signed certificate for the throwaway browser (--ignore-certificate-errors): never trusted anywhere else.
const cert = spawnSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", join(tls, "key.pem"), "-out", join(tls, "cert.pem"), "-days", "1", "-subj", `/CN=${remoteHost}`], { stdio: "ignore" }); // portability: e2e helper, skipped where openssl is missing
if (cert.status !== 0) { console.log("skipped: needs the openssl command to make a throwaway certificate"); process.exit(0); }

const port = 9222 + Math.floor(Math.random() * 500);
const cdp = `http://127.0.0.1:${port}`;
const chromeFlags = [
  `--host-resolver-rules=MAP ${remoteHost} 127.0.0.1, MAP ${siteHost} 127.0.0.1`, "--ignore-certificate-errors",
  `--remote-debugging-port=${port}`, `--load-extension=${extension}`, `--disable-extensions-except=${extension}`,
  "--no-first-run", "--no-default-browser-check", "--headless=new", ...(process.env.CHROMIUM_NO_SANDBOX === "1" ? ["--no-sandbox"] : []),
];

// The witness daemon, on the loopback only. If it were asked to open a browser it would launch THIS one: the test then sees it.
const daemon = spawn(process.execPath, ["--import", "tsx", "tests/helpers/chrome-agents-witness.ts"], {
  cwd: orchestrator, stdio: ["ignore", "pipe", "pipe"],
  env: {
    ...process.env, TIMON_HOME: home, NODE_TEST_CONTEXT: "child-v8",
    TIMON_CHROME_USER_DATA_DIRS: serverBrowsers, TIMON_CHROME_LAUNCHER: bin, TIMON_CHROME_LAUNCH_ARGS: JSON.stringify(chromeFlags),
  },
});
cleanups.push(() => stop(daemon));
const daemonOut = lines(daemon);
const targets = async () => (await fetch(`${cdp}/json/list`)).json();
const newTab = async (url) => attach((await (await fetch(`${cdp}/json/new?${encodeURIComponent(url)}`, { method: "PUT" })).json()).webSocketDebuggerUrl);
async function closeBrowser() {
  const version = await (await fetch(`${cdp}/json/version`)).json();
  const ws = await attach(version.webSocketDebuggerUrl);
  await ws.send("Browser.close").catch(() => {});
  await until("the browser to be gone", async () => { try { await fetch(`${cdp}/json/version`); return false; } catch { return true; } }, 20_000);
}

let failed = false;
try {
  const ready = await firstJson(daemonOut, daemon, "the witness daemon");
  const daemonBase = `http://127.0.0.1:${ready.port}`;
  const cookie = `timon_session=${encodeURIComponent(ready.cookie)}`;
  const relay = spawn(process.execPath, ["--import", "tsx", join(import.meta.dirname, "remote-relay.mjs")], {
    cwd: orchestrator, stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, ORCHESTRATOR_URL: daemonBase, TLS_KEY: join(tls, "key.pem"), TLS_CERT: join(tls, "cert.pem") },
  });
  cleanups.push(() => stop(relay));
  const relayOut = lines(relay);
  const relayPort = (await firstJson(relayOut, relay, "the relay")).port;
  const remote = `https://${remoteHost}:${relayPort}`;
  check(new URL(remote).hostname !== "127.0.0.1" && new URL(remote).origin !== daemonBase, "the remote origin must be neither the loopback nor the daemon");
  step(`witness daemon on ${daemonBase} (loopback only), reached through the relay at ${remote}`);

  const browser = spawn(bin, [`--user-data-dir=${profile}`, ...chromeFlags, "about:blank"], { stdio: "ignore" });
  cleanups.push(() => stop(browser));
  const worker = await until("the service worker", async () => (await targets()).find((t) => t.type === "service_worker" && t.url.endsWith("/src/background.js")));
  const extId = new URL(worker.url).host;
  const extOrigin = `chrome-extension://${extId}`;
  const sw = await attach(worker.webSocketDebuggerUrl);

  // A request to the public address from outside the browser, the way another client (a script, a stranger) would make it. The
  // certificate is the throwaway one made above, so it is not verified here; the address is the loopback socket of the relay.
  const viaNode = (path, { method = "GET", headers = {}, body } = {}) => new Promise((resolveReq, reject) => {
    const req = httpsRequest({ host: "127.0.0.1", port: relayPort, path, method, headers: { host: `${remoteHost}:${relayPort}`, ...headers }, rejectUnauthorized: false }, (res) => {
      let text = "";
      res.on("data", (c) => { text += c; });
      res.on("end", () => resolveReq({ status: res.statusCode, text, headers: res.headers }));
    });
    req.on("error", reject);
    req.end(body);
  });
  const json = { "content-type": "application/json" };

  // 1. The relay's refusals, before anything is paired: none of them is a request the daemon would act on.
  const panel = await newTab(`chrome-extension://${extId}/src/sidepanel.html`);
  await until("the panel's setup view", () => panel.eval("!!document.getElementById('mode-remote')"));
  let r = await viaNode("/api/chrome-extension/me");
  check(r.status === 401, `anonymous: ${r.status} ${r.text}`);
  r = await viaNode("/api/chrome-extension/me", { headers: { cookie } });
  check(r.status === 401, `a signed-in cookie is not a credential on the relay: ${r.status} ${r.text}`);
  r = await viaNode("/api/chrome-extension/codes", { method: "POST", headers: { ...json, cookie }, body: "{}" });
  check(r.status === 404, `the person's route must not be relayed, cookie or not: ${r.status} ${r.text}`);
  r = await viaNode("/api/chrome-extension/pages/autopair");
  check(r.status === 404, `the local-disk pages must not be relayed: ${r.status}`);
  const code1 = await (await fetch(`${daemonBase}/api/chrome-extension/codes`, { method: "POST", headers: { cookie, "content-type": "application/json" }, body: "{}" })).json();
  r = await viaNode("/api/chrome-extension/pair", { method: "POST", headers: { ...json, origin: extOrigin }, body: JSON.stringify({ code: code1.code, remote_origin: "http://insecure.example" }) });
  check(r.status === 400 && /remote_requires_https/.test(r.text), `plain http origin must be refused: ${r.status} ${r.text}`);
  step("relay: anonymous refused, the person's routes and the local-disk pages not relayed, plain http origin refused");

  // 2. The pairing screen: another computer, http refused, the warning, the code over HTTPS.
  await panel.eval("document.getElementById('mode-remote').click()");
  await until("the remote form", () => panel.eval("!!document.getElementById('remote-addr')"));
  // The browser's own language decides the text, so the screen is checked by structure: the warning is a visible error-style notice, alone until a refusal.
  const visibleNotices = () => panel.eval("[...document.querySelectorAll('#remote-form .notice.error')].filter((n) => !n.hidden && n.innerText.trim().length > 20).length");
  check((await visibleNotices()) === 1, "the warning about what a remote Timon can do must be on screen, and nothing else yet");
  // Chrome's permission prompt cannot be clicked headless: answered here, and asked for exactly the one origin.
  await panel.eval(`(() => { window.__asked = []; chrome.permissions.request = async (p) => { window.__asked.push(p); return true; }; chrome.permissions.remove = async () => true; })()`);
  const fill = (address, code) => panel.eval(`(() => { document.getElementById('remote-addr').value = ${JSON.stringify(address)}; document.getElementById('remote-code').value = ${JSON.stringify(code)}; document.getElementById('remote-form').requestSubmit(); })()`);
  await fill(`http://${remoteHost}:${relayPort}`, code1.code);
  await until("the http refusal", async () => (await visibleNotices()) === 2);
  check((await panel.eval("window.__asked.length")) === 0, "no permission may be asked for a refused address");
  step("plain http is refused on the screen, before any permission is asked or request sent");

  const code2 = await (await fetch(`${daemonBase}/api/chrome-extension/codes`, { method: "POST", headers: { cookie, "content-type": "application/json" }, body: "{}" })).json();
  // The refusal re-rendered the screen: the stub is gone with the page state? No: it lives on `chrome`, which stays.
  await until("the remote form again", () => panel.eval("!!document.getElementById('remote-addr')"));
  await fill(remote, code2.code);
  await until("the panel to leave the setup view", () => panel.eval("!document.getElementById('remote-addr')"), 30_000);
  const asked = await panel.eval("window.__asked");
  check(asked.length === 1 && asked[0].origins.length === 1 && asked[0].origins[0] === `${remote}/*`, `the one permission asked: ${JSON.stringify(asked)}`);
  const stored = await sw.eval("chrome.storage.local.get('timon.connection').then((r) => r['timon.connection'])");
  check(stored?.baseUrl === remote && /^tcx_/.test(stored.token), `the connection must be the remote origin: ${JSON.stringify(stored)}`);
  const tokens = (await (await fetch(`${daemonBase}/api/chrome-extension/tokens`, { headers: { cookie } })).json()).tokens;
  check(tokens.some((t) => t.extension_id === extId && t.remote_origin === remote), `the daemon must list the origin: ${JSON.stringify(tokens)}`);
  step("paired with the one-time code over HTTPS; one permission asked, for that origin only; the daemon lists the origin");

  // The code was single-use: replaying it through the relay is refused.
  r = await viaNode("/api/chrome-extension/pair", { method: "POST", headers: { ...json, origin: extOrigin }, body: JSON.stringify({ code: code2.code, remote_origin: remote }) });
  check(r.status === 401, `a used code: ${r.status}`);

  // 3. The panel works through the relay: the agent list, then a message (an agent that does not exist: no backend is started).
  await until("the agent list over the relay", () => panel.eval("[...document.querySelectorAll('button.row')].some((b) => b.textContent.includes('e2e-agent'))"), 30_000);
  r = await panel.eval(`(async () => { const c = (await chrome.storage.local.get('timon.connection'))['timon.connection']; const call = async (body) => { const x = await fetch(c.baseUrl + '/api/chrome-extension/messages', { method: 'POST', headers: { authorization: 'Bearer ' + c.token, 'content-type': 'application/json' }, body: JSON.stringify(body) }); return { status: x.status, body: await x.json() }; }; return { missing: await call({ agent: 'no-such-agent', message: 'hello' }), empty: await call({ agent: 'e2e-agent', message: '  ' }) }; })()`);
  check(r.missing.status === 404 && r.missing.body.code === "agent_not_found", `a message through the relay must reach the daemon's checks: ${JSON.stringify(r.missing)}`);
  check(r.empty.status === 400, `an empty message: ${JSON.stringify(r.empty)}`);
  step("the panel lists the agents and a message goes through the relay (the daemon answers its own checks)");

  // 4. An agent drives this Chrome: the real chain through the `chrome` MCP server.
  const mcp = spawn(process.execPath, [join(orchestrator, "bin", "chrome-mcp.mjs")], {
    stdio: ["pipe", "pipe", "inherit"], env: { ...process.env, TIMON_ORCH_URL: daemonBase, TIMON_API_TOKEN: ready.missionToken, TIMON_AGENT: "e2e-agent" },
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

  // The offscreen document holds the streams; the pairing asked for it. The mode is off by default: switched on in this Chrome.
  await until("the extension's stream over the relay", async () => !(await tool("tabs_context")).text.includes("No Chrome is connected"), 30_000);
  let t = await tool("tabs_create", { url: `${site}/a` });
  check(t.error && /switched off/.test(t.text), `off by default: ${t.text}`);
  await sw.eval(`chrome.storage.local.set({ 'timon.agents.enabled': true, 'timon.agents.label': 'Remote laptop' })`);
  await until("the mode on", async () => !(await tool("tabs_context")).error);
  step("the agent's command crosses the relay's event stream; the mode is off until the person switches it on in this Chrome");

  const listing = await tool("list_profiles");
  check(listing.text.includes(`Remote laptop`) && listing.text.includes(`[on another computer: ${remote}]`) && /connected/.test(listing.text), `list_profiles: ${listing.text}`);
  check(!/Chrome for Testing/.test(listing.text) && !/Default/.test(listing.text.split("\n")[0]), `this Chrome's own profiles must not be listed from the server: ${listing.text}`);
  step("list_profiles shows the connected remote profile, marked as on another computer, and not this computer's profile folders");

  t = await tool("tabs_create", { url: `${site}/a` });
  check(!t.error && /Created tab/.test(t.text), `tabs_create: ${t.text}`);
  const tabId = Number(/tabId=(\d+)/.exec(t.text)[1]);
  t = await tool("navigate", { tabId, url: `${site}/b` });
  check(!t.error && /Loaded: Remote fixture/.test(t.text), `navigate: ${t.text}`);
  t = await tool("get_page_text", { tabId });
  check(/Hello from the remote Chrome/.test(t.text), `get_page_text: ${t.text}`);
  step("an agent of the server creates a tab, navigates and reads a page in this Chrome");
  await tool("tabs_close", { tabId });

  // 5. A closed remote profile is not opened by the daemon: the agent is told whose move it is.
  t = await tool("switch_profile", { profile: "Remote laptop" });
  check(!t.error && /Now using/.test(t.text), `switch_profile on the connected remote profile: ${t.text}`);
  await closeBrowser();
  await until("the daemon to see Chrome gone", async () => /not connected: this Chrome is on another computer/.test((await tool("list_profiles")).text), 90_000);
  t = await tool("tabs_create", { url: `${site}/again` });
  check(t.error && /Ask the user to open this profile on that computer/.test(t.text), `a closed remote profile: ${t.text}`);
  await sleep(1500);
  const reopened = await fetch(`${cdp}/json/version`).then(() => true, () => false);
  check(!reopened, "the daemon must not start a browser for a remote profile");
  step("a closed remote profile is not opened by the daemon: the agent is told to open it on that computer");

  // 6. Revocation: the token stops working through the relay at once.
  const token = stored.token;
  const row = tokens.find((x) => x.extension_id === extId);
  const revoked = await fetch(`${daemonBase}/api/chrome-extension/tokens/${row.id}`, { method: "DELETE", headers: { cookie } });
  check(revoked.status === 200, `revoke: ${revoked.status}`);
  const after = await fetch(`${daemonBase}/api/chrome-extension/me`, { headers: { authorization: `Bearer ${token}`, origin: extOrigin } });
  check(after.status === 401, `a revoked token: ${after.status}`);
  step("revoked from the app: the token is refused at once");
} catch (e) {
  failed = true;
  console.error(`fail: ${e.message}`);
} finally {
  await closeBrowser().catch(() => {});
  for (const fn of cleanups.reverse()) await fn().catch(() => {});
}
process.exit(failed ? 1 : 0);
