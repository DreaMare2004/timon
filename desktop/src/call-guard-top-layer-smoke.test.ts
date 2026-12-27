/**
 * The guard of a voice call stays above what enters the browser's top layer
 * after it, and takes a real click there: only a real Chromium has that layer,
 * its order, and the inertness of a modal dialog. The code that keeps it there
 * is the app's own (`app/src/components/call/stay-on-top.ts`), loaded as is.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import ts from 'typescript';
import { smokeArgs, smokeElectron, smokeEnv } from './electron-binary.fixture.js';

const PAGE = `<!doctype html><meta charset="utf-8"><style>
.cover{position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#ddd}
</style><body><script type="module">
import { stayOnTop } from './stay-on-top.js';
window.hits = { guard: 0, plain: 0 };
function guard(name, left) {
  const host = document.createElement('div');
  host.setAttribute('popover', 'manual');
  host.style.cssText = 'position:fixed;inset:auto;margin:0;padding:0;border:0;width:40px;height:40px;top:20px;left:' + left + 'px';
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = '<button style="width:40px;height:40px"></button>';
  root.firstChild.addEventListener('click', () => { hits[name] += 1; });
  return { host, mark: () => root.firstChild };
}
const kept = guard('guard', 20);
stayOnTop(kept.host, kept.mark);
// The same popover, shown once and left there.
const plain = guard('plain', 120);
document.body.append(plain.host);
plain.host.showPopover();
window.cover = (tag, into = document.body) => {
  const node = document.createElement(tag);
  node.className = 'cover';
  into.append(node);
  if (tag === 'dialog') node.showModal();
  else { node.setAttribute('popover', 'manual'); node.showPopover(); }
  return node;
};
window.ready = true;
</script>`;

/** Each step runs in the page, then both guards are clicked. */
const STEPS: ReadonlyArray<readonly [name: string, run: string, plainReached: boolean]> = [
  ['nothing over them', '', true],
  ['a popover', "window.a = cover('section')", false],
  ['the popover gone', 'a.remove()', true],
  ['a modal dialog', "window.b = cover('dialog')", false],
  ['a second one over it', "window.c = cover('dialog')", false],
  ['a popover inside it', "window.d = cover('section', c)", false],
  ['the second closed', 'c.close()', false],
  ['the first removed without closing', 'b.remove()', true],
  ['a dialog inside a shadow root', "window.e = document.createElement('div'); document.body.append(e); window.f = cover('dialog', e.attachShadow({ mode: 'open' }))", false],
  ['that dialog closed', 'f.close()', true],
];

test('the call guard takes a real click over whatever enters the top layer after it, in Chromium', {
  skip: process.env.TIMON_ELECTRON_SMOKE !== '1', timeout: 60_000,
}, async () => {
  const home = await mkdtemp(join(tmpdir(), 'timon-guard-smoke-'));
  try {
    const source = await readFile(new URL('../../app/src/components/call/stay-on-top.ts', import.meta.url), 'utf8');
    const script = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
    await writeFile(join(home, 'smoke.cjs'), `
const {app,BrowserWindow,protocol}=require('electron');const fs=require('node:fs');
const fail=(e)=>{fs.writeSync(2,(e&&e.stack||String(e))+'\\n');app.exit(1)};
process.on('uncaughtException',fail);process.on('unhandledRejection',fail);
app.on('window-all-closed',()=>{});app.setPath('userData',process.env.TIMON_HOME+'/shell');
// A module does not load from file:.
protocol.registerSchemesAsPrivileged([{scheme:'smoke',privileges:{standard:true,secure:true}}]);
const page=${JSON.stringify(PAGE)},script=${JSON.stringify(script)},steps=${JSON.stringify(STEPS)};
const wait=(ms)=>new Promise(res=>setTimeout(res,ms));
(async()=>{
await app.whenReady();app.dock?.hide();
protocol.handle('smoke',(req)=>new URL(req.url).pathname==='/'?new Response(page,{headers:{'content-type':'text/html'}}):new Response(script,{headers:{'content-type':'text/javascript'}}));
const w=new BrowserWindow({show:false,width:800,height:600,webPreferences:{backgroundThrottling:false}});
await w.loadURL('smoke://app/');
const run=(code)=>w.webContents.executeJavaScript(code);
for(let i=0;i<50&&!await run('window.ready===true');i++)await wait(100);
w.webContents.debugger.attach('1.3');
const click=async(x)=>{for(const type of ['mousePressed','mouseReleased'])await w.webContents.debugger.sendCommand('Input.dispatchMouseEvent',{type,x,y:40,button:'left',clickCount:1})};
const seen=[];
for(const [name,code] of steps){
  await run('hits.guard=hits.plain=0;'+code+';0');
  await wait(800);
  await click(40);await click(140);
  seen.push([name,await run('({...hits})')]);
}
console.log('GUARD_SMOKE '+JSON.stringify(seen));app.exit(0);
})().catch(fail);
`);
    const result = await promisify(execFile)(smokeElectron(), smokeArgs(join(home, 'smoke.cjs')), {
      env: smokeEnv({ ...process.env, ELECTRON_RUN_AS_NODE: '', TIMON_HOME: home }), timeout: 55_000, maxBuffer: 2 * 1024 * 1024,
    }).catch((error) => { throw new Error(`guard smoke failed (${error.code ?? error.signal}): ${error.stdout}\n${error.stderr}`); });
    const line = /GUARD_SMOKE (.*)/.exec(result.stdout)?.[1];
    assert.ok(line, result.stdout);
    // The popover left alone says each step does cover it: without that the first column proves nothing.
    assert.deepEqual(JSON.parse(line), STEPS.map(([name, , plain]) => [name, { guard: 1, plain: plain ? 1 : 0 }]));
  } finally {
    await rm(home, { recursive: true, force: true });
  }
});
