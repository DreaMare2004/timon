/** Markdown to each platform: markup, mentions, and cuts that lose nothing. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { discordDialect, slackDialect, telegramDialect } from './dialects.js';
import { blockMassMentions, renderMarkdown, splitMarkdown, type Dialect } from './render.js';

const DIALECTS = { slack: slackDialect, discord: discordDialect, telegram: telegramDialect };
const one = (markdown: string, dialect: Dialect): string => renderMarkdown(markdown, dialect, 4_000).join('|');

test('the same text in the markup of each platform', () => {
  const markdown = '# Title\n**bold** *soft* ~~gone~~ `a<b` [site](https://x.test/a_b)\n\n- one\n  - two\n\n> said\n\n```ts\nif (a < b) {}\n```';
  assert.equal(one(markdown, telegramDialect), '<b>Title</b>\n\n<b>bold</b> <i>soft</i> <s>gone</s> <code>a&lt;b</code> <a href="https://x.test/a_b">site</a>\n\n• one\n  • two\n\n<blockquote>said</blockquote>\n\n<pre><code class="language-ts">if (a &lt; b) {}</code></pre>');
  assert.equal(one(markdown, slackDialect), '*Title*\n\n*bold* _soft_ ~gone~ `a&lt;b` <https://x.test/a_b|site>\n\n• one\n    • two\n\n> said\n\n```\nif (a &lt; b) {}\n```');
  assert.equal(one(markdown, discordDialect), '# Title\n\n**bold** *soft* ~~gone~~ `a<b` [site](<https://x.test/a_b>)\n\n- one\n  - two\n\n> said\n\n```ts\nif (a < b) {}\n```');
});

test('what looks like markup or a script stays text', () => {
  assert.equal(one('<b>x</b> & snake_case 2 * 3', telegramDialect), '&lt;b&gt;x&lt;/b&gt; &amp; snake_case 2 * 3');
  assert.equal(one('[click](javascript:alert(1)) <@U1>', slackDialect), 'click &lt;@U1&gt;');
  assert.equal(one('snake_case <@1>', discordDialect), 'snake\\_case \\<@1\\>');
});

test('no mention that wakes a whole place gets out, on any platform, however it is written', () => {
  const tricks = ['@everyone', '@HERE', '@channel', '<!here>', '<!channel|x>', '<!subteam^S1>', '<@&123>', '<#123>', '@**everyone**', '**@**everyone', '`@everyone`', '\\@everyone', '[@everyone](https://x.test)', '```\n@everyone <@&1>\n```'];
  for (const [name, dialect] of Object.entries(DIALECTS)) {
    for (const trick of tricks) assert.doesNotMatch(one(trick, dialect), /@everyone|@here|@channel|<!|<@&|<#/i, `${name}: ${trick}`);
  }
  for (const kept of ['a@example.com', '@hereby', '<@123>']) assert.equal(blockMassMentions(kept), kept);
});

test('a long answer is cut within the limit, code blocks closed, nothing lost', () => {
  const words = Array.from({ length: 900 }, (_, index) => `w${index}`);
  const markdown = `**${words.join(' ')}**\n\n\`\`\`js\n${words.join('\n')}\n\`\`\``;
  for (const [name, dialect] of Object.entries(DIALECTS)) {
    const pieces = renderMarkdown(markdown, dialect, 1_000);
    assert.ok(pieces.length > 5 && pieces.every((piece) => piece.length <= 1_000), name);
    for (const piece of pieces) {
      assert.equal((piece.match(/```/g) ?? []).length % 2, 0, `${name}: an open code block`);
      assert.equal(piece.split('<pre').length, piece.split('</pre>').length, name);
    }
    assert.deepEqual(pieces.join(' ').match(/\bw\d+\b/g), [...words, ...words], name);
  }
});

test('Markdown for the relay is cut between blocks, and a code block that must be cut is opened again', () => {
  const code = `\`\`\`python\n${Array.from({ length: 200 }, (_, index) => `line ${index}`).join('\n')}\n\`\`\``;
  const pieces = splitMarkdown(`First words.\n\n${code}\n\nLast words.`, 500);
  assert.ok(pieces.length > 3);
  for (const piece of pieces) {
    assert.ok(piece.length <= 510, `${piece.length}`);
    assert.equal((piece.match(/^```/gm) ?? []).length % 2, 0, piece);
  }
  assert.ok(pieces.slice(1, -1).every((piece) => piece.startsWith('```python\n')));
  assert.deepEqual(pieces.join('\n').match(/line \d+/g)?.length, 200);

  const whole = splitMarkdown(`${'a '.repeat(200)}\n\n\`\`\`\nshort\ncode\n\`\`\`\n\nend`, 420);
  assert.deepEqual(whole.length, 2);
  assert.ok(whole[1]!.startsWith('```\nshort\ncode\n```'), 'a short block moves whole to the next piece');
  assert.deepEqual(splitMarkdown('\n\nshort\n', 500), ['short']);
  assert.deepEqual(splitMarkdown(' \n', 500), []);
  assert.equal(splitMarkdown('x'.repeat(1_200), 500).join('').replaceAll('\n', ''), 'x'.repeat(1_200));
});

test('hostile text is rendered in a time proportional to its length', () => {
  const samples = ['*a ', '**a ', '`a ``b ', '[a](', '[', '***', '<https://a', '|-', '~~~', '((', '\\', '**_~~a'];
  const cost = (text: string): number => { const start = process.cpuUsage(); renderMarkdown(text, telegramDialect, 2_000); return process.cpuUsage(start).user; };
  for (const sample of samples) {
    const text = (size: number) => sample.repeat(Math.ceil(size / sample.length));
    // Load slows both sizes: only a real defect is over every time.
    const linear = Array.from({ length: 15 }).some(() => cost(text(64_000)) < 40 * cost(text(8_000)) + 20_000);
    assert.ok(linear, `${JSON.stringify(sample)} costs too much`);
  }
});
