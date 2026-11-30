// Takes one screenshot of every view of the side panel, light and dark, in a throwaway Chromium profile.
// No npm dependency and no daemon: the panel's calls to the daemon are answered by a fixture injected in the
// page, so the views always show the same people, agents and messages.
//
// Usage:  CHROMIUM_BIN=/path/to/chromium node extensions/chrome/e2e/capture-views.mjs <out-dir> [label] [width]
//   <out-dir>  where the PNG files go (outside the repository: they are review material, not source)
//   [label]    prefix of the file names, e.g. "before" or "after" (default "view")
//   [width]    CSS width of the panel, 320 to 420 (default 380)
// Also prints, per view, whether anything overflows the panel sideways.
// CHROMIUM_NO_SANDBOX=1 adds --no-sandbox (throwaway profile only).
import { spawn } from "node:child_process";
import { englishExtension, hostRules, PRESENT_DIR, makeRenderer, pages, snap } from "./present.mjs";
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
if (!out) throw new Error("usage: capture-views.mjs <out-dir> [label] [width]");
const label = process.argv[3] ?? "view";
const width = Number(process.argv[4] ?? 380);
const height = 760;
mkdirSync(out, { recursive: true });
const extension = process.env.PRESENT_DIR ? englishExtension(resolve(import.meta.dirname, ".."), { hosts: ["stride.example", "forge.example"] }) : resolve(import.meta.dirname, "..");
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
  const BASE = 'http://127.0.0.1:3000/api/chrome-extension';
  const scn = JSON.parse(sessionStorage.getItem('capture.scenario') || '{}');
  const real = window.fetch.bind(window);
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const now = Date.now();
  const projects = [
    { slug: 'timon', name: 'Timon', color: '#f0a48f', workspace: { slug: 'prod', name: 'Product', color: '#f0a48f' } },
    { slug: 'site', name: 'Website', color: '#7aa7e0', workspace: { slug: 'prod', name: 'Product', color: '#f0a48f' } },
    { slug: 'ops', name: 'Operations', color: '#7dd28a', workspace: { slug: 'run', name: 'Run', color: '#7dd28a' } },
    { slug: 'misc', name: 'Notes', color: '#b494e0', workspace: null },
  ];
  const agents = [
    { name: 'Tim', project: 'timon', emoji: '\\u{1F9AB}', color: '#f0a48f', icon_url: null, role: 'main', look: { shape: 'squircle', color: '#7a4f35', eyes: 'pill', acc: 'baton' }, avatar: 'mascot' },
    { name: 'Coder', project: 'timon', emoji: '\\u{1F4BB}', color: '#7aa7e0', icon_url: null, role: 'coder', look: { shape: 'tri', color: '#7ed957', eyes: 'code', acc: 'coffee' }, avatar: 'mascot' },
    { name: 'Reviewer', project: 'timon', emoji: null, color: '#b494e0', icon_url: null, role: 'reviewer', look: { shape: 'gem', color: '#a35bff', eyes: 'squint', acc: 'pen' } },
    { name: 'Writer', project: 'site', emoji: '\\u270D\\uFE0F', color: '#e0b15f', icon_url: null, look: { shape: 'cloud', color: '#ff8a2a', eyes: 'happy', acc: 'quill' }, avatar: 'mascot' },
    { name: 'Designer', project: 'site', emoji: null, color: '#5fc2b8', icon_url: '/icon.svg' },
    { name: 'Watcher', project: 'ops', emoji: '\\u{1F440}', color: '#7dd28a', icon_url: null },
    { name: 'Scribe', project: 'misc', emoji: '\\u{1F4DD}', color: null, icon_url: null },
  ];
  const conversations = [
    { id: 'c1', agent: 'Tim', title: 'Plan the release notes', started_at: now - 3 * 60e3, ended_at: null, status: 'running' },
    { id: 'c2', agent: 'Coder', title: 'Fix the flaky e2e test on Windows', started_at: now - 2 * 3600e3, ended_at: now - 2 * 3600e3 + 60e3, status: 'done' },
    { id: 'c3', agent: 'Writer', title: 'Draft of the pricing page, second pass with the new tone of voice', started_at: now - 30 * 3600e3, ended_at: now - 29 * 3600e3, status: 'done' },
    { id: 'c4', agent: 'Watcher', preview: 'Disk usage report', started_at: now - 5 * 86400e3, ended_at: now - 5 * 86400e3, status: 'done' },
  ];
  const history = [
    { role: 'user', text: 'Can you summarise this page and tell me what to check before buying?', page_attached: true },
    { role: 'assistant', text: "Here is the short version.\\n\\n## What the page says\\n\\nThe **Atlas Trail Runner** is a *trail shoe* at **$139** (it was $165), with three things worth knowing:\\n\\n1. A rock plate and 6 mm lugs for grip\\n2. 268 g in size 43, with a 6 mm drop\\n3. Free returns within 60 days\\n\\n### Before you buy\\n\\n- It is not waterproof: the Gore-Tex version costs $20 more\\n- Sizes run about half a size small, according to the reviews\\n\\n> Reviewers love the grip; a few find the mesh too thin.\\n\\n\`\`\`\\nsize 43  =  EU 43  =  US 9.5\\n\`\`\`\\n\\nSee [the size guide](https://stride.example/size-guide) for the details." },
    { role: 'user', text: 'Thanks. Draft a short comparison with the Ridge Pro 2.' },
    { role: 'assistant', text: 'Done: a first draft is ready for your review.' },
  ];
  const sse = (frames, hold) => {
    const enc = new TextEncoder();
    return new Response(new ReadableStream({ async start(c) {
      for (const f of frames) { c.enqueue(enc.encode((f.event ? 'event: ' + f.event + '\\n' : '') + 'data: ' + JSON.stringify(f.data ?? f) + '\\n\\n')); await new Promise((r) => setTimeout(r, 30)); }
      if (!hold) c.close();
    } }), { status: 200, headers: { 'content-type': 'text/event-stream' } });
  };
  window.fetch = async (url, init) => {
    const u = String(url);
    if (u.startsWith('http://127.0.0.1:3000/icon.svg')) return new Response('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#5fc2b8"/><circle cx="5" cy="5" r="3" fill="#fff"/></svg>', { headers: { 'content-type': 'image/svg+xml' } });
    if (!u.startsWith(BASE)) return real(url, init);
    if (scn.unreachable) throw new TypeError('Failed to fetch');
    const path = u.slice(BASE.length);
    if (path === '/pair') return json({ error: 'bad_code' }, 401);
    if (path === '/projects') return json({ projects: scn.noAgents ? [] : projects });
    if (path === '/agents') return json({ agents: scn.noAgents ? [] : agents });
    if (path.startsWith('/conversations')) {
      const who = new URL(u).searchParams.get('agent');
      const rows = scn.noConversations ? [] : conversations.filter((c) => !who || c.agent === who);
      return json({ conversations: who && scn.freshAgent ? [] : rows });
    }
    if (path.startsWith('/history')) return json({ messages: history });
    if (path === '/messages') {
      if (scn.sendFails) return json({ error: 'spawn_not_allowed', message: 'This agent is limited to read-only missions.' }, 403);
      return json({ mission_id: 'live-1', spawned: true, page_attached: true, page_truncated: false }, 201);
    }
    if (path.startsWith('/stream')) {
      // Per scenario: what the agent is doing while the panel watches (the mascot and the status line follow it).
      const at = Date.now() + 5000;
      const tool = (name) => ({ kind: 'event', type: 'assistant', timestamp: at, payload: { message: { content: [{ type: 'tool_use', name }] } } });
      const phases = { working: [tool('Bash')], waiting: [tool('mcp__timon_ask__question')], done: [{ kind: 'event_delta', type: 'assistant_delta', payload: { text: 'All done.', mode: 'append' } }, { kind: 'event', type: 'assistant', timestamp: at, payload: { message: { content: [{ type: 'text', text: 'All done.' }] } } }, { kind: 'turn_complete', outcome: 'completed' }] };
      if (scn.phase && phases[scn.phase]) return sse(phases[scn.phase], true);
      if (scn.compare) {
        const text = 'Here is how the three shoes compare.\\n\\n| | Atlas Trail Runner | Ridge Pro 2 | Lumen Road Racer |\\n|---|---|---|---|\\n| Price | $139 | $159 | $129 |\\n| Weight | 268 g | 285 g | 231 g |\\n| Drop | 6 mm | 8 mm | 4 mm |\\n| Best for | Mixed trails | Mountain races | Fast days on tarmac |\\n| Waterproof | No | Yes | No |\\n\\n**My pick:** the Atlas for mixed terrain. It is the best balance of weight and grip, and $20 under the Ridge.';
        return sse([{ kind: 'event', type: 'assistant', timestamp: Date.now() + 5000, payload: { message: { content: [{ type: 'text', text }] } } }, { kind: 'turn_complete', outcome: 'completed' }]);
      }
      const frames = scn.quiet ? [] : [{ kind: 'event_delta', type: 'assistant_delta', payload: { text: 'Looking at the page now. The Atlas Trail Runner has ', mode: 'append' } }];
      if (scn.command) frames.push({ event: 'client-browser-command', data: { id: 'cmd1', tab: window.__lentTab, action: 'scroll', args: {}, deadline: Date.now() + 600000 } });
      return sse(frames, true);
    }
    if (path === '/tasks' && init?.method === 'POST') {
      if (scn.taskRefused) return json({ error: 'forbidden', code: 'permission_denied' }, 403);
      const sent = JSON.parse(init.body);
      window.__taskBody = sent;
      return json({ kind: sent.idea_only ? 'idea' : 'task', id: 'task-1', status: 'PENDING', screenshot: !!sent.screenshot, app_path: '/kanban' }, 201);
    }
    if (path.startsWith('/tasks?')) return json({ id: 'task-1', title: 'x', status: 'IN_PROGRESS', project: 'timon', agent: 'Coder' });
    if (path.startsWith('/clips')) {
      // Kept pages: a small store that lives as long as the page, so keeping and deleting show up in the list.
      const kept = (window.__clips ||= [
        { id: 'k1', title: 'Atlas Trail Runner · Stride', url: 'https://stride.example/atlas', excerpt: 'Rock plate, 6 mm lugs, 268 g. Free returns within 60 days.', note: 'compare with the Ridge before Friday', project: 'timon', created_at: now - 2 * 3600e3 },
        { id: 'k2', title: 'How plugins are signed', url: 'https://docs.example.org/signing', excerpt: 'Plugins carry an Ed25519 signature checked at install.', note: '', project: null, created_at: now - 30 * 3600e3 },
        { id: 'k3', title: 'Resume of the board meeting', url: 'https://example.net/board', excerpt: '', note: 'the pricing decision is on page 3', project: 'site', created_at: now - 4 * 86400e3 },
      ]);
      if ((init?.method ?? 'GET') === 'POST') { const b = JSON.parse(init.body); const c = { id: 'k' + (kept.length + 1), excerpt: '', note: '', project: null, created_at: Date.now(), ...b }; kept.unshift(c); return json({ clip: c }, 201); }
      if (init?.method === 'DELETE') { const i = kept.findIndex((c) => path.endsWith('/' + c.id)); if (i >= 0) kept.splice(i, 1); return json({ ok: true }); }
      const q = (new URL(u).searchParams.get('q') || '').toLowerCase();
      return json({ clips: scn.noClips ? [] : kept.filter((c) => !q || q.split(/\\s+/).every((w) => (c.title + c.note + c.url + c.excerpt).toLowerCase().includes(w))) });
    }
    if (path.startsWith('/tabs/')) return json({ ok: true });
    return json({}, 404);
  };
})();`;

// ---- Chrome ------------------------------------------------------------------
const profile = mkdtempSync(join(tmpdir(), "timon-chrome-capture-"));
cleanups.push(async () => rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }));
const port = 9722 + Math.floor(Math.random() * 400);
const PRODUCTS = { "/": ["Atlas Trail Runner", 139, 268], "/ridge": ["Ridge Pro 2", 159, 285], "/lumen": ["Lumen Road Racer", 129, 231] };
const pageServer = createServer((req, res) => {
  res.setHeader("content-type", "text/html; charset=utf-8");
  res.end(pages.product(...(PRODUCTS[new URL(req.url, "http://x").pathname] ?? PRODUCTS["/"])));
});
await new Promise((r) => pageServer.listen(0, "127.0.0.1", r));
cleanups.push(async () => pageServer.close());
const pageUrl = PRESENT_DIR ? "http://stride.example/" : `http://127.0.0.1:${pageServer.address().port}/`;
const pageOrigin = PRESENT_DIR ? "http://stride.example" : "http://127.0.0.1";
// The "issue" page of the task form: a forge address in the presentation run (see hostRules).
const issuePage = createServer((_req, res) => {
  res.setHeader("content-type", "text/html; charset=utf-8");
  res.end("<!doctype html><title>Crash on save · Issue 7 · acme/timon</title><body style='font:20px sans-serif;padding:24px'><h1>Crash on save</h1><p id=s>Saving a draft twice in a row throws a TypeError.</p>");
});
await new Promise((r) => issuePage.listen(0, "127.0.0.1", r));
cleanups.push(async () => issuePage.close());

const browser = spawn(bin, [
  `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, `--load-extension=${extension}`,
  `--disable-extensions-except=${extension}`, ...hostRules({ "stride.example": pageServer.address().port, "forge.example": issuePage.address().port }), "--no-first-run", `--lang=${process.env.CAPTURE_LANG ?? "en-US"}`, "--no-default-browser-check", "--headless=new",
  ...(process.env.CHROMIUM_NO_SANDBOX === "1" ? ["--no-sandbox"] : []), "about:blank",
], { stdio: "ignore" });
cleanups.push(() => stop(browser));
const cdp = `http://127.0.0.1:${port}`;
const targets = async () => (await fetch(`${cdp}/json/list`)).json();
const openTab = async (url) => (await fetch(`${cdp}/json/new?${encodeURIComponent(url)}`, { method: "PUT" })).json();

let failed = false;
let renderer = null;
const win = async (opts) => { if (!PRESENT_DIR) return; renderer ??= await makeRenderer({ cdpBase: cdp, attach, openTab }); await snap({ renderer, ...opts }); };
try {
  const worker = await until("the service worker", async () => (await targets()).find((t) => t.type === "service_worker" && t.url.endsWith("/src/background.js")));
  const panelUrl = `chrome-extension://${new URL(worker.url).host}/src/sidepanel.html`;
  const overflow = [];

  async function open(scenario, { paired = true } = {}) {
    const target = await openTab(panelUrl);
    const panel = await attach(target.webSocketDebuggerUrl);
    await panel.send("Page.enable");
    await panel.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile: false });
    await panel.eval(`sessionStorage.setItem('capture.scenario', ${JSON.stringify(JSON.stringify(scenario))});
      ${paired ? "chrome.storage.local.set({ 'timon.connection': { baseUrl: 'http://127.0.0.1:3000', token: 'tcx_capture' } })" : "chrome.storage.local.remove('timon.connection')"};
      chrome.storage.session.remove('timon.lastConversation')`);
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
  const clickText = (panel, selector, text) => panel.eval(`[...document.querySelectorAll(${JSON.stringify(selector)})].find((b) => b.textContent.includes(${JSON.stringify(text)}))?.click()`);

  // 1. pairing, then a refused pairing
  let v = await open({}, { paired: false });
  await until("the form", () => v.panel.eval("!!document.querySelector('#code')"));
  await both(v.panel, "01-pairing");
  await v.panel.eval("document.querySelector('#addr').value = 'http://127.0.0.1:3000'; document.querySelector('#code').value = 'wrong'; document.querySelector('form').requestSubmit()");
  await until("the error", () => v.panel.eval("!!document.querySelector('.notice.error:not([hidden])')"));
  await both(v.panel, "02-pairing-refused");
  await close(v.target);

  // 2. home, then a search
  v = await open({});
  await until("the home", () => v.panel.eval("document.querySelectorAll('button.row').length > 5"));
  await both(v.panel, "03-home");
  // The "+" menu of the page actions (absent in panels that predate it).
  if (await v.panel.eval("!!document.querySelector('#page-actions')")) {
    await v.panel.eval("document.querySelector('#page-actions').click()");
    await sleep(350);
    await both(v.panel, "03b-home-plus-menu");
    await v.panel.eval("document.querySelector('#page-actions').click()");
    await sleep(200);
  }
  await v.panel.eval("const s = document.querySelector('input[type=search]'); s.value = 'r'; s.dispatchEvent(new Event('input'))");
  await sleep(200);
  await both(v.panel, "04-home-search");
  await close(v.target);

  // 3. home with no conversation, no agent, the daemon away
  v = await open({ noConversations: true });
  await until("the home", () => v.panel.eval("document.querySelectorAll('button.row').length > 3"));
  await both(v.panel, "05-home-no-conversation");
  await close(v.target);
  v = await open({ noAgents: true });
  await sleep(800);
  await both(v.panel, "06-home-no-agent");
  await close(v.target);
  v = await open({ unreachable: true });
  await sleep(800);
  await both(v.panel, "07-daemon-unreachable");
  await close(v.target);

  // 4. a thread: a new one, then one with history
  v = await open({ freshAgent: true });
  await until("the home", () => v.panel.eval("document.querySelectorAll('button.row').length > 3"));
  await clickText(v.panel, "button.row", "Coder");
  await until("the thread", () => v.panel.eval("!!document.querySelector('.composer')"));
  await sleep(300);
  await both(v.panel, "08-thread-new");
  await close(v.target);

  v = await open({ quiet: true });
  await until("the home", () => v.panel.eval("document.querySelectorAll('button.row').length > 3"));
  await clickText(v.panel, "button.row", "Tim");
  await until("the history", () => v.panel.eval("document.querySelectorAll('.msg').length >= 4"));
  await sleep(300);
  await both(v.panel, "09-thread-history");
  await clickText(v.panel, "button", "onversations");
  await sleep(500);
  await both(v.panel, "10-thread-past-conversations");
  await close(v.target);

  // 5. sending: the agent is writing, the page attached, a tab lent, the approval card
  v = await open({ command: true });
  await until("the home", () => v.panel.eval("document.querySelectorAll('button.row').length > 3"));
  await clickText(v.panel, "button.row", "Coder");
  await until("the thread", () => v.panel.eval("!!document.querySelector('#attach')"));
  const pageTab = await openTab(pageUrl); // the newest tab is the active one the panel reads
  await until("the page", async () => (await targets()).some((t) => t.id === pageTab.id && t.title.startsWith("Atlas Trail")));
  await v.panel.eval("document.querySelector('#attach').click()");
  await until("the chip", () => v.panel.eval("!document.querySelector('.chip').hidden"));
  await v.panel.eval("document.querySelector('#lend').click()");
  await until("the lent tab", () => v.panel.eval("!document.querySelector('.lent').hidden"));
  await v.panel.send("Page.bringToFront");
  await sleep(300);
  await both(v.panel, "11-composer-page-and-lent-tab");
  // The lent tab itself: the halo carries the agent's small mascot.
  {
    const lentPage = await attach(pageTab.webSocketDebuggerUrl);
    await lentPage.send("Emulation.setDeviceMetricsOverride", { width: 640, height: 420, deviceScaleFactor: 2, mobile: false });
    await sleep(800);
    const { data } = await lentPage.send("Page.captureScreenshot", { format: "png" });
    writeFileSync(join(out, `${label}-11b-lent-tab-halo.png`), Buffer.from(data, "base64"));
  }
  {
    const lentPage = await attach(pageTab.webSocketDebuggerUrl);
    await win({ name: "lent-tab", panel: v.panel, page: lentPage, title: "Atlas Trail Runner · Stride", url: "stride.example/atlas-trail-runner" });
  }
  const tabId = await v.panel.eval(`chrome.tabs.query({}).then((tabs) => tabs.find((t) => t.url.startsWith('${pageOrigin}') && t.title.startsWith('Atlas'))?.id)`);
  await v.panel.eval(`window.__lentTab = ${tabId};
    const box = document.querySelector('textarea'); box.value = 'What is on this page?';
    document.querySelector('form.composer').requestSubmit()`);
  await until("the approval", () => v.panel.eval("!!document.querySelector('.approval')"));
  await sleep(300);
  await both(v.panel, "12-thread-writing-and-approval");
  await close(v.target);
  await close(pageTab);

  // 6. a refused send
  v = await open({ sendFails: true });
  await until("the home", () => v.panel.eval("document.querySelectorAll('button.row').length > 3"));
  await clickText(v.panel, "button.row", "Coder");
  await until("the thread", () => v.panel.eval("!!document.querySelector('.composer')"));
  await v.panel.eval("const b = document.querySelector('textarea'); b.value = 'Hello'; document.querySelector('form.composer').requestSubmit()");
  await until("the error", () => v.panel.eval("!!document.querySelector('.notice.error')"));
  await sleep(300);
  await both(v.panel, "13-thread-send-refused");
  await close(v.target);

  // 7. the agent has not written a word yet
  v = await open({ quiet: true });
  await until("the home", () => v.panel.eval("document.querySelectorAll('button.row').length > 3"));
  await clickText(v.panel, "button.row", "Coder");
  await until("the history", () => v.panel.eval("document.querySelectorAll('.msg').length >= 4"));
  await v.panel.eval("const b = document.querySelector('textarea'); b.value = 'Hello there'; document.querySelector('form.composer').requestSubmit()");
  await until("the dots", () => v.panel.eval("!!document.querySelector('.typing')"));
  await sleep(300);
  await both(v.panel, "14-thread-agent-has-not-answered-yet");
  await close(v.target);

  // 8. what the agent is doing, shown by its mascot: thinking, working, acting in the lent tab, waiting, done
  for (const [name, scenario] of [["15-mascot-thinking", { quiet: true }], ["16-mascot-working", { phase: "working" }], ["17-mascot-waiting", { phase: "waiting" }], ["18-mascot-done", { phase: "done" }]]) {
    v = await open(scenario);
    await until("the home", () => v.panel.eval("document.querySelectorAll('button.row').length > 3"));
    await clickText(v.panel, "button.row", "Coder");
    await until("the history", () => v.panel.eval("document.querySelectorAll('.msg').length >= 4"));
    await v.panel.eval("const b = document.querySelector('textarea'); b.value = 'Go'; document.querySelector('form.composer').requestSubmit()");
    await until("the status", () => v.panel.eval("!!document.querySelector('.status[data-phase]:not([data-phase=idle])')"));
    await sleep(700);
    await both(v.panel, name);
    await close(v.target);
  }

  // 9. a task from the page: the form (a page with a selection, a picture), the result, an idea only, a refusal
  {
    const issueUrl = PRESENT_DIR ? "http://forge.example/acme/timon/issues/7" : `http://127.0.0.1:${issuePage.address().port}/acme/timon/issues/7`;
    const withIssue = async (scenario, fn) => {
      const v2 = await open(scenario);
      await until("the home", () => v2.panel.eval("!!document.querySelector('#new-task')"));
      const tab = await openTab(issueUrl);
      await until("the page", async () => (await targets()).some((t) => t.id === tab.id && t.title.startsWith("Crash on save")));
      const page = await attach(tab.webSocketDebuggerUrl);
      await page.eval("const r = document.createRange(); r.selectNodeContents(document.getElementById('s')); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r)");
      try { await fn(v2, page); } finally { await close(v2.target); await close(tab); }
    };
    // The context menu's path: what it read on the click (address, selection, a picture) is left for the panel, which is
    // already open and switches to the form by itself. (The panel's own click cannot take the picture: only the toolbar
    // or the menu click grants activeTab, which this harness cannot press.)
    await withIssue({}, async (v2, page) => {
      const { data } = await page.send("Page.captureScreenshot", { format: "png" });
      const read = { page: { url: issueUrl, title: "Crash on save · Issue 7 · acme/timon", selection: "Saving a draft twice in a row throws a TypeError." }, screenshot: data };
      await v2.panel.eval(`chrome.storage.session.set({ 'timon.pendingTask': ${JSON.stringify(read)} })`);
      await until("the form", () => v2.panel.eval("!!document.querySelector('#task-shot') && document.querySelector('#task-title').value !== ''"));
      await v2.panel.send("Page.bringToFront");
      await sleep(300);
      await both(v2.panel, "19-task-form");
      await v2.panel.eval("const n = document.querySelector('#task-note'); n.value = 'Seen on the preview site, right after the second save.'; document.querySelector('#task-type').value = 'code'");
      await v2.panel.eval("document.querySelector('form.task-form').requestSubmit()");
      await until("the result", () => v2.panel.eval("!!document.querySelector('.task-done')"));
      await sleep(300);
      await both(v2.panel, "20-task-created");
      const sent = await v2.panel.eval("window.__taskBody");
      if (sent.project !== "timon" || sent.type !== "code" || !sent.page?.selection?.includes("TypeError") || !sent.screenshot) throw new Error(`unexpected task body: ${JSON.stringify(sent).slice(0, 300)}`);
    });
    await withIssue({}, async (v2) => {
      await v2.panel.eval("document.querySelector('#new-task').click()");
      await until("the form", () => v2.panel.eval("!!document.querySelector('#task-idea')"));
      await v2.panel.send("Page.bringToFront");
      await v2.panel.eval("const c = document.querySelector('#task-idea'); c.checked = true; c.dispatchEvent(new Event('change'))");
      await v2.panel.eval("document.querySelector('form.task-form').requestSubmit()");
      await until("the result", () => v2.panel.eval("!!document.querySelector('.task-done')"));
      await sleep(300);
      await both(v2.panel, "21-task-idea-kept");
    });
    await withIssue({ taskRefused: true }, async (v2) => {
      await v2.panel.eval("document.querySelector('#new-task').click()");
      await until("the form", () => v2.panel.eval("!!document.querySelector('#task-title')"));
      await v2.panel.send("Page.bringToFront");
      await v2.panel.eval("document.querySelector('form.task-form').requestSubmit()");
      await until("the error", () => v2.panel.eval("!document.querySelector('.task-form .notice.error').hidden"));
      await sleep(200);
      await both(v2.panel, "22-task-refused");
    });
  }
  // 9. kept pages: the form, the list, a search, the choice of an agent, and the empty list
  v = await open({});
  await until("the home", () => v.panel.eval("document.querySelectorAll('button.row').length > 3"));
  await v.panel.eval("document.querySelector('.kept-entry').click()");
  await until("the list", () => v.panel.eval("document.querySelectorAll('.clip').length === 3"));
  await both(v.panel, "19-kept-list");
  await v.panel.eval("{ const s = document.querySelector('input[type=search]'); s.value = 'resume pricing'; s.dispatchEvent(new Event('input')); }");
  await until("the search", () => v.panel.eval("document.querySelectorAll('.clip').length === 1"));
  await both(v.panel, "20-kept-search");
  await v.panel.eval("{ const s = document.querySelector('input[type=search]'); s.value = ''; s.dispatchEvent(new Event('input')); }");
  await until("the list", () => v.panel.eval("document.querySelectorAll('.clip').length === 3"));
  await v.panel.eval("document.querySelector('.clip-check').click()");
  await v.panel.eval("document.querySelector('.ask .btn').click()");
  await until("the agents", () => v.panel.eval("!!document.querySelector('.kept-status .list')"));
  await both(v.panel, "21-kept-ask-agent");
  await close(v.target);
  const keepPage = await openTab(pageUrl);
  await until("the page", async () => (await targets()).some((t) => t.id === keepPage.id && t.title.startsWith("Atlas Trail")));
  v = await open({});
  await until("the home", () => v.panel.eval("document.querySelectorAll('button.row').length > 3"));
  await v.panel.eval(`chrome.storage.session.set({ 'timon.pendingClip': { url: ${JSON.stringify(pageUrl)}, title: 'Atlas Trail Runner · Stride', selection: 'Rock plate, 6 mm lugs and a breathable mesh upper.' } })`);
  await until("the form", () => v.panel.eval("!!document.querySelector('form.keep')"));
  await v.panel.eval("{ const n = document.querySelector('form.keep textarea:last-of-type'); n.value = 'to compare with the April plan'; }");
  await both(v.panel, "22-keep-form");
  await v.panel.eval("document.querySelector('form.keep').requestSubmit()");
  await until("the saved list", () => v.panel.eval("document.querySelectorAll('.clip').length === 4 && !!document.querySelector('.notice')"));
  await both(v.panel, "23-kept-saved");
  await close(v.target);
  await close(keepPage);
  v = await open({ noClips: true });
  await until("the home", () => v.panel.eval("document.querySelectorAll('button.row').length > 3"));
  await v.panel.eval("document.querySelector('.kept-entry').click()");
  await until("the empty list", () => v.panel.eval("!!document.querySelector('.empty')"));
  await both(v.panel, "24-kept-empty");
  await close(v.target);

  // 10. the one Settings screen, and the composer with its More menu open
  v = await open({});
  await until("the home", () => v.panel.eval("document.querySelectorAll('button.row').length > 3"));
  await v.panel.eval("document.querySelector('.topbar-tools .icon-btn:nth-last-child(2)').click()");
  await until("the settings", () => v.panel.eval("!!document.querySelector('.voice-settings') && !!document.querySelector('.sg-rule')"));
  await both(v.panel, "25-settings");
  await close(v.target);
  v = await open({});
  await until("the home", () => v.panel.eval("document.querySelectorAll('button.row').length > 3"));
  await clickText(v.panel, "button.row", "Coder");
  await until("the thread", () => v.panel.eval("!!document.querySelector('#more-tools')"));
  await v.panel.eval("document.querySelector('#more-tools').click()");
  await sleep(200);
  await both(v.panel, "26-composer-more-menu");
  await close(v.target);

  // 11. comparing three open tabs: the picker, then the table the agent answers with
  {
    const tabs = [await openTab(`${pageUrl}ridge`), await openTab(`${pageUrl}lumen`), await openTab(pageUrl)];
    await until("the shoe tabs", async () => (await targets()).filter((t) => /· Stride/.test(t.title)).length >= 3);
    v = await open({ compare: true });
    await until("the home", () => v.panel.eval("document.querySelectorAll('button.row').length > 3"));
    await clickText(v.panel, "button.row", "Tim");
    await until("the thread", () => v.panel.eval("!!document.querySelector('#more-tools')"));
    await v.panel.eval("document.querySelector('#more-tools').click()");
    await v.panel.eval("document.querySelector('#compare').click()");
    await until("the picker", () => v.panel.eval("document.querySelectorAll('.compare-row').length >= 3"));
    await v.panel.eval("[...document.querySelectorAll('.compare-row input')].slice(0, 3).forEach((b) => { b.checked = true; b.dispatchEvent(new Event('change')); })");
    await sleep(300);
    await both(v.panel, "27-compare-picker");
    await v.panel.eval("document.querySelector('.compare .btn.primary').click()");
    await until("the table", () => v.panel.eval("!!document.querySelector('.msg table')"), 25_000);
    await sleep(400);
    await both(v.panel, "28-compare-table");
    for (const t of tabs) await close(t);
    await close(v.target);
  }
  // 12. Timon on another computer, and the settings sections that are further down
  v = await open({}, { paired: false });
  await until("the form", () => v.panel.eval("!!document.querySelector('#mode-remote')"));
  await v.panel.eval("document.querySelector('#mode-remote').click()");
  await until("the remote form", () => v.panel.eval("!!document.querySelector('#remote-addr')"));
  await v.panel.eval("document.querySelector('#remote-addr').value = 'https://studio.tail4f2a.ts.net'");
  await both(v.panel, "29-remote-setup");
  await close(v.target);
  for (const [id, name] of [["all-sites-section", "30-settings-all-sites"], ["agents-settings", "31-settings-autonomous-agents"]]) {
    v = await open({});
    await until("the home", () => v.panel.eval("document.querySelectorAll('button.row').length > 3"));
    await v.panel.eval("document.querySelector('.topbar-tools .icon-btn:nth-last-child(2)').click()");
    await until("the section", () => v.panel.eval(`!!document.getElementById(${JSON.stringify(id)})`));
    await v.panel.eval(`document.getElementById(${JSON.stringify(id)}).scrollIntoView()`);
    await sleep(300);
    await both(v.panel, name);
    await close(v.target);
  }

  console.log(`captured into ${out} (${label}, ${width}px)`);
  console.log(overflow.length ? `overflow:\n  ${overflow.join("\n  ")}` : "no view overflows sideways");
} catch (err) {
  failed = true;
  console.error(`fail: ${err.message}`);
} finally {
  for (const fn of cleanups.reverse()) await fn().catch(() => {});
}
process.exit(failed ? 1 : 0);
