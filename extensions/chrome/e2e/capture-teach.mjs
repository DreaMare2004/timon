// Drives "Show Timon once" in a throwaway Chromium profile and takes its screenshots. No npm dependency, no daemon: the
// panel's calls are answered by a small fixture injected in the panel, but the recorder, the page script and the panel run
// for real against a local page, driven with trusted mouse and keyboard events (CDP Input).
//
// Usage:  CHROMIUM_BIN=/path/to/chromium node extensions/chrome/e2e/capture-teach.mjs <out-dir> [width]
// CHROMIUM_NO_SANDBOX=1 adds --no-sandbox (throwaway profile only). Prints "ok" lines for what it checked, exits 1 on a failure.
import { spawn } from "node:child_process";
import { englishExtension, hostRules, PRESENT_DIR } from "./present.mjs";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const bin = process.env.CHROMIUM_BIN;
if (!bin) { console.log("skipped: set CHROMIUM_BIN to a Chromium / Chrome for Testing binary"); process.exit(0); }
const out = process.argv[2];
if (!out) throw new Error("usage: capture-teach.mjs <out-dir> [width]");
const width = Number(process.argv[3] ?? 380);
mkdirSync(out, { recursive: true });
const extension = process.env.PRESENT_DIR ? englishExtension(resolve(import.meta.dirname, ".."), { hosts: ["shop.example"] }) : resolve(import.meta.dirname, "..");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cleanups = [];
const until = async (what, fn, ms = 15_000) => {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) { try { const v = await fn(); if (v) return v; } catch { /* retry */ } await sleep(150); }
  throw new Error(`timed out waiting for ${what}`);
};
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

// ---- the fixture the panel talks to instead of a daemon ----------------------
const FIXTURE = `(() => {
  const BASE = 'http://127.0.0.1:1/api/chrome-extension';
  const real = window.fetch.bind(window);
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  window.__posted = [];
  const projects = [{ slug: 'timon', name: 'Timon', color: '#f0a48f', workspace: null }];
  const agents = [{ name: 'Coder', project: 'timon', emoji: '\\u{1F4BB}', color: '#7aa7e0', icon_url: null }, { name: 'Tim', project: 'timon', emoji: '\\u{1F9AB}', color: '#f0a48f', icon_url: null }];
  // Chrome asks for a site's permission in a prompt a headless browser cannot answer; the loopback pages here are already granted.
  chrome.permissions.request = async () => true;
  window.fetch = async (url, init = {}) => {
    const u = String(url);
    if (!u.startsWith(BASE)) return real(url, init);
    const path = u.slice(BASE.length);
    const method = init.method || 'GET';
    if (path === '/projects') return json({ projects });
    if (path === '/agents') return json({ agents });
    if (path.startsWith('/conversations')) return json({ conversations: [] });
    if (path === '/watches') return json({ watches: [] });
    if (path === '/skills' && method === 'POST') {
      const body = JSON.parse(init.body);
      window.__posted.push(body);
      return json({ skill: { id: 'chrome-login-to-the-shop', agent: body.agent, steps: body.steps.length, routine: body.routine ? { id: 'r1' } : null } }, 201);
    }
    return json({}, 404);
  };
})();`;

const SHOP = `<!doctype html><html><head><meta charset="utf-8"><title>Shop - Sign in</title>
<style>body{font:16px system-ui;margin:0;background:#f6f4f0;color:#222}header{background:#222;color:#fff;padding:14px 24px}main{max-width:420px;margin:24px auto;padding:0 24px;display:grid;gap:12px}
label{display:grid;gap:4px;font-weight:600}input,select{font:inherit;padding:8px;border:1px solid #bbb;border-radius:6px}button{font:inherit;padding:10px;border:0;border-radius:6px;background:#b3361b;color:#fff;cursor:pointer}.tall{height:1600px}</style></head>
<body><header>Shop</header><main><h1>Sign in</h1>
<form onsubmit="event.preventDefault(); history.pushState({}, '', '/account'); document.querySelector('h1').textContent = 'Your account'">
<label>Email<input id="email" name="email" type="email" autocomplete="username"></label>
<label>Password<input id="pw" name="password" type="password" autocomplete="current-password"></label>
<label>Country<select id="country" name="country"><option>France</option><option>Portugal</option></select></label>
<button id="go" type="submit">Sign in</button></form><div class="tall"></div></main></body></html>`;

const profile = mkdtempSync(join(tmpdir(), "timon-chrome-teach-"));
cleanups.push(async () => rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }));
const port = 9722 + Math.floor(Math.random() * 400);
const pageServer = createServer((_req, res) => { res.setHeader("content-type", "text/html; charset=utf-8"); res.end(SHOP); });
await new Promise((r) => pageServer.listen(0, "127.0.0.1", r));
cleanups.push(async () => pageServer.close());
const pageUrl = PRESENT_DIR ? "http://shop.example/" : `http://127.0.0.1:${pageServer.address().port}/`;

const browser = spawn(bin, [
  `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, `--load-extension=${extension}`,
  `--disable-extensions-except=${extension}`, ...hostRules({ "shop.example": pageServer.address().port }), "--no-first-run", "--no-default-browser-check", "--headless=new", `--lang=${process.env.CAPTURE_LANG ?? "en-US"}`,
  ...(process.env.CHROMIUM_NO_SANDBOX === "1" ? ["--no-sandbox"] : []), "about:blank",
], { stdio: "ignore" });
cleanups.push(() => stop(browser));
const cdp = `http://127.0.0.1:${port}`;
const targets = async () => (await fetch(`${cdp}/json/list`)).json();
const openTab = async (url) => (await fetch(`${cdp}/json/new?${encodeURIComponent(url)}`, { method: "PUT" })).json();
const closeTab = (t) => fetch(`${cdp}/json/close/${t.id}`).catch(() => {});

let failed = false;
let lastPanel = null;
const check = (label, ok, detail = "") => { if (!ok) { failed = true; console.error(`FAIL ${label} ${detail}`); } else console.log(`ok   ${label}`); };
const SECRET = "hunter2-SECRET";
try {
  const worker = await until("the service worker", async () => (await targets()).find((t) => t.type === "service_worker" && t.url.endsWith("/src/background.js")));
  const panelUrl = `chrome-extension://${new URL(worker.url).host}/src/sidepanel.html`;

  async function open(extra = "") {
    const target = await openTab(panelUrl);
    const panel = await attach(target.webSocketDebuggerUrl);
    await panel.send("Page.enable");
    await panel.send("Emulation.setDeviceMetricsOverride", { width, height: 780, deviceScaleFactor: 2, mobile: false });
    await panel.eval(`chrome.storage.local.set({ 'timon.connection': { baseUrl: 'http://127.0.0.1:1', token: 'tcx_capture' } }); chrome.storage.session.remove('timon.lastConversation'); ${extra}`);
    await panel.send("Page.addScriptToEvaluateOnNewDocument", { source: FIXTURE });
    await panel.send("Page.reload");
    await sleep(600);
    lastPanel = panel;
    return { panel, target };
  }
  async function shot(panel, name, scheme) {
    await panel.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: scheme }] });
    await sleep(250);
    const wide = await panel.eval("document.documentElement.scrollWidth - document.documentElement.clientWidth");
    check(`${name} (${scheme}) does not overflow sideways`, wide <= 0, `${wide}px`);
    const { data } = await panel.send("Page.captureScreenshot", { format: "png" });
    writeFileSync(join(out, `E-${name}-${scheme}.png`), Buffer.from(data, "base64"));
  }
  const both = async (panel, name) => { await shot(panel, name, "light"); await shot(panel, name, "dark"); };

  // The panel speaks the browser's language (macOS ignores --lang): texts are read from its own messages.
  const msg = (panel, key, ...subs) => panel.eval(`chrome.i18n.getMessage(${JSON.stringify(key)}, ${JSON.stringify(subs)})`);
  const v = await open();
  const T = Object.fromEntries(await Promise.all(["teachEntry", "teachSave", "teachAddWait", "teachMakeRoutine", "teachAskValue", "teachPrivateField", "teachLendAndReplay"].map(async (k) => [k, await msg(v.panel, k)])));
  const has = (text) => `document.body.innerText.includes(${JSON.stringify(text)})`;
  await until("the home", () => v.panel.eval("document.querySelectorAll('button.row').length > 1"));
  const shop = await openTab(pageUrl); // the newest tab is the active one the panel reads
  await until("the page", async () => (await targets()).some((t) => t.id === shop.id && t.title.startsWith("Shop")));
  // "Show Timon once" lives in the page actions menu of the home (the "+" button), not in the library.
  await v.panel.eval("document.querySelector('#page-actions').click()");
  await v.panel.eval("document.querySelector('#teach-page').click()");
  await until("the intro", () => v.panel.eval("!!document.querySelector('.teach .btn.primary')"));
  check("the intro says secrets are never read", (await v.panel.eval("document.querySelector('.teach').textContent")).includes(await msg(v.panel, "teachPrivacy")));
  await both(v.panel, "01-teach-intro");

  // Record: real mouse and keyboard on the page.
  await v.panel.eval("document.querySelector('.teach .btn.primary').click()");
  await until("the recording", () => v.panel.eval("!!document.querySelector('.teach-rec')"));
  await sleep(700); // the page script is injected
  const page = await attach(shop.webSocketDebuggerUrl);
  const center = (sel) => page.eval(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  const tap = async (sel) => {
    const at = await center(sel);
    await page.send("Input.dispatchMouseEvent", { type: "mousePressed", button: "left", clickCount: 1, ...at });
    await page.send("Input.dispatchMouseEvent", { type: "mouseReleased", button: "left", clickCount: 1, ...at });
  };
  await tap("#email");
  await page.send("Input.insertText", { text: "me@example.com" });
  await tap("#pw");
  await page.send("Input.insertText", { text: SECRET });
  await page.eval("(() => { const s = document.querySelector('#country'); s.value = 'Portugal'; s.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await tap("#go");
  await sleep(500);
  const lines = () => v.panel.eval("[...document.querySelectorAll('.teach-line')].map((n) => n.textContent)");
  const live = await until("the steps", async () => { const l = await lines(); return l.length >= 4 ? l : null; });
  console.log("recorded:", JSON.stringify(live));
  check("typing the email is one step", live.filter((l) => l.includes("me@example.com")).length === 1, JSON.stringify(live));
  check("the password is a step that asks for a value", live.some((l) => l.includes("{password}")), JSON.stringify(live));
  check("the secret was never read: it is nowhere in the panel", !(await v.panel.eval("document.body.innerText")).includes(SECRET));
  check("choosing in the list is a step", live.some((l) => l.includes("Portugal")), JSON.stringify(live));
  await both(v.panel, "02-teach-recording");

  // Stop and fix the steps.
  await v.panel.eval("document.querySelector('.teach-rec ~ .actions .btn.primary').click()");
  await until("the review", () => v.panel.eval("!!document.querySelector('.teach-step.edit')"));
  check("a private field is locked to a variable", await v.panel.eval(`(() => { const r = [...document.querySelectorAll('.teach-step.edit')].find((x) => x.textContent.includes(${JSON.stringify(T.teachPrivateField)})); const c = r?.querySelector('input[type=checkbox]'); return !!c && c.disabled && c.checked; })()`));
  // The email becomes a value to ask for, a step is renamed, a wait is added, the journey is named and made a routine.
  await v.panel.eval(`[...document.querySelectorAll('.teach-step.edit')].find((x) => x.textContent.includes(${JSON.stringify(T.teachAskValue)})).querySelector('input[type=checkbox]').click()`);
  await v.panel.eval("(() => { const i = document.querySelectorAll('.teach-step.edit')[0].querySelector('input[type=text]'); i.value = 'Open the sign-in form'; i.dispatchEvent(new Event('change')); })()");
  await v.panel.eval(`[...document.querySelectorAll('.teach .btn.tool')].find((b) => b.textContent.includes(${JSON.stringify(T.teachAddWait)})).click()`);
  await sleep(200);
  await v.panel.eval("(() => { const n = document.querySelector('.teach > label input[type=text]'); n.value = 'Login to the shop'; })()");
  await v.panel.eval(`[...document.querySelectorAll('.teach .choice')].find((x) => x.textContent.includes(${JSON.stringify(T.teachMakeRoutine)})).querySelector('input').click()`);
  await both(v.panel, "03-teach-review");
  check("the review shows no secret either", !(await v.panel.eval("document.body.innerText")).includes(SECRET));

  await v.panel.eval(`[...document.querySelectorAll('.teach .btn.primary')].find((b) => b.textContent.includes(${JSON.stringify(T.teachSave)})).click()`);
  const savedText = await msg(v.panel, "teachSaved", "Coder");
  await until("the saved screen", () => v.panel.eval(has(savedText)));
  const posted = await v.panel.eval("window.__posted[0]");
  check("the daemon is sent the journey, not the secret", !JSON.stringify(posted).includes(SECRET), JSON.stringify(posted).slice(0, 200));
  check("both private values are variables", posted.variables.some((x) => x.name === "password") && posted.variables.length >= 2, JSON.stringify(posted.variables));
  check("the routine is sent with the time zone", posted.routine?.every === "day" && /^\d\d:\d\d$/.test(posted.routine.at) && !!posted.routine.tz, JSON.stringify(posted.routine));
  check("the edits are kept: a name, a wait", posted.steps.some((s) => s.label === "Open the sign-in form") && posted.steps.some((s) => s.kind === "wait"));
  check("the journey name and start address are sent", posted.name === "Login to the shop" && posted.start_url === pageUrl, `${posted.name} ${posted.start_url}`);
  await both(v.panel, "04-teach-saved");
  await closeTab(v.target);

  // A routine fired: the panel opens on the replay card.
  const w = await open(`chrome.storage.session.set({ 'timon.pendingAsk': { kind: 'replay', skill: 'chrome-login-to-the-shop', title: 'Login to the shop', agent: 'Coder', url: '${pageUrl}', at: Date.now() } })`);
  await until("the replay card", () => w.panel.eval(has(T.teachLendAndReplay)));
  check("the replay card names the agent and the site", (await w.panel.eval("document.querySelector('.teach').textContent")).includes("Coder"));
  await both(w.panel, "05-teach-replay-routine");
  await closeTab(w.target);
  console.log(`captured into ${out} (${width}px)`);
} catch (err) {
  failed = true;
  console.error(`fail: ${err.message}`);
  if (lastPanel) {
    console.error(await lastPanel.eval("document.body.innerText.slice(0, 800)").catch(() => "(no panel text)"));
    console.error(await lastPanel.eval("document.documentElement.outerHTML.slice(0, 700) + ' | ' + typeof window.__posted + ' ' + location.href").catch((e) => String(e)));
    console.error(await lastPanel.eval("import('./sidepanel.js').then(() => 'imports fine', (e) => String(e))").catch((e) => String(e)));
  }
} finally {
  for (const fn of cleanups.reverse()) await fn().catch(() => {});
}
process.exit(failed ? 1 : 0);
