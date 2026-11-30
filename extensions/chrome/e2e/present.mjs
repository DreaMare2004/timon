// Helpers of the presentation captures (shared by the e2e scripts when PRESENT_DIR is set; nothing here runs in a
// normal check). Two kinds of picture: the side panel alone (400 px wide, light and dark) and a "whole browser" view
// (1440x900) that shows the panel next to a real page. Headless Chrome has no window frame and cannot screenshot its own
// side panel, so the whole-browser view is composed: the page and the panel are each shot at the size they would have
// in a 1440x900 window, then drawn side by side inside a plain browser frame (tab, address bar). The pixels of the page
// and of the panel are real; only the frame around them is drawn.
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * A copy of the extension that speaks English whatever the machine's language (the presentation set is English-first;
 * Chrome for Testing on macOS follows the system language and ignores --lang). The copy has no French catalogue, so
 * chrome.i18n falls back to the default locale, and the places that read the UI language get "en-US". The extension
 * itself is not changed. Returns the folder to load.
 */
export function englishExtension(source, { hosts = [] } = {}) {
  if (process.env.CAPTURE_LANG && !process.env.CAPTURE_LANG.startsWith("en")) return source;
  const dir = mkdtempSync(join(tmpdir(), "timon-ext-en-"));
  cpSync(source, dir, { recursive: true, filter: (s) => !s.includes(`${join(source, "e2e")}`) && !s.includes(`${join(source, "_locales", "fr")}`) });
  const walk = (d) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (p.endsWith(".js")) writeFileSync(p, readFileSync(p, "utf8").replaceAll("chrome.i18n.getUILanguage()", "'en-US'"));
    }
  };
  walk(dir);
  if (hosts.length) {
    // Headless Chrome cannot show the permission prompt a real person would accept for a demo site: the copy holds the
    // permission already, so the extension's own request resolves at once.
    const file = join(dir, "manifest.json");
    const manifest = JSON.parse(readFileSync(file, "utf8"));
    manifest.host_permissions = [...(manifest.host_permissions ?? []), ...hosts.map((h) => `*://${h}/*`)];
    writeFileSync(file, JSON.stringify(manifest));
  }
  return dir;
}

export const PRESENT_DIR = process.env.PRESENT_DIR ?? "";

/**
 * The presentation set shows pages under their real-looking names (stride.example, lumen.example…), not 127.0.0.1.
 * Chrome is started with --host-resolver-rules that map the names to the local page server, so the extension sees
 * the true host. Outside a presentation run nothing changes: the pages stay on 127.0.0.1:<port>.
 * `sites` is { "name.example": port }.
 */
export const hostRules = (sites) => (PRESENT_DIR ? [`--host-resolver-rules=${Object.entries(sites).map(([h, p]) => `MAP ${h} 127.0.0.1:${p}`).join(", ")}`] : []);
/** The host:port the page is reached at (the demo name in a presentation run, else 127.0.0.1:<port>). */
export const siteOrigin = (host, port) => (PRESENT_DIR ? host : `127.0.0.1:${port}`);
export const PANEL_WIDTH = 400;
const WIN_W = 1440;
const WIN_H = 900;
const CHROME_H = 82; // tab strip + toolbar
const PAGE_W = WIN_W - PANEL_WIDTH;
const VIEW_H = WIN_H - CHROME_H;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** A realistic page for each kind of demonstration. Plain HTML, no network. */
export const pages = {
  product: (title = "Atlas Trail Runner", price = 139, grams = 268) => `<!doctype html><meta charset="utf-8"><title>${title} · Stride</title>
<body style="margin:0;font:16px/1.5 -apple-system,'Segoe UI',Helvetica,Arial,sans-serif;color:#1d1d1f;background:#fff">
<nav style="display:flex;align-items:center;gap:28px;padding:18px 48px;border-bottom:1px solid #eee"><b style="font-size:22px;letter-spacing:-.5px">stride</b><span>Men</span><span>Women</span><span>Trail</span><span>Road</span><span style="margin-left:auto">Cart (0)</span></nav>
<main style="display:flex;gap:56px;padding:40px 48px">
 <div style="flex:1;height:520px;border-radius:20px;background:linear-gradient(135deg,#ffe3d1,#ffb48a 55%,#e0643c);display:flex;align-items:center;justify-content:center"><svg width="320" height="200" viewBox="0 0 320 200"><path d="M20 150c40-8 60-70 110-78 30-5 44 22 80 22 40 0 76 20 90 44 0 12-12 20-30 20H40c-14 0-24-4-20-8z" fill="#1d1d1f"/><path d="M30 160h260" stroke="#fff" stroke-width="10"/></svg></div>
 <div style="width:360px"><div style="color:#c4491f;font-weight:600;font-size:13px;letter-spacing:.08em">NEW · TRAIL</div>
  <h1 style="margin:6px 0 4px;font-size:34px;letter-spacing:-.8px">${title}</h1>
  <div style="color:#6e6e73">Cushioned, grippy, ${grams} g. ★ 4.7 (2,318 reviews)</div>
  <div style="font-size:30px;font-weight:700;margin:18px 0">$${price} <span style="font-size:16px;color:#6e6e73;font-weight:400;text-decoration:line-through">$${price + 26}</span></div>
  <div style="display:flex;gap:8px;margin-bottom:22px"><span style="border:1px solid #d2d2d7;border-radius:10px;padding:10px 16px">41</span><span style="border:1px solid #d2d2d7;border-radius:10px;padding:10px 16px">42</span><span style="border:2px solid #1d1d1f;border-radius:10px;padding:9px 15px">43</span><span style="border:1px solid #d2d2d7;border-radius:10px;padding:10px 16px">44</span></div>
  <button id="buy" style="width:100%;border:0;border-radius:12px;padding:16px;background:#1d1d1f;color:#fff;font-size:17px;font-weight:600">Add to cart</button>
  <p id="desc" style="color:#424245;margin-top:22px">Rock plate, 6 mm lugs and a breathable mesh upper. Free returns within 60 days, free delivery over $75.</p>
  <ul style="color:#424245;padding-left:18px"><li>Drop: 6 mm</li><li>Weight: ${grams} g (size 43)</li><li>Waterproof: no (Gore-Tex version +$20)</li></ul></div></main></body>`,

  waitlist: () => `<!doctype html><meta charset="utf-8"><title>Join the waitlist · Stride</title>
<body style="margin:0;font:16px/1.5 -apple-system,'Segoe UI',Helvetica,Arial,sans-serif;background:linear-gradient(160deg,#fff3ea,#ffd9c2);color:#1d1d1f;min-height:100vh">
<nav style="padding:12px 56px"><b style="font-size:22px">stride</b></nav>
<main style="max-width:520px;margin:10px 0 0 96px"><h1 style="font-size:36px;line-height:1.1;letter-spacing:-1px;margin:0 0 8px">Run further. Wait less.</h1>
<p style="font-size:16px;margin:0;color:#5a4a40">Join the waitlist for the Atlas Trail Runner and get early access, plus free returns for 60 days.</p>
<div style="background:#fff;border-radius:16px;padding:18px;margin-top:16px;box-shadow:0 10px 40px #c4491f22">
<label style="font-weight:600;font-size:14px">Your name<br><input id="u" aria-label="Your name" style="margin-top:6px;width:100%;box-sizing:border-box;padding:12px;border:1px solid #d6c9be;border-radius:10px;font:inherit"></label>
<label style="display:block;font-weight:600;font-size:14px;margin-top:14px">Passphrase<br><input id="p" type="password" aria-label="Secret" style="margin-top:6px;width:100%;box-sizing:border-box;padding:12px;border:1px solid #d6c9be;border-radius:10px;font:inherit"></label>
<button id="b" onclick="document.title='clicked'" style="margin-top:18px;width:100%;border:0;border-radius:12px;padding:14px;background:#1d1d1f;color:#fff;font:600 16px inherit">Join the waitlist</button></div></main>
<script>document.getElementById('u').addEventListener('input',e=>document.body.dataset.typed=e.target.value)</script></body>`,

  pricing: () => `<!doctype html><meta charset="utf-8"><title>Pricing · Lumen Analytics</title>
<body style="margin:0;font:16px/1.5 -apple-system,'Segoe UI',Helvetica,Arial,sans-serif;background:#f6f1ea;color:#231f1a">
<nav style="display:flex;gap:28px;align-items:center;padding:20px 56px"><b style="font-size:22px">lumen</b><span>Product</span><span>Docs</span><span style="margin-left:auto">Sign in</span></nav>
<header style="padding:28px 56px 8px"><h1 style="margin:0;font-size:44px;letter-spacing:-1px">Simple pricing</h1><p style="color:#6d655b;font-size:18px;margin:8px 0 0">Start free. Pay when your team grows.</p></header>
<section class="plans" style="display:flex;gap:24px;padding:28px 56px">
 <div class="plan" style="background:#fff;padding:28px;width:270px;border-radius:18px"><h2 style="margin:0">Starter</h2><div style="font-size:38px;font-weight:700;margin:12px 0">$0</div><p style="color:#6d655b">1 workspace, 3 dashboards, community support.</p><button id="buy" style="padding:12px 22px;border-radius:10px;border:0;background:#231f1a;color:#fff;font-size:16px">Buy now</button></div>
 <div class="plan" style="background:#fff;padding:28px;width:270px;border-radius:18px;outline:3px solid #e0643c"><h2 style="margin:0">Team</h2><div style="font-size:38px;font-weight:700;margin:12px 0">$29<span style="font-size:16px;font-weight:400;color:#6d655b">/seat</span></div><p style="color:#6d655b">Unlimited dashboards, SSO, 24h support.</p><button class="cta" style="padding:12px 22px;border-radius:10px;border:0;background:#e0643c;color:#fff;font-size:16px">Contact us</button></div>
 <div class="plan" style="background:#fff;padding:28px;width:270px;border-radius:18px"><h2 style="margin:0">Enterprise</h2><div style="font-size:38px;font-weight:700;margin:12px 0">Custom</div><p style="color:#6d655b">Audit logs, private cloud, a named engineer.</p><button style="padding:12px 22px;border-radius:10px;border:0;background:#ece5da;font-size:16px">Talk to sales</button></div>
</section><div style="height:1400px"></div></body>`,

  pr: () => `<!doctype html><meta charset="utf-8"><title>Fix flaky retry in upload queue by marie-dupont · Pull Request #412 · acme/uploader</title>
<body style="margin:0;font:14px/1.5 -apple-system,'Segoe UI',Helvetica,Arial,sans-serif;color:#1f2328;background:#fff">
<div style="background:#f6f8fa;border-bottom:1px solid #d0d7de;padding:16px 32px;font-size:16px"><b>acme</b> / <b>uploader</b></div>
<div style="padding:24px 32px;max-width:960px">
<h1 style="font-size:28px;font-weight:400;margin:0 0 8px">Fix flaky retry in upload queue <span style="color:#656d76">#412</span></h1>
<div style="margin-bottom:20px"><span style="background:#1a7f37;color:#fff;border-radius:2em;padding:5px 12px;font-weight:600">Open</span> <span style="color:#656d76">marie-dupont wants to merge 3 commits into <code style="background:#ddf4ff;padding:2px 6px;border-radius:6px">main</code></span></div>
<div style="border:1px solid #d0d7de;border-radius:6px;margin-bottom:16px"><div style="background:#f6f8fa;padding:10px 16px;border-bottom:1px solid #d0d7de"><b>marie-dupont</b> commented 2 hours ago</div>
<div style="padding:16px"><p>The retry loop in <code>queue/worker.ts</code> restarts the backoff from zero after each chunk, so a slow network makes the second upload race the first.</p><p id="desc">This keeps one backoff per upload and caps it at 30 s. It also stops the e2e test from sleeping for a fixed 5 s.</p></div></div>
<div style="border:1px solid #d0d7de;border-radius:6px"><div style="background:#f6f8fa;padding:10px 16px;border-bottom:1px solid #d0d7de"><b>src/queue/worker.ts</b> <span style="color:#1a7f37">+18</span> <span style="color:#cf222e">−7</span></div>
<pre style="margin:0;padding:0;font:12px/20px ui-monospace,Menlo,monospace"><div style="background:#ffebe9;padding:0 16px">-  await sleep(5000);</div><div style="background:#ffebe9;padding:0 16px">-  attempt = 0;</div><div style="background:#dafbe1;padding:0 16px">+  attempt = Math.min(attempt + 1, MAX_ATTEMPTS);</div><div style="background:#dafbe1;padding:0 16px">+  await sleep(backoff(attempt, { cap: 30_000 }));</div><div style="padding:0 16px">   await upload(chunk);</div></pre></div>
<button id="merge" style="margin-top:20px;background:#1f883d;color:#fff;border:0;border-radius:6px;padding:8px 16px;font-weight:600">Merge pull request</button></div></body>`,

  article: () => `<!doctype html><meta charset="utf-8"><title>Why small teams ship slower after the third release</title>
<body style="margin:0;font:19px/1.7 Georgia,'Times New Roman',serif;color:#222;background:#fbfaf8">
<header style="padding:22px 64px;border-bottom:1px solid #e6e1d8;font:600 15px -apple-system,Helvetica,sans-serif;letter-spacing:.06em;color:#8a5a3c">THE LONG BUILD · ESSAYS ON SOFTWARE TEAMS</header>
<article style="max-width:660px;margin:36px auto 0 64px"><h1 style="font-size:40px;line-height:1.15;margin:0 0 8px;letter-spacing:-.5px">Why small teams ship slower after the third release</h1>
<div style="font:15px -apple-system,Helvetica,sans-serif;color:#777;margin-bottom:28px">By Ana Marques · 9 min read</div>
<p id="p">The first two releases are fast because nobody is yet afraid of the code. Around the third, every change starts to touch something a customer depends on, and the team begins to ask for a review where it used to ask for forgiveness.</p>
<p>That fear is not a mistake: it is the product starting to matter. The failure is to answer it with more process instead of smaller steps. Teams that keep shipping weekly after the third release do one thing in common: they make the cost of being wrong small, by splitting the change and the switch that turns it on.</p>
<p>Feature flags, dark launches and a boring rollback are not ceremony. They are what lets a team of four keep the speed of a team of two.</p></article></body>`,

  form: () => `<!doctype html><meta charset="utf-8"><title>Request a demo · Northwind Robotics</title>
<style>body{margin:0;font:16px/1.4 -apple-system,'Segoe UI',Helvetica,Arial,sans-serif;background:#f3f5f9;color:#1b2430}
.card{max-width:560px;margin:36px 48px;background:#fff;border-radius:16px;padding:32px;box-shadow:0 8px 30px #1b243014}
h1{margin:0 0 4px;font-size:28px;letter-spacing:-.5px}p.sub{color:#5b6877;margin:0 0 22px}
label{display:block;font-weight:600;font-size:14px;margin:14px 0 6px}
input[type=text],input[type=email],input[type=tel],input[type=password],select,textarea{width:100%;box-sizing:border-box;border:1px solid #cfd6e0;border-radius:10px;padding:11px 12px;font:inherit;background:#fff}
.row{display:flex;gap:18px;align-items:center}.row label{display:flex;gap:8px;align-items:center;font-weight:400;margin:0}
fieldset{border:0;padding:0;margin:14px 0 0}legend{font-weight:600;font-size:14px;padding:0;margin-bottom:6px}button{margin-top:22px;width:100%;border:0;border-radius:12px;padding:14px;background:#2f5bea;color:#fff;font:600 16px inherit}</style>
<div class="card"><h1>Request a demo</h1><p class="sub">Tell us a little about your team and we will set up a 20-minute call.</p>
<form id="f" action="/submit" method="post"><label for="company">Company</label><input id="company" name="company" type="text" required>
<label for="email">Email</label><input id="email" name="email" type="email">
<label for="phone">Phone</label><input id="phone" name="phone" type="tel" value="+1 415 555 0134">
<label for="country">Country</label><select id="country" name="country"><option value="">Choose</option><option value="fr">France</option><option value="de">Germany</option></select>
<fieldset><legend>Plan</legend><div class="row"><label><input type="radio" name="plan" value="free"> Starter</label><label><input type="radio" name="plan" value="pro"> Team</label></div></fieldset>
<div class="row" style="margin-top:14px"><label><input id="news" type="checkbox" name="newsletter"> Newsletter</label></div>
<label for="about">About</label><textarea id="about" name="about" rows="3"></textarea>
<label for="pw">Password</label><input id="pw" name="pw" type="password" value="hunter2">
<label for="card">Card number</label><input id="card" name="card" type="text" autocomplete="cc-number">
<button type="submit">Send request</button></form></div>`,
};

/** Opens a scratch tab in the same browser and returns a function that renders HTML to a PNG buffer. */
export async function makeRenderer({ cdpBase, attach, openTab }) {
  const tab = await openTab("about:blank");
  const page = await attach(tab.webSocketDebuggerUrl);
  await page.send("Page.enable");
  await page.send("Emulation.setDeviceMetricsOverride", { width: WIN_W, height: WIN_H, deviceScaleFactor: 2, mobile: false });
  return {
    async render(html) {
      const { frameTree } = await page.send("Page.getFrameTree");
      await page.send("Page.setDocumentContent", { frameId: frameTree.frame.id, html });
      await sleep(400);
      return Buffer.from((await page.send("Page.captureScreenshot", { format: "png" })).data, "base64");
    },
    async close() { await fetch(`${cdpBase}/json/close/${tab.id}`).catch(() => {}); },
  };
}

const THEME = {
  light: { bar: "#dee1e6", tab: "#fff", toolbar: "#fff", omni: "#f1f3f4", text: "#202124", dim: "#5f6368", desk: "#c7ccd4" },
  dark: { bar: "#202124", tab: "#35363a", toolbar: "#35363a", omni: "#202124", text: "#e8eaed", dim: "#9aa0a6", desk: "#111214" },
};

/** The HTML of a 1440x900 window: browser frame, the page picture on the left, the panel picture on the right. */
export function windowHtml({ pagePng, panelPng, title, url, scheme, group }) {
  const pageW = panelPng ? PAGE_W : WIN_W;
  const c = THEME[scheme];
  const img = (b) => `data:image/png;base64,${b.toString("base64")}`;
  const host = url.replace(/^https?:\/\//, "");
  return `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;width:${WIN_W}px;height:${WIN_H}px;overflow:hidden;background:${c.desk};font:13px -apple-system,'Segoe UI',Helvetica,sans-serif;color:${c.text}}
.win{position:absolute;inset:0;background:${c.toolbar};overflow:hidden}
.tabs{height:42px;background:${c.bar};display:flex;align-items:flex-end;padding:0 12px 0 84px;position:relative}
.dots{position:absolute;left:16px;top:15px;display:flex;gap:8px}.dots i{width:12px;height:12px;border-radius:50%;display:block}
.grp{background:#7aa7e0;color:#10233d;font-weight:600;border-radius:8px;padding:0 10px;height:24px;line-height:24px;margin:0 6px 5px 0;white-space:nowrap}.tab{background:${c.tab};height:34px;min-width:230px;max-width:260px;border-radius:10px 10px 0 0;padding:0 14px;display:flex;align-items:center;gap:8px;overflow:hidden;white-space:nowrap}
.tab span{overflow:hidden;text-overflow:ellipsis}.fav{width:14px;height:14px;border-radius:4px;background:#f0a48f;flex:none}
.bar{height:40px;background:${c.toolbar};display:flex;align-items:center;gap:12px;padding:0 14px;color:${c.dim}}
.omni{flex:1;height:30px;border-radius:15px;background:${c.omni};display:flex;align-items:center;padding:0 14px;color:${c.text}}
.omni b{font-weight:400;color:${c.dim}}.t{width:22px;height:22px;border-radius:6px;background:#f0a48f;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700}
.body{display:flex;height:${VIEW_H}px}.pg{width:${pageW}px;height:${VIEW_H}px;overflow:hidden}.pg img{width:${pageW}px;height:${VIEW_H}px;display:block}
.pn{width:${PANEL_WIDTH}px;height:${VIEW_H}px;overflow:hidden}.pn img{width:${PANEL_WIDTH}px;height:${VIEW_H}px;display:block}
</style><div class="win"><div class="tabs"><div class="dots"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i></div>
${group ? `<div class="grp">${group}</div>` : ""}<div class="tab"><span class="fav"></span><span>${title.replace(/</g, "&lt;")}</span></div></div>
<div class="bar"><span>‹ ›  ⟳</span><div class="omni"><b>🔒&nbsp;</b>${host.replace(/</g, "&lt;")}</div><span class="t">T</span></div>
<div class="body"><div class="pg"><img src="${img(pagePng)}"></div>${panelPng ? `<div class="pn"><img src="${img(panelPng)}"></div>` : ""}</div></div>`;
}

/** Writes a file of the presentation set (creates the folder). */
export function writeShot(name, buffer) {
  mkdirSync(PRESENT_DIR, { recursive: true });
  writeFileSync(join(PRESENT_DIR, name), buffer);
}

/**
 * Takes the pictures of one moment, in both colour schemes: the panel alone (NN-name-{light,dark}.png) and, when a
 * `page` is given, the whole-browser view (NN-name-browser-{light,dark}.png).
 * `panel` and `page` are the CDP sessions ({ send }) of the panel tab and of the page tab.
 */
export async function snap({ name, panel, page, title, url, renderer, panelOnly = false, withoutPanel = false, group }) {
  if (!PRESENT_DIR) return;
  for (const scheme of ["light", "dark"]) {
    const media = { features: [{ name: "prefers-color-scheme", value: scheme }] };
    // The extension's own look is a stored choice ("Like Timon" by default), not just the system's: pin it so the panel
    // and the bubble wear the scheme of the picture.
    if (typeof panel.eval === "function") await panel.eval(`chrome.storage.local.set({ 'timon.appearance': { mode: ${JSON.stringify(scheme)} } })`);
    await panel.send("Emulation.setEmulatedMedia", media);
    if (page) await page.send("Emulation.setEmulatedMedia", media);
    if (withoutPanel) {
      // No side panel open: the page fills the window (the bubble and the lasso work without it).
      await page.send("Emulation.setDeviceMetricsOverride", { width: WIN_W, height: VIEW_H, deviceScaleFactor: 2, mobile: false });
      await page.send("Page.bringToFront");
      await sleep(500);
      const pagePng = Buffer.from((await page.send("Page.captureScreenshot", { format: "png" })).data, "base64");
      writeShot(`${name}-browser-${scheme}.png`, await renderer.render(windowHtml({ pagePng, panelPng: null, title, url, scheme, group })));
      continue;
    }
    // The panel alone, 400 x 900.
    await panel.send("Emulation.setDeviceMetricsOverride", { width: PANEL_WIDTH, height: 900, deviceScaleFactor: 2, mobile: false });
    await panel.send("Page.bringToFront");
    await sleep(300);
    const alone = Buffer.from((await panel.send("Page.captureScreenshot", { format: "png" })).data, "base64");
    if (!page || panelOnly) { writeShot(`${name}-${scheme}.png`, alone); continue; }
    writeShot(`${name}-panel-${scheme}.png`, alone);
    // The whole window: each half at the size it has in a 1440 x 900 browser.
    await panel.send("Emulation.setDeviceMetricsOverride", { width: PANEL_WIDTH, height: VIEW_H, deviceScaleFactor: 2, mobile: false });
    await page.send("Emulation.setDeviceMetricsOverride", { width: PAGE_W, height: VIEW_H, deviceScaleFactor: 2, mobile: false });
    await sleep(500);
    const panelPng = Buffer.from((await panel.send("Page.captureScreenshot", { format: "png" })).data, "base64");
    await page.send("Page.bringToFront");
    await sleep(200);
    const pagePng = Buffer.from((await page.send("Page.captureScreenshot", { format: "png" })).data, "base64");
    writeShot(`${name}-browser-${scheme}.png`, await renderer.render(windowHtml({ pagePng, panelPng, title, url, scheme, group })));
    await panel.send("Page.bringToFront");
  }
}
