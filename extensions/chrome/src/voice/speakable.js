// What is worth saying aloud from an answer written in Markdown, cut into pieces the speech service accepts.

/** Longest piece sent to the daemon in one call (its limit is 1000 characters). */
export const CHUNK_MAX = 600;

/** The answer as plain speech: no code blocks, links reduced to their label, no markup symbols. */
export function speakableText(markdown) {
  return String(markdown ?? '')
    .replace(/```[\s\S]*?(```|$)/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*\d+[.)]\s+/gm, '')
    .replace(/^\s*\|?[\s:|-]{3,}\|?\s*$/gm, ' ')
    .replace(/\|/g, ', ')
    .replace(/(\*\*|__|\*|_|~~)/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim();
}

/** Cuts a text into pieces of at most `max` characters, on sentence ends first, then on spaces. */
export function splitSpeech(text, max = CHUNK_MAX) {
  const pieces = [];
  let current = '';
  const push = (s) => { if (s.trim()) pieces.push(s.trim()); };
  // A sentence ends on . ! ? … or a line break.
  for (const sentence of text.split(/(?<=[.!?…])\s+|\n+/)) {
    if (current && current.length + 1 + sentence.length > max) { push(current); current = ''; }
    if (sentence.length <= max) { current = current ? `${current} ${sentence}` : sentence; continue; }
    // A sentence longer than a piece: cut it on spaces.
    for (const word of sentence.split(/\s+/)) {
      if (current && current.length + 1 + word.length > max) { push(current); current = ''; }
      current = current ? `${current} ${word}` : word.slice(0, max);
    }
  }
  push(current);
  return pieces;
}
