/** The markdown of a text written on the forge, as safe HTML: anyone may have written it. */
import { Marked, type Tokens } from 'marked';
import { escapeHtml, sanitizeMarkdownHtml } from '@/lib/markdown';

/** What is left of a piece of raw HTML: its text, without a tag or a comment. */
export function htmlText(html: string): string {
  return html
    .replace(/<!--[\s\S]*?(?:-->|$)/g, '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/?[A-Za-z][^>]*>/g, '');
}

// A markdown engine of its own: a text from the forge keeps no raw HTML (its
// tags and comments are dropped, their text kept, escaped: GitHub's bots
// write `<sub>` and `<br/>`), and only an http(s) link stays a link, opened
// apart from the app.
const forgeMarked = new Marked({ gfm: true, breaks: false });
forgeMarked.use({
  renderer: {
    html({ text }: Tokens.HTML | Tokens.Tag): string {
      return escapeHtml(htmlText(text));
    },
    link(this: { parser: { parseInline: (tokens: Tokens.Link['tokens']) => string } }, token: Tokens.Link): string {
      const label = this.parser.parseInline(token.tokens);
      if (!/^https?:\/\//i.test(token.href)) return label;
      // `target` and `rel` are set after the sanitizer, which drops the first.
      return `<a href="${escapeHtml(token.href)}">${label}</a>`;
    },
  },
});

/** A text written on the forge, as safe HTML. */
export function forgeMarkdownHtml(md: string): string {
  if (!md.trim()) return '';
  const raw = forgeMarked.parse(md, { async: false }) as string;
  return sanitizeMarkdownHtml(raw, { linksApart: true });
}
