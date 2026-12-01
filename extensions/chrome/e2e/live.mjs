// End-to-end check of "Work in the background", in a throwaway Chromium profile, with a REAL lent tab (chrome.debugger):
// the agent gets a copy of the page in a tab that is not the active one, the panel shows its live picture with the
// last action, "Take over" brings the tab to the front and pauses the agent, "Let it continue" resumes, "Stop" ends it.
// No daemon: its calls are answered by a small fixture in the panel. No npm dependency.
//
// Usage:  CHROMIUM_BIN=/path/to/chromium node extensions/chrome/e2e/live.mjs <out-dir>
//   <out-dir>  where the screenshots (L-*.png) go (outside the repository)
// The browser's own language is whatever the system says: the checks use ids and message keys, never words.
// CHROMIUM_NO_SANDBOX=1 adds --no-sandbox (throwaway profile only).
import { spawn } from "node:child_process";
import { englishExtension } from "./present.mjs";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const bin = process.env.CHROMIUM_BIN;
if (!bin) {
  console.log("skipped: set CHROMIUM_BIN to a Chromium / Chrome for Testing binary");
  process.exit(0);
}
const out = process.argv[2];
if (!out) throw new Error("usage: live.mjs <out-dir>");
const label = "L";
const width = 380;
const height = 760;
mkdirSync(out, { recursive: true });
const extension = process.env.PRESENT_DIR ? englishExtension(resolve(import.meta.dirname, "..")) : resolve(import.meta.dirname, "..");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cleanups = [];
async function until(what, fn, ms = 15_000) {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    try { const v = await fn(); if (v) return v; } catch { /* retry */ }
    await sleep(150);
  }
  throw new Error(`timed out waiting for ${what}`);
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

const FIXTURE = `(() => {
  const BASE = 'http://127.0.0.1:1/api/chrome-extension';
  const real = window.fetch.bind(window);
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  window.__posts = [];
  window.fetch = async (url, init) => {
    const u = String(url);
    if (!u.startsWith(BASE)) return real(url, init);
    const path = u.slice(BASE.length);
    if (path === '/projects') return json({ projects: [{ slug: 'timon', name: 'Timon', color: '#f0a48f', workspace: null }] });
    if (path === '/agents') return json({ agents: [{ name: 'Coder', project: 'timon', emoji: null, color: '#7aa7e0', icon_url: null, role: 'coder', look: { shape: 'tri', color: '#7ed957', eyes: 'code', acc: 'coffee' }, avatar: 'mascot' }] });
    if (path.startsWith('/conversations')) return json({ conversations: [] });
    if (path.startsWith('/history')) return json({ messages: [] });
    if (path === '/messages') return json({ mission_id: 'live-1', spawned: true }, 201);
    if (path.startsWith('/stream')) return new Response(new ReadableStream({ start() {} }), { status: 200, headers: { 'content-type': 'text/event-stream' } });
    if (path.startsWith('/tabs/')) { try { window.__posts.push(JSON.parse(init.body)); } catch {} return json({ ok: true }); }
    return json({}, 404);
  };
})();`;

const profile = mkdtempSync(join(tmpdir(), "timon-chrome-live-"));
cleanups.push(async () => rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }));
const port = 9722 + Math.floor(Math.random() * 400);
const browser = spawn(bin, [
  `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, `--load-extension=${extension}`,
  `--disable-extensions-except=${extension}`, "--no-first-run", `--lang=${process.env.CAPTURE_LANG ?? "en-US"}`, "--no-default-browser-check", "--headless=new",
  ...(process.env.CHROMIUM_NO_SANDBOX === "1" ? ["--no-sandbox"] : []), "about:blank",
], { stdio: "ignore" });
cleanups.push(() => stop(browser));
const cdp = `http://127.0.0.1:${port}`;
const targets = async () => (await fetch(`${cdp}/json/list`)).json();
const openTab = async (url) => (await fetch(`${cdp}/json/new?${encodeURIComponent(url)}`, { method: "PUT" })).json();

const NICE = `body{font:16px/1.5 -apple-system,'Segoe UI',Helvetica,Arial,sans-serif;margin:0;padding:0 28px 28px;background:#fbf7f1;color:#231f1a}h1{font-size:30px;letter-spacing:-.6px;margin:26px 0 10px}p{color:#6d655b}a{color:#c4491f;font-weight:600}input{display:block;margin:8px 0 14px;padding:9px 12px;width:260px;border:1px solid #d6c9be;border-radius:10px;font:inherit;background:#fff}label{display:block;font-weight:600;font-size:14px}`; // the set's pages look like pages (the checks use the same elements)
// Page 1: a form with a text field that already has a value, and a password field; page 2: where the link goes.
const pageServer = createServer((req, res) => {
  res.setHeader("content-type", "text/html; charset=utf-8");
  if (req.url.startsWith("/two")) return res.end(`<!doctype html><title>Pricing</title><style>${process.env.PRESENT_DIR ? NICE : "body{font:16px sans-serif;padding:24px;background:#fdf3e7}"}</style><h1>Pricing</h1><p>Three plans.</p><a href='/'>Back</a>`);
  res.end(`<!doctype html><title>Release plan</title><style>${process.env.PRESENT_DIR ? NICE : "body{font:16px sans-serif;padding:24px}h1{color:#3b5bdb}"}</style>
<h1>Release plan</h1><p id="tick">0</p><a id="go" href="/two">See the pricing</a><script>let n=0;setInterval(()=>{document.getElementById('tick').textContent=++n},400)</script>`);
});
await new Promise((r) => pageServer.listen(0, "127.0.0.1", r));
cleanups.push(async () => pageServer.close());
const pageUrl = `http://127.0.0.1:${pageServer.address().port}/`;
const check = (cond, msg) => { if (!cond) throw new Error(msg); console.log(`ok: ${msg}`); };

let failed = false;
try {
  const worker = await until("the service worker", async () => (await targets()).find((t) => t.type === "service_worker" && t.url.endsWith("/src/background.js")));
  const panelUrl = `chrome-extension://${new URL(worker.url).host}/src/sidepanel.html`;
  const panelTarget = await openTab(panelUrl);
  const panel = await attach(panelTarget.webSocketDebuggerUrl);
  await panel.send("Page.enable");
  // The panel is a tab here, behind the page: a real side panel is visible, so make this one look so.
  await panel.send("Emulation.setFocusEmulationEnabled", { enabled: true });
  await panel.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile: false });
  await panel.eval(`chrome.storage.local.set({ 'timon.connection': { baseUrl: 'http://127.0.0.1:1', token: 'tcx_capture' }, 'timon.siteDecisions': { ${JSON.stringify(new URL(pageUrl).origin)}: 'allow' } });
    chrome.storage.session.remove('timon.lastConversation')`);
  await panel.send("Page.addScriptToEvaluateOnNewDocument", { source: FIXTURE });
  await panel.send("Page.reload");
  await sleep(600);
  const shot = async (name, scheme = "dark") => {
    await panel.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: scheme }] });
    await sleep(250);
    const { data } = await panel.send("Page.captureScreenshot", { format: "png" });
    writeFileSync(join(out, `${label}-${name}-${scheme}.png`), Buffer.from(data, "base64"));
  };
  const both = async (name) => { await shot(name, "light"); await shot(name, "dark"); };
  const clickText = (selector, text) => panel.eval(`[...document.querySelectorAll(${JSON.stringify(selector)})].find((b) => b.textContent.includes(${JSON.stringify(text)}))?.click()`);

  await until("the home", () => panel.eval("document.querySelectorAll('button.row').length > 0"));
  await clickText("button.row", "Coder");
  await until("the thread", () => panel.eval("!!document.querySelector('#lend-bg')"));
  const pageTab = await openTab(pageUrl); // the newest tab is the active one: the person's own
  await until("the page", async () => (await targets()).some((t) => t.id === pageTab.id && t.title === "Release plan"));
  await panel.eval("document.querySelector('#lend-bg').click()");
  await until("the live card", () => panel.eval("!!document.querySelector('.live-card')"));
  const tabId = await panel.eval("chrome.tabs.query({}).then((tabs) => tabs.filter((t) => t.url.startsWith('http://127.0.0.1') && t.title === 'Release plan').map((t) => t.id).sort().pop())");
  const copy = await panel.eval(`chrome.tabs.get(${tabId}).then((t) => ({ active: t.active }))`);
  check(copy.active === false, "the agent's tab is not the active one");
  check(await panel.eval("chrome.tabs.query({ active: true, currentWindow: true }).then((t) => t[0].url.startsWith('http://127.0.0.1'))"), "the person's own tab stays in front");
  await until("a live picture", () => panel.eval("!!document.querySelector('.live-frame') && !document.querySelector('.live-frame').hidden && document.querySelector('.live-frame').src.startsWith('data:image/jpeg')"), 20_000);
  check(true, "the live picture of the background tab arrives");

  let n = 0;
  const command = async (action, args = {}) => {
    await panel.eval(`import('/src/views/state.js').then((m) => m.state.lendCtl.onCommand({ id: 'c${++n}', tab: ${tabId}, action: ${JSON.stringify(action)}, args: ${JSON.stringify(args)}, deadline: Date.now() + 600000 }))`);
    return panel.eval(`window.__posts.filter((p) => p.command_id === 'c${n}').pop()`);
  };
  const snap = await command("snapshot");
  const ref = (snap.data.elements.find((l) => l.includes("See the pricing"))?.match(/\[(e\d+)\]/) ?? [])[1];
  check(!!ref, "a snapshot gives a ref for the link");
  const frameOf = () => panel.eval("document.querySelector('.live-frame').src.length");
  const before = await frameOf();
  check((await command("click", { ref })).ok, "the agent clicked in the background tab");
  await until("the last action", () => panel.eval("document.querySelector('.live-action').textContent !== chrome.i18n.getMessage('liveNoAction')"));
  await until("the picture changed", async () => (await frameOf()) !== before, 15_000);
  check(true, "the picture follows the action and the last action is shown");
  await panel.send("Page.bringToFront");
  await both("live-card");

  // Take over: the tab comes to the front, the agent is paused.
  await panel.eval("document.getElementById('live-takeover').click()");
  await until("the tab in front", () => panel.eval(`chrome.tabs.get(${tabId}).then((t) => t.active)`));
  check(true, "taking over puts the tab in front");
  await until("the resume button", () => panel.eval("!!document.getElementById('live-resume')"));
  const paused = await command("snapshot");
  check(paused.ok === false && paused.error === "paused", "a command is refused while the person has the tab");
  await panel.send("Page.bringToFront");
  await both("live-taken");
  await panel.eval("document.getElementById('live-resume').click()");
  check((await command("snapshot")).ok === true, "the agent works again after \"Let it continue\"");

  // Stop: the lend ends and the card goes.
  await panel.eval("document.getElementById('live-stop').click()");
  await until("the card gone", () => panel.eval("!document.querySelector('.live-card')"));
  check(true, "Stop ends the lend and removes the live view");
  console.log(`captured into ${out}`);
} catch (err) {
  failed = true;
  console.error(`fail: ${err.message}`);
} finally {
  for (const fn of cleanups.reverse()) await fn().catch(() => {});
}
process.exit(failed ? 1 : 0);
