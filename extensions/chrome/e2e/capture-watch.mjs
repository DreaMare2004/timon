// Drives the "watch a page" feature in a throwaway Chromium profile and takes its screenshots. No npm dependency, no daemon:
// the panel's calls are answered by a small fixture injected in the page, but the page script, the element picker and the
// background check run for real against a local page.
//
// Usage:  CHROMIUM_BIN=/path/to/chromium node extensions/chrome/e2e/capture-watch.mjs <out-dir> [width]
// CHROMIUM_NO_SANDBOX=1 adds --no-sandbox (throwaway profile only). Prints "ok" lines for what it checked, exits 1 on a failure.
import { spawn } from "node:child_process";
import { englishExtension } from "./present.mjs";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const bin = process.env.CHROMIUM_BIN;
if (!bin) { console.log("skipped: set CHROMIUM_BIN to a Chromium / Chrome for Testing binary"); process.exit(0); }
const out = process.argv[2];
if (!out) throw new Error("usage: capture-watch.mjs <out-dir> [width]");
const width = Number(process.argv[3] ?? 380);
mkdirSync(out, { recursive: true });
const extension = process.env.PRESENT_DIR ? englishExtension(resolve(import.meta.dirname, "..")) : resolve(import.meta.dirname, "..");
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
  const now = Date.now();
  const w = (o) => ({ mode: 'daemon', target: 'page', selector: null, value: null, interval_min: 60, agent: null, paused: false, created_at: now - 86400e3, next_check_at: now + 3600e3,
    last_check_at: now - 600e3, last_excerpt: null, last_number: null, last_met: null, last_error: null, due: false, alert: { seq: 0, pending: false, at: null }, ...o });
  const seed = [
    w({ id: 'a', name: 'Trail shoes', url: 'https://shop.example/shoes', target: 'price', selector: 'span.price', condition: 'below', value: '100', interval_min: 60, last_excerpt: '$89.90', last_number: 89.9, last_met: true, alert: { seq: 1, pending: true, at: now - 300e3 } }),
    w({ id: 'b', name: 'Release notes', url: 'https://docs.example/notes', condition: 'change', interval_min: 1440, last_excerpt: 'Version 1.4 is out', last_check_at: now - 7200e3 }),
    w({ id: 'c', name: 'Concert tickets', url: 'https://tickets.example/e/42', target: 'element', selector: '#stock', condition: 'not_contains', value: 'Sold out', interval_min: 15, mode: 'browser', agent: 'Coder', last_excerpt: 'Sold out' }),
    w({ id: 'd', name: 'Flight to Lisbon', url: 'https://air.example/lis', target: 'price', selector: '.fare', condition: 'below', value: '80', paused: true, last_excerpt: '$112' }),
    w({ id: 'e', name: 'Council agenda', url: 'https://city.example/agenda', condition: 'contains', value: 'parking', last_error: 'element_not_found', last_check_at: now - 1800e3 }),
  ];
  let watches = JSON.parse(sessionStorage.getItem('capture.watches') || 'null') ?? (JSON.parse(sessionStorage.getItem('capture.scenario') || '{}').empty ? [] : seed);
  window.__posted = [];
  const projects = [{ slug: 'timon', name: 'Timon', color: '#f0a48f', workspace: null }];
  const agents = [{ name: 'Coder', project: 'timon', emoji: '\\u{1F4BB}', color: '#7aa7e0', icon_url: null }, { name: 'Tim', project: 'timon', emoji: '\\u{1F9AB}', color: '#f0a48f', icon_url: null }];
  window.fetch = async (url, init = {}) => {
    const u = String(url);
    if (!u.startsWith(BASE)) return real(url, init);
    const path = u.slice(BASE.length);
    const method = init.method || 'GET';
    const body = init.body ? JSON.parse(init.body) : null;
    if (path === '/projects') return json({ projects });
    if (path === '/agents') return json({ agents });
    if (path.startsWith('/conversations')) return json({ conversations: [] });
    if (path === '/watches' && method === 'GET') return json({ watches });
    if (path === '/watches' && method === 'POST') {
      window.__posted.push(body);
      const scn = JSON.parse(sessionStorage.getItem('capture.scenario') || '{}');
      if (scn.unreadable && body.mode === 'daemon') return json({ error: 'watch_unreadable', message: 'x', reason: 'login_required' }, 422);
      const made = w({ id: 'n' + watches.length, name: body.name, url: body.url, mode: body.mode, target: body.target, selector: body.selector ?? null, condition: body.condition, value: body.value ?? null, interval_min: body.interval_min, agent: body.agent ?? null, last_excerpt: (body.reading && body.reading.text.slice(0, 60)) || 'First reading', last_check_at: Date.now() });
      watches = [...watches, made];
      sessionStorage.setItem('capture.watches', JSON.stringify(watches));
      return json({ watch: made }, 201);
    }
    return json({}, 404);
  };
})();`;

// The presentation set is English-first: dollars and a decimal point, one price detected (no second meta copy of it).
// The checks below keep the euro page: the product reads both notations.
const EN = !!process.env.PRESENT_DIR;
const SHOP = `<!doctype html><html><head><meta charset="utf-8"><title>Trail shoes - Shop</title>${EN ? "" : '<meta property="product:price:amount" content="129.90">'}
<style>body{font:16px system-ui;margin:0;background:#f6f4f0;color:#222}header{background:#222;color:#fff;padding:14px 24px}main{max-width:560px;margin:24px auto;padding:0 24px}
.buy{display:flex;gap:16px;align-items:baseline;margin-top:16px}.price{font-size:34px;font-weight:700;color:#b3361b}.stock{color:#2a7d3f}</style></head>
<body><header>Shop</header><main><h1>Trail shoes</h1><p>Light and grippy, for the long way down.</p>
<div class="buy"><span class="price">${EN ? "$129.90" : "129,90 €"}</span><span class="stock" id="stock">In stock</span></div><p>Free shipping over ${EN ? "$50" : "50 €"}</p></main></body></html>`;

const profile = mkdtempSync(join(tmpdir(), "timon-chrome-watch-"));
cleanups.push(async () => rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }));
const port = 9722 + Math.floor(Math.random() * 400);
const browser = spawn(bin, [
  `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, `--load-extension=${extension}`,
  `--disable-extensions-except=${extension}`, "--no-first-run", "--no-default-browser-check", "--headless=new", `--lang=${process.env.CAPTURE_LANG ?? "en-US"}`,
  ...(process.env.CHROMIUM_NO_SANDBOX === "1" ? ["--no-sandbox"] : []), "about:blank",
], { stdio: "ignore" });
cleanups.push(() => stop(browser));
const cdp = `http://127.0.0.1:${port}`;
const targets = async () => (await fetch(`${cdp}/json/list`)).json();
const openTab = async (url) => (await fetch(`${cdp}/json/new?${encodeURIComponent(url)}`, { method: "PUT" })).json();
const closeTab = (t) => fetch(`${cdp}/json/close/${t.id}`).catch(() => {});

const pageServer = createServer((_req, res) => { res.setHeader("content-type", "text/html; charset=utf-8"); res.end(SHOP); });
await new Promise((r) => pageServer.listen(0, "127.0.0.1", r));
cleanups.push(async () => pageServer.close());
const pageUrl = `http://127.0.0.1:${pageServer.address().port}/`;

let failed = false;
let lastPanel = null;
const check = (label, ok, detail = "") => { if (!ok) { failed = true; console.error(`FAIL ${label} ${detail}`); } else console.log(`ok   ${label}`); };
try {
  const worker = await until("the service worker", async () => (await targets()).find((t) => t.type === "service_worker" && t.url.endsWith("/src/background.js")));
  const panelUrl = `chrome-extension://${new URL(worker.url).host}/src/sidepanel.html`;

  async function open(scenario = {}) {
    const target = await openTab(panelUrl);
    const panel = await attach(target.webSocketDebuggerUrl);
    await panel.send("Page.enable");
    await panel.send("Emulation.setDeviceMetricsOverride", { width, height: 780, deviceScaleFactor: 2, mobile: false });
    await panel.eval(`sessionStorage.clear(); sessionStorage.setItem('capture.scenario', ${JSON.stringify(JSON.stringify(scenario))});
      chrome.storage.local.set({ 'timon.connection': { baseUrl: 'http://127.0.0.1:1', token: 'tcx_capture' } }); chrome.storage.session.remove('timon.lastConversation')`);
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
    writeFileSync(join(out, `F-${name}-${scheme}.png`), Buffer.from(data, "base64"));
  }
  const both = async (panel, name) => { await shot(panel, name, "light"); await shot(panel, name, "dark"); };

  // 1. the list, with a fired watch, a paused one, an error, one read by Chrome
  let v = await open();
  await until("the home", () => v.panel.eval("document.querySelectorAll('button.row').length > 1"));
  await v.panel.eval("document.querySelector('.home-nav button:nth-child(2)').click()");
  await until("the list", () => v.panel.eval("document.querySelectorAll('.watch').length === 5"));
  await both(v.panel, "01-watch-list");
  await closeTab(v.target);

  // 2. the empty list
  v = await open({ empty: true });
  await until("the home", () => v.panel.eval("document.querySelectorAll('button.row').length > 1"));
  await v.panel.eval("document.querySelector('.home-nav button:nth-child(2)').click()");
  await until("the empty list", () => v.panel.eval("!!document.querySelector('.empty')"));
  await both(v.panel, "02-watch-empty");
  await closeTab(v.target);

  // 3. the form on a real page: the price is detected, the element is pointed at with the mouse
  v = await open();
  await until("the home", () => v.panel.eval("document.querySelectorAll('button.row').length > 1"));
  const shop = await openTab(pageUrl); // the newest tab is the active one the panel reads
  await until("the page", async () => (await targets()).some((t) => t.id === shop.id && t.title.startsWith("Trail shoes")));
  await v.panel.eval("document.querySelector('.home-nav button:nth-child(2)').click()");
  await until("the list", () => v.panel.eval("!!document.querySelector('.watch-bar button')"));
  await v.panel.eval("document.querySelector('.watch-bar button').click()");
  await until("the form", () => v.panel.eval("!!document.querySelector('.watch-form')"));
  const detected = await v.panel.eval("[...document.querySelectorAll('input[name=which]')].map((i) => i.nextSibling.textContent)");
  check("the price of the page is detected (meta and visible)", EN ? detected.includes("$129.90") : detected.includes("129.90") && detected.includes("129,90 €"), JSON.stringify(detected));
  check("the name defaults to the page title", (await v.panel.eval("document.querySelector('.watch-form input[type=text]').value")) === "Trail shoes - Shop");
  await both(v.panel, "03-watch-form");

  await v.panel.eval("document.querySelector('input[name=what][value=price]').click()");
  await v.panel.eval(`document.querySelectorAll('input[name=which]')[${EN ? 0 : 1}].click()`);
  await v.panel.eval("(() => { const c = document.querySelector('.watch-form select'); c.value = 'below'; c.dispatchEvent(new Event('change')) })()");
  await v.panel.eval("(() => { const i = document.querySelector('.watch-form input[placeholder]:not([hidden])'); i.value = '99.90'; i.dispatchEvent(new Event('input')) })()");
  await both(v.panel, "04-watch-form-price-below");

  // Pointing: the page waits for the click, which the test makes with the mouse.
  await v.panel.eval("document.querySelector('input[name=what][value=element]').click()");
  await v.panel.eval("document.querySelector('.sub .btn.tool').click()");
  await sleep(500);
  const page = await attach(shop.webSocketDebuggerUrl);
  const spot = await page.eval("(() => { const r = document.querySelector('.stock').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()");
  await page.send("Input.dispatchMouseEvent", { type: "mouseMoved", ...spot });
  await sleep(200);
  const { data: pointing } = await page.send("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(out, "F-05-pointing-at-an-element-on-the-page.png"), Buffer.from(pointing, "base64"));
  await page.send("Input.dispatchMouseEvent", { type: "mousePressed", button: "left", clickCount: 1, ...spot });
  await page.send("Input.dispatchMouseEvent", { type: "mouseReleased", button: "left", clickCount: 1, ...spot });
  await until("the picked element", () => v.panel.eval("document.querySelector('.watch-picked').textContent.includes('In stock')"));
  check("the pointed element is reported to the panel", true);
  await v.panel.eval("(() => { const c = document.querySelector('.watch-form select'); c.value = 'not_contains'; c.dispatchEvent(new Event('change')) })()");
  await v.panel.eval("(() => { const i = document.querySelector('.watch-form input[placeholder]:not([hidden])'); i.value = 'In stock'; i.dispatchEvent(new Event('input')) })()");
  await both(v.panel, "06-watch-form-element-picked");

  // The selectors the page script builds, read back by the very same script in a background tab.
  const picked = await v.panel.eval("document.querySelector('.watch-picked').textContent");
  const sel = await v.panel.eval(`(async () => { const { watchPageScript } = await import('./watch/page-script.js'); const { checkInBrowser } = await import('./watch/browser-check.js');
    const t = (await chrome.tabs.query({})).find((x) => x.url.startsWith('http://127.0.0.1') && x.title.startsWith('Trail'));
    const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: t.id }, func: watchPageScript, args: ['detect'] });
    const read = await checkInBrowser({ url: t.url, target: 'price', selector: result.prices[${EN ? 0 : 1}].selector }, chrome, { settleMs: 200 });
    const whole = await checkInBrowser({ url: t.url, target: 'page', selector: null }, chrome, { settleMs: 200 });
    return { prices: result.prices, read, whole }; })()`);
  console.log("selectors:", JSON.stringify(sel.prices));
  check("a background tab reads the price element by its selector", sel.read.text === (EN ? "$129.90" : "129,90 €"), JSON.stringify(sel.read));
  check("a background tab reads the whole page", sel.whole.text?.includes("Trail shoes Light and grippy"), JSON.stringify(sel.whole));
  const left = (await targets()).filter((x) => x.type === "page" && x.url.startsWith("http://127.0.0.1") && !x.url.startsWith("chrome-extension"));
  check("the background tab was closed", left.length === 1, `${left.length} pages left`);

  // 4. start it: daemon-read first
  await v.panel.eval("document.querySelector('input[name=what][value=price]').click()");
  await v.panel.eval(`document.querySelectorAll('input[name=which]')[${EN ? 0 : 1}].click()`);
  await v.panel.eval("(() => { const c = document.querySelector('.watch-form select'); c.value = 'below'; c.dispatchEvent(new Event('change')) })()");
  await v.panel.eval("(() => { const i = document.querySelector('.watch-form input[placeholder]:not([hidden])'); i.value = '99.90'; i.dispatchEvent(new Event('input')) })()");
  await v.panel.eval("[...document.querySelectorAll('.watch-form select')].at(-1).value = 'Coder'");
  await v.panel.eval("document.querySelector('.watch-bar .btn.primary').click()");
  await until("the list again", () => v.panel.eval("document.querySelectorAll('.watch').length === 6"));
  const posted = await v.panel.eval("window.__posted[0]");
  check("the daemon is sent a price watch", posted.mode === "daemon" && posted.target === "price" && posted.condition === "below" && posted.value === "99.9" && posted.interval_min === 60 && posted.agent === "Coder", JSON.stringify(posted));
  await both(v.panel, "07-watch-list-after-creating");
  await closeTab(v.target);

  // 5. a page Timon cannot read: the refusal offers the person's own Chrome
  await closeTab(shop);
  v = await open({ unreadable: true });
  await until("the home", () => v.panel.eval("document.querySelectorAll('button.row').length > 1"));
  const shop2 = await openTab(pageUrl);
  await until("the page", async () => (await targets()).some((t) => t.id === shop2.id && t.title.startsWith("Trail shoes")));
  await v.panel.eval("document.querySelector('.home-nav button:nth-child(2)').click()");
  await until("the list", () => v.panel.eval("!!document.querySelector('.watch-bar button')"));
  await v.panel.eval("document.querySelector('.watch-bar button').click()");
  await until("the form", () => v.panel.eval("!!document.querySelector('.watch-form')"));
  await v.panel.eval("document.querySelector('.watch-bar .btn.primary').click()");
  await until("the refusal", () => v.panel.eval("!document.querySelector('.notice.error').hidden"));
  check("the refusal switches to the person's Chrome", await v.panel.eval("document.querySelector('input[name=how][value=browser]').checked"));
  await both(v.panel, "08-watch-form-unreadable-by-timon");
  await closeTab(v.target);
  await closeTab(shop2);

  // 6. the form needs a web page
  v = await open();
  await until("the home", () => v.panel.eval("document.querySelectorAll('button.row').length > 1"));
  await v.panel.eval("document.querySelector('.home-nav button:nth-child(2)').click()");
  await until("the list", () => v.panel.eval("!!document.querySelector('.watch-bar button')"));
  await v.panel.eval("document.querySelector('.watch-bar button').click()");
  await sleep(500);
  await both(v.panel, "09-watch-form-without-a-web-page");
  await closeTab(v.target);
  console.log(`captured into ${out} (${width}px)`);
} catch (err) {
  failed = true;
  console.error(`fail: ${err.message}`);
  if (lastPanel) console.error(await lastPanel.eval("document.body.innerText.slice(0, 600)").catch(() => "(no panel text)"));
} finally {
  for (const fn of cleanups.reverse()) await fn().catch(() => {});
}
process.exit(failed ? 1 : 0);
