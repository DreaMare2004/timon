/**
 * What `plugins/slack` adds to the settings of the messaging kit: the link that
 * creates the app with its manifest, and a refusal that names the token or the
 * permission to look at. The daemon's sentences come from the same file.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { MessagingApi, MessagingScreens } from '../../../packages/messaging-kit/src/client/api.js';
import { packagePart } from './package-client-test-dom';
import { forgetLocale, getLocale, registerLocale, setLocale } from './i18n';

type Manifest = { oauth_config: { scopes: { bot: string[] } }; settings: { socket_mode_enabled: boolean } };
type Part = {
  messagingApi(screens: MessagingScreens): MessagingApi;
  screens(): MessagingScreens;
  scopes: string[]; wrongApp: string; wrongBot: string; mismatch: string; missing(scope: string): string;
};

test('Slack settings: the app is created from its manifest, and a refusal says what to look at', async (t) => {
  const previous = getLocale();
  t.after(() => { setLocale(previous); forgetLocale('fr'); });
  setLocale('en');
  const part = await packagePart<Part>('slack', ['screens.ts', 'manifest.ts', '../../../packages/messaging-kit/src/client/api.ts']);
  const { own, credentialError } = part.screens();

  const link = new URL(own!.help!.url);
  assert.equal(link.origin, 'https://api.slack.com');
  const manifest = JSON.parse(link.searchParams.get('manifest_json')!) as Manifest;
  assert.deepEqual(manifest, JSON.parse(own!.help!.template!.value), 'the link and the copy make the same app');
  assert.equal(manifest.settings.socket_mode_enabled, true);
  assert.deepEqual(manifest.oauth_config.scopes.bot, part.scopes);
  assert.deepEqual(own!.fields.map(({ name }) => name), ['appToken', 'botToken']);

  assert.equal(credentialError!(part.wrongApp), 'Check the xapp- token.');
  assert.equal(credentialError!(part.wrongBot), 'Check the xoxb- token.');
  assert.equal(credentialError!(part.mismatch), 'Use two tokens from the same Slack app.');
  assert.equal(credentialError!(part.missing('connections:write')), 'Grant connections:write and reinstall the Slack app.');
  for (const scope of part.scopes) assert.ok(credentialError!(part.missing(scope))?.includes(scope), scope);
  assert.equal(credentialError!('anything else'), undefined);

  const answer = (body: object) => { t.mock.method(globalThis, 'fetch', async () => Response.json(body, { status: 422 })); };
  const connect = () => part.messagingApi(part.screens()).connect({ mode: 'own', agent: 'tim', secrets: {} });
  answer({ reason: 'bot_refused', error: part.missing('chat:write') });
  await assert.rejects(connect(), /^Error: Grant chat:write and reinstall the Slack app\.$/);
  answer({ reason: 'bot_refused', error: 'a sentence of the daemon' });
  await assert.rejects(connect(), /^Error: These credentials were refused\./, 'the daemon is never quoted');

  registerLocale('fr', {});
  setLocale('fr');
  assert.equal(credentialError!(part.wrongApp), 'Vérifiez le jeton xapp-.'); // french-ok: the French locale under test
  assert.match(part.screens().own!.fields[0]!.label, /^Jeton de l’application/); // french-ok: the French locale under test
});
