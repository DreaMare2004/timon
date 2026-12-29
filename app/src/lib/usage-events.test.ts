import assert from 'node:assert/strict';
import test from 'node:test';
import { USAGE_EVENT_ROUTE, reportOnboardingScreen, reportUsage, usageSurface } from './usage-events';

test('the desktop shell is the desktop surface', () => {
  assert.equal(usageSurface({ timonDesktop: {} }), 'desktop');
  assert.equal(usageSurface({}), 'web');
  assert.equal(usageSurface(undefined), 'web');
});

test('a failing report never throws', async () => {
  assert.doesNotThrow(() => reportUsage({ name: 'page_viewed', surface: 'web', path: '/' }, () => { throw new Error('offline'); }));
  assert.doesNotThrow(() => reportUsage({ name: 'page_viewed', surface: 'web', path: '/' }, () => Promise.reject(new Error('offline'))));
  await new Promise((r) => setTimeout(r, 5));
});

test('an onboarding screen is one closed event to the usage route', () => {
  const posted: Array<{ url: string; body: unknown }> = [];
  const fetcher = (url: string, init: RequestInit): Promise<unknown> => {
    posted.push({ url, body: JSON.parse(String(init.body)) });
    return Promise.resolve();
  };
  reportOnboardingScreen('account', 'viewed', {}, fetcher);
  reportOnboardingScreen('llm', 'completed', { llmChoice: 'plan', backend: 'claude', connection: 'ok' }, fetcher);
  assert.deepEqual(posted, [
    { url: USAGE_EVENT_ROUTE, body: { name: 'onboarding_screen', surface: 'web', screen: 'account', action: 'viewed' } },
    {
      url: USAGE_EVENT_ROUTE,
      body: { name: 'onboarding_screen', surface: 'web', screen: 'llm', action: 'completed', llmChoice: 'plan', backend: 'claude', connection: 'ok' },
    },
  ]);
});
