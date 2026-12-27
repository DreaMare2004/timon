/**
 * Text written outside Timon, made safe to place beside lines Timon writes
 * itself in an agent's prompt.
 */

/** Every line break a reader or a terminal may honour, so none of them opens an unquoted line. */
const LINE_BREAKS = /\r\n|[\r\v\f\u0085\u2028\u2029]/g;
/** Controls, direction marks and tag characters: text that shows as something else, or as nothing. */
const HIDDEN = /[\u0000-\u0008\u000e-\u001f\u007f-\u009f\u061c\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff\u{e0000}-\u{e007f}]/gu;

/** The text with plain line breaks and nothing invisible. */
export function visibleText(text: string): string {
  return text.replace(LINE_BREAKS, '\n').replace(HIDDEN, '').trim();
}

/** Each line starts with `> `, so none can close the quote or pass for a line Timon wrote. */
export function quotedText(text: string): string {
  return visibleText(text).split('\n').map((line) => `> ${line}`).join('\n');
}

/** A name or an id on one line, bounded. */
export function visibleLabel(text: string, max: number): string {
  return visibleText(text).replace(/\s+/g, ' ').slice(0, max).trim();
}
