// End-to-end check of the action history, in a throwaway Chromium profile, with a REAL lent tab (chrome.debugger)
// on a local page: the journal, the frieze, "Undo last step" (value restored, navigation reverted, an
// explanation otherwise), "Stop everything" and the Markdown + captures report. No daemon: its calls are
// answered by a small fixture in the panel. No npm dependency.
//
// Usage:  CHROMIUM_BIN=/path/to/chromium node extensions/chrome/e2e/journal.mjs <out-dir>
//   <out-dir>  where the screenshots (M-*.png) and the downloaded report go (outside the repository)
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
if (!out) throw new Error("usage: journal.mjs <out-dir>");
const label = "M";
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

const profile = mkdtempSync(join(tmpdir(), "timon-chrome-journal-"));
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
  if (req.url.startsWith("/two")) return res.end(`<!doctype html><title>Pricing</title><style>${process.env.PRESENT_DIR ? NICE : ""}</style><h1>Pricing</h1><p>Three plans.</p><a href='/'>Back</a>`);
  res.end(`<!doctype html><title>Release plan</title><style>${process.env.PRESENT_DIR ? NICE : "body{font:16px sans-serif;padding:24px}input{display:block;margin:8px 0;padding:6px;width:260px}"}</style>
<h1>Release plan</h1><label>Search <input id="q" name="q" aria-label="Search" value="draft notes"></label>
<label>Password <input id="pw" type="password" aria-label="Password" value=""></label><a id="go" href="/two">See the pricing</a>`);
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
  await panel.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile: false });
  const downloads = mkdtempSync(join(tmpdir(), "timon-journal-dl-"));
  cleanups.push(async () => rmSync(downloads, { recursive: true, force: true }));
  await panel.send("Page.setDownloadBehavior", { behavior: "allow", downloadPath: downloads });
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
  await until("the thread", () => panel.eval("!!document.querySelector('#lend')"));
  const pageTab = await openTab(pageUrl); // the newest tab is the one the panel lends
  await until("the page", async () => (await targets()).some((t) => t.id === pageTab.id && t.title === "Release plan"));
  const page = await attach(pageTab.webSocketDebuggerUrl);
  await panel.eval("document.querySelector('#lend').click()");
  await until("the lent tab", () => panel.eval("!document.querySelector('.lent').hidden"));
  const tabId = await panel.eval("chrome.tabs.query({}).then((tabs) => tabs.find((t) => t.url.startsWith('http://127.0.0.1') && t.title === 'Release plan')?.id)");
  // The daemon's side of a command: through the controller the panel really uses.
  let n = 0;
  const command = async (action, args = {}) => {
    await panel.eval(`import('/src/views/state.js').then((m) => m.state.lendCtl.onCommand({ id: 'c${++n}', tab: ${tabId}, action: ${JSON.stringify(action)}, args: ${JSON.stringify(args)}, deadline: Date.now() + 600000 }))`);
    return panel.eval(`window.__posts.filter((p) => p.command_id === 'c${n}').pop()`);
  };
  const field = (id) => page.eval(`document.getElementById('${id}').value`);
  const refOf = async (needle) => {
    const snap = await command("snapshot");
    return (snap.data.elements.find((l) => l.includes(needle))?.match(/\[(e\d+)\]/) ?? [])[1];
  };

  // 1. the agent types in a field that already has a value; the step shows in the frieze
  const q = await refOf('"Search"');
  check(!!q, "a snapshot gives a ref for the search field");
  check((await command("type", { ref: q, text: " + the launch plan" })).ok, "the agent typed");
  check((await field("q")).includes("launch plan"), "the page shows the typed text");
  await until("the frieze", () => panel.eval("document.querySelectorAll('.frieze .step').length >= 2"));
  await panel.send("Page.bringToFront");
  await both("history-frieze");
  check(await panel.eval("!document.querySelector('#journal').hidden"), "the History button appears");

  // 2. undo restores the earlier value
  await panel.eval("document.querySelector('#journal').click()");
  await until("the sheet", () => panel.eval("!!document.querySelector('.sheet')"));
  await both("history-sheet");
  await panel.eval("document.getElementById('journal-undo').click()");
  await until("the value is back", async () => (await field("q")) === "draft notes");
  check(true, "undo put the field's earlier value back");
  await sleep(300);
  await both("history-undone");
  await panel.eval("document.querySelector('.sheet button.icon-btn').click()");

  // 3. a password field is typed (approval card: allowed), and cannot be restored: the person is told why
  const pwRef = await refOf("input(password)");
  check(!!pwRef, "the password field has a ref");
  const pending = panel.eval(`import('/src/views/state.js').then((m) => m.state.lendCtl.onCommand({ id: 'c${++n}', tab: ${tabId}, action: 'type', args: { ref: ${JSON.stringify(pwRef)}, text: 'hunter2' }, deadline: Date.now() + 600000 }))`);
  await until("the sensitive-field approval", () => panel.eval("!!document.querySelector('.approval')"));
  await panel.eval("document.querySelector('.approval .btn.primary').click()");
  await pending;
  console.log('ok: the password field needed the person');
  await panel.eval("document.querySelector('#journal').click()");
  await until("the sheet", () => panel.eval("!!document.querySelector('.sheet')"));
  await panel.eval("document.getElementById('journal-undo').click()");
  await until("the explanation", () => panel.eval("!!document.querySelector('.sheet .notice.error:not([hidden])')"));
  check(await panel.eval("document.querySelector('.sheet .notice').textContent === chrome.i18n.getMessage('undo_field_private')"), "a password field is explained, not restored");
  check(!(await panel.eval("JSON.stringify([...document.querySelectorAll('.sheet .step-text')].map((n) => n.textContent))")).includes("hunter2"), "the typed secret is nowhere in the history");
  await both("history-cannot-undo");
  await panel.eval("document.querySelector('.sheet button.icon-btn').click()");

  // 4. a click that navigates, then undo goes back
  const go = await refOf("See the pricing");
  const clicked = await command("click", { ref: go });
  check(clicked.ok, "the agent clicked the link");
  await until("page two", async () => (await page.eval("document.title")) === "Pricing");
  await panel.eval("document.querySelector('#journal').click()");
  await panel.eval("document.getElementById('journal-undo').click()");
  await until("back on page one", async () => (await page.eval("document.title")) === "Release plan");
  check(true, "undo went back to the previous page");
  await both("history-back");

  // 5. the report: Markdown + captures, one local file
  await panel.eval("document.getElementById('journal-report').click()");
  const file = await until("the report file", async () => {
    const { readdirSync } = await import("node:fs");
    return readdirSync(downloads).find((f) => f.endsWith(".zip"));
  });
  const { readFileSync } = await import("node:fs");
  const bytes = readFileSync(join(downloads, file));
  const text = bytes.toString("latin1");
  check(text.includes("report.md") && text.includes("captures/step-"), "the report holds report.md and captures");
  check(!text.includes("hunter2"), "the report does not hold the typed secret");
  writeFileSync(join(out, `${label}-report.zip`), bytes);
  await both("history-sheet-report");

  // 6. Stop everything
  await panel.eval("document.getElementById('journal-stop').click()");
  await until("the lend ended", () => panel.eval("document.querySelector('.lent') === null || document.querySelector('.chips').hidden"));
  await until("the tab left its group", () => panel.eval("chrome.tabs.query({}).then((t) => !t.some((x) => x.groupId > 0))"));
  check(true, "the tab left its group: the lend is over");
  console.log(`captured into ${out}`);
} catch (err) {
  failed = true;
  console.error(`fail: ${err.message}`);
} finally {
  for (const fn of cleanups.reverse()) await fn().catch(() => {});
}
process.exit(failed ? 1 : 0);
