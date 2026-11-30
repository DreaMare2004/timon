// "Annotate the page" end to end, in a throwaway Chromium profile: a local page, the panel talking to a fixture
// instead of a daemon (it records the requests the panel really sends). Checks that marks (pin, frame, arrow,
// freehand) are drawn in the page and listed with their selectors, that the picture is the page with the marks,
// that a message to the coder and a code task carry them, that the project follows the address the person linked,
// and that leaving (or closing the panel) removes the layer without a trace. No npm dependency, no daemon.
//
// Usage:  CHROMIUM_BIN=/path/to/chromium node extensions/chrome/e2e/annotate.mjs [capture-dir]
// CHROMIUM_NO_SANDBOX=1 adds --no-sandbox (throwaway profile only).
import { spawn } from "node:child_process";
import { englishExtension, hostRules, siteOrigin, PRESENT_DIR, makeRenderer, pages, snap } from "./present.mjs";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const bin = process.env.CHROMIUM_BIN;
if (!bin) {
  console.log("skipped: set CHROMIUM_BIN to a Chromium / Chrome for Testing binary");
  process.exit(0);
}
const out = process.argv[2];
if (out) mkdirSync(out, { recursive: true });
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
const assert = (cond, what) => { if (!cond) throw new Error(`assertion failed: ${what}`); console.log(`ok: ${what}`); };

// The panel's daemon: records what the panel sends, in window.__sent.
const FIXTURE = `(() => {
  const BASE = 'http://127.0.0.1:1/api/chrome-extension';
  const real = window.fetch.bind(window);
  window.__sent = [];
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const agents = [
    { name: 'Site Reviewer', project: 'site', emoji: 'R', color: '#7aa7e0', icon_url: null, role: 'reviewer', look: null, avatar: null },
    { name: 'Site Coder', project: 'site', emoji: 'C', color: '#7ed957', icon_url: null, role: 'coder', look: null, avatar: null },
  ];
  window.fetch = async (url, init) => {
    const u = String(url);
    if (!u.startsWith(BASE)) return real(url, init);
    const path = u.slice(BASE.length);
    if (path === '/projects') return json({ projects: [{ slug: 'other', name: 'Other', color: '#f0a48f', workspace: null }, { slug: 'site', name: 'Site', color: '#7aa7e0', workspace: null }] });
    if (path === '/agents') return json({ agents });
    if (path.startsWith('/conversations')) return json({ conversations: [] });
    if (path.startsWith('/history')) return json({ messages: [] });
    if (path === '/messages') { window.__sent.push({ route: 'messages', body: JSON.parse(init.body) }); return json({ mission_id: 'live-1', spawned: true, page_attached: true, page_truncated: false }, 201); }
    if (path === '/tasks' && init && init.method === 'POST') { window.__sent.push({ route: 'tasks', body: JSON.parse(init.body) }); return json({ kind: 'task', id: '11111111-1111-4111-8111-111111111111', status: 'PENDING', screenshot: true, app_path: '/kanban' }, 201); }
    if (path.startsWith('/tasks')) return json({ id: 'x', status: 'PENDING' });
    if (path.startsWith('/stream')) return new Response(new ReadableStream({ start() {} }), { status: 200, headers: { 'content-type': 'text/event-stream' } });
    return json({}, 404);
  };
})();`;

const PAGE = pages.pricing();

const profile = mkdtempSync(join(tmpdir(), "timon-chrome-annotate-"));
cleanups.push(async () => rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }));
// A picture of the tab needs activeTab (granted when the person opens Timon from the toolbar icon of that tab) or
// <all_urls>. A throwaway tab opened over the debugging port gets neither, so this run loads a COPY of the extension
// with <all_urls> added: the extension itself is not changed.
const loaded = join(profile, "extension");
cpSync(extension, loaded, { recursive: true, filter: (src) => !src.includes(`${join(extension, "e2e")}`) });
const manifest = JSON.parse(readFileSync(join(loaded, "manifest.json"), "utf8"));
manifest.host_permissions.push("<all_urls>");
writeFileSync(join(loaded, "manifest.json"), JSON.stringify(manifest));
const pageServer = createServer((req, res) => {
  res.setHeader("content-type", "text/html; charset=utf-8");
  res.end(PAGE);
});
await new Promise((r) => pageServer.listen(0, "127.0.0.1", r));
cleanups.push(async () => pageServer.close());
const sitePort = pageServer.address().port;
const origin = siteOrigin("lumen.example", sitePort);
const pageUrl = `http://${origin}/`;
const port = 9722 + Math.floor(Math.random() * 400);
const browser = spawn(bin, [
  `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, `--load-extension=${loaded}`,
  `--disable-extensions-except=${loaded}`, ...hostRules({ "lumen.example": sitePort }), "--no-first-run", `--lang=${process.env.CAPTURE_LANG ?? "en-US"}`, "--no-default-browser-check", "--headless=new",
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
  const panelTab = await openTab(panelUrl);
  const panel = await attach(panelTab.webSocketDebuggerUrl);
  await panel.send("Page.enable");
  await panel.send("Emulation.setDeviceMetricsOverride", { width: 380, height: 900, deviceScaleFactor: 2, mobile: false });
  // The address is linked to a project: it is preselected, and "Other" is NOT the one that is chosen.
  await panel.eval(`chrome.storage.local.set({ 'timon.connection': { baseUrl: 'http://127.0.0.1:1', token: 'tcx_capture' }, 'timon.annotateProjects': { ${JSON.stringify(origin)}: 'site' } }); chrome.storage.session.remove('timon.lastConversation')`);
  await panel.send("Page.addScriptToEvaluateOnNewDocument", { source: FIXTURE });
  await panel.send("Page.reload");
  await until("the home", () => panel.eval("!!document.querySelector('#annotate-page')")).catch(async (e) => { throw new Error(`${e.message}: ${await panel.eval("import('./sidepanel.js').then(() => 'ok', (x) => String(x))")}`); });

  const page = await openTab(pageUrl); // the newest tab is the active one the panel reads
  const pageCdp = await attach(page.webSocketDebuggerUrl);
  await pageCdp.send("Page.enable");
  await pageCdp.send("Emulation.setDeviceMetricsOverride", { width: 800, height: 600, deviceScaleFactor: 1, mobile: false });
  await until("the page", async () => (await targets()).some((t) => t.id === page.id && t.title === "Pricing · Lumen Analytics"));
  await pageCdp.send("Page.bringToFront");
  const shot = async (target, name) => {
    if (!out) return;
    const { data } = await target.send("Page.captureScreenshot", { format: "png" });
    if (!data) throw new Error(`no picture for ${name}`);
    writeFileSync(join(out, name), Buffer.from(data, "base64"));
  };
  const layers = () => pageCdp.eval(`[...document.querySelectorAll('div')].filter((d) => d.style.zIndex === '2147483647').length`);
  const mouse = (type, x, y) => pageCdp.send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1 });
  const drag = async (from, to) => {
    await mouse("mousePressed", ...from);
    for (let i = 1; i <= 8; i += 1) await mouse("mouseMoved", from[0] + ((to[0] - from[0]) * i) / 8, from[1] + ((to[1] - from[1]) * i) / 8);
    await mouse("mouseReleased", ...to);
  };
  // The tools by position (browse, pin, frame, arrow, freehand): the labels follow the browser's language.
  const TOOLS = ["browse", "pin", "box", "arrow", "stroke"];
  const tool = (name) => panel.eval(`document.querySelectorAll('.annot-tools button')[${TOOLS.indexOf(name)}].click()`);
  const rows = () => panel.eval("document.querySelectorAll('.annot-row').length");
  const rect = (selector) => pageCdp.eval(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);

  const openAnnotate = async () => {
    await panel.eval("document.querySelector('#annotate-page').click()");
    await until("the annotate view", () => panel.eval("!!document.querySelector('.annot-tools')"));
    await until("the layer", async () => (await layers()) === 1);
  };
  await openAnnotate();
  assert((await layers()) === 1, "the layer is in the page");
  assert((await panel.eval("document.querySelector('#annot-project').value")) === "site", "the project linked to the address is preselected");
  assert((await panel.eval("document.querySelector('#annot-send').textContent")).includes("Site Coder"), "the message goes to the coder of that project, not its reviewer");

  const defaultText = await panel.eval("document.querySelector('#annot-text').value");
  // 1. A pinned comment typed in the page.
  const [bx, by] = await rect("#buy");
  await mouse("mousePressed", bx, by);
  await mouse("mouseReleased", bx, by);
  await sleep(200);
  await pageCdp.send("Input.insertText", { text: "Make this button blue" });
  await pageCdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
  await pageCdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  await until("the first comment", () => panel.eval("document.querySelector('.annot-row textarea')?.value === 'Make this button blue'"));
  assert((await panel.eval("document.querySelector('.annot-row textarea').value")) === "Make this button blue", "the comment typed in the page shows in the panel");
  assert((await panel.eval("document.querySelector('.annot-sel').textContent")) === "button#buy", "the pin carries a stable selector (the id)");

  // 2. A frame, an arrow, a freehand stroke.
  await tool("box");
  await drag([60, 90], [300, 330]);
  await pageCdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await tool("arrow");
  await drag([620, 140], [520, 200]);
  await pageCdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await tool("stroke");
  await drag([420, 400], [600, 470]);
  await pageCdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await until("four marks", async () => (await rows()) === 4);
  assert(true, "a frame, an arrow and a freehand stroke were added");
  // A comment typed in the panel reaches the mark.
  await panel.eval(`(() => { const a = document.querySelectorAll('.annot-row textarea')[1]; a.value = 'Too tight, add padding'; a.dispatchEvent(new Event('input')); })()`);
  await sleep(500);
  await tool("browse");
  await shot(pageCdp, "R-annotate-page.png");
  await panel.send("Page.bringToFront");
  await sleep(200);
  await shot(panel, "R-annotate-panel.png");
  await pageCdp.send("Page.bringToFront");

  // 3. A code task: everything attached.
  await panel.eval("document.querySelector('#annot-task').click()");
  await until("the task", () => panel.eval("window.__sent.some((s) => s.route === 'tasks')"));
  const task = (await panel.eval("window.__sent.find((s) => s.route === 'tasks')")).body;
  assert(task.type === "code" && task.project === "site", "a code task in the linked project");
  assert(task.annotations.items.length === 4 && task.annotations.url === pageUrl, "the four marks and the address are in the task");
  assert(task.annotations.items[0].selector === "button#buy" && task.annotations.items[0].comment === "Make this button blue", "the first mark has its selector and comment");
  assert(task.annotations.items[1].comment === "Too tight, add padding" && task.annotations.items[1].kind === "box", "the comment typed in the panel was sent");
  assert(/^[A-Za-z0-9+/]+=*$/.test(task.screenshot) && Buffer.from(task.screenshot, "base64").subarray(1, 4).toString() === "PNG", "the picture is attached as a PNG");
  await until("the layer is gone", async () => (await layers()) === 0);
  assert((await layers()) === 0, "sending removes the layer: no trace in the page");
  await shot(panel, "R-annotate-sent.png");

  // 4. Again, then a message to the coder with the picture.
  await panel.eval("[...document.querySelectorAll('.task-done .actions button')].pop().click()");
  await until("the layer again", async () => (await layers()) === 1);
  const [cx, cy] = await rect(".cta");
  await mouse("mousePressed", cx, cy);
  await mouse("mouseReleased", cx, cy);
  await until("one mark", async () => (await rows()) === 1);
  await pageCdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await panel.eval("document.querySelector('#annot-send').click()");
  await until("the message", () => panel.eval("window.__sent.some((s) => s.route === 'messages')"));
  const msg = (await panel.eval("window.__sent.find((s) => s.route === 'messages')")).body;
  assert(msg.agent === "Site Coder" && msg.message === defaultText && defaultText.length > 5, "the message goes to the coder with the default instruction");
  assert(msg.annotations.items.length === 1 && msg.annotations.items[0].selector.includes(".cta"), "the mark carries a class selector");
  assert(msg.image.media_type === "image/png" && msg.image.data.length > 1000, "the annotated picture is attached");
  assert(!("page_context" in msg), "no page text is read: only the marks");
  assert((await layers()) === 0, "no trace after the message either");

  // 5. Quitting leaves no trace, and neither does closing the panel.
  await panel.eval("[...document.querySelectorAll('.task-done .actions button')].pop().click()");
  await until("the layer a third time", async () => (await layers()) === 1);
  if (PRESENT_DIR) {
    // The picture of the set: three marks, all commented, none over the text (a pin on the button, a frame round the
    // Team plan, an arrow to the tagline). Built here, apart from the checks above, which keep their own marks.
    await pageCdp.send("Emulation.setDeviceMetricsOverride", { width: 1040, height: 818, deviceScaleFactor: 1, mobile: false });
    await sleep(400);
    assert((await rows()) === 0, "the set starts from a clean layer");
    await tool("pin");
    // At the right end of the button: the pin's number must not hide the label.
    const [px, py] = await pageCdp.eval(`(() => { const r = document.querySelector('#buy').getBoundingClientRect(); return [r.right - 6, r.top + 6]; })()`);
    await mouse("mousePressed", px, py);
    await mouse("mouseReleased", px, py);
    await sleep(200);
    await pageCdp.send("Input.insertText", { text: "Make this button blue" });
    await pageCdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
    await pageCdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
    await until("the pin comment", () => panel.eval("document.querySelector('.annot-row textarea')?.value === 'Make this button blue'"));
    const card = await pageCdp.eval(`(() => { const r = document.querySelectorAll('.plan')[1].getBoundingClientRect(); return [r.left - 8, r.top - 8, r.right + 8, r.bottom + 8]; })()`);
    await tool("box");
    await drag([card[0], card[1]], [card[2], card[3]]);
    await pageCdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    await until("two marks", async () => (await rows()) === 2);
    const typeInRow = (i, text) => panel.eval(`(() => { const a = document.querySelectorAll('.annot-row textarea')[${i}]; a.value = ${JSON.stringify(text)}; a.dispatchEvent(new Event('input')); })()`);
    await typeInRow(1, "Highlight this plan");
    const sub = await pageCdp.eval(`(() => { const r = document.querySelector('header p').getBoundingClientRect(); const t = document.createRange(); t.selectNodeContents(document.querySelector('header p')); const q = t.getBoundingClientRect(); return [q.right + 12, r.top + r.height / 2]; })()`);
    await tool("arrow");
    await drag([sub[0] + 230, sub[1] - 18], [sub[0], sub[1]]);
    await pageCdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    await until("three marks", async () => (await rows()) === 3);
    await typeInRow(2, "Shorter tagline");
    await sleep(500);
    // The "without a comment" note is repainted when the list changes: a throwaway mark, removed at once, refreshes it.
    await tool("stroke");
    await drag([700, 600], [760, 640]);
    await pageCdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    await until("a fourth mark", async () => (await rows()) === 4);
    await panel.eval("document.querySelectorAll('.annot-row')[3].querySelector('.icon-btn').click()");
    await until("three marks again", async () => (await rows()) === 3);
    await sleep(300);
    await tool("browse");
    const renderer = await makeRenderer({ cdpBase: cdp, attach, openTab });
    await snap({ name: "annotate", panel, page: pageCdp, title: "Pricing · Lumen Analytics", url: "lumen.example/pricing", renderer });
    await renderer.close();
    await pageCdp.send("Emulation.setDeviceMetricsOverride", { width: 800, height: 600, deviceScaleFactor: 1, mobile: false });
    await pageCdp.send("Page.bringToFront"); // the panel tab was in front: the page must be the active tab again
  }
  await panel.eval("document.querySelector('.annot-form .btn.ghost').click()");
  await until("quit", async () => (await layers()) === 0);
  assert(true, "quitting removes the layer");
  await panel.eval("document.querySelector('#annotate-page').click()");
  await until("the layer a fourth time", async () => (await layers()) === 1);
  await fetch(`${cdp}/json/close/${panelTab.id}`);
  await until("the panel closing", async () => (await layers()) === 0);
  assert(true, "closing the panel removes the layer");
  console.log("e2e passed");
} catch (err) {
  failed = true;
  console.error(`fail: ${err.message}`);
} finally {
  for (const fn of cleanups.reverse()) await fn().catch(() => {});
}
process.exit(failed ? 1 : 0);
