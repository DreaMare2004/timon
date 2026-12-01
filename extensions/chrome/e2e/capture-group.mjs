// Checks and captures a message to several agents, light and dark, in a throwaway Chromium profile. No npm
// dependency and no daemon: the daemon's answers come from a fixture injected in the page, and the streams are driven
// by the script, so each state (writing, done, summary) can be looked at. It checks that "@Coder @Reviewer @timon"
// posts one group message with the agents and the project, that each agent has its own lane, that the lent tab is held by
// one agent at a time (a hand-over takes it from the first holder), that the orchestrator is asked for its summary only
// once the others have answered, and that nothing overflows the panel sideways.
//
// Usage:  CHROMIUM_BIN=/path/to/chromium node extensions/chrome/e2e/capture-group.mjs <out-dir> [label] [width]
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
if (!out) throw new Error("usage: capture-group.mjs <out-dir> [label] [width]");
const label = process.argv[3] ?? "group";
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
// Each conversation's stream stays open until the script pushes text into it and ends it.
const FIXTURE = `(() => {
  const BASE = 'http://127.0.0.1:1/api/chrome-extension';
  const real = window.fetch.bind(window);
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const enc = new TextEncoder();
  window.__posts = [];
  window.__presence = [];
  window.__streams = {};
  window.__push = (mission, text) => window.__streams[mission]?.enqueue(enc.encode('event: message\\ndata: ' + JSON.stringify({ kind: 'event_delta', type: 'assistant_delta', payload: { text, mode: 'append' } }) + '\\n\\n'));
  window.__finish = (mission) => { const c = window.__streams[mission]; c?.enqueue(enc.encode('event: message\\ndata: ' + JSON.stringify({ kind: 'turn_complete', outcome: 'completed' }) + '\\n\\n')); c?.close(); delete window.__streams[mission]; };
  const agents = [
    { name: 'Tim', project: 'timon', role: 'orchestrator', color: '#f0a48f', look: { shape: 'squircle', color: '#7a4f35', eyes: 'pill', acc: 'baton' }, avatar: 'mascot' },
    { name: 'Coder', project: 'timon', role: 'coder', color: '#7aa7e0', look: { shape: 'tri', color: '#7ed957', eyes: 'code', acc: 'coffee' }, avatar: 'mascot' },
    { name: 'Reviewer', project: 'timon', role: 'reviewer', color: '#b494e0', look: { shape: 'gem', color: '#a35bff', eyes: 'squint', acc: 'pen' }, avatar: 'mascot' },
  ];
  const missions = { Tim: 'mission-tim', Coder: 'mission-coder', Reviewer: 'mission-reviewer' };
  window.fetch = async (url, init) => {
    const u = String(url);
    if (!u.startsWith(BASE)) return real(url, init);
    const path = u.slice(BASE.length);
    if (path === '/projects') return json({ projects: [{ slug: 'timon', name: 'Timon', color: '#f0a48f', workspace: null }] });
    if (path === '/agents') return json({ agents });
    if (path.startsWith('/conversations')) return json({ conversations: [] });
    if (path === '/pending') return json({ cards: [] });
    if (path === '/voice') return json({ tts: false });
    if (path === '/tabs/presence') { window.__presence.push(JSON.parse(init.body)); return json({ ok: true }); }
    if (path === '/messages/group') {
      const body = JSON.parse(init.body);
      window.__posts.push({ route: 'group', body });
      const names = [...body.agents, ...(body.projects.includes('timon') ? ['Tim'] : [])];
      return json({ group_id: 'group-1', members: names.map((n) => ({ agent: n, mission_id: missions[n], spawned: true, lead: n === 'Tim', ...(n === 'Tim' ? { project: 'timon' } : {}) })) }, 201);
    }
    if (path === '/messages') {
      const body = JSON.parse(init.body);
      window.__posts.push({ route: 'messages', body });
      return json({ mission_id: body.mission_id, spawned: false }, 200);
    }
    if (path.startsWith('/stream?')) {
      const mission = new URLSearchParams(path.slice(path.indexOf('?'))).get('mission');
      const body = new ReadableStream({ start(controller) { window.__streams[mission] = controller; } });
      return new Response(body, { status: 200, headers: { 'content-type': 'text/event-stream' } });
    }
    return json({}, 404);
  };
})();`;

// A web page to lend: the panel needs a real http tab.
const site = createServer((_req, res) => { res.writeHead(200, { "content-type": "text/html" }); res.end("<title>Pricing</title><h1>Pricing</h1><p>Starter 9, Team 29.</p>"); });
await new Promise((r) => site.listen(0, "127.0.0.1", r));
cleanups.push(async () => site.close());
const siteUrl = `http://127.0.0.1:${site.address().port}/`;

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

  const page = await openTab(siteUrl);
  const target = await openTab(panelUrl);
  const panel = await attach(target.webSocketDebuggerUrl);
  await panel.send("Page.enable");
  await panel.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile: false });
  await panel.eval(`chrome.storage.local.set({ 'timon.connection': { baseUrl: 'http://127.0.0.1:1', token: 'tcx_capture' } });
    chrome.storage.session.remove(['timon.lastConversation', 'timon.pending'])`);
  await panel.send("Page.addScriptToEvaluateOnNewDocument", { source: FIXTURE });
  await panel.send("Page.reload");
  await sleep(600);

  async function shot(name, scheme) {
    await panel.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: scheme }] });
    await sleep(250);
    const wide = await panel.eval("document.documentElement.scrollWidth - document.documentElement.clientWidth");
    const inner = await panel.eval("[...document.querySelectorAll('*')].filter((n) => n.getBoundingClientRect().right > document.documentElement.clientWidth + 1 && !n.closest('[hidden]')).slice(0, 3).map((n) => n.className || n.tagName)");
    if (wide > 0 || inner.length) overflow.push(`${name} (${scheme}): page ${wide}px, elements ${JSON.stringify(inner)}`);
    const { data } = await panel.send("Page.captureScreenshot", { format: "png" });
    writeFileSync(join(out, `${label}-${name}-${scheme}.png`), Buffer.from(data, "base64"));
  }
  const both = async (name) => { await shot(name, "light"); await shot(name, "dark"); };
  const click = (selector, text) => panel.eval(`[...document.querySelectorAll(${JSON.stringify(selector)})].find((b) => b.textContent.includes(${JSON.stringify(text)}))?.click()`);

  // Open an agent, then write to three at once: two agents and the project.
  await until("the agents", () => panel.eval("document.querySelectorAll('.row').length > 0"))
    .catch(async (e) => { throw new Error(`${e.message}; panel: ${(await panel.eval("document.body.innerText")).replace(/\\s+/g, " ")}`); });
  await click(".row", "Coder");
  await until("the composer", () => panel.eval("!!document.querySelector('.composer textarea')"));
  const type = (text) => panel.eval(`(() => { const i = document.querySelector('.composer textarea'); i.value = ${JSON.stringify(text)}; i.dispatchEvent(new Event('input')); })()`);
  await type("@Coder @Rev");
  await until("the suggestions", () => panel.eval("[...document.querySelectorAll('.suggest button')].some((b) => b.textContent.startsWith('@Reviewer'))"));
  check(await panel.eval("[...document.querySelectorAll('.suggest button')].every((b) => !b.textContent.startsWith('@Coder'))"), "an agent already mentioned is not suggested again");
  await click(".suggest button", "@Reviewer");
  await type("@Coder @Reviewer @timon compare the pricing page with ours");
  await panel.eval("document.querySelector('.composer').requestSubmit()");
  await until("the three lanes", () => panel.eval("document.querySelectorAll('.turn.lane').length === 3"));
  const post = await panel.eval("window.__posts[0]");
  check(post.route === "group", "the message goes to the group route");
  check(JSON.stringify(post.body.agents) === JSON.stringify(["Coder", "Reviewer"]) && JSON.stringify(post.body.projects) === JSON.stringify(["timon"]), `agents and project: ${JSON.stringify(post.body)}`);
  check(post.body.message === "compare the pricing page with ours", "the mentions are not part of the message");
  console.log("ok: one group message names two agents and the project, and three lanes open");
  check(await panel.eval("document.querySelectorAll('.turn.lane .mascot-head').length === 3"), "each lane wears its agent's mascot");

  // The streams are open: the agents write at different paces.
  await until("the streams", () => panel.eval("Object.keys(window.__streams).length === 3"));
  await panel.eval("window.__push('mission-coder', 'The page lists **Starter** at 9 and **Team** at 29.')");
  await panel.eval("window.__push('mission-reviewer', 'Checking the prices against ours')");
  await until("the live words", () => panel.eval("document.querySelector('.turn.lane[data-agent=\"Coder\"] .msg').textContent.includes('Starter')"));
  await both("30-lanes-writing");

  // The lent tab goes to one agent at a time.
  await panel.eval(`fetch('${cdp}/json/activate/${page.id}')`).catch(() => {});
  await fetch(`${cdp}/json/activate/${page.id}`);
  await until("the tab bar", () => panel.eval("!document.querySelector('.tab-bar').hidden"));
  check(await panel.eval("document.querySelector('.tab-state').dataset.held === 'false'"), "the tab starts free");
  await click(".tab-actions .btn", "Coder");
  await until("Coder holds the tab", () => panel.eval("document.querySelector('.tab-state').dataset.held === 'true' && document.querySelector('.tab-state').textContent.includes('Coder')"));
  check(await panel.eval("window.__presence.at(-1).mission_id === 'mission-coder' && window.__presence.at(-1).tabs.length === 1"), "the daemon is told Coder holds the tab");
  check(await panel.eval("!document.querySelector('.turn.lane[data-agent=\"Coder\"] .holds').hidden && document.querySelector('.turn.lane[data-agent=\"Reviewer\"] .holds').hidden"), "only Coder's lane carries the tab mark");
  await fetch(`${cdp}/json/activate/${target.id}`);
  await sleep(300);
  await both("31-tab-held");
  // Handing it over: Coder lets go before Reviewer holds it.
  await fetch(`${cdp}/json/activate/${page.id}`);
  await click(".tab-actions .btn", "Reviewer");
  await until("Reviewer holds the tab", () => panel.eval("document.querySelector('.tab-state').textContent.includes('Reviewer')"));
  const lent = await panel.eval("window.__presence.filter((p) => p.tabs.length).map((p) => p.mission_id)");
  const revoked = await panel.eval("window.__presence.map((p) => p.mission_id + ':' + p.tabs.length)");
  check(revoked.indexOf("mission-coder:0") !== -1 && revoked.indexOf("mission-coder:0") < revoked.lastIndexOf("mission-reviewer:1"), `Coder lets go before Reviewer holds it: ${JSON.stringify(revoked)}`);
  check(lent.at(-1) === "mission-reviewer", "the last holder is Reviewer");
  check(await panel.eval("document.querySelectorAll('.holds:not([hidden])').length === 1"), "never two holders");
  console.log("ok: the tab is held by one agent at a time and handed over explicitly");
  await fetch(`${cdp}/json/activate/${target.id}`);

  // The others finish; the orchestrator has not been asked for its summary yet.
  await panel.eval("window.__finish('mission-coder'); window.__finish('mission-reviewer')");
  await panel.eval("window.__push('mission-tim', 'I split the work: Coder reads the page, Reviewer checks the prices.')");
  await sleep(500);
  check(await panel.eval("window.__posts.filter((p) => p.route === 'messages').length === 0"), "no summary is asked while the orchestrator is still writing");
  await panel.eval("window.__finish('mission-tim')");
  await until("the summary request", () => panel.eval("window.__posts.some((p) => p.route === 'messages' && p.body.mission_id === 'mission-tim')"));
  const summary = await panel.eval("window.__posts.find((p) => p.route === 'messages').body");
  check(summary.agent === "Tim" && summary.message.includes("### Coder") && summary.message.includes("### Reviewer"), "the summary request carries both answers");
  await until("the summary lane", () => panel.eval("document.querySelectorAll('.turn.lane.summary').length === 1 && !!window.__streams['mission-tim']"));
  await panel.eval("window.__push('mission-tim', 'Both agree: Starter 9 and Team 29. Ours is cheaper for teams.')");
  await until("the summary text", () => panel.eval("document.querySelector('.turn.lane.summary .msg').textContent.includes('cheaper')"));
  await panel.eval("window.__finish('mission-tim')");
  await sleep(400);
  check(await panel.eval("window.__posts.filter((p) => p.route === 'messages').length === 1"), "the summary is asked once");
  console.log("ok: the orchestrator wrote the summary once the others had answered");
  await panel.eval("document.querySelector('.group-thread').scrollTo(0, 99999)");
  await both("32-summary");

  console.log(`captured into ${out} (${label}, ${width}px)`);
  console.log(overflow.length ? `overflow:\n  ${overflow.join("\n  ")}` : "no view overflows sideways");
} catch (err) {
  failed = true;
  console.error(`fail: ${err.message}`);
} finally {
  for (const fn of cleanups.reverse()) await fn().catch(() => {});
}
process.exit(failed ? 1 : 0);
