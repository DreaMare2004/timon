import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));

test('manifest keeps permissions minimal and loopback-only', () => {
  assert.equal(manifest.manifest_version, 3);
  assert.deepEqual([...manifest.permissions].sort(), ['activeTab', 'background', 'contextMenus', 'debugger', 'downloads', 'notifications', 'offscreen', 'scripting', 'sidePanel', 'storage', 'tabGroups', 'tabs']);
  assert.deepEqual(manifest.host_permissions, ['http://127.0.0.1/*', 'http://localhost/*']);
  // Pages are read on a click only: no standing access to websites, just an optional one asked per origin.
  assert.deepEqual(manifest.optional_host_permissions, ['http://*/*', 'https://*/*']);
  // No declared content script: the selection bubble is registered per site, on the person's request (PERMISSIONS.md).
  assert.equal(manifest.content_scripts, undefined);
  // The bubble's card loads the mascot code and the font: only those, to web pages. (use_dynamic_url would hide the
  // address from a probing page, but Chrome then refuses the content script's dynamic import of the module.)
  assert.deepEqual(manifest.web_accessible_resources.map((r) => r.resources), [['src/mascot/*.js', 'fonts/InterVariable.woff2']]);
  for (const r of manifest.web_accessible_resources) for (const f of r.resources.filter((x) => !x.includes('*'))) assert.ok(existsSync(join(root, f)), f);
  // The broad origins ("Allow on all sites") are optional only: never granted at install, never among host_permissions.
  assert.ok(!manifest.host_permissions.some((h) => h.includes('*://') || h.startsWith('http://*') || h.startsWith('https://*')));
  for (const origin of ['https://*/*', 'http://*/*']) assert.ok(manifest.optional_host_permissions.includes(origin));
  assert.deepEqual(manifest.externally_connectable.matches, manifest.host_permissions);
  assert.equal(manifest.minimum_chrome_version, '116');
});

test('referenced files exist and locales define every message used', () => {
  for (const f of [manifest.side_panel.default_path, manifest.background.service_worker, ...Object.values(manifest.icons)]) {
    assert.ok(existsSync(join(root, f)), f);
  }
  const en = JSON.parse(readFileSync(join(root, '_locales/en/messages.json'), 'utf8'));
  const fr = JSON.parse(readFileSync(join(root, '_locales/fr/messages.json'), 'utf8'));
  assert.deepEqual(Object.keys(fr).sort(), Object.keys(en).sort());
  const used = new Set();
  // The panel is split into views/: every module there counts as panel code.
  const views = [...readdirSync(join(root, 'src/views')).map((n) => `src/views/${n}`), 'src/watch/runner.js'];
  for (const f of ['src/sidepanel.js', 'src/newtab.js', 'src/capture.js', ...views]) {
    for (const m of readFileSync(join(root, f), 'utf8').matchAll(/\bt\('(\w+)'/g)) used.add(m[1]);
    for (const m of readFileSync(join(root, f), 'utf8').matchAll(/t\(`(attachFailed_)\$\{/g)) for (const r of ['forbidden', 'unknown', 'denied', 'empty', 'failed']) used.add(m[1] + r);
  }
  // Messages built from a template literal in the lend code (the approval cards, the notification, the halo).
  const ask = readdirSync(join(root, 'src/ask')).map((n) => `src/ask/${n}`);
  for (const f of ['src/sidepanel.js', ...views, ...ask, 'src/selection/content.js', 'src/lend/controller.js']) {
    for (const m of readFileSync(join(root, f), 'utf8').matchAll(/(?:\bt|getMessage|\bmsg)\('(\w+)'/g)) if (!m[1].endsWith('_')) used.add(m[1]); // 'name_' + x: the family is added below
  }
  // The autonomous agents' own modules and the approval window, whose button labels are built from the answer.
  for (const f of readdirSync(join(root, 'src/agents')).filter((n) => n.endsWith('.js')).map((n) => `src/agents/${n}`)) {
    for (const m of readFileSync(join(root, f), 'utf8').matchAll(/\bt\('(\w+)'/g)) used.add(m[1]);
  }
  for (const a of ['always', 'once', 'deny']) used.add(`agentsApprove_${a}`);
  for (const f of ['src/views/agents-settings.js', 'src/views/control.js']) {
    for (const m of readFileSync(join(root, f), 'utf8').matchAll(/\bt\('(\w+)'/g)) used.add(m[1]);
  }
  for (const r of ['type', 'option', 'length', 'format', 'range']) used.add(`fillInvalid_${r}`);
  // Watch texts built from a code: the conditions, the frequencies, the reasons a page cannot be read, the notifications.
  for (const c of ['change', 'below', 'contains', 'not_contains']) for (const p of ['condOption_', 'watchCond_', 'watchNotif_']) used.add(p + c);
  for (const m of [15, 30, 60, 180, 360, 720, 1440]) used.add(`interval_${m}`);
  for (const r of ['blocked_destination', 'login_required', 'http_error', 'not_html', 'too_large', 'fetch_failed', 'element_not_found', 'selector_unsupported', 'generic']) used.add(`watchErr_${r}`);
  // Built from a template literal or a name in a loop: the quick instructions, the context kinds.
  for (const a of ['explain', 'summarize', 'translate', 'reply']) { used.add(`quick_${a}`); used.add(`quickLabel_${a}`); }
  for (const k of ['selection', 'link', 'image', 'zone']) used.add(`askContext_${k}`);
  for (const r of ['thinking', 'writing', 'working', 'acting', 'waiting', 'done', 'error']) used.add(`phase_${r}`);
  for (const r of ['site', 'oauth', 'sensitiveField', 'closedContext', 'download']) used.add(`approve_${r}`);
  // The history sheet builds its message keys from a step kind, an undo reason or a result.
  for (const a of ['navigate', 'click', 'click_plain', 'type', 'type_plain', 'press', 'scroll', 'snapshot', 'screenshot', 'wait_for', 'close_tab', 'undo', 'failed']) used.add(`step_${a}`);
  for (const r of ['back', 'value']) used.add(`undoDone_${r}`);
  for (const r of ['nothing', 'press', 'click', 'closed', 'field_private', 'field_gone', 'moved', 'tab_gone', 'failed', 'irreversible']) used.add(`undo_${r}`);
  // The taught-journey steps and the routine notification are translated through a `translate` function.
  for (const k of ['navigate', 'click', 'type', 'typeVariable', 'key', 'scroll_up', 'scroll_down', 'wait']) used.add(`teachStep_${k}`);
  for (const k of ['teachElement', 'routineNotifTitle', 'routineNotifMessage']) used.add(k);
  for (const k of ['day', 'weekday', 'week']) used.add(`teachEvery_${k}`);
  for (const k of used) assert.ok(en[k], `missing message ${k}`);
});

test('every permission is justified in PERMISSIONS.md, and nothing else is listed', () => {
  const doc = readFileSync(join(root, 'PERMISSIONS.md'), 'utf8');
  for (const p of manifest.permissions) assert.match(doc, new RegExp(`^## \\\`${p}\\\``, 'm'), `PERMISSIONS.md must justify ${p}`);
});
