/**
 * The markup of each platform a bot can be reached on directly. The relay
 * renders the same way in the official mode, WhatsApp included, which has no
 * other: an answer looks the same in both.
 */
import type { Dialect } from './render.js';

const escapeAngles = (value: string): string => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/**
 * Slack's own markup. `<`, `>` and `&` are the only characters it can escape,
 * and they are what makes a mention, so none can be written by an agent.
 */
export const slackDialect: Dialect = {
  text: escapeAngles,
  strong: (value) => `*${value}*`,
  emphasis: (value) => `_${value}_`,
  strike: (value) => `~${value}~`,
  code: (value) => `\`${escapeAngles(value).replaceAll('`', 'ˋ')}\``,
  codeBlock: (value) => `\`\`\`\n${escapeAngles(value).replaceAll('```', '`\u200b``')}\n\`\`\``,
  link: (label, href) => {
    const address = escapeAngles(href).replaceAll('|', '%7C');
    return label === escapeAngles(href) ? `<${address}>` : `<${address}|${label.replaceAll('\n', ' ')}>`;
  },
  // Bold does not nest.
  heading: (value) => (value.includes('*') ? value : `*${value}*`),
  quote: (value) => `> ${value.replaceAll('\n', '\n> ')}`,
  item: (value, marker, depth) => `${'    '.repeat(depth)}${marker && `${marker} `}${value}`,
};

/**
 * Discord reads Markdown again: whatever the agent did not write as markup is
 * escaped, `<` included, which is what makes a mention.
 */
const escapeMarkdown = (value: string): string => value
  .replace(/[\\*_~`|<>[\]]/g, '\\$&')
  .replace(/^([ \t]{0,8})([#+-])/gm, '$1\\$2')
  .replace(/^([ \t]{0,8}\d{1,9})(?=[.)])/gm, '$1\\');

export const discordDialect: Dialect = {
  text: escapeMarkdown,
  strong: (value) => `**${value}**`,
  emphasis: (value) => `*${value}*`,
  strike: (value) => `~~${value}~~`,
  code: (value) => (value.includes('`') ? `\`\` ${value.replaceAll('``', '`\u200b`')} \`\`` : `\`${value}\``),
  codeBlock: (value, language) => `\`\`\`${language}\n${value.replaceAll('```', '`\u200b``')}\n\`\`\``,
  link: (label, href) => {
    if (label === escapeMarkdown(href)) return `<${href}>`;
    const line = label.replaceAll('\n', ' ');
    // Discord shows the raw markup of a link whose label is an address.
    return /https?:\/\//i.test(line) ? `${line} (<${href}>)` : `[${line}](<${href}>)`;
  },
  heading: (value, level) => (level <= 3 ? `${'#'.repeat(level)} ${value}` : `**${value}**`),
  quote: (value) => `> ${value.replaceAll('\n', '\n> ')}`,
  item: (value, marker, depth) => `${'  '.repeat(depth)}${marker && `${marker === '•' ? '-' : marker} `}${value}`,
};

export const escapeHtml = (value: string): string => escapeAngles(value).replaceAll('"', '&quot;');

/** The HTML style of Telegram's Bot API. Everything that is not one of our tags is escaped. */
export const telegramDialect: Dialect = {
  text: escapeHtml,
  strong: (value) => `<b>${value}</b>`,
  emphasis: (value) => `<i>${value}</i>`,
  strike: (value) => `<s>${value}</s>`,
  code: (value) => `<code>${escapeHtml(value)}</code>`,
  codeBlock: (value, language) => (language
    ? `<pre><code class="language-${escapeHtml(language)}">${escapeHtml(value)}</code></pre>`
    : `<pre>${escapeHtml(value)}</pre>`),
  link: (label, href) => `<a href="${escapeHtml(href)}">${label}</a>`,
  heading: (value) => `<b>${value}</b>`,
  quote: (value) => `<blockquote>${value}</blockquote>`,
  item: (value, marker, depth) => `${'  '.repeat(depth)}${marker && `${marker} `}${value}`,
};
