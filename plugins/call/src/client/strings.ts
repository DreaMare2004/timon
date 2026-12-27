/** The package's own strings, in every language it ships. */
import { createTranslator } from '@timon/ui';
import de from '../../locales/de.json';
import en from '../../locales/en.json';
import es from '../../locales/es.json';
import fr from '../../locales/fr.json';
import it from '../../locales/it.json';
import ja from '../../locales/ja.json';
import ko from '../../locales/ko.json';
import nl from '../../locales/nl.json';
import pl from '../../locales/pl.json';
import ptBR from '../../locales/pt-BR.json';
import zhCN from '../../locales/zh-CN.json';
import { lexicon, type Lexicon } from './form-words.js';

const LANGUAGES = { de, en, es, fr, it, ja, ko, nl, pl, 'pt-BR': ptBR, 'zh-CN': zhCN };

export const t = createTranslator(LANGUAGES);

/**
 * The words a person may answer in: the interface's language, the browser's, and
 * English. An agent writes its questions in any language: what marks a choice as
 * recommended, as one that cannot be undone or as a go-ahead is looked for in all
 * of them.
 */
export function heardWords(tags: readonly string[]): Lexicon {
  const known = Object.entries(LANGUAGES);
  const spoken = [...tags, 'en'].flatMap((tag) => known.filter(([name]) => name === tag || name.split('-')[0] === tag.split('-')[0]).map(([, { hear }]) => hear));
  const every = lexicon(known.map(([, { hear }]) => hear));
  return { ...lexicon([...new Set(spoken)]), recommended: every.recommended, risky: every.risky, any: every.any };
}
