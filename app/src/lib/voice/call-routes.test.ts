/**
 * The page of a call only reaches the daemon through the routes of the app: one
 * the daemon has and the app lacks answers 404, and the page takes it for
 * "nothing new".
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const ROOT = join(import.meta.dirname, '..', '..', '..', '..');

test('the app relays every route of a call', () => {
  const source = readFileSync(join(ROOT, 'plugins', 'call', 'src', 'routes.ts'), 'utf8');
  const routes = [...source.matchAll(/router\.(get|post|put|patch|delete)\('\/api\/(call[^']*)'/g)];
  assert.ok(routes.length >= 10, 'the routes are read');
  const missing = routes.filter(([, method, path]) => {
    const folders = path!.split('/').map((part) => part.replace(/^:(.+)$/, '[$1]'));
    const file = join(ROOT, 'app', 'src', 'app', 'api', 'ui', ...folders, 'route.ts');
    return !existsSync(file) || !readFileSync(file, 'utf8').includes(`export async function ${method!.toUpperCase()}(`);
  }).map(([, method, path]) => `${method!.toUpperCase()} /api/${path}`);
  assert.deepEqual(missing, []);
});
