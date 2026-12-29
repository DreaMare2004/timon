import '../src/test-home.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { mountOfficialProviders } from './helpers/official-providers.js';
import { activeProfiles, installedProfiles, registerProfile } from '../src/backends/registry.js';
import { getHost } from '../src/host/index.js';

test('local Ollama requires its own program and starts with no assumed models or cloud key', async (t) => {
  await mountOfficialProviders();
  const local = installedProfiles().find((p) => p.id === 'ollama-local');
  assert.ok(local);
  assert.equal(local.requiredBinary, 'ollama');
  assert.equal(local.dialect, 'codex');
  assert.equal(local.providerConfig?.baseUrl, 'http://127.0.0.1:11434/v1');
  assert.equal(local.modelsEndpoint?.url, local.providerConfig?.baseUrl + '/models');
  assert.deepEqual(local.models, []);
  assert.equal(local.defaultModel, null);
  assert.deepEqual(local.env, { OLLAMA_LOCAL_TOKEN: 'not-needed' });

  let present = false;
  t.mock.method(getHost(), 'bin', (cmd: string) => {
    if (cmd === 'ollama' && present) return '/usr/local/bin/ollama';
    throw new Error('not installed');
  });
  const detected = () => {
    registerProfile('probe', { id: 'probe', dialect: 'codex', label: 'probe', models: [], defaultModel: null })();
    return activeProfiles().some(({ profile }) => profile.id === local.id);
  };
  assert.equal(detected(), false);
  present = true;
  assert.equal(detected(), true);
});
