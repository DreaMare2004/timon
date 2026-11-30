// Checks and captures the Timon tab, in a throwaway Chromium profile. No npm dependency and no daemon: the daemon's
// answers come from a fixture injected in the page. It checks that Chrome's new tab page is left alone by default,
// that switching the option on turns a new tab into the Timon tab (and off again gives Chrome's page back), that the
// first paint from the local cache is fast, that the Ask field posts to the chosen agent, and that no width overflows.
//
// Usage:  CHROMIUM_BIN=/path/to/chromium node extensions/chrome/e2e/newtab.mjs <out-dir> [label]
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
if (!out) throw new Error("usage: newtab.mjs <out-dir> [label]");
const label = process.argv[3] ?? "view";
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

// ---- the fixture the panel talks to instead of a daemon ----------------------
const FIXTURE = `(() => {
  const BASE = 'http://127.0.0.1:1/api/chrome-extension';
  const real = window.fetch.bind(window);
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const now = Date.now();
  window.__answers = [];
  window.__sent = [];
  const delay = Number(localStorage.getItem('e2eDelay') || 0);
  const agents = [
    { name: 'Tim', project: 'timon', emoji: null, color: '#f0a48f', icon_url: null, role: 'main', look: { shape: 'squircle', color: '#7a4f35', eyes: 'pill', acc: 'baton' }, avatar: 'mascot' },
    { name: 'Coder', project: 'timon', emoji: null, color: '#7aa7e0', icon_url: null, role: 'coder', look: { shape: 'tri', color: '#7ed957', eyes: 'code', acc: 'coffee' }, avatar: 'mascot' },
    { name: 'Reviewer', project: 'timon', emoji: null, color: '#b494e0', icon_url: null, role: 'reviewer', look: { shape: 'gem', color: '#a35bff', eyes: 'squint', acc: 'pen' } },
  ];
  let cards = [
    { id: 'q1', kind: 'question', mission_id: 'm1', agent: 'Tim', created_at: now - 60e3, expires_at: null, message: 'Before I merge, one decision.', questions: [
      { question: 'Which branch should I merge into?', header: 'Branch', multi: false, placeholder: null, options: [{ label: 'main', description: 'The default branch' }, { label: 'release/1.2', description: null }] },
      { question: 'Anything to add to the commit message?', header: null, multi: false, placeholder: 'Optional note', options: [] } ] },
    { id: 'p1', kind: 'permission', mission_id: 'm2', agent: 'Coder', created_at: now - 30e3, expires_at: null, tool_name: 'Bash', detail: 'npm test -- extensions/chrome', choices: ['allow', 'deny'] },
    { id: 'c1', kind: 'command', mission_id: 'm3', agent: 'Reviewer', created_at: now - 10e3, expires_at: null, detail: 'sudo launchctl kickstart -k system/com.timon', note: 'Restart the daemon after the update.', project: 'timon', choices: ['allow', 'deny'] },
  ];
  window.fetch = async (url, init) => {
    const u = String(url);
    if (!u.startsWith(BASE)) return real(url, init);
    const path = u.slice(BASE.length);
    if (delay) await new Promise((r) => setTimeout(r, delay));
    if (path === '/projects') return json({ projects: [{ slug: 'timon', name: 'Timon', color: '#f0a48f', workspace: null }] });
    if (path === '/agents') return json({ agents });
    if (path === '/control') return json({
      missions: [
        { id: 'm1', agent: 'Tim', title: 'Plan the release notes', kind: 'conversation', started_at: now - 7 * 60e3, waiting: true },
        { id: 'm2', agent: 'Coder', title: 'Fix the flaky e2e test on Windows', kind: 'task', started_at: now - 65 * 60e3, waiting: true },
        { id: 'm4', agent: 'Reviewer', title: 'Review the pull request', kind: 'delegated', started_at: now - 2 * 60e3, waiting: false },
        { id: 'm5', agent: 'Tim', title: 'Answer the support inbox', kind: 'routine', started_at: now - 40 * 60e3, waiting: false },
      ],
      tasks: [
        { id: 't1', title: 'Fix the flaky e2e test on Windows', agent: 'Coder', project: 'timon', status: 'IN_PROGRESS', blocked_reason: null, updated_at: now - 1000 },
        { id: 't2', title: 'Publish the beta', agent: 'Tim', project: 'timon', status: 'BLOCKED', blocked_reason: 'Waiting for the signing key.', updated_at: now - 5000 },
        { id: 't3', title: 'Rewrite the pricing page', agent: 'Writer', project: 'site', status: 'IN_PROGRESS', blocked_reason: null, updated_at: now - 9000 },
      ],
      notifications: [
        { id: 'n1', type: 'report', urgent: false, title: 'Release notes drafted', body: 'Ready for your review in the docs folder.', mission_id: 'm1', created_at: now - 600e3 },
        { id: 'n2', type: 'alert', urgent: true, title: 'Backup failed', body: 'The disk is full.', mission_id: null, created_at: now - 3600e3 },
      ] });
    if (path.startsWith('/conversations')) return json({ conversations: [
      { id: 'k1', agent: 'Tim', title: 'Release notes', preview: '', started_at: now - 3600e3, ended_at: now - 3000e3, status: 'done' },
      { id: 'k2', agent: 'Coder', title: 'Fix the flaky e2e test on Windows', preview: '', started_at: now - 300e3, ended_at: null, status: 'running' },
      { id: 'k3', agent: 'Reviewer', title: 'Review the pull request', preview: '', started_at: now - 86400e3, ended_at: now - 86000e3, status: 'done' } ] });
    if (path === '/messages' && init?.method === 'POST') { window.__sent.push(JSON.parse(init.body)); return json({ mission_id: 'mission-new', spawned: true }); }
    if (path === '/pending') return json({ cards });
    if (path.startsWith('/pending/') && path.endsWith('/answer')) {
      const id = decodeURIComponent(path.split('/')[2]);
      window.__answers.push({ id, body: JSON.parse(init.body) });
      cards = cards.filter((c) => c.id !== id);
      return json({ ok: true });
    }
    return json({}, 404);
  };
})();`;

// ---- Chrome ------------------------------------------------------------------
const profile = mkdtempSync(join(tmpdir(), "timon-chrome-newtab-"));
cleanups.push(async () => rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }));
const port = 9722 + Math.floor(Math.random() * 400);
const browser = spawn(bin, [
  `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, `--load-extension=${extension}`,
  `--disable-extensions-except=${extension}`, "--no-first-run", "--lang=en-US", "--no-default-browser-check", "--headless=new",
  ...(process.env.CHROMIUM_NO_SANDBOX === "1" ? ["--no-sandbox"] : []), "about:blank",
], { stdio: "ignore" });
cleanups.push(() => stop(browser));
const cdp = `http://127.0.0.1:${port}`;
const targets = async () => (await fetch(`${cdp}/json/list`)).json();
const openTab = async (url) => (await fetch(`${cdp}/json/new?${encodeURIComponent(url)}`, { method: "PUT" })).json();

let failed = false;
try {
  const worker = await until("the service worker", async () => (await targets()).find((t) => t.type === "service_worker" && t.url.endsWith("/src/background.js")));
  const host = new URL(worker.url).host;
  const pageUrl = `chrome-extension://${host}/src/newtab.html`;
  const check = (cond, msg) => { if (!cond) throw new Error(msg); };
  const overflow = [];
  const close = (target) => fetch(`${cdp}/json/close/${target.id}`).catch(() => {});

  // An extension page of ours, to write the storage and to create tabs from.
  const admin = await attach((await openTab(`chrome-extension://${host}/src/sidepanel.html`)).webSocketDebuggerUrl);
  // The page can attach before the extension's APIs are there: reload it until they are.
  await until("the extension page", async () => (await admin.eval("typeof chrome !== 'undefined' && !!chrome.storage")) || (await admin.send("Page.reload"), false));
  await admin.eval(`chrome.storage.local.set({ 'timon.connection': { baseUrl: 'http://127.0.0.1:1', token: 'tcx_capture' } })`);
  const newTab = async () => {
    const before = new Set((await targets()).map((t) => t.id));
    await admin.eval("chrome.tabs.create({})");
    await sleep(1500);
    return (await targets()).find((t) => t.type === "page" && !before.has(t.id));
  };

  // Off by default: Chrome's own page stays.
  let tab = await newTab();
  check(tab && !tab.url.startsWith("chrome-extension://"), `a new tab must stay Chrome's own page by default, got ${tab?.url}`);
  console.log(`ok: with the option off, a new tab is left alone (${tab.url})`);
  await close(tab);

  // On: the new tab becomes the Timon tab, with no reload of the extension.
  await admin.eval("chrome.storage.local.set({ 'timon.newtab.enabled': true })");
  tab = await newTab();
  check(tab?.url === pageUrl, `a new tab must become the Timon tab, got ${tab?.url}`);
  console.log("ok: with the option on, a new tab opens the Timon tab");
  await close(tab);

  async function view(delay, size = { width: 1280, height: 800 }) {
    const target = await openTab(pageUrl);
    const page = await attach(target.webSocketDebuggerUrl);
    await page.send("Page.enable");
    await page.send("Emulation.setDeviceMetricsOverride", { ...size, deviceScaleFactor: 2, mobile: false });
    await page.eval(`localStorage.setItem('e2eDelay', '${delay}')`);
    await page.send("Page.addScriptToEvaluateOnNewDocument", { source: FIXTURE + `;new MutationObserver(() => { if (!window.__first && document.querySelector('.nt-agent')) window.__first = performance.now(); }).observe(document, { childList: true, subtree: true });` });
    await page.send("Page.reload");
    return { page, target };
  }
  async function shot(page, name, scheme) {
    await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: scheme }] });
    await sleep(300);
    const wide = await page.eval("document.documentElement.scrollWidth - document.documentElement.clientWidth");
    if (wide > 0) overflow.push(`${name} (${scheme}): ${wide}px`);
    const { data } = await page.send("Page.captureScreenshot", { format: "png" });
    writeFileSync(join(out, `${label}-${name}-${scheme}.png`), Buffer.from(data, "base64"));
  }

  // First visit, fast daemon: fills the cache.
  let v = await view(0);
  await until("the working agents", () => v.page.eval("document.querySelectorAll('.nt-agent').length >= 3"));
  await until("the cache", () => v.page.eval("chrome.storage.local.get('timon.newtab.cache').then((o) => !!o['timon.newtab.cache'])"));
  await close(v.target);

  // Second visit, daemon slow (1.5 s): what is on screen at once can only come from the cache.
  v = await view(1500);
  await until("the first paint", () => v.page.eval("!!window.__first"), 5000);
  const first = Math.round(await v.page.eval("window.__first"));
  console.log(`first paint of the agents from the cache: ${first} ms after navigation start`);
  check(first < 100, `the first paint must come in under 100 ms, got ${first} ms`);
  console.log("ok: the first paint is under 100 ms, before the daemon has answered");
  await close(v.target);

  v = await view(0);
  await until("the page", () => v.page.eval("document.querySelectorAll('.nt-agent').length >= 3 && document.querySelectorAll('.nt-waiting .row').length === 3"));
  check((await v.page.eval("document.querySelector('.nt-greeting').textContent")).length > 0, "a greeting is shown");
  await sleep(600);
  for (const scheme of ["dark", "light"]) await shot(v.page, "30-newtab", scheme);

  // Ask: the chosen agent, the typed text.
  await v.page.eval("const s = document.querySelector('.nt-who'); s.value = 'Coder'; s.dispatchEvent(new Event('change'))");
  await v.page.eval("const i = document.querySelector('.nt-input'); i.value = 'Run the Windows tests again'; i.dispatchEvent(new Event('input'))");
  await v.page.eval("document.querySelector('.nt-ask').requestSubmit()");
  await until("the message", () => v.page.eval("window.__sent.length === 1"));
  const sent = await v.page.eval("window.__sent[0]");
  check(sent.agent === "Coder" && sent.message === "Run the Windows tests again", `message body: ${JSON.stringify(sent)}`);
  await until("the confirmation", () => v.page.eval("document.querySelector('.nt-status button') !== null"));
  console.log("ok: the Ask field posted to the chosen agent");
  await shot(v.page, "31-newtab-asked", "dark");
  await close(v.target);

  // A narrow window (a split screen).
  v = await view(0, { width: 600, height: 800 });
  await until("the narrow page", () => v.page.eval("document.querySelectorAll('.nt-agent').length >= 3"));
  await sleep(500);
  for (const scheme of ["dark", "light"]) await shot(v.page, "32-newtab-narrow", scheme);
  await close(v.target);

  // Off again: Chrome's page comes back at once.
  await admin.eval("chrome.storage.local.set({ 'timon.newtab.enabled': false })");
  tab = await newTab();
  check(tab && !tab.url.startsWith("chrome-extension://"), `switching the option off must give Chrome's page back, got ${tab?.url}`);
  console.log("ok: with the option off again, a new tab is Chrome's own page");
  await close(tab);

  console.log(`captured into ${out} (${label})`);
  console.log(overflow.length ? `overflow:\n  ${overflow.join("\n  ")}` : "no view overflows sideways");
} catch (err) {
  failed = true;
  console.error(`fail: ${err.message}`);
} finally {
  for (const fn of cleanups.reverse()) await fn().catch(() => {});
}
process.exit(failed ? 1 : 0);
