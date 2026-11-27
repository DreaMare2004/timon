import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultTitle, suggestProject, buildTaskRequest, appLink, TASK_KINDS } from '../src/task-form.js';
import { buildTaskPage, base64OfDataUrl, TASK_SELECTION_MAX } from '../src/page.js';

const projects = [{ slug: 'timon', name: 'Timon' }, { slug: 'timon-team', name: 'Timon Team' }, { slug: 'web', name: 'Site web' }, { slug: 'ab', name: 'AB' }];

test('the title is the first line of the selection, else the page title', () => {
  assert.equal(defaultTitle({ selection: '\n  It crashes on save \nmore', title: 'Page' }), 'It crashes on save');
  assert.equal(defaultTitle({ selection: '', title: '  A   bug\nhere ' }), 'A bug here');
  assert.equal(defaultTitle({ selection: 'x'.repeat(500) }).length, 120);
  assert.equal(defaultTitle({}), '');
});

test('the project is the one named in the address, else the last used, else none', () => {
  assert.deepEqual(suggestProject('https://github.com/ai-timon/timon/issues/202', projects, 'web'), { slug: 'timon', why: 'url' });
  // The longer name wins when both match.
  assert.deepEqual(suggestProject('https://github.com/acme/timon-team/pull/1', projects, null), { slug: 'timon-team', why: 'url' });
  assert.deepEqual(suggestProject('https://example.com/news', projects, 'web'), { slug: 'web', why: 'last' });
  assert.equal(suggestProject('https://example.com/news', projects, 'gone'), null);
  assert.equal(suggestProject('https://ab.example.com/', projects, null), null, 'a two-letter name is not a match');
  assert.equal(suggestProject('not a url', projects, null), null);
});

test('a request needs a project and a title, and keeps only a known kind', () => {
  assert.equal(buildTaskRequest({ project: '', title: 'x' }), null);
  assert.equal(buildTaskRequest({ project: 'p', title: '  ' }), null);
  const req = buildTaskRequest({ project: 'p', title: ' T ', note: ' ', type: 'merge', ideaOnly: true });
  assert.deepEqual(req, { project: 'p', title: 'T', note: undefined, type: 'research', ideaOnly: true, page: undefined, screenshot: undefined });
  assert.deepEqual(TASK_KINDS, ['research', 'code', 'chore']);
});

test('the link opens the Timon app at the daemon address', () => {
  assert.equal(appLink('http://127.0.0.1:3000', '/kanban'), 'http://127.0.0.1:3000/kanban');
  assert.equal(appLink('http://127.0.0.1:3000', '//evil.example'), 'http://127.0.0.1:3000/kanban', 'only a path of the app is followed, never another host');
});

test('the page of a task keeps the selection only, bounded, without credentials in the address', () => {
  const page = buildTaskPage({ url: 'https://u:p@example.com/a#frag', title: 'T', selection: `  ${'s'.repeat(TASK_SELECTION_MAX + 5)} `, text: 'whole page' });
  assert.equal(page.url, 'https://example.com/a');
  assert.equal(page.selection.length, TASK_SELECTION_MAX);
  assert.equal('text' in page, false);
  assert.deepEqual(buildTaskPage({ url: 'https://example.com/', title: 'T', selection: '  ' }), { url: 'https://example.com/', title: 'T' });
  assert.equal(buildTaskPage({}), null);
});

test('only a PNG data URL gives a screenshot', () => {
  assert.equal(base64OfDataUrl('data:image/png;base64,AAAA'), 'AAAA');
  assert.equal(base64OfDataUrl('data:text/html;base64,AAAA'), null);
  assert.equal(base64OfDataUrl(undefined), null);
});
