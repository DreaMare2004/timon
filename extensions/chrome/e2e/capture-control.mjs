// Checks and captures the control room of the side panel, light and dark, in a throwaway Chromium profile.
// No npm dependency and no daemon: the daemon's answers come from a fixture injected in the page. It checks that
// a question is answered with the right body, that a permission is allowed once, that the toolbar badge follows
// the count of waiting cards, and that no view overflows the panel sideways.
//
// Usage:  CHROMIUM_BIN=/path/to/chromium node extensions/chrome/e2e/capture-control.mjs <out-dir> [label] [width]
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
if (!out) throw new Error("usage: capture-control.mjs <out-dir> [label] [width]");
const label = process.argv[3] ?? "view";
const width = Number(process.argv[4] ?? 380);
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

// ---- the fixture the panel talks to instead of a daemon ----------------------
const FIXTURE = `(() => {
  const BASE = 'http://127.0.0.1:1/api/chrome-extension';
  const real = window.fetch.bind(window);
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const now = Date.now();
  window.__answers = [];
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
    if (path === '/projects') return json({ projects: [{ slug: 'timon', name: 'Timon', color: '#f0a48f', workspace: null }] });
    if (path === '/agents') return json({ agents });
    if (path === '/control') return json({
      missions: [
        { id: 'm1', agent: 'Tim', title: 'Plan the release notes', kind: 'conversation', started_at: now - 7 * 60e3, waiting: true },
        { id: 'm2', agent: 'Coder', title: 'Fix the flaky e2e test on Windows', kind: 'task', started_at: now - 65 * 60e3, waiting: true },
        { id: 'm4', agent: 'Reviewer', title: 'Review the pull request', kind: 'delegated', started_at: now - 2 * 60e3, waiting: false },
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
const profile = mkdtempSync(join(tmpdir(), "timon-chrome-capture-"));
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
  const panelUrl = `chrome-extension://${new URL(worker.url).host}/src/sidepanel.html`;
  const overflow = [];
  const check = (cond, msg) => { if (!cond) throw new Error(msg); };

  async function open() {
    const target = await openTab(panelUrl);
    const panel = await attach(target.webSocketDebuggerUrl);
    await panel.send("Page.enable");
    await panel.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile: false });
    await panel.eval(`chrome.storage.local.set({ 'timon.connection': { baseUrl: 'http://127.0.0.1:1', token: 'tcx_capture' } });
      chrome.storage.session.remove(['timon.lastConversation', 'timon.pending'])`);
    await panel.send("Page.addScriptToEvaluateOnNewDocument", { source: FIXTURE });
    await panel.send("Page.reload");
    await sleep(600);
    return { panel, target };
  }
  async function shot(panel, name, scheme) {
    await panel.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: scheme }] });
    await sleep(250);
    const wide = await panel.eval("document.documentElement.scrollWidth - document.documentElement.clientWidth");
    const inner = await panel.eval("[...document.querySelectorAll('*')].filter((n) => n.getBoundingClientRect().right > document.documentElement.clientWidth + 1 && !n.closest('[hidden]')).slice(0, 3).map((n) => n.className || n.tagName)");
    if (wide > 0 || inner.length) overflow.push(`${name} (${scheme}): page ${wide}px, elements ${JSON.stringify(inner)}`);
    const { data } = await panel.send("Page.captureScreenshot", { format: "png" });
    writeFileSync(join(out, `${label}-${name}-${scheme}.png`), Buffer.from(data, "base64"));
  }
  const both = async (panel, name) => { await shot(panel, name, "light"); await shot(panel, name, "dark"); };
  const close = (target) => fetch(`${cdp}/json/close/${target.id}`).catch(() => {});
  const click = (panel, selector, text) => panel.eval(`[...document.querySelectorAll(${JSON.stringify(selector)})].find((b) => b.textContent.includes(${JSON.stringify(text)}))?.click()`);
  const badge = (panel) => panel.eval("chrome.action.getBadgeText({})");

  const v = await open();
  // The badge follows the count the offscreen document reports.
  await v.panel.eval("chrome.runtime.sendMessage({ type: 'pending-cards', cards: [{ id: 'q1' }, { id: 'p1' }, { id: 'c1' }] })");
  await until("the badge", async () => (await badge(v.panel)) === "3");
  console.log("ok: the toolbar badge shows 3");
  await until("the home", () => v.panel.eval("!!document.querySelector('.control-btn')"));
  await until("the header badge", () => v.panel.eval("document.querySelector('.control-btn .badge')?.textContent === '3'"));
  await v.panel.eval("document.querySelector('.control-btn').click()");
  await until("the cards", () => v.panel.eval("document.querySelectorAll('.card.ask').length === 3"));
  await sleep(400);
  await both(v.panel, "20-control-room");
  // Scrolled to the running missions, the Kanban and the notifications.
  await v.panel.eval("document.querySelector('.scroll.control').scrollTo(0, 99999)");
  await sleep(300);
  await both(v.panel, "21-control-room-below");
  await v.panel.eval("document.querySelector('.scroll.control').scrollTo(0, 0)");

  // The question: Send stays off until it is answered, then posts the answers keyed by question text.
  check(await v.panel.eval("document.querySelector('.card.ask .btn.primary').disabled"), "Send must wait for an answer");
  await click(v.panel, ".card.ask .opt", "release/1.2");
  await v.panel.eval("const i = [...document.querySelectorAll('.card.ask .ask-text')].pop(); i.value = 'Tag it too'; i.dispatchEvent(new Event('input'))");
  await sleep(200);
  await both(v.panel, "22-question-filled");
  await v.panel.eval("document.querySelector('.card.ask .btn.primary').click()");
  await until("the answer", () => v.panel.eval("window.__answers.length === 1"));
  const first = await v.panel.eval("window.__answers[0]");
  check(first.id === "q1" && first.body.decision === "allow", "the question is answered with allow");
  check(JSON.stringify(first.body.answers) === JSON.stringify({ "Which branch should I merge into?": "release/1.2", "Anything to add to the commit message?": "Tag it too" }), `answers body: ${JSON.stringify(first.body)}`);
  console.log("ok: the question was answered with the picked option and the typed text");

  // The permission: allowed once. The command: dismissed.
  await until("two cards left", () => v.panel.eval("document.querySelectorAll('.card.ask').length === 2"));
  await v.panel.eval("document.querySelector('.card.ask .btn.primary').click()");
  await until("the allow", () => v.panel.eval("window.__answers.length === 2"));
  check(JSON.stringify((await v.panel.eval("window.__answers[1]"))) === JSON.stringify({ id: "p1", body: { decision: "allow" } }), "the permission is allowed once");
  await until("one card left", () => v.panel.eval("document.querySelectorAll('.card.ask').length === 1"));
  await v.panel.eval("document.querySelector('.card.ask .btn.ghost').click()");
  await until("the dismissal", () => v.panel.eval("window.__answers.length === 3"));
  check((await v.panel.eval("window.__answers[2].body.decision")) === "deny", "the command is dismissed with deny");
  console.log("ok: a permission was allowed once and a command dismissed");
  await sleep(500);
  await both(v.panel, "23-control-room-answered");
  await v.panel.eval("chrome.runtime.sendMessage({ type: 'pending-cards', cards: [] })");
  await until("the badge clears", async () => (await badge(v.panel)) === "");
  console.log("ok: the toolbar badge clears at zero");
  await close(v.target);

  console.log(`captured into ${out} (${label}, ${width}px)`);
  console.log(overflow.length ? `overflow:\n  ${overflow.join("\n  ")}` : "no view overflows sideways");
} catch (err) {
  failed = true;
  console.error(`fail: ${err.message}`);
} finally {
  for (const fn of cleanups.reverse()) await fn().catch(() => {});
}
process.exit(failed ? 1 : 0);
