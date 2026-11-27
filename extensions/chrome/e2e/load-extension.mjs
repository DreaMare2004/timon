// End-to-end smoke check: loads the unpacked extension in a throwaway Chromium profile and checks that
// its service worker starts. No npm dependency (the repository has no Playwright): it speaks the Chrome
// DevTools Protocol over the remote-debugging port with Node's built-in fetch and WebSocket.
//
// Usage:  CHROMIUM_BIN=/path/to/chromium node extensions/chrome/e2e/load-extension.mjs
//
// Needs a Chromium or Chrome for Testing build: branded Chrome 137+ ignores --load-extension. Never point
// it at a personal profile: the profile is a fresh temporary folder, removed at the end. The daemon is not
// involved here (the pairing contract is covered by the orchestrator's routes.test.ts); to try a real
// pairing, start a daemon with a temporary TIMON_HOME and follow public-docs/docs/usage/chrome-extension.md.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const bin = process.env.CHROMIUM_BIN;
if (!bin) {
  console.log("skipped: set CHROMIUM_BIN to a Chromium / Chrome for Testing binary");
  process.exit(0);
}
const extension = resolve(import.meta.dirname, "..");
const profile = mkdtempSync(join(tmpdir(), "timon-chrome-e2e-"));
const port = 9222 + Math.floor(Math.random() * 500);
const child = spawn(bin, [
  `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, `--load-extension=${extension}`,
  `--disable-extensions-except=${extension}`, "--no-first-run", "--no-default-browser-check", "--headless=new", "about:blank",
], { stdio: "ignore" });

let failed = true;
try {
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    try {
      const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const worker = targets.find((t) => t.type === "service_worker" && t.url.endsWith("/src/background.js"));
      if (worker) {
        console.log(`ok: service worker started (${worker.url})`);
        failed = false;
        break;
      }
    } catch { /* browser not up yet */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  if (failed) console.error("fail: the extension service worker did not start within 20 s");
} finally {
  child.kill();
  rmSync(profile, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
