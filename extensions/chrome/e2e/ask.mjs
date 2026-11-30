// End-to-end check of "ask Timon without opening the panel": the selection bubble on a real page (a closed shadow
// root, driven with real mouse events), the lasso (overlay, captureVisibleTab, crop) and the ask view of the panel.
// A throwaway Chromium profile and a fake daemon in this file (nothing is started for real, no agent runs).
// No npm dependency: the Chrome DevTools Protocol over Node's built-in fetch and WebSocket.
//
// Usage:  CHROMIUM_BIN=/path/to/chromium node extensions/chrome/e2e/ask.mjs [capture-dir]
//   [capture-dir]  where screenshots go (outside the repository); none are taken without it.
// CHROMIUM_NO_SANDBOX=1 adds --no-sandbox (throwaway profile only).
//
// The test page is served from 127.0.0.1, which the manifest already holds as a host permission: turning the bubble
// on there needs no permission prompt (which a headless browser could not answer).
import { spawn } from "node:child_process";
import { englishExtension, hostRules, PRESENT_DIR, makeRenderer, snap } from "./present.mjs";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const bin = process.env.CHROMIUM_BIN;
if (!bin) {
  console.log("skipped: set CHROMIUM_BIN to a Chromium / Chrome for Testing binary");
  process.exit(0);
}
const shots = process.argv[2];
if (shots) mkdirSync(shots, { recursive: true });
const extension = process.env.PRESENT_DIR ? englishExtension(resolve(import.meta.dirname, ".."), { hosts: ["longbuild.example"] }) : resolve(import.meta.dirname, "..");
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

async function attach(wsUrl, { dom = true } = {}) {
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
  const session = {
    send,
    async eval(expression) {
      const o = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (o.exceptionDetails) throw new Error(o.exceptionDetails.exception?.description ?? o.exceptionDetails.text);
      return o.result.value;
    },
    async shot(name) {
      if (!shots) return;
      const { data } = await send("Page.captureScreenshot", { format: "png" });
      writeFileSync(join(shots, name), Buffer.from(data, "base64"));
    },
    /** A real click at the centre of the first <button> whose text is `label`, found through closed shadow roots too. */
    async clickButton(label) {
      const { nodes } = await send("DOM.getFlattenedDocument", { depth: -1, pierce: true });
      // Flattened nodes point at their parent: a button's label is the text nodes under it.
      const textOf = (n) => nodes.filter((m) => m.parentId === n.nodeId).map((m) => (m.nodeType === 3 ? m.nodeValue : textOf(m))).join("");
      const target = nodes.find((n) => n.nodeType === 1 && ["BUTTON", "DIV", "LI", "SPAN"].includes(n.nodeName) && textOf(n).trim() === label && n.nodeName !== "SPAN") ?? nodes.find((n) => n.nodeType === 1 && textOf(n).trim() === label);
      check(target, `no button "${label}"`);
      const { model } = await send("DOM.getBoxModel", { nodeId: target.nodeId });
      const [x1, y1, , , x3, y3] = model.content;
      const x = (x1 + x3) / 2, y = (y1 + y3) / 2;
      await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
      await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
      await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
    },
    /** The text of every node of the page, closed shadow roots included. */
    async allText() {
      const { nodes } = await send("DOM.getFlattenedDocument", { depth: -1, pierce: true });
      return nodes.filter((n) => n.nodeType === 3).map((n) => n.nodeValue).join("\n");
    },
  };
  if (dom) {
    await send("DOM.enable");
    await send("Page.enable");
  }
  return session;
}

// ---- the fake daemon ---------------------------------------------------------
const sent = [];
const AGENTS = [
  { name: "Tim", project: "p", emoji: "🦫", color: "#f0a48f", ...(PRESENT_DIR ? { role: "main", look: { shape: "squircle", color: "#7a4f35", eyes: "pill", acc: "baton" }, avatar: "mascot" } : {}) },
  { name: "Coder", project: "p", emoji: "💻", color: "#7aa7e0", ...(PRESENT_DIR ? { role: "coder", look: { shape: "tri", color: "#7ed957", eyes: "code", acc: "coffee" }, avatar: "mascot" } : {}) },
  { name: "Writer", project: "p", emoji: "✍️", color: "#e0b15f", ...(PRESENT_DIR ? { look: { shape: "cloud", color: "#ff8a2a", eyes: "happy", acc: "quill" }, avatar: "mascot" } : {}) },
];
// chrome.tabs.captureVisibleTab needs activeTab, which only a real click on the context menu grants (nothing here can
// click a native menu): the check swaps that one call for a DevTools screenshot of the same tab, served from here.
let capturedTab = null;
const daemon = createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  const json = (body, status = 200) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(body)); };
  let body = "";
  for await (const c of req) body += c;
  const path = url.pathname.replace("/api/chrome-extension", "");
  if (url.pathname === "/__capture") {
    const { data } = await capturedTab.send("Page.captureScreenshot", { format: "png" });
    res.writeHead(200, { "content-type": "text/plain" });
    return res.end(`data:image/png;base64,${data}`);
  }
  if (path === "/pair") return json({ token: "tcx_e2e_token_0123456789" });
  if (path === "/me") return json({ ok: true });
  if (path === "/projects") return json({ projects: [{ slug: "p", name: "Project", color: "#f0a48f", workspace: null }] });
  if (path === "/agents") return json({ agents: AGENTS });
  if (path === "/conversations") return json({ conversations: [] });
  if (path === "/history") return json({ messages: [] });
  if (path === "/messages") { sent.push(JSON.parse(body)); return json({ mission_id: "5b0f1c1e-0000-4000-8000-000000000001", spawned: true, page_attached: true }, 201); }
  if (path === "/stream") {
    res.writeHead(200, { "content-type": "text/event-stream" });
    const frame = (f) => res.write(`data: ${JSON.stringify(f)}\n\n`);
    await sleep(150);
    frame({ kind: "event_delta", type: "assistant_delta", payload: { text: "This sentence is ", mode: "append" } });
    await sleep(150);
    frame({ kind: "event_delta", type: "assistant_delta", payload: { text: "about the release plan.", mode: "append" } });
    await sleep(150);
    frame({ kind: "turn_complete", outcome: "completed" });
    return res.end();
  }
  json({}, 404);
});
await new Promise((r) => daemon.listen(0, "127.0.0.1", r));
cleanups.push(async () => daemon.close());
const base = `http://127.0.0.1:${daemon.address().port}`;

const page = createServer((_req, res) => {
  res.setHeader("content-type", "text/html; charset=utf-8");
  res.end(`<!doctype html><meta charset="utf-8"><title>Plan</title><body style="margin:0;font:19px/1.7 Georgia,serif;color:#222;background:#fbfaf8">
<header style="padding:22px 64px;border-bottom:1px solid #e6e1d8;font:600 15px -apple-system,Helvetica,sans-serif;letter-spacing:.06em;color:#8a5a3c">THE LONG BUILD · RELEASE NOTES</header>
<article style="max-width:640px;margin:36px 0 0 64px"><h1 style="font-size:38px;line-height:1.15;margin:0 0 20px">The March release plan</h1>
<p id="p">The beta ships on the eleventh, after the interface freeze, and the notes follow.</p>
${PRESENT_DIR
  ? `<p id="q">Plugins are signed by the maintainers before the beta, and a second reviewer checks every bundle that touches the network.</p>
<p>Release notes are drafted from the merged pull requests, then read by a human before they go out on the same morning.</p><p>Anything that slips past the freeze waits for the next train, which leaves in three weeks.</p>`
  : `<p id="q">Plugins are signed by the maintainers before the beta, and a second reviewer checks every bundle that touches the network.</p>
<div style="margin-top:34px;font:15px -apple-system,Helvetica,sans-serif;color:#6b6258">Your notes (private)<br><input id="pw" type="password" value="hunter2-secret" size="30" style="padding:8px;margin:6px 8px 0 0"><textarea id="ta" rows="2" cols="40" style="padding:8px;vertical-align:top;margin-top:6px">typed in a text field</textarea></div>`}</article></body>`);
});
await new Promise((r) => page.listen(0, "127.0.0.1", r));
cleanups.push(async () => page.close());
// A presentation run serves the page under its own name (see hostRules): the extension sees that host.
const siteHost = PRESENT_DIR ? "longbuild.example" : "127.0.0.1";
const pageUrl = PRESENT_DIR ? `http://${siteHost}/` : `http://127.0.0.1:${page.address().port}/`;

const profile = mkdtempSync(join(tmpdir(), "timon-chrome-ask-"));
cleanups.push(async () => rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }));
const port = 9222 + Math.floor(Math.random() * 500);
const browser = spawn(bin, [
  `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, `--load-extension=${extension}`,
  `--disable-extensions-except=${extension}`, "--no-first-run", `--lang=${process.env.CAPTURE_LANG ?? "en-US"}`, "--no-default-browser-check", "--headless=new",
  "--window-size=1100,800", "--lang=en-US", ...hostRules({ "longbuild.example": page.address().port }), ...(process.env.CHROMIUM_NO_SANDBOX === "1" ? ["--no-sandbox"] : []), "about:blank",
], { stdio: "ignore" });
cleanups.push(() => stop(browser));
const cdp = `http://127.0.0.1:${port}`;
const targets = async () => (await fetch(`${cdp}/json/list`)).json();
const openTab = async (url) => (await fetch(`${cdp}/json/new?${encodeURIComponent(url)}`, { method: "PUT" })).json();

let failed = false;
try {
  const worker = await until("the service worker", async () => (await targets()).find((t) => t.type === "service_worker" && t.url.endsWith("/src/background.js")));
  const extId = new URL(worker.url).host;
  // The browser's own language decides the labels: the check reads them in whichever one it got.
  const LABELS = { en: { Explain: "Explain", Summarize: "Summarize", Close: "Close", explainMsg: "Explain this.", summarizeMsg: "Summarize this." }, fr: { Explain: "Expliquer", Summarize: "Résumer", Close: "Fermer", explainMsg: "Explique ceci.", summarizeMsg: "Résume ceci." } };
  let L = LABELS.en;
  const sw = await attach(worker.webSocketDebuggerUrl, { dom: false });

  // Pair the panel with the fake daemon, then size it like the real side panel.
  const panelTarget = await openTab(`chrome-extension://${extId}/src/sidepanel.html`);
  const panel = await attach(panelTarget.webSocketDebuggerUrl);
  await panel.send("Emulation.setDeviceMetricsOverride", { width: 380, height: 760, deviceScaleFactor: 1, mobile: false });
  await until("the pairing form", () => panel.eval("!!document.querySelector('#code')"));
  await panel.eval(`(() => { document.querySelector('#addr').value = ${JSON.stringify(base)}; document.querySelector('#code').value = 'AAAAA-AAAAA'; document.querySelector('form').requestSubmit(); })()`);
  await until("the agent list", () => panel.eval("[...document.querySelectorAll('button.row')].some((b) => b.textContent.includes('Tim'))"));
  L = !PRESENT_DIR && (await panel.eval("chrome.i18n.getUILanguage()")).startsWith("fr") ? LABELS.fr : LABELS.en;
  step("panel paired with the fake daemon");

  // The page, opened after the panel so that it is the active tab the panel reads.
  const pageTab = await openTab(pageUrl);
  await until("the page", async () => (await targets()).some((t) => t.id === pageTab.id && t.title === "Plan"));
  const pg = await attach(pageTab.webSocketDebuggerUrl);
  capturedTab = pg;
  await pg.send("Emulation.setDeviceMetricsOverride", { width: 900, height: 600, deviceScaleFactor: 1, mobile: false });

  // 1. The bubble is off until the person turns it on for the site (the settings of the panel).
  const selectP = () => pg.eval(`(() => { const p = document.getElementById('p'); const r = document.createRange(); r.selectNodeContents(p); const s = getSelection(); s.removeAllRanges(); s.addRange(r); document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); return true; })()`);
  await selectP();
  await sleep(600);
  check(!(await pg.allText()).includes("Ask Timon") && !(await pg.eval("!!document.querySelector('timon-selection-bubble')")), "the bubble showed before it was turned on");
  step("no bubble before the person turns it on: the extension declares no content script");

  await panel.eval("document.querySelector('.topbar-tools .icon-btn:nth-last-child(2)').click()");
  await until("the settings", () => panel.eval("!!document.querySelector('.setting input')"));
  await panel.shot("D-settings.png");
  // A real click: Chrome only answers a permission request that comes from a user gesture.
  const toggle = await panel.eval(`(() => { const r = [...document.querySelectorAll('label.setting')].find((l) => l.textContent.includes(${JSON.stringify(siteHost)})).querySelector('input').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await panel.send("Input.dispatchMouseEvent", { type, x: toggle.x, y: toggle.y, button: "left", clickCount: 1 });
  await until("the site in the list", () => panel.eval("document.querySelectorAll('.site-row').length === 1"), 8_000).catch(async (e) => { throw new Error(e.message + "; panel: " + (await panel.eval("document.body.innerText")).replace(/\\s+/g, " ")); });
  step(`bubble turned on for ${siteHost} (registered for that origin alone)`);
  const registered = await sw.eval("chrome.scripting.getRegisteredContentScripts().then((l) => l.map((s) => ({ id: s.id, matches: s.matches })))");
  check(registered.length === 1 && registered[0].matches.length === 1 && registered[0].matches[0].endsWith("/*"), `registered scripts: ${JSON.stringify(registered)}`);

  // The presentation shows the recents: Writer was the last agent used, so the card starts on it.
  if (PRESENT_DIR) await panel.eval("chrome.storage.local.set({ 'timon.recentAgents': ['Writer', 'Tim'] })");
  // 2. A selection on the page brings the dot; a click opens the card; a quick instruction sends and streams the answer.
  await pg.eval("location.reload()");
  await until("the page again", () => pg.eval("document.readyState === 'complete'"));
  await sleep(500);
  await selectP();
  const dot = await until("the Timon button", async () => { const t = await pg.allText(); return (await pg.eval("!!document.querySelector('timon-selection-bubble')")) ? t : null; });
  void dot;
  await pg.shot("D-bubble-dot.png");
  const { nodes } = await pg.send("DOM.getFlattenedDocument", { depth: -1, pierce: true });
  const dotNode = nodes.find((n) => n.nodeName === "BUTTON" && n.attributes?.includes("dot"));
  check(dotNode, "no dot button in the bubble");
  const box = (await pg.send("DOM.getBoxModel", { nodeId: dotNode.nodeId })).model.content;
  const [dx, dy] = [(box[0] + box[4]) / 2, (box[1] + box[5]) / 2];
  for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await pg.send("Input.dispatchMouseEvent", { type, x: dx, y: dy, button: "left", clickCount: 1 });
  await until("the card with the quick instructions", async () => (await pg.allText()).includes(L.Summarize));
  await until("the agent list in the card", async () => (await pg.allText()).includes("Tim"), 10_000);
  await pg.shot("D-bubble-card.png");
  const present = PRESENT_DIR ? await makeRenderer({ cdpBase: cdp, attach, openTab }) : null;
  const winSnap = (name, withoutPanel = true) => present && snap({ name, panel, page: pg, title: "The March release plan · The Long Build", url: "longbuild.example/march-plan", renderer: present, withoutPanel });
  await winSnap("bubble-card");
  step("selection -> Timon button -> card with the quick instructions and the agents");
  if (!PRESENT_DIR) await pg.clickButton("Tim"); // no recent agent yet: the person picks one (the presentation run has recents)
  await pg.clickButton(L.Explain);
  await until("the answer drawn in the bubble", async () => (await pg.allText()).includes("about the release plan."));
  await pg.shot("D-bubble-answer.png");
  await winSnap("bubble-answer");
  check(sent.length === 1, `messages sent: ${sent.length}`);
  const first = sent[0];
  check(first.agent === "Tim" || AGENTS.some((a) => a.name === first.agent), `agent: ${first.agent}`);
  check(first.message === L.explainMsg && first.page_context?.selection?.startsWith("The beta ships on the eleventh"), `message: ${JSON.stringify(first).slice(0, 300)}`);
  check(first.page_context.url === pageUrl && !("text" in first.page_context), "page_context: the selection only");
  step(`message sent: "${first.message}" with the selection only (${first.page_context.selection.length} chars)`);
  await pg.clickButton(L.Close);

  if (!PRESENT_DIR) {
  // 3. What is never read: a password field, and (by default) a text field.
  await pg.eval("(() => { const f = document.getElementById('pw'); f.focus(); f.select(); document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); })()");
  await sleep(600);
  check(!(await pg.eval("!!document.querySelector('timon-selection-bubble')")), "the bubble appeared on a password field");
  await pg.eval("(() => { const f = document.getElementById('ta'); f.focus(); f.select(); document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); })()");
  await sleep(600);
  check(!(await pg.eval("!!document.querySelector('timon-selection-bubble')")), "the bubble appeared in a text field by default");
  await pg.eval("(() => { const s = getSelection(); s.selectAllChildren(document.body); document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); })()");
  await sleep(600);
  check(!(await pg.eval("!!document.querySelector('timon-selection-bubble')")), "the bubble read a selection that sweeps over a password field");
  step("no bubble on a password field, in a text field by default, or on a select-all that sweeps over a password");

  }
  await pg.eval("getSelection().removeAllRanges()"); // the select-all above must not stay on screen
  // 4. The lasso: the overlay, a drawn rectangle, the capture cropped, the ask view in the panel.
  // A service worker cannot import() a module, so the real menu code runs from an extension page (the panel): same
  // module, same chrome.* calls (executeScript, captureVisibleTab, session storage).
  await panel.eval(`(async () => {
    const { registerMenus, MENU_ZONE } = await import('/src/ask/menu.js');
    let clicked; let onMessage;
    const c = Object.create(chrome);
    c.runtime = { id: chrome.runtime.id, onInstalled: { addListener() {} }, onStartup: { addListener() {} }, onMessage: { addListener: (f) => { onMessage = f; chrome.runtime.onMessage.addListener(f); } } };
    c.contextMenus = { removeAll() {}, create() {}, onClicked: { addListener: (f) => { clicked = f; } } };
    c.tabs = { captureVisibleTab: async () => (await fetch(${JSON.stringify(base)} + '/__capture')).text() };
    registerMenus(c);
    const [tab] = await chrome.tabs.query({ url: ${JSON.stringify(pageUrl)} });
    await chrome.tabs.update(tab.id, { active: true });
    clicked({ menuItemId: MENU_ZONE, pageUrl: tab.url }, tab);
    return true;
  })()`);
  await until("the overlay", () => pg.eval("!!document.getElementById('timon-lasso')"));
  await pg.shot("D-lasso-overlay.png");
  const rect = await pg.eval("(() => { const r = document.getElementById('p').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; })()");
  const at = (type, x, y) => pg.send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1 });
  await at("mouseMoved", rect.x - 6, rect.y - 6);
  await at("mousePressed", rect.x - 6, rect.y - 6);
  await at("mouseMoved", rect.x + rect.w / 2, rect.y + rect.h / 2);
  await at("mouseMoved", rect.x + rect.w + 6, rect.y + rect.h + 6);
  await pg.shot("D-lasso-drawing.png");
  await winSnap("lasso");
  await at("mouseReleased", rect.x + rect.w + 6, rect.y + rect.h + 6);
  await until("the overlay gone", () => pg.eval("!document.getElementById('timon-lasso')"));
  const pending = await until("the captured zone waiting for the panel", () => sw.eval("chrome.storage.session.get('timon.pendingAsk').then((o) => o['timon.pendingAsk'] ?? null)"), 20_000);
  check(pending.kind === "zone" && pending.image?.media_type?.startsWith("image/"), `pending: ${JSON.stringify(pending).slice(0, 200)}`);
  const head = Buffer.from(pending.image.data.slice(0, 16), "base64");
  check(pending.image.media_type === "image/png" ? head.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])) : head[0] === 0xff, "the captured bytes are not a picture");
  step(`zone captured: ${pending.image.media_type}, ${Math.round(pending.image.data.length * 0.75 / 1024)} KB`);
  await until("the ask view in the panel", () => panel.eval("!!document.querySelector('.zone-preview')"));
  await panel.shot("D-ask-zone.png");
  if (PRESENT_DIR) await snap({ name: "ask-zone", panel });
  await panel.eval("(() => { [...document.querySelectorAll('#ask-view .row')].find((b) => b.textContent.includes('Coder')).click(); })()");
  await panel.eval(`[...document.querySelectorAll('#ask-view button')].find((b) => b.textContent.trim() === ${JSON.stringify(L.Summarize)}).click()`);
  await until("the zone message", () => sent.length === 2);
  const zone = sent[1];
  check(zone.agent === "Coder" && zone.message === L.summarizeMsg && zone.image?.media_type === pending.image.media_type && zone.image.data === pending.image.data, `zone message: ${JSON.stringify(zone).slice(0, 200)}`);
  check(!zone.page_context, "a zone carries no text");
  await until("the thread", () => panel.eval("!!document.querySelector('.thread')"));
  step("zone sent to the agent as an image, no text, and the thread opens");
  await sleep(700);
  await panel.shot("D-ask-thread.png");

  // 5. "Ask Timon" on a selection (the context menu): the ask view with the quote.
  await panel.eval(`(async () => {
    const { registerMenus, MENU_ASK } = await import('/src/ask/menu.js');
    let clicked;
    const c = Object.create(chrome);
    c.runtime = { id: chrome.runtime.id, onInstalled: { addListener() {} }, onStartup: { addListener() {} }, onMessage: { addListener() {} } };
    c.contextMenus = { removeAll() {}, create() {}, onClicked: { addListener: (f) => { clicked = f; } } };
    registerMenus(c);
    const [tab] = await chrome.tabs.query({ url: ${JSON.stringify(pageUrl)} });
    clicked({ menuItemId: MENU_ASK, pageUrl: tab.url, selectionText: 'The beta ships on the eleventh.' }, tab);
    return true;
  })()`);
  await until("the ask view with the quote", () => panel.eval("!!document.querySelector('.quote')"));
  await panel.shot("D-ask-selection.png");
  if (PRESENT_DIR) await snap({ name: "ask-selection", panel });
  step("context menu: the ask view shows the selected text");
} catch (err) {
  failed = true;
  console.error(`fail: ${err.message}`);
} finally {
  for (const fn of cleanups.reverse()) await fn().catch(() => {});
}
process.exit(failed ? 1 : 0);
