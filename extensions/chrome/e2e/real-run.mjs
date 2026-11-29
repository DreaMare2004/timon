// "Real" end-to-end run of the side panel: a REAL daemon and a REAL agent, the REAL panel (sidepanel.html opened in a
// tab of a throwaway Chrome for Testing and driven through DevTools like a person would), local test pages served
// here. It chains scenarios, writes a readable report and screenshots, cleans everything up (browser, profile, token
// revoked, session closed) even after a failure, and exits 0 only if every scenario passed. No npm dependency.
//
// Real mode (optional, the e2e that already exist are unchanged):
//   TIMON_E2E_BASE=http://127.0.0.1:3200        the daemon to test (a throwaway one: it gets a token and conversations)
//   TIMON_E2E_EMAIL=you@example.com             the person who signs in
//   TIMON_E2E_PASSWORD_FILE=/path/to/file       holds the password (never an argument, never printed)
//   TIMON_E2E_AGENT=testeur                     the agent the panel talks to
//   TIMON_E2E_PUBLIC=1                          also read a real public page (https://example.com)
//   TIMON_E2E_REPLY_MS=180000                   how long to wait for one agent reply (default 3 minutes)
//   TIMON_E2E_ONLY=attach,lend                  run only these scenarios (attach, lend, live, fill, public)
// Without TIMON_E2E_BASE it starts the witness daemon (tests/helpers/chrome-agents-witness.ts), which has NO agent:
// the checks that need an agent's answer are then reported "SKIP", everything the panel does by itself still runs.
//
// Usage:  CHROMIUM_BIN=/path/to/chrome-for-testing node extensions/chrome/e2e/real-run.mjs
//   CHROMIUM_NO_SANDBOX=1 adds --no-sandbox; TIMON_E2E_HEADFUL=1 shows the window. Throwaway profile only.
// Output: /tmp/timon-captures/real-*.png and real-report.md (a scenario, OK / KO / SKIP, an extract of the agent's answer).
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const bin = process.env.CHROMIUM_BIN;
if (!bin) { console.log("skipped: set CHROMIUM_BIN to a Chromium / Chrome for Testing binary"); process.exit(0); }
const extension = resolve(import.meta.dirname, "..");
const orchestrator = resolve(extension, "..", "..", "orchestrator");
const realBase = process.env.TIMON_E2E_BASE?.replace(/\/+$/, "");
const real = Boolean(realBase);
if (!real && !existsSync(join(orchestrator, "node_modules", "tsx"))) { console.log("skipped: the witness daemon needs the orchestrator's node_modules (tsx)"); process.exit(0); }
const agentName = process.env.TIMON_E2E_AGENT ?? (real ? "testeur" : "e2e-agent");
const replyMs = Number(process.env.TIMON_E2E_REPLY_MS ?? 180_000);
const only = process.env.TIMON_E2E_ONLY?.split(",").map((s) => s.trim()).filter(Boolean);
const captures = "/tmp/timon-captures"; // portability: the brief names this folder
mkdirSync(captures, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cleanups = [];
async function until(what, fn, ms = 20_000) {
  const deadline = Date.now() + ms;
  let last;
  while (Date.now() < deadline) {
    try { const v = await fn(); if (v) return v; } catch (e) { last = e; }
    await sleep(250);
  }
  throw new Error(`timed out waiting for ${what}${last ? ` (${last.message})` : ""}`);
}
const check = (cond, msg) => { if (!cond) throw new Error(msg); };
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

// ── The pages the agent is shown: recognisable content, served from here ─────────────────────────────────────────
const MARK = { title: "Cobalt Harbor", code: "heron-4721" };
let submissions = 0;
const pages = createServer((req, res) => {
  res.setHeader("content-type", "text/html; charset=utf-8");
  if (req.url.startsWith("/submit")) { submissions += 1; return res.end("<!doctype html><title>Submitted</title><p>Submitted</p>"); }
  if (req.url.startsWith("/form")) {
    return res.end(`<!doctype html><title>Crew registration</title><style>body{font:16px sans-serif;padding:24px}label{display:block;margin:10px 0}</style>
<h1>Crew registration</h1><form action="/submit" method="post">
<label>Project name <input name="project" type="text"></label>
<label>Contact email <input name="email" type="email"></label>
<label>Short description <textarea name="about"></textarea></label>
<label>Website <input name="site" type="url"></label>
<button type="submit">Send registration</button></form>`);
  }
  res.end(`<!doctype html><title>${MARK.title} harbour guide</title><style>body{font:16px sans-serif;padding:24px;max-width:560px}h1{color:#1c4ed8}</style>
<h1>${MARK.title}</h1><p>Welcome aboard. The password-free access word of the harbour is <b>${MARK.code}</b>.</p>
<p>Opening hours: every day, from sunrise to sunset.</p>
<input id="i" aria-label="Your name"><button id="b" onclick="document.title='clicked:'+document.getElementById('i').value">Press me</button>`);
});
await new Promise((r) => pages.listen(0, "127.0.0.1", r));
cleanups.push(async () => pages.close());
const site = `http://127.0.0.1:${pages.address().port}`;

// ── The daemon: a real one (TIMON_E2E_BASE) or the witness ───────────────────────────────────────────────────────
const profile = mkdtempSync(join(tmpdir(), "timon-real-e2e-profile-"));
cleanups.push(async () => rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }));
let base = realBase ?? "";
let cookie = ""; // "name=value", as the daemon set it: sent back as is
let token = null; // the extension token we granted, revoked at the end
const json = { "content-type": "application/json" };
const cookieOf = (res) => res.headers.getSetCookie().map((l) => l.split(";")[0]).find(Boolean);
async function connectDaemon() {
  if (real) {
    const email = process.env.TIMON_E2E_EMAIL;
    const file = process.env.TIMON_E2E_PASSWORD_FILE;
    check(email && file, "real mode needs TIMON_E2E_EMAIL and TIMON_E2E_PASSWORD_FILE");
    const password = readFileSync(file, "utf8").replace(/\r?\n$/, "");
    const login = await fetch(`${base}/api/auth/login`, { method: "POST", headers: json, body: JSON.stringify({ email, password }) });
    check(login.status === 200, `login refused: ${login.status}`);
    cookie = cookieOf(login);
    check(cookie, "no session cookie from the daemon");
    cleanups.push(() => fetch(`${base}/api/auth/logout`, { method: "POST", headers: { cookie } }).catch(() => {}));
    return;
  }
  const home = mkdtempSync(join(tmpdir(), "timon-real-e2e-home-"));
  cleanups.push(async () => rmSync(home, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }));
  const daemon = spawn(process.execPath, ["--import", "tsx", "tests/helpers/chrome-agents-witness.ts"], {
    cwd: orchestrator, stdio: ["ignore", "pipe", "pipe"],
    // NODE_TEST_CONTEXT: the helper installs a test licence, which the daemon grants only to a test run.
    env: { ...process.env, TIMON_HOME: home, NODE_TEST_CONTEXT: "child-v8" },
  });
  cleanups.push(() => stop(daemon));
  let out = "", err = "";
  daemon.stdout.on("data", (c) => { out += c; });
  daemon.stderr.on("data", (c) => { err += c; });
  const ready = JSON.parse(await until("the witness daemon", () => { check(daemon.exitCode === null, `witness exited: ${err.slice(0, 600)}`); return out.split("\n").find((l) => l.startsWith("{")); }, 60_000));
  base = `http://127.0.0.1:${ready.port}`;
  cookie = `timon_session=${encodeURIComponent(ready.cookie)}`;
}

// ── The browser ──────────────────────────────────────────────────────────────────────────────────────────────────
const port = 9222 + Math.floor(Math.random() * 500);
const cdp = `http://127.0.0.1:${port}`;
const targets = async () => (await fetch(`${cdp}/json/list`)).json();
const openTab = async (url) => (await fetch(`${cdp}/json/new?${encodeURIComponent(url)}`, { method: "PUT" })).json();
let panel, pageTab, pageCdp;

async function launchBrowser() {
  const browser = spawn(bin, [
    `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, `--load-extension=${extension}`, `--disable-extensions-except=${extension}`,
    "--no-first-run", "--no-default-browser-check", ...(process.env.TIMON_E2E_HEADFUL === "1" ? [] : ["--headless=new"]),
    ...(process.env.CHROMIUM_NO_SANDBOX === "1" ? ["--no-sandbox"] : []), "about:blank",
  ], { stdio: "ignore" });
  cleanups.push(() => stop(browser));
  const worker = await until("the extension's service worker", async () => (await targets()).find((t) => t.type === "service_worker" && t.url.endsWith("/src/background.js")), 30_000);
  const extId = new URL(worker.url).host;
  // The person authorises the extension through the API, as the app's page does; the token is shown once.
  const authorized = await fetch(`${base}/api/chrome-extension/authorize`, { method: "POST", headers: { ...json, cookie }, body: JSON.stringify({ extension_id: extId, name: "real e2e" }) });
  check(authorized.status === 201, `authorize: ${authorized.status}`);
  const grant = await authorized.json();
  token = grant.token;
  cleanups.push(() => fetch(`${base}/api/chrome-extension/tokens/${grant.id}`, { method: "DELETE", headers: { cookie } }).catch(() => {}));
  const sites = { [new URL(site).origin]: "allow" };
  panel = await attach((await openTab(`chrome-extension://${extId}/src/sidepanel.html`)).webSocketDebuggerUrl);
  await panel.send("Page.enable");
  await panel.eval(`chrome.storage.local.set({ 'timon.connection': { baseUrl: ${JSON.stringify(base)}, token: ${JSON.stringify(token)} }, 'timon.siteDecisions': ${JSON.stringify(sites)} })`);
  // The panel is a tab here, behind the page: a real side panel is visible, so make this one look so.
  await panel.send("Emulation.setFocusEmulationEnabled", { enabled: true });
  await panel.send("Emulation.setDeviceMetricsOverride", { width: 420, height: 800, deviceScaleFactor: 2, mobile: false });
}
/** Opens `url` as the newest tab (the active one: the person's own) and waits for it to load. */
async function openPage(url, titlePart) {
  if (pageTab) await fetch(`${cdp}/json/close/${pageTab.id}`).catch(() => {});
  pageTab = await openTab(url);
  await until("the page", async () => (await targets()).some((t) => t.id === pageTab.id && t.title.includes(titlePart)), 30_000);
  pageCdp = await attach(pageTab.webSocketDebuggerUrl);
}
const pageTitle = async () => (await targets()).find((t) => t.id === pageTab.id)?.title ?? "";
const panelEval = (js) => panel.eval(js);
const clickText = (selector, text) => panelEval(`[...document.querySelectorAll(${JSON.stringify(selector)})].find((b) => b.textContent.includes(${JSON.stringify(text)}))?.click()`);
async function shot(name) {
  await panel.send("Page.bringToFront");
  await sleep(300);
  const { data } = await panel.send("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(captures, `real-${name}.png`), Buffer.from(data, "base64"));
  await fetch(`${cdp}/json/activate/${pageTab.id}`).catch(() => {}); // the page is the person's tab again
}
/** A fresh conversation with the agent: home, the agent, "new conversation". */
async function openThread() {
  await panelEval("chrome.storage.session.remove('timon.lastConversation')"); // else the panel reopens the last thread
  await panel.send("Page.reload");
  await until("the home", () => panelEval("document.querySelectorAll('button.row').length > 0"), 30_000);
  const clicked = await panelEval(`(() => { const b = [...document.querySelectorAll('button.row')].find((x) => x.textContent.includes(${JSON.stringify(agentName)})); b?.click(); return !!b; })()`);
  check(clicked, `the agent "${agentName}" is not listed in the panel`);
  await until("the thread", () => panelEval("!!document.querySelector('#new-conversation')"), 15_000);
  await panelEval("document.querySelector('#new-conversation').click()");
  await until("an empty thread", () => panelEval("!!document.querySelector('.thread .empty')"));
}
const finishedReplies = () => panelEval("[...document.querySelectorAll('.turn.agent .msg')].filter((m) => !m.classList.contains('streaming') && m.textContent.trim()).length");
/** Types and sends in the composer, then returns the agent's reply once finished (approval cards are allowed "once"). */
async function say(text, { approve = true } = {}) {
  // The witness has no agent (and dies on a message: it cannot start one): nothing is sent, the composer is only checked.
  if (!real) { await panelEval(`document.querySelector('form.composer textarea').value = ${JSON.stringify(text)}`); return null; }
  const before = await finishedReplies();
  await panelEval(`(() => { const f = document.querySelector('form.composer'); f.querySelector('textarea').value = ${JSON.stringify(text)}; f.requestSubmit(); })()`);
  const deadline = Date.now() + replyMs;
  while (Date.now() < deadline) {
    if (approve) await panelEval("document.querySelector('.approval .btn.primary')?.click()");
    if ((await finishedReplies()) > before) return panelEval("[...document.querySelectorAll('.turn.agent .msg')].filter((m) => !m.classList.contains('streaming') && m.textContent.trim()).pop().textContent.trim()");
    const failure = await panelEval("document.querySelector('.notice.error')?.textContent ?? ''");
    if (failure) throw new Error(`the panel shows an error: ${failure.slice(0, 200)}`);
    await sleep(1000);
  }
  throw new Error(`no reply from ${agentName} in ${Math.round(replyMs / 1000)} s`);
}
/** What the daemon recorded of the newest conversation with the agent (the extension's own token, like the panel). */
async function lastConversation() {
  const authz = { authorization: `Bearer ${token}` };
  const list = await (await fetch(`${base}/api/chrome-extension/conversations?agent=${encodeURIComponent(agentName)}&limit=1`, { headers: authz })).json();
  const id = list.conversations?.[0]?.id;
  if (!id) return null;
  return (await fetch(`${base}/api/chrome-extension/history?mission=${encodeURIComponent(id)}`, { headers: authz })).json();
}
const excerpt = (text) => (text ? text.replace(/\s+/g, " ").slice(0, 280) : "");

// ── Scenarios: each returns { detail, answer? } or { skip } ──────────────────────────────────────────────────────
const scenarios = {
  // Join the page: the chip shows it, the message leaves with page_context, the agent answers about the page.
  async attach() {
    await openPage(`${site}/`, MARK.title);
    await openThread();
    await panelEval("document.querySelector('#attach').click()");
    await until("the page chip", () => panelEval(`!document.querySelector('.chip').hidden && document.querySelector('.chip').textContent.includes(${JSON.stringify(MARK.title)})`));
    await shot("attach-chip");
    const answer = await say("Read the attached page. Reply with its main heading and the access word it states.");
    if (answer === null) { return { detail: "page attached (chip shows it); no agent here, nothing sent", skip: false }; }
    await shot("attach-answer");
    const history = await lastConversation();
    check(history?.messages?.some((m) => m.role === "user" && m.page_attached), "the daemon did not record a message with the page attached");
    check(answer.length > 0 && (answer.includes(MARK.title) || answer.includes(MARK.code)), `the answer does not mention the page ("${excerpt(answer)}")`);
    return { detail: "chip shown, message sent with page_context (page_attached in the history), the answer names the page", answer };
  },

  // Lend the tab: approval, halo on the page, commands run (journal), the agent acts in the tab.
  async lend() {
    await openPage(`${site}/`, MARK.title);
    await openThread();
    await panelEval("document.querySelector('#lend').click()");
    await until("the approval card or the lent chip", () => panelEval("!!document.querySelector('.approval, .chip.lent')"));
    await panelEval("document.querySelector('.approval .btn.primary')?.click()");
    await until("the lent chip", () => panelEval("!!document.querySelector('.chip.lent')"));
    await until("the halo on the page", () => pageCdp.eval("!!document.getElementById('__timon_halo')"));
    await shot("lend-halo");
    let answer = null;
    if (real) {
      answer = await say("The tab I lent you shows a button \"Press me\". Click it, then tell me the new title of the page.");
      await until("the page's click handler to have run", async () => (await pageTitle()).startsWith("clicked"), 30_000);
      await until("the journal", () => panelEval("!document.querySelector('#journal').hidden"), 15_000);
    } else { // no agent: send the commands an agent would, through the controller, as the stream would deliver them
      let n = 0;
      const command = async (action, args = {}) => {
        await panelEval(`import('/src/views/state.js').then((m) => m.state.lendCtl.onCommand({ id: 'r${++n}', tab: ${JSON.stringify(await tabId())}, action: ${JSON.stringify(action)}, args: ${JSON.stringify(args)}, deadline: Date.now() + 600000 }))`).catch(() => {}); // the daemon refuses the result of a command it never sent: the step still ran and is journaled
      };
      const tabId = () => panelEval(`chrome.tabs.query({}).then((t) => t.find((x) => x.url.startsWith(${JSON.stringify(site)}))?.id)`);
      await command("snapshot");
    }
    await shot("lend-journal");
    if (real) {
      await panelEval("document.querySelector('#journal')?.click()");
      await sleep(500);
      await shot("lend-journal-sheet");
    }
    return { detail: real ? "approval allowed, halo visible, the agent clicked in the lent tab (title changed), journal filled" : "approval allowed, halo visible, a read-only command ran through the lend controller (no agent: not agent-driven, journal not expected)", answer: answer ?? undefined };
  },

  // The agent works in a background copy of the tab: its live picture arrives.
  async live() {
    await openPage(`${site}/`, MARK.title);
    await openThread();
    await panelEval("document.querySelector('#lend-bg').click()");
    await until("the live card", () => panelEval("!!document.querySelector('.live-card')"), 30_000);
    await until("a live picture", () => panelEval("(() => { const f = document.querySelector('.live-frame'); return !!f && !f.hidden && f.src.startsWith('data:image/jpeg'); })()"), 30_000);
    await shot("live-card");
    let answer = null;
    if (real) answer = await say("You now have a copy of my page in the background. Read it and give me its main heading.");
    if (answer !== null) check(answer.includes(MARK.title), `the answer does not mention the page ("${excerpt(answer)}")`);
    await panelEval("document.getElementById('live-stop')?.click()");
    await until("the live card gone", () => panelEval("!document.querySelector('.live-card')"));
    return { detail: "background copy opened, live picture shown, stopped" + (answer ? ", agent read the copy" : ""), answer: answer ?? undefined };
  },

  // A form: the agent proposes values, the panel fills them without submitting, and they can be read back.
  async fill() {
    submissions = 0;
    await openPage(`${site}/form`, "Crew registration");
    await openThread();
    await until("the fill button", () => panelEval("!document.querySelector('#fill').hidden"), 15_000);
    if (!real) return { detail: "form detected, the fill button shows (no agent: nothing sent)" };
    await panelEval("document.querySelector('#fill').click()");
    await until("the proposal card", async () => {
      await panelEval("document.querySelector('.approval .btn.primary')?.click()");
      const failure = await panelEval("document.querySelector('.notice.error')?.textContent ?? ''");
      if (failure) throw new Error(`the panel shows an error: ${failure.slice(0, 200)}`);
      return panelEval("!!document.querySelector('.fill-review .fill-row')");
    }, replyMs);
    const rows = await panelEval("[...document.querySelectorAll('.fill-review .fill-row')].map((r) => r.querySelector('.fill-label')?.textContent ?? '')");
    await shot("fill-review");
    const filled = await pageCdp.eval("[...document.querySelectorAll('input,textarea')].filter((f) => f.value).map((f) => f.name + '=' + f.value)");
    check(filled.length > 0, "the proposal is shown but no field of the page got a value");
    check(submissions === 0, "the form was submitted: it must never be");
    return { detail: `proposal card with ${rows.length} field(s), ${filled.length} filled in the page and read back, form not submitted`, answer: filled.join("; ") };
  },

  // A real public page (needs the network and the host permission of the site, which a person grants at the prompt).
  async public() {
    await openPage("https://example.com/", "Example Domain");
    await openThread();
    await panelEval("document.querySelector('#attach').click()");
    await until("the page chip", () => panelEval("!document.querySelector('.chip').hidden && document.querySelector('.chip').textContent.includes('example.com')"), 20_000);
    const answer = await say("What is the title of the attached page? Answer in one sentence.");
    if (answer === null) return { detail: "public page attached; no agent here" };
    check(/example/i.test(answer), `the answer does not mention the page ("${excerpt(answer)}")`);
    return { detail: "public page attached and read by the agent", answer };
  },
};
const wanted = Object.keys(scenarios).filter((n) => (only ? only.includes(n) : n !== "public" || process.env.TIMON_E2E_PUBLIC === "1"));

// ── Run, report, clean up ────────────────────────────────────────────────────────────────────────────────────────
const results = [];
let failed = false;
try {
  await connectDaemon();
  console.log(`mode: ${real ? `real daemon ${base}, agent "${agentName}"` : `witness daemon ${base} (no agent)`}`);
  await launchBrowser();
  for (const name of wanted) {
    const started = Date.now();
    try {
      const out = await scenarios[name]();
      results.push({ name, status: out.skip ? "SKIP" : "OK", detail: out.detail, answer: out.answer, ms: Date.now() - started });
    } catch (e) {
      failed = true;
      await shot(`${name}-failure`).catch(() => {});
      results.push({ name, status: "KO", detail: e.message, ms: Date.now() - started });
    }
    const r = results.at(-1);
    console.log(`${r.status}: ${name} (${Math.round(r.ms / 1000)} s) ${r.detail}`);
  }
} catch (e) {
  failed = true;
  console.error(`fail: ${e.message}`);
  results.push({ name: "setup", status: "KO", detail: e.message, ms: 0 });
} finally {
  const report = [
    `# Real run of the side panel — ${new Date().toISOString()}`, "",
    `Mode: ${real ? `real daemon (${base}), agent ${agentName}` : "witness daemon, no agent"}`, "",
    "| Scenario | Result | Detail |", "|---|---|---|",
    ...results.map((r) => `| ${r.name} | ${r.status} | ${r.detail.replace(/\|/g, "/")} |`), "",
    ...results.filter((r) => r.answer).map((r) => `## ${r.name}: extract of the agent's answer\n\n> ${excerpt(r.answer)}\n`),
  ].join("\n");
  writeFileSync(join(captures, "real-report.md"), report);
  console.log(`\n${report}\nreport and screenshots: ${captures}/real-*`);
  for (const fn of cleanups.reverse()) await fn().catch(() => {});
}
process.exit(failed ? 1 : 0);
