import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crossProjectTargetsOf, projectWritesOf, projectsOf } from './cross-project-writes';

test('a card\'s cross_project list is read defensively', () => {
  assert.deepEqual(crossProjectTargetsOf([
    { project: 'site', path: '/w/site/a.css' }, { project: 'site' }, null, 'x', { project: 'docs', path: '/w/docs' },
  ]), [{ project: 'site', path: '/w/site/a.css' }, { project: 'docs', path: '/w/docs' }]);
  assert.deepEqual(crossProjectTargetsOf(undefined), []);
  assert.deepEqual(projectsOf([{ project: 'site', path: 'a' }, { project: 'site', path: 'b' }, { project: 'docs', path: 'c' }]), ['site', 'docs']);
});

test('a mission row\'s project_writes survive an older or malformed daemon', () => {
  assert.deepEqual(projectWritesOf([{ project: 'site', writes: 3, last_path: '/w/site/x' }, { writes: 2 }, { project: 'docs' }]),
    [{ project: 'site', writes: 3, lastPath: '/w/site/x' }, { project: 'docs', writes: 1, lastPath: '' }]);
  assert.deepEqual(projectWritesOf(null), []);
});
