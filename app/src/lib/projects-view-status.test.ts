import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { packagePart } from '@/lib/package-client-test-dom';
import type * as Status from '../../../plugins/agents-projects/src/project-status';

let isArchivedProject: typeof Status.isArchivedProject;
before(async () => { ({ isArchivedProject } = await packagePart<typeof Status>('agents-projects', ['project-status.ts'])); });

test('only the archived status counts as archived', () => {
  assert.equal(isArchivedProject({ status: 'archived' }), true);
  assert.equal(isArchivedProject({ status: ' Archived ' }), true);
  for (const status of ['active', 'paused', 'done', '', null, undefined]) {
    assert.equal(isArchivedProject({ status }), false, String(status));
  }
});
