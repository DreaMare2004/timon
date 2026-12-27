/**
 * The workflows ask for nothing but the daemon: a Kanban board switched off, or
 * one the reconciler is still retrying after a reboot, and triggers a licence
 * withholds, must leave every workflow running. Their `workflow` action is
 * served exactly while the package runs.
 */
import '../test-home.js';
import '../../tests/helpers/paid-license.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import express from 'express';
import { Context } from '@deepseek-ai/cordis';

const { createHttpPlugin } = await import('../kernel/http-service.js');
const { systemApi } = await import('../../tests/helpers/system-api.js');
const workflows = await import('../../../plugins/workflows/src/index.js');
const { actionProvider } = await import('../triggers/actions.js');

test('the package depends on no other module', () => {
  const { timon } = JSON.parse(readFileSync(new URL('../../../plugins/workflows/package.json', import.meta.url), 'utf8')) as { timon: Record<string, unknown> };
  assert.equal(timon.dependsOn, undefined, 'a dependency would switch every workflow off with it');
});

test('the workflows start with neither Kanban nor triggers, and serve the action of the triggers until they stop', async () => {
  const root = new Context();
  await root.plugin(createHttpPlugin(express()));
  await root.plugin({ name: 'stub-db', apply(ctx: Context) { ctx.provide('db', {}); } });
  assert.equal(actionProvider('workflow'), null);
  const timon = await systemApi('workflows', root);
  workflows.apply({ timon, effect: (setup) => root.effect(setup) });
  assert.notEqual(actionProvider('workflow'), null);
  await root.fiber.dispose();
  assert.equal(actionProvider('workflow'), null);
});
