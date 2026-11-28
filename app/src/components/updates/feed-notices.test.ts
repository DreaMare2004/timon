/**
 * The feed source's pure half: the language a card is shown in, the
 * contract's link allow-list (the same answers as the reference,
 * `scripts/notices-feed.mjs`), and which announcements are not shown at all.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { feedLinkAllowed, feedNoticeInput, pickFeedText } from './feed-notices';
import * as reference from '../../../../scripts/notices-feed.mjs';

test('the language: the exact tag, else its base language, else en', () => {
  const text = { en: 'Hello', fr: 'Bonjour', 'pt-BR': 'Olá' }; // french-ok: texts by language
  assert.equal(pickFeedText(text, 'fr'), 'Bonjour'); // french-ok: texts by language
  assert.equal(pickFeedText(text, 'fr-CA'), 'Bonjour', 'fr-CA falls back on fr'); // french-ok: texts by language
  assert.equal(pickFeedText(text, 'pt-BR'), 'Olá');
  assert.equal(pickFeedText(text, 'de'), 'Hello');
  assert.equal(pickFeedText('Same for all', 'ja'), 'Same for all');
  assert.equal(pickFeedText({ fr: 'Seul' }, 'de'), null, 'no en, nothing to show'); // french-ok: texts by language
  assert.equal(pickFeedText(['Hello'], 'en'), null);
  assert.equal(pickFeedText(Object.create({ en: 'inherited' }) as object, 'en'), null, 'own texts only');
});

test('the link allow-list answers as the reference does', () => {
  for (const link of [
    'https://timon-ai.com/live', 'https://docs.timon-ai.com/x', 'https://github.com/ai-timon/timon', 'https://discord.gg/a', 'https://discord.com/invite/a',
    'https://youtube.com/watch?v=1', 'https://www.youtube.com/@t', 'https://youtu.be/1', 'https://x.com/t',
    'http://timon-ai.com/', 'https://evil-timon-ai.com/', 'https://timon-ai.com.evil.com/', 'https://github.com/ai-timonx/r', 'https://github.com/ai-timon',
    'https://github.com/ai-timon/../evil/r', 'https://user:pw@timon-ai.com/', 'https://timon-ai.com:8443/', 'https://m.youtube.com/', 'javascript:alert(1)', '/settings',
  ]) {
    assert.equal(feedLinkAllowed(link), reference.isNoticeLink(link), link);
  }
});

test('an announcement is a card, or nothing', () => {
  const base = { id: 'n', tone: 'info', title: { en: 'Demo', de: 'Demo DE' }, body: 'Body', link: 'https://timon-ai.com/', actionLabel: { en: 'Watch', de: 'Ansehen' }, endsAt: null };
  const card = feedNoticeInput(base, 'de');
  assert.equal(card?.id, 'feed.n');
  assert.equal(card?.title, 'Demo DE');
  assert.deepEqual(card?.actions, [{ label: 'Ansehen', href: 'https://timon-ai.com/', dismiss: true }]);
  assert.equal(feedNoticeInput({ ...base, link: 'https://evil.example/' }, 'en'), null, 'a link off the list hides the whole notice');
  assert.equal(feedNoticeInput({ ...base, link: null }, 'en'), null, 'a label without a link is not the contract');
  assert.equal(feedNoticeInput({ ...base, title: { de: 'Nur DE' } }, 'en'), null);
  assert.equal(feedNoticeInput({ ...base, tone: 'danger' }, 'en'), null);
  assert.deepEqual(feedNoticeInput({ ...base, link: null, actionLabel: null }, 'en')?.actions, []);
});
