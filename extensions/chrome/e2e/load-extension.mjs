// End-to-end check of the Chrome extension, in a throwaway Chromium profile. No npm dependency (the
// repository has no Playwright): it speaks the Chrome DevTools Protocol over the remote-debugging port with
// Node's built-in fetch and WebSocket.
//
// Usage:  CHROMIUM_BIN=/path/to/chromium node extensions/chrome/e2e/load-extension.mjs
//
// What it does, in order:
//  1. loads the unpacked extension and checks that its service worker starts;
//  2. starts a witness daemon (orchestrator/tests/helpers/chrome-witness.ts: the extension routes on a free
//     loopback port, a throwaway TIMON_HOME, one person, one agent, one pairing code);
//  3. opens the side panel as a tab and pairs it with the code, then checks GET /me, the projects and the agents;
//  4. serves a local page, attaches it from the panel and checks the `page_context` the panel would send
//     (the message call is intercepted in the panel: no real agent is started);
//  5. opens three product pages, compares them from the picker and checks the `page_context` ARRAY sent, then
//     draws a table answer and checks its scroll box and exports. With E2E_CAPTURE_DIR set, takes screenshots
//     of the picker and of the table there (a folder outside the repository).
// Everything it starts (browser, daemon, page server) is stopped and its folders removed, even on failure.
//
// CHROMIUM_NO_SANDBOX=1 adds --no-sandbox (throwaway profile only), for an environment that sandboxes Chrome itself.
//
// Needs a Chromium or Chrome for Testing build: branded Chrome 137+ ignores --load-extension. Never point
// it at a personal profile: the profile is a fresh temporary folder. Step 2 onward needs the orchestrator's
// node_modules (tsx); without them only step 1 runs.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const bin = process.env.CHROMIUM_BIN;
if (!bin) {
  console.log("skipped: set CHROMIUM_BIN to a Chromium / Chrome for Testing binary");
  process.exit(0);
}
const extension = resolve(import.meta.dirname, "..");
const orchestrator = resolve(extension, "..", "..", "orchestrator");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cleanups = [];
const captureDir = process.env.E2E_CAPTURE_DIR;
if (captureDir) mkdirSync(captureDir, { recursive: true });
const step = (msg) => console.log(`ok: ${msg}`);
function check(cond, msg) {
  if (!cond) throw new Error(msg);
}
async function until(what, fn, ms = 20_000) {
  const deadline = Date.now() + ms;
  let last;
  while (Date.now() < deadline) {
    try {
      const value = await fn();
      if (value) return value;
    } catch (err) {
      last = err;
    }
    await sleep(250);
  }
  throw new Error(`timed out waiting for ${what}${last ? ` (${last.message})` : ""}`);
}

/** Stops a child for real: waits for its exit, falls back to SIGKILL, so the folder it wrote in can be removed. */
async function stop(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const exited = new Promise((r) => child.once("exit", r));
  child.kill("SIGTERM");
  const timer = setTimeout(() => child.kill("SIGKILL"), 5_000);
  await exited;
  clearTimeout(timer);
}

function removeDir(dir) {
  rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
}

/** A minimal CDP session on one target's websocket. */
async function attach(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve_, reject) => { ws.onopen = resolve_; ws.onerror = () => reject(new Error("devtools socket failed")); });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    const p = pending.get(msg.id);
    if (!p) return;
    pending.delete(msg.id);
    if (msg.error) p.reject(new Error(msg.error.message)); else p.resolve(msg.result);
  };
  const send = (method, params = {}) => new Promise((resolve_, reject) => {
    id += 1;
    pending.set(id, { resolve: resolve_, reject });
    setTimeout(() => reject(new Error(`${method} got no answer in 10 s`)), 10_000).unref();
    ws.send(JSON.stringify({ id, method, params }));
  });
  cleanups.push(async () => ws.close());
  return {
    /** A PNG of the page at the given CSS size, written to `file`. */
    async shot(file, width = 380, height = 760) {
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile: false });
      const out = await send("Page.captureScreenshot", { format: "png" });
      writeFileSync(file, Buffer.from(out.data, "base64"));
    },
    /** Evaluates an expression in the page (promises awaited) and returns its JSON value. */
    /** Gives the page the size of the side panel (a tab is much wider), until the next call. */
    async resize(width = 380, height = 760) {
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile: false });
    },
    async eval(expression) {
      const out = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (out.exceptionDetails) throw new Error(out.exceptionDetails.exception?.description ?? out.exceptionDetails.text);
      return out.result.value;
    },
  };
}

const profile = mkdtempSync(join(tmpdir(), "timon-chrome-e2e-"));
const home = mkdtempSync(join(tmpdir(), "timon-chrome-e2e-home-"));
cleanups.push(async () => removeDir(home), async () => removeDir(profile));
const port = 9222 + Math.floor(Math.random() * 500);
const browser = spawn(bin, [
  `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, `--load-extension=${extension}`,
  `--disable-extensions-except=${extension}`, "--no-first-run", "--no-default-browser-check", "--headless=new",
  // Only for a host whose own sandbox forbids Chrome's (a renderer then crashes on the first page it opens).
  ...(process.env.CHROMIUM_NO_SANDBOX === "1" ? ["--no-sandbox"] : []), "about:blank",
], { stdio: "ignore" });
cleanups.push(() => stop(browser));
const cdp = `http://127.0.0.1:${port}`;
const targets = async () => (await fetch(`${cdp}/json/list`)).json();
const openTab = async (url) => (await fetch(`${cdp}/json/new?${encodeURIComponent(url)}`, { method: "PUT" })).json();

let failed = false;
try {
  // 1. the service worker
  const worker = await until("the extension service worker", async () =>
    (await targets()).find((t) => t.type === "service_worker" && t.url.endsWith("/src/background.js")));
  step(`service worker started (${worker.url})`);
  const extId = new URL(worker.url).host;

  if (!existsSync(join(orchestrator, "node_modules", "tsx"))) {
    console.log("skipped: the pairing steps need the orchestrator's node_modules (tsx)");
  } else {
    // 2. the witness daemon
    const daemon = spawn(process.execPath, ["--import", "tsx", "tests/helpers/chrome-witness.ts"], {
      cwd: orchestrator,
      // NODE_TEST_CONTEXT: the helper installs a test licence, which the daemon grants only to a test run.
      env: { ...process.env, TIMON_HOME: home, NODE_TEST_CONTEXT: "child-v8" },
      stdio: ["ignore", "pipe", "pipe"],
    });
    cleanups.push(() => stop(daemon));
    let out = "";
    let err = "";
    daemon.stdout.on("data", (d) => { out += d; });
    daemon.stderr.on("data", (d) => { err += d; });
    const ready = await until("the witness daemon", () => {
      check(daemon.exitCode === null, `the witness daemon exited: ${err.slice(0, 500)}`);
      const line = out.split("\n").find((l) => l.startsWith("{"));
      return line ? JSON.parse(line) : null;
    }, 60_000);
    const base = `http://127.0.0.1:${ready.port}`;
    step(`witness daemon on ${base}, pairing code issued`);

    // 3. pair through the side panel
    const panelTarget = await openTab(`chrome-extension://${extId}/src/sidepanel.html`);
    const panel = await attach(panelTarget.webSocketDebuggerUrl);
    await until("the pairing form", () => panel.eval("!!document.querySelector('#code')"));
    await panel.eval(`(() => {
      document.querySelector('#addr').value = ${JSON.stringify(base)};
      document.querySelector('#code').value = ${JSON.stringify(ready.code)};
      document.querySelector('form').requestSubmit();
    })()`);
    await until("the agent list after pairing", () => panel.eval("[...document.querySelectorAll('button.row')].some((b) => b.textContent.includes('e2e-agent'))"));
    step("pairing code accepted, the panel lists the agent");
    const token = await panel.eval("chrome.storage.local.get('timon.connection').then((o) => o['timon.connection'].token)");
    check(typeof token === "string" && token.startsWith("tcx_"), "the stored token is not an extension token");
    const api = (path) => panel.eval(`fetch(${JSON.stringify(base + "/api/chrome-extension" + path)}, { headers: { authorization: 'Bearer ${token}' } }).then(async (r) => ({ status: r.status, body: await r.json() }))`);
    const me = await api("/me");
    check(me.status === 200 && me.body.user?.name === "E2E Person" && me.body.extension_id === extId, `GET /me: ${JSON.stringify(me)}`);
    const projects = await api("/projects");
    const agents = await api("/agents");
    check(projects.status === 200 && Array.isArray(projects.body.projects), "GET /projects");
    check(agents.body.agents?.some((a) => a.name === "e2e-agent"), "GET /agents lacks e2e-agent");
    step(`GET /me -> ${me.body.user.name}; ${projects.body.projects.length} project(s), ${agents.body.agents.length} agent(s)`);

    // 4. attach a local page
    const marker = "timon-e2e-marker-4242";
    const pageServer = createServer((_req, res) => {
      res.setHeader("content-type", "text/html; charset=utf-8");
      res.end(`<!doctype html><title>E2E page</title><h1>Hello</h1><p>${marker}</p><input type="password" value="hunter2-secret"><script>var hidden = 'script-body'</script>`);
    });
    await new Promise((r) => pageServer.listen(0, "127.0.0.1", r));
    cleanups.push(async () => pageServer.close());
    const pageUrl = `http://127.0.0.1:${pageServer.address().port}/`;
    await panel.eval("[...document.querySelectorAll('button.row')].find((b) => b.textContent.includes('e2e-agent')).click()");
    await until("the thread", () => panel.eval("!!document.querySelector('#attach')"));
    // The call that would start a conversation is recorded and answered locally: no agent runs.
    await panel.eval(`(() => {
      const real = window.fetch;
      window.__sent = [];
      window.fetch = (url, init) => {
        if (String(url).endsWith('/messages')) {
          window.__sent.push(JSON.parse(init.body));
          return Promise.resolve(new Response(JSON.stringify({ mission_id: crypto.randomUUID(), spawned: true, page_attached: true, page_truncated: false }), { status: 201 }));
        }
        return real(url, init);
      };
    })()`);
    const pageTab = await openTab(pageUrl); // the newest tab is the active one the panel reads
    await until("the page to load", async () => (await targets()).some((t) => t.id === pageTab.id && t.title === "E2E page"));
    await panel.eval("document.querySelector('#attach').click()");
    await until("the attached-page chip", () => panel.eval("!document.querySelector('.chip').hidden"), 15_000).catch(async (e) => {
      throw new Error(`${e.message}; panel says: ${await panel.eval("document.body.innerText")}`);
    });
    await panel.eval(`(() => {
      const box = document.querySelector('textarea');
      box.value = 'what is on this page?';
      document.querySelector('form.composer').requestSubmit();
    })()`);
    const sent = await until("the message", () => panel.eval("window.__sent[0] ?? null"));
    const ctx = sent.page_context;
    check(sent.agent === "e2e-agent" && sent.message === "what is on this page?", `message: ${JSON.stringify(sent)}`);
    check(ctx && ctx.url === pageUrl && ctx.title === "E2E page", `page_context url/title: ${JSON.stringify(ctx)}`);
    check(ctx.text?.includes(marker) && ctx.text.includes("Hello"), "page_context lacks the page text");
    check(!JSON.stringify(ctx).includes("hunter2-secret") && !ctx.text.includes("script-body"), "page_context leaks a password value or a script");
    step(`page attached: page_context { url: ${ctx.url}, title: "${ctx.title}", ${ctx.text.length} chars, truncated: ${ctx.truncated} }; password field and script left out`);

    // 5. compare three tabs
    const offers = [["Alpha plan", "19 EUR per month, 5 seats, email support"], ["Beta plan", "29 EUR per month, 20 seats, phone support"], ["Gamma plan", "9 EUR per month, 1 seat, community support"]];
    const offerServer = createServer((req, res) => {
      const [name, detail] = offers[Number(req.url.slice(1))] ?? ["?", "?"];
      res.setHeader("content-type", "text/html; charset=utf-8");
      res.end(`<!doctype html><title>${name}</title><h1>${name}</h1><p>${detail}</p><input type="password" value="hunter2-secret">`);
    });
    await new Promise((r) => offerServer.listen(0, "127.0.0.1", r));
    cleanups.push(async () => offerServer.close());
    const offerBase = `http://127.0.0.1:${offerServer.address().port}`;
    for (let i = 0; i < offers.length; i += 1) {
      const tab = await openTab(`${offerBase}/${i}`);
      await until(`offer ${i} to load`, async () => (await targets()).some((t) => t.id === tab.id && t.title === offers[i][0]));
    }
    // A fresh thread: the picker lives in the composer.
    await panel.eval("document.querySelector('#compare').click()");
    await until("the tab picker", () => panel.eval("document.querySelectorAll('.compare-row').length >= 3"));
    await panel.eval(`(() => {
      for (const row of document.querySelectorAll('.compare-row')) row.querySelector('input').checked = row.textContent.includes('127.0.0.1') && /plan/.test(row.textContent);
    })()`);
    if (captureDir) await panel.shot(join(captureDir, "o-picker.png"));
    await panel.eval("window.__sent.length = 0");
    await panel.eval("document.querySelector('.compare-actions .primary').click()");
    const compared = await until("the comparison message", () => panel.eval("window.__sent[0] ?? null"), 20_000).catch(async (e) => {
      throw new Error(`${e.message}; panel says: ${await panel.eval("document.body.innerText")}`);
    });
    const pages = compared.page_context;
    check(Array.isArray(pages) && pages.length === 3, `page_context is not an array of three: ${JSON.stringify(compared).slice(0, 300)}`);
    check(pages.every((p, i) => p.url === `${offerBase}/${i}` && p.title === offers[i][0] && p.text.includes(offers[i][1])), "an offer's text is missing or out of order");
    check(!JSON.stringify(pages).includes("hunter2-secret"), "a password value left the page");
    check(/Markdown/.test(compared.message), `no comparison instruction: ${compared.message}`);
    step(`compared ${pages.length} tabs: page_context is an array (${pages.map((p) => p.title).join(", ")}), instruction sent, password left out`);

    // The answer: a table in a scroll box, with its exports. Drawn the way an agent reply is, at the panel's width
    // (opened as a tab the page is wider and a short table would not need to scroll).
    await panel.resize();
    const shape = await panel.eval(`(async () => {
      const { renderMarkdown } = await import('./markdown.js');
      const { tableExports } = await import('./views/compare.js');
      const answer = '| Criterion | Alpha plan | Beta plan | Gamma plan |\\n|---|---|---|---|\\n| Price | 19 EUR per month | 29 EUR per month | 9 EUR per month |\\n| Seats | 5 | 20 | 1 |\\n| Support | Email | Phone | Community |\\n\\n**Pick Alpha** for a small team.';
      const msg = document.createElement('div');
      msg.className = 'msg md';
      msg.append(...renderMarkdown(answer));
      const stack = document.createElement('div');
      stack.className = 'stack';
      stack.append(msg, ...tableExports(answer));
      const thread = document.querySelector('.thread');
      thread.append(stack);
      thread.scrollTop = thread.scrollHeight;
      const wrap = msg.querySelector('.md-table');
      return { exports: stack.querySelectorAll('.exports button').length, scrolls: wrap.scrollWidth > wrap.clientWidth, panelOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth };
    })()`);
    check(shape.exports === 2, `export buttons: ${JSON.stringify(shape)}`);
    check(shape.scrolls && !shape.panelOverflow, `the table must scroll inside its box without widening the panel: ${JSON.stringify(shape)}`);
    if (captureDir) await panel.shot(join(captureDir, "o-table.png"));
    step("table answer drawn in a scroll box (panel not widened), Markdown and CSV exports offered");
  }
} catch (err) {
  failed = true;
  console.error(`fail: ${err.message}`);
} finally {
  for (const fn of cleanups.reverse()) await fn().catch(() => {});
}
process.exit(failed ? 1 : 0);
