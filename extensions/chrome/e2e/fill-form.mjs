// "Fill with Timon" end to end, in a throwaway Chromium profile: a local page with a form, the panel talking to a
// fixture instead of a daemon (the agent's answer is built from the request the panel really sent). Checks that the
// values land in the page highlighted, that sensitive fields are neither sent nor filled, that editing and ignoring
// work, that undo restores everything, and that nothing is ever submitted. No npm dependency, no daemon.
//
// Usage:  CHROMIUM_BIN=/path/to/chromium node extensions/chrome/e2e/fill-form.mjs [capture-dir]
// CHROMIUM_NO_SANDBOX=1 adds --no-sandbox (throwaway profile only).
import { spawn } from "node:child_process";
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
if (out) mkdirSync(out, { recursive: true });
const extension = resolve(import.meta.dirname, "..");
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

// The panel's daemon: a conversation whose answer is computed from the request the panel sent.
const FIXTURE = `(() => {
  const BASE = 'http://127.0.0.1:1/api/chrome-extension';
  const real = window.fetch.bind(window);
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const agent = { name: 'Coder', project: 'timon', emoji: '\\u{1F4BB}', color: '#7aa7e0', icon_url: null, role: 'coder', look: { shape: 'tri', color: '#7ed957', eyes: 'code', acc: 'coffee' }, avatar: 'mascot' };
  const answerFor = (request) => {
    const structure = JSON.parse(request.match(/\`\`\`json\\n([\\s\\S]*?)\\n\`\`\`/)[1]);
    window.__structure = structure;
    const byLabel = { Company: 'Acme Robotics', Email: 'hello@acme.test', Country: 'fr', Plan: 'pro', Newsletter: true, About: 'We build small robots for schools.', Phone: 'not a phone but a text' };
    const values = { f99: 'ghost' };
    for (const f of structure.fields) if (f.label in byLabel) values[f.id] = byLabel[f.label];
    return 'Here is my proposal.\\n\`\`\`json\\n' + JSON.stringify({ values }) + '\\n\`\`\`';
  };
  const sse = (frames) => {
    const enc = new TextEncoder();
    return new Response(new ReadableStream({ async start(c) {
      for (const f of frames) { c.enqueue(enc.encode((f.event ? 'event: ' + f.event + '\\n' : '') + 'data: ' + JSON.stringify(f.data ?? f) + '\\n\\n')); await new Promise((r) => setTimeout(r, 30)); }
      c.close();
    } }), { status: 200, headers: { 'content-type': 'text/event-stream' } });
  };
  window.fetch = async (url, init) => {
    const u = String(url);
    if (!u.startsWith(BASE)) return real(url, init);
    const path = u.slice(BASE.length);
    if (path === '/projects') return json({ projects: [{ slug: 'timon', name: 'Timon', color: '#f0a48f', workspace: null }] });
    if (path === '/agents') return json({ agents: [agent] });
    if (path.startsWith('/conversations')) return json({ conversations: [] });
    if (path.startsWith('/history')) return json({ messages: [] });
    if (path === '/messages') {
      window.__request = JSON.parse(init.body).message;
      return json({ mission_id: 'live-1', spawned: true, page_attached: false, page_truncated: false }, 201);
    }
    if (path.startsWith('/stream')) {
      const at = Date.now() + 5000;
      const text = answerFor(window.__request);
      return sse([{ kind: 'event', type: 'assistant', timestamp: at, payload: { message: { content: [{ type: 'text', text }] } } }, { kind: 'turn_complete', outcome: 'completed' }]);
    }
    return json({}, 404);
  };
})();`;

const FORM_PAGE = `<!doctype html><meta charset="utf-8"><title>Sign up</title>
<form id="f" action="/submit" method="post" style="font:14px sans-serif;display:grid;gap:8px;max-width:420px;padding:16px">
  <label>Company <input name="company" required></label>
  <label>Email <input name="email" type="email"></label>
  <label>Phone <input name="phone" type="tel" value="+33 1 23 45 67 89"></label>
  <label>Country <select name="country"><option value="">Choose</option><option value="fr">France</option><option value="de">Germany</option></select></label>
  <fieldset><legend>Plan</legend><label><input type="radio" name="plan" value="free"> Free</label><label><input type="radio" name="plan" value="pro"> Pro</label></fieldset>
  <label><input type="checkbox" name="newsletter"> Newsletter</label>
  <label>About <textarea name="about"></textarea></label>
  <label>Password <input name="pw" type="password" value="hunter2"></label>
  <label>Card number <input name="card" autocomplete="cc-number"></label>
  <button type="submit">Send</button>
</form>`;

const profile = mkdtempSync(join(tmpdir(), "timon-chrome-fill-"));
cleanups.push(async () => rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }));
const port = 9722 + Math.floor(Math.random() * 400);
const browser = spawn(bin, [
  `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, `--load-extension=${extension}`,
  `--disable-extensions-except=${extension}`, "--no-first-run", "--no-default-browser-check", "--headless=new",
  ...(process.env.CHROMIUM_NO_SANDBOX === "1" ? ["--no-sandbox"] : []), "about:blank",
], { stdio: "ignore" });
cleanups.push(() => stop(browser));
const cdp = `http://127.0.0.1:${port}`;
const targets = async () => (await fetch(`${cdp}/json/list`)).json();
const openTab = async (url) => (await fetch(`${cdp}/json/new?${encodeURIComponent(url)}`, { method: "PUT" })).json();

let submissions = 0;
const pageServer = createServer((req, res) => {
  if (req.url === "/submit") submissions += 1;
  res.setHeader("content-type", "text/html; charset=utf-8");
  res.end(FORM_PAGE);
});
await new Promise((r) => pageServer.listen(0, "127.0.0.1", r));
cleanups.push(async () => pageServer.close());
const pageUrl = `http://127.0.0.1:${pageServer.address().port}/`;

let failed = false;
try {
  const worker = await until("the service worker", async () => (await targets()).find((t) => t.type === "service_worker" && t.url.endsWith("/src/background.js")));
  const panelUrl = `chrome-extension://${new URL(worker.url).host}/src/sidepanel.html`;
  const panelTab = await openTab(panelUrl);
  const panel = await attach(panelTab.webSocketDebuggerUrl);
  await panel.send("Page.enable");
  await panel.send("Emulation.setDeviceMetricsOverride", { width: 380, height: 900, deviceScaleFactor: 2, mobile: false });
  await panel.eval(`chrome.storage.local.set({ 'timon.connection': { baseUrl: 'http://127.0.0.1:1', token: 'tcx_capture' } }); chrome.storage.session.remove('timon.lastConversation')`);
  await panel.send("Page.addScriptToEvaluateOnNewDocument", { source: FIXTURE });
  await panel.send("Page.reload");
  await until("the home", () => panel.eval("document.querySelectorAll('button.row').length > 0"));
  await panel.eval("[...document.querySelectorAll('button.row')].find((b) => b.textContent.includes('Coder')).click()");
  await until("the thread", () => panel.eval("!!document.querySelector('#attach')"));

  const page = await openTab(pageUrl); // the newest tab is the active one the panel reads
  const pageCdp = await attach(page.webSocketDebuggerUrl);
  await pageCdp.send("Page.enable");
  await pageCdp.send("Emulation.setDeviceMetricsOverride", { width: 560, height: 720, deviceScaleFactor: 2, mobile: false });
  await until("the page", async () => (await targets()).some((t) => t.id === page.id && t.title === "Sign up"));
  await panel.send("Page.bringToFront");
  await pageCdp.send("Page.bringToFront");
  // The button appears once the panel sees a form in the active tab (the finished load of the tab re-checks it).
  await until("the button", () => panel.eval("!document.querySelector('#fill').hidden"));
  assert(true, "the button shows for a tab with a form");

  const value = (name) => pageCdp.eval(`(() => { const e = document.querySelector('[name=${name}]'); return e.type === 'checkbox' ? e.checked : e.value; })()`);
  const shot = async (target, name) => {
    if (!out) return;
    const { data } = await target.send("Page.captureScreenshot", { format: "png" });
    writeFileSync(join(out, name), Buffer.from(data, "base64"));
  };

  await panel.eval("document.querySelector('#fill').click()");
  await until("the review card", () => panel.eval("!!document.querySelector('.fill-review')"));
  await sleep(300);

  const request = await panel.eval("window.__request");
  assert(!request.includes("hunter2") && !request.includes("+33 1 23") && !/Password|Card number/.test(request), "neither the password, the card, nor an existing value was sent");
  assert((await panel.eval("window.__structure.fields.length")) === 6, "the structure holds the six fillable fields (the phone, password and card are not in it)");
  assert((await value("company")) === "Acme Robotics", "the text field was filled");
  assert((await value("country")) === "fr", "the select was filled");
  assert((await pageCdp.eval("document.querySelector('[name=plan][value=pro]').checked")) === true, "the radio was filled");
  assert((await value("newsletter")) === true, "the checkbox was ticked");
  assert((await value("phone")) === "+33 1 23 45 67 89", "a field that already had a value was left alone");
  assert((await value("pw")) === "hunter2" && (await value("card")) === "", "password and card were not touched");
  assert((await pageCdp.eval("getComputedStyle(document.querySelector('[name=company]')).outlineStyle")) === "solid", "the filled field is highlighted in the page");
  assert((await panel.eval("document.querySelectorAll('.fill-row:not(.rejected)').length")) >= 5, "the card lists the proposed values");
  assert(submissions === 0, "nothing was submitted");
  await shot(panel, "N-fill-review-panel.png");
  await shot(pageCdp, "N-fill-review-page.png");

  // Edit a value in the card: the page follows. An invalid one is refused and the page keeps the last good one.
  await panel.eval(`(() => { const row = [...document.querySelectorAll('.fill-row')].find((r) => r.textContent.includes('Email')); const i = row.querySelector('input'); i.value = 'not an email'; i.dispatchEvent(new Event('change')); })()`);
  await sleep(300);
  assert((await value("email")) === "hello@acme.test", "an invalid edit does not reach the page");
  await panel.eval(`(() => { const row = [...document.querySelectorAll('.fill-row')].find((r) => r.textContent.includes('Email')); const i = row.querySelector('input'); i.value = 'team@acme.test'; i.dispatchEvent(new Event('change')); })()`);
  await until("the edit", async () => (await value("email")) === "team@acme.test");
  assert(true, "a valid edit reaches the page");

  // Ignore one value: the original (empty) comes back.
  await panel.eval(`[...document.querySelectorAll('.fill-row')].find((r) => r.textContent.includes('Company')).querySelector('button').click()`);
  await until("the ignore", async () => (await value("company")) === "");
  assert((await pageCdp.eval("document.querySelector('[name=company]').style.outline")) === "", "ignoring a value removes its highlight");

  // Undo the whole fill.
  await panel.eval("[...document.querySelectorAll('.fill-review .actions button')].find((b) => !b.disabled).click()");
  await until("the undo", async () => (await value("email")) === "");
  assert((await value("country")) === "" && (await value("newsletter")) === false && (await pageCdp.eval("document.querySelector('[name=plan][value=pro]').checked")) === false, "undo restores every original value");
  assert((await value("phone")) === "+33 1 23 45 67 89" && (await value("pw")) === "hunter2", "undo leaves the person's own values");
  assert(submissions === 0, "still nothing submitted");
  await shot(panel, "N-fill-undone-panel.png");
  console.log("e2e passed");
} catch (err) {
  failed = true;
  console.error(`fail: ${err.message}`);
} finally {
  for (const fn of cleanups.reverse()) await fn().catch(() => {});
}
process.exit(failed ? 1 : 0);
