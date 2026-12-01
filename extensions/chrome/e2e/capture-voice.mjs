// Checks the voice of the side panel in a throwaway Chromium profile, and captures it (light and dark).
// No npm dependency and no daemon: the daemon's routes are answered by a fixture injected in the page, and the
// browser's speech recognizer is replaced by a scripted one (a headless browser has no microphone).
// What it asserts: the first press on the microphone asks for consent; accepting starts the dictation and the
// words land in the composer; the listen button of an answer is shown, plays and stops; the Voice switches
// are saved.
//
// Usage:  CHROMIUM_BIN=/path/to/chromium node extensions/chrome/e2e/capture-voice.mjs <out-dir> [label] [width]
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
if (!out) throw new Error("usage: capture-voice.mjs <out-dir> [label] [width]");
const label = process.argv[3] ?? "voice";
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
  const agents = [{ name: 'Tim', project: 'timon', emoji: '\\u{1F9AB}', color: '#f0a48f', icon_url: null, role: 'main', look: { shape: 'squircle', color: '#7a4f35', eyes: 'pill', acc: 'baton' }, avatar: 'mascot' }];
  const history = [
    { role: 'user', text: 'Summarise the release plan.' },
    { role: 'assistant', text: 'The plan has **three milestones**: freeze on the 4th, beta on the 11th, notes on the 18th.' },
  ];
  // A half-second tone: the "voice" of the fixture daemon.
  const wav = () => {
    const n = 4000, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.sin(i / 8) * 3000, true);
    return buf;
  };
  window.__tts = [];
  window.fetch = async (url, init) => {
    const u = String(url);
    if (!u.startsWith(BASE)) return real(url, init);
    const path = u.slice(BASE.length);
    if (path === '/projects') return json({ projects: [{ slug: 'timon', name: 'Timon', color: '#f0a48f', workspace: null }] });
    if (path === '/agents') return json({ agents });
    if (path.startsWith('/conversations')) return json({ conversations: [{ id: 'c1', agent: 'Tim', title: 'Release plan', started_at: Date.now() - 60e3, ended_at: Date.now(), status: 'done' }] });
    if (path.startsWith('/history')) return json({ messages: history });
    if (path === '/voice') return json({ tts: true });
    if (path === '/tts') { window.__tts.push(JSON.parse(init.body).text); return new Response(wav(), { headers: { 'content-type': 'audio/wav' } }); }
    return json({}, 404);
  };
  // A scripted recognizer: start -> onstart, then two results (interim, final) a moment apart.
  class FakeRecognition {
    start() {
      window.__recognizerStarts = (window.__recognizerStarts || 0) + 1;
      setTimeout(() => this.onstart?.(), 50);
      const result = (text, isFinal) => ({ results: [Object.assign([{ transcript: text }], { isFinal })] });
      setTimeout(() => this.onresult?.(result('can you read', false)), 150);
      setTimeout(() => this.onresult?.(result('can you read the plan to me', true)), 300);
    }
    stop() { setTimeout(() => this.onend?.(), 20); }
    abort() { this.onend?.(); }
  }
  window.webkitSpeechRecognition = FakeRecognition;
  window.SpeechRecognition = FakeRecognition;
})();`;

// ---- Chrome ------------------------------------------------------------------
const profile = mkdtempSync(join(tmpdir(), "timon-chrome-voice-"));
cleanups.push(async () => rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }));
const port = 9722 + Math.floor(Math.random() * 400);
const browser = spawn(bin, [
  `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, `--load-extension=${extension}`,
  `--disable-extensions-except=${extension}`, "--no-first-run", `--lang=${process.env.CAPTURE_LANG ?? "en-US"}`, "--no-default-browser-check", "--headless=new",
  "--autoplay-policy=no-user-gesture-required", "--lang=en-US",
  ...(process.env.CHROMIUM_NO_SANDBOX === "1" ? ["--no-sandbox"] : []), "about:blank",
], { stdio: "ignore" });
cleanups.push(() => stop(browser));
const cdp = `http://127.0.0.1:${port}`;
const targets = async () => (await fetch(`${cdp}/json/list`)).json();
const openTab = async (url) => (await fetch(`${cdp}/json/new?${encodeURIComponent(url)}`, { method: "PUT" })).json();
const ok = (msg) => console.log(`ok: ${msg}`);
const check = (cond, msg) => { if (!cond) throw new Error(msg); };

let failed = false;
try {
  const worker = await until("the service worker", async () => (await targets()).find((t) => t.type === "service_worker" && t.url.endsWith("/src/background.js")));
  const panelUrl = `chrome-extension://${new URL(worker.url).host}/src/sidepanel.html`;
  const target = await openTab(panelUrl);
  const panel = await attach(target.webSocketDebuggerUrl);
  await panel.send("Page.enable");
  await panel.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile: false });
  await panel.eval(`chrome.storage.local.set({ 'timon.connection': { baseUrl: 'http://127.0.0.1:1', token: 'tcx_capture' } }); chrome.storage.local.remove('timon.voice'); chrome.storage.session.remove('timon.lastConversation')`);
  await panel.send("Page.addScriptToEvaluateOnNewDocument", { source: FIXTURE });
  await panel.send("Page.reload");
  const shot = async (name) => {
    for (const scheme of ["light", "dark"]) {
      await panel.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: scheme }] });
      await sleep(250);
      const { data } = await panel.send("Page.captureScreenshot", { format: "png" });
      writeFileSync(join(out, `${label}-${name}-${scheme}.png`), Buffer.from(data, "base64"));
    }
  };
  const click = (sel) => panel.eval(`document.querySelector(${JSON.stringify(sel)}).click()`);
  const pointer = (sel, type) => panel.eval(`document.querySelector(${JSON.stringify(sel)}).dispatchEvent(new PointerEvent(${JSON.stringify(type)}, { button: 0, bubbles: true }))`);

  await until("the home", () => panel.eval("document.querySelectorAll('button.row').length > 0"));
  await panel.eval("document.querySelector('button.row').click()");
  await until("the history", () => panel.eval("document.querySelectorAll('.msg').length >= 2"));

  // Read aloud: the button shows up (the fixture daemon has a voice), plays, and stops.
  await until("the listen button", () => panel.eval("!!document.querySelector('.listen:not([hidden])')"));
  await shot("01-thread-with-mic-and-listen");
  await click(".listen");
  await until("playing", () => panel.eval("document.querySelector('.listen').dataset.state === 'playing' || window.__tts.length > 0"));
  check((await panel.eval("window.__tts[0]")).startsWith("The plan has three milestones"), "the answer is spoken without its markdown");
  ok("the listen button asks the daemon for the answer as plain speech");
  await sleep(150);
  await shot("02-reading-aloud");
  await until("end of reading", () => panel.eval("document.querySelector('.listen').dataset.state === 'idle'"));
  ok("the button returns to idle when the reading ends");

  // Dictation: the first press asks for consent.
  await pointer("#mic", "pointerdown");
  await pointer("#mic", "pointerup");
  await until("the consent card", () => panel.eval("!!document.querySelector('.notice.consent')"));
  check((await panel.eval("window.__recognizerStarts || 0")) === 0, "nothing is recorded before the person agrees");
  await shot("03-dictation-consent");
  await panel.eval("document.querySelector('.notice.consent .btn.primary').click()");
  await until("the dictation", () => panel.eval("document.querySelector('#mic').dataset.state === 'listening'"));
  await sleep(120);
  await shot("04-dictating");
  await until("the words", () => panel.eval("document.querySelector('textarea').value === 'can you read the plan to me'"));
  ok("consent, then the dictated words land in the composer");
  await pointer("#mic", "pointerdown");
  await pointer("#mic", "pointerup");
  await until("idle again", () => panel.eval("document.querySelector('#mic').dataset.state === 'idle'"));
  check((await panel.eval("window.__recognizerStarts")) === 1, "one recognizer session");
  check((await panel.eval("chrome.storage.local.get('timon.voice').then((o) => o['timon.voice'].dictation)")) === "on", "the choice is kept");
  ok("a second tap stops it, and the choice is saved");

  // The Voice section of Settings: both switches, then dictation off asks again.
  await click('.topbar-tools .icon-btn:nth-last-child(2)');
  await until("the settings", () => panel.eval("!!document.querySelector('.voice-settings input')"));
  await shot("05-voice-settings");
  await panel.eval("document.querySelectorAll('.voice-settings input')[1].click()");
  await until("autoplay saved", () => panel.eval("chrome.storage.local.get('timon.voice').then((o) => o['timon.voice'].autoplay === true)"));
  await panel.eval("document.querySelectorAll('.voice-settings input')[0].click()");
  await until("dictation off saved", () => panel.eval("chrome.storage.local.get('timon.voice').then((o) => o['timon.voice'].dictation === 'off')"));
  ok("the switches are saved");

  fetch(`${cdp}/json/close/${target.id}`).catch(() => {});
  console.log(`captured into ${out} (${label}, ${width}px)`);
} catch (err) {
  failed = true;
  console.error(`fail: ${err.message}`);
} finally {
  for (const fn of cleanups.reverse()) await fn().catch(() => {});
}
process.exit(failed ? 1 : 0);
