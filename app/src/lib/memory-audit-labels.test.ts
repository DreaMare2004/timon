import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { ACTION_CLASS, actionLabel, missingTextKey } from '../../../plugins/memory/src/audit-labels';
import { t } from '../../../plugins/memory/src/strings';

test('every curation action, deletion included, has a label', () => {
  for (const action of Object.keys(ACTION_CLASS)) {
    assert.notEqual(actionLabel(action), action, action);
  }
  assert.equal(actionLabel('manual_delete'), '− deleted');
  assert.equal(actionLabel('a_newer_action'), 'a_newer_action');
});

test('a text deleted with its rule says so, instead of pointing at a rule that is gone', () => {
  assert.equal(t(missingTextKey({ rule_deleted: 1 })), 'Text deleted with the rule');
  assert.equal(missingTextKey({ rule_deleted: 0 }), 'ui.noCandidateText');
  assert.equal(missingTextKey({}), 'ui.noCandidateText');
});
