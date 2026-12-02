// Regenerates the whole presentation set (see present.mjs) in one go: runs every capture script with PRESENT_DIR set,
// then copies the pictures under their numbered names and writes INDEX.md (French and English captions).
//
// Usage:  CHROMIUM_BIN=/path/to/chrome CHROMIUM_NO_SANDBOX=1 node extensions/chrome/e2e/present-all.mjs [out-dir]
// Default out-dir: /tmp/timon-captures/present. Needs no npm dependency; each script has its own fixtures (capture-app-settings.mjs starts a demo daemon and the app).
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { ROWS } from "./present-rows.mjs";

if (!process.env.CHROMIUM_BIN) { console.log("skipped: set CHROMIUM_BIN to a Chromium / Chrome for Testing binary"); process.exit(0); }
const dest = resolve(process.argv[2] ?? join(tmpdir(), "timon-captures", "present"));
const scratch = mkdtempSync(join(tmpdir(), "timon-present-"));
const win = join(scratch, "win"); // the whole-browser views and the pictures the scripts write through snap()
mkdirSync(win, { recursive: true });
const WIDTH = "400"; // the side panel's width in the set

// script -> arguments after <out-dir>
const RUNS = {
  views: ["capture-views.mjs", "view", WIDTH],
  live: ["live.mjs"],
  journal: ["journal.mjs"],
  fill: ["fill-form.mjs"],
  annotate: ["annotate.mjs"],
  ask: ["ask.mjs"],
  agents: ["agents.mjs"],
  watch: ["capture-watch.mjs", WIDTH],
  group: ["capture-group.mjs", "group", WIDTH],
  teach: ["capture-teach.mjs", WIDTH],
  control: ["capture-control.mjs", "view", WIDTH],
  newtab: ["newtab.mjs", "view"],
  appsettings: ["capture-app-settings.mjs"], // the app's own screen: needs the app's and orchestrator's node_modules and builds the app once
};
for (const [key, [script, ...args]] of Object.entries(RUNS)) {
  const out = join(scratch, key);
  mkdirSync(out, { recursive: true });
  console.log(`running ${script}`);
  const r = spawnSync(process.execPath, [join(import.meta.dirname, script), out, ...args], { env: { ...process.env, PRESENT_DIR: win }, stdio: ["ignore", "ignore", "inherit"], timeout: 540_000 });
  if (r.status !== 0) { console.error(`${script} failed (exit ${r.status})`); process.exit(1); }
}

mkdirSync(dest, { recursive: true });
for (const f of readdirSync(dest)) if (/\.(png|md)$/.test(f)) rmSync(join(dest, f));
const table = [];
for (const row of ROWS) {
  const files = [];
  for (const scheme of ["dark", "light"]) {
    const candidates = [join(scratch, row.src, `${row.key}-${scheme}.png`), join(win, `${row.key}-${scheme}.png`)];
    const from = candidates.find(existsSync);
    if (!from) throw new Error(`missing picture for ${row.n} ${row.name} (${scheme}): ${row.key}`);
    const name = `${row.n}-${row.name}-${scheme}.png`;
    copyFileSync(from, join(dest, name));
    files.push(name);
  }
  table.push(`| ${row.n} | ${files.join("<br>")} | ${row.size} | ${row.fr} | ${row.en} |`);
}
writeFileSync(join(dest, "INDEX.md"), `# Timon in Chrome — presentation captures

Panel views are 400 px wide; “browser” views are 1440×900 and show the side panel next to a page (see the note below).
All in English, light and dark. Demo data only (fictional pages, agents and conversations); the pages are served under
demo names (stride.example, lumen.example…), never 127.0.0.1.

| # | Files | Size | Caption (French) | Caption (EN) |
|---|---|---|---|---|
${table.join("\n")}

Note: headless Chrome has no window frame and cannot photograph its own side panel. In the browser views the page and the panel
are real screenshots taken at the size they have in a 1440×900 window, placed side by side inside a drawn browser frame.
`);
rmSync(scratch, { recursive: true, force: true });
console.log(`wrote ${ROWS.length * 2} pictures and INDEX.md into ${dest}`);
