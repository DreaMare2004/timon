import assert from 'node:assert/strict';
import test, { before } from 'node:test';
import { packagePart } from '@/lib/package-client-test-dom';

type Part = typeof import('../../../plugins/browser-embedded/src/browser.js');
let part: Part;
before(async () => { part = await packagePart<Part>('browser-embedded', ['browser.ts']); });

test('a bare host gets https://', () => {
  assert.equal(part.addressBarTarget('google.fr'), 'https://google.fr');
  assert.equal(part.addressBarTarget('  www.example.com/a?b=1 '), 'https://www.example.com/a?b=1');
  assert.equal(part.addressBarTarget('localhost:3000/x'), 'https://localhost:3000/x');
  assert.equal(part.addressBarTarget('192.168.1.1:8080'), 'https://192.168.1.1:8080');
});

test('an explicit scheme is left for the host to judge', () => {
  assert.equal(part.addressBarTarget('http://google.fr'), 'http://google.fr');
  assert.equal(part.addressBarTarget('https://google.fr'), 'https://google.fr');
  assert.equal(part.addressBarTarget('file:///etc/passwd'), 'file:///etc/passwd');
  assert.equal(part.addressBarTarget('javascript:alert(1)'), 'javascript:alert(1)');
});

test('free text becomes a search', () => {
  assert.equal(part.addressBarTarget('météo paris'), 'https://www.google.com/search?q=m%C3%A9t%C3%A9o%20paris'); // french-ok: an accented search, the encoding under test
  assert.equal(part.addressBarTarget('timon'), 'https://www.google.com/search?q=timon');
});
