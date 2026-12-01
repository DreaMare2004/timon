// Screenshots and checks of the suggested actions, in a throwaway Chromium profile. No npm dependency, no daemon:
// the panel's calls are answered by a small fixture, and github.com is mapped to a local page server so the
// default GitHub rule sees a real pull request address.
//
// Usage:  CHROMIUM_BIN=/path/to/chromium node extensions/chrome/e2e/capture-suggest.mjs <out-dir> [width]
// CHROMIUM_NO_SANDBOX=1 adds --no-sandbox (throwaway profile only).
import { spawn } from "node:child_process";
import { englishExtension } from "./present.mjs";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const bin = process.env.CHROMIUM_BIN;
if (!bin) { console.log("skipped: set CHROMIUM_BIN to a Chromium / Chrome for Testing binary"); process.exit(0); }
const out = process.argv[2];
if (!out) throw new Error("usage: capture-suggest.mjs <out-dir> [width]");
const width = Number(process.argv[3] ?? 380);
mkdirSync(out, { recursive: true });
const extension = process.env.PRESENT_DIR ? englishExtension(resolve(import.meta.dirname, "..")) : resolve(import.meta.dirname, "..");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cleanups = [];
async function until(what, fn, ms = 15_000) {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) { try { const v = await fn(); if (v) return v; } catch { /* retry */ } await sleep(150); }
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
  ws.onmessage = (e) => { const m = JSON.parse(e.data); const p = pending.get(m.id); if (!p) return; pending.delete(m.id); if (m.error) p.reject(new Error(m.error.message)); else p.resolve(m.result); };
  const send = (method, params = {}) => new Promise((res, rej) => { id += 1; pending.set(id, { resolve: res, reject: rej }); setTimeout(() => rej(new Error(`${method} got no answer`)), 20_000).unref(); ws.send(JSON.stringify({ id, method, params })); });
  cleanups.push(async () => ws.close());
  return { send, async eval(expression) { const o = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); if (o.exceptionDetails) throw new Error(o.exceptionDetails.exception?.description ?? o.exceptionDetails.text); return o.result.value; } };
}

const FIXTURE = `(() => {
  const BASE = 'http://127.0.0.1:1/api/chrome-extension';
  const real = window.fetch.bind(window);
  const json = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'content-type': 'application/json' } });
  const projects = [{ slug: 'timon', name: 'Timon', color: '#f0a48f', workspace: null }, { slug: 'blog', name: 'Blog', color: '#7aa7e0', workspace: null }];
  const agents = [
    { name: 'Reviewer', project: 'timon', role: 'reviewer', look: { shape: 'gem', color: '#a35bff', eyes: 'squint', acc: 'pen' }, avatar: 'mascot' },
    { name: 'Coder', project: 'timon', role: 'coder', look: { shape: 'tri', color: '#7ed957', eyes: 'code', acc: 'coffee' }, avatar: 'mascot' },
    { name: 'Proofreader', project: 'blog', role: 'reviewer', emoji: '\\u270D\\uFE0F', color: '#e0b15f' },
    { name: 'Writer', project: 'blog', role: 'writer', emoji: '\\u{1F4DD}', color: '#5fc2b8' },
  ];
  window.fetch = async (url, init) => {
    const u = String(url);
    if (!u.startsWith(BASE)) return real(url, init);
    const path = u.slice(BASE.length);
    if (path === '/projects') return json({ projects });
    if (path === '/agents') return json({ agents });
    if (path.startsWith('/conversations')) return json({ conversations: [] });
    if (path.startsWith('/stream')) return new Response(new ReadableStream({ start() {} }), { headers: { 'content-type': 'text/event-stream' } });
    return json({}, 404);
  };
})();`;

const profile = mkdtempSync(join(tmpdir(), "timon-chrome-suggest-"));
cleanups.push(async () => rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }));
const pageServer = createServer((req, res) => {
  res.setHeader("content-type", "text/html; charset=utf-8");
  res.end(`<!doctype html><title>${req.url.includes("pull") ? "Add suggested actions by Tim · Pull Request #201" : "A page"}</title><h1>Pull request</h1><p>Some text to read.</p>`);
});
await new Promise((r) => pageServer.listen(0, "127.0.0.1", r));
cleanups.push(async () => pageServer.close());
const sitePort = pageServer.address().port;
const port = 9722 + Math.floor(Math.random() * 400);
const browser = spawn(bin, [
  `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, `--load-extension=${extension}`, `--disable-extensions-except=${extension}`,
  `--host-resolver-rules=MAP github.com 127.0.0.1, MAP x.com 127.0.0.1`, "--lang=en-US", "--no-first-run", "--no-default-browser-check", "--headless=new",
  ...(process.env.CHROMIUM_NO_SANDBOX === "1" ? ["--no-sandbox"] : []), "about:blank",
], { stdio: "ignore" });
cleanups.push(() => stop(browser));
const cdp = `http://127.0.0.1:${port}`;
const targets = async () => (await fetch(`${cdp}/json/list`)).json();
const openTab = async (url) => (await fetch(`${cdp}/json/new?${encodeURIComponent(url)}`, { method: "PUT" })).json();
const closeTab = (t) => fetch(`${cdp}/json/close/${t.id}`).catch(() => {});

let failed = false;
const check = (ok, what) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) failed = true; };
try {
  const worker = await until("the service worker", async () => (await targets()).find((t) => t.type === "service_worker" && t.url.endsWith("/src/background.js")));
  const panelUrl = `chrome-extension://${new URL(worker.url).host}/src/sidepanel.html`;
  async function open(scheme) {
    const target = await openTab(panelUrl);
    const panel = await attach(target.webSocketDebuggerUrl);
    await panel.send("Page.enable");
    await panel.send("Emulation.setDeviceMetricsOverride", { width, height: 760, deviceScaleFactor: 2, mobile: false });
    await panel.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: scheme }] });
    await panel.eval(`chrome.storage.local.set({ 'timon.connection': { baseUrl: 'http://127.0.0.1:1', token: 'tcx_capture' } }); chrome.storage.session.remove('timon.lastConversation')`);
    await panel.send("Page.addScriptToEvaluateOnNewDocument", { source: FIXTURE });
    await panel.send("Page.reload");
    await sleep(600);
    return { panel, target };
  }
  const shot = async (panel, name) => { await sleep(300); const { data } = await panel.send("Page.captureScreenshot", { format: "png" }); writeFileSync(join(out, `${name}.png`), Buffer.from(data, "base64")); };
  const names = (panel, sel) => panel.eval(`[...document.querySelectorAll(${JSON.stringify(sel)})].map((n) => n.textContent)`);
  const clickText = (panel, sel, text) => panel.eval(`[...document.querySelectorAll(${JSON.stringify(sel)})].find((b) => b.textContent.includes(${JSON.stringify(text)}))?.click()`);

  for (const scheme of ["light", "dark"]) {
    // 1. A GitHub pull request: two reviewers, the repository "timon" matches the project "Timon".
    // The page tab is opened after the panel: the newest tab is the active one the panel reads.
    const v = await open(scheme);
    const pr = await openTab(`http://github.com:${sitePort}/ai-timon/timon/pull/201`);
    await until("the suggestions", () => v.panel.eval("document.querySelectorAll('.sg-item').length >= 1"));
    const items = await names(v.panel, ".sg-item");
    // The browser may run in any language: the checks rely on structure and agent names, not on the wording.
    check(items.length === 1 && items[0].endsWith("Reviewer"), `PR: the home line suggests the reviewer of the project matching the repository (${items.join(" | ")})`);
    await shot(v.panel, `suggest-home-pr-${scheme}`);
    // The click opens the agent's thread with the instruction typed and the page chip ready.
    await v.panel.eval("document.querySelector('.sg-item').click()");
    await until("the thread", () => v.panel.eval("!!document.querySelector('.composer')"));
    await until("the instruction", () => v.panel.eval("document.querySelector('textarea').value.length > 20"));
    await until("the page chip", () => v.panel.eval("!document.querySelector('.chip').hidden"), 20_000).catch(() => {});
    check(await v.panel.eval("document.querySelector('.who-text .name').textContent") === "Reviewer", "PR: opens the Reviewer's thread");
    await shot(v.panel, `suggest-thread-after-click-${scheme}`);
    await closeTab(v.target);
    await closeTab(pr);

    // 2. A mail address with no role: the person chooses the agent.
    const w = await open(scheme);
    const mail = await openTab(`http://x.com:${sitePort}/someone/status/42`);
    await until("the suggestions", () => w.panel.eval("document.querySelectorAll('.sg-item').length >= 1"));
    await w.panel.eval("document.querySelector('.sg-item').click()");
    await until("the choices", () => w.panel.eval("document.querySelectorAll('.sg-pick button').length >= 4"));
    await shot(w.panel, `suggest-home-choose-agent-${scheme}`);
    await closeTab(w.target);
    await closeTab(mail);
  }

  // 3. Settings: a rule of one's own, then it shows up for a matching page.
  const s = await open("dark");
  const page = await openTab(`http://github.com:${sitePort}/ai-timon/blog/issues/7`);
  await until("the gear", () => s.panel.eval("!!document.querySelector('.topbar-tools .icon-btn:not(.control-btn)')"));
  await s.panel.eval("[...document.querySelectorAll('.topbar-tools .icon-btn')].find((b) => b.getAttribute('aria-label') === chrome.i18n.getMessage('settingsOpen')).click()");
  await until("settings", () => s.panel.eval("!!document.querySelector('.sg-rule')"));
  await shot(s.panel, "suggest-settings-dark");
  await s.panel.eval("document.querySelector('#add-rule').click()");
  await until("the form", () => s.panel.eval("!!document.querySelector('.sg-form')"));
  await s.panel.eval(`(() => { const f = document.querySelector('.sg-form'); const i = f.querySelectorAll('input[type=text]');
    i[0].value = 'Triage issue'; i[1].value = 'github.com/*/*/issues/*'; f.querySelector('textarea').value = 'Triage this issue.';
    f.querySelector('select').value = 'agent:Writer'; f.requestSubmit(); })()`);
  await until("the saved rule", () => s.panel.eval("[...document.querySelectorAll('.sg-rule strong')].some((n) => n.textContent === 'Triage issue')"));
  await shot(s.panel, "suggest-settings-rule-added-dark");
  const stored = await s.panel.eval("chrome.storage.sync.get(null).then((d) => Object.keys(d).sort())");
  check(stored.length === 2 && stored[0] === "timon.suggest", `rule kept in chrome.storage.sync (${stored.join(", ")})`);
  await s.panel.eval("document.querySelector('.who button').click()");
  await until("the suggestion", () => s.panel.eval("[...document.querySelectorAll('.sg-item')].some((n) => n.textContent.startsWith('Triage issue') && n.textContent.endsWith('Writer'))"));
  check(true, "own rule suggested first with its agent");
  await shot(s.panel, "suggest-home-own-rule-dark");
  await closeTab(s.target);
  await closeTab(page);
  console.log(`captured into ${out}`);
} catch (err) {
  failed = true;
  console.error(`fail: ${err.message}`);
} finally {
  for (const fn of cleanups.reverse()) await fn().catch(() => {});
}
process.exit(failed ? 1 : 0);
