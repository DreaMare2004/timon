/**
 * The few words the kit says in a chat, in the language Timon was in when the
 * connection was made: the platform tells nobody's language reliably.
 */
import { chat as de } from '../locales/de.json';
import { chat as en } from '../locales/en.json';
import { chat as es } from '../locales/es.json';
import { chat as fr } from '../locales/fr.json';
import { chat as it } from '../locales/it.json';
import { chat as ja } from '../locales/ja.json';
import { chat as ko } from '../locales/ko.json';
import { chat as nl } from '../locales/nl.json';
import { chat as pl } from '../locales/pl.json';
import { chat as ptBR } from '../locales/pt-BR.json';
import { chat as zhCN } from '../locales/zh-CN.json';

const LANGUAGES: Record<string, typeof en> = { de, en, es, fr, it, ja, ko, nl, pl, 'pt-BR': ptBR, 'zh-CN': zhCN };

export type ChatText = (key: keyof typeof en, vars?: Readonly<Record<string, string>>) => string;

/** A tag the kit has, or English. */
export const knownLanguage = (tag: unknown): string => (typeof tag === 'string' && Object.hasOwn(LANGUAGES, tag) ? tag : 'en');

export function chatTexts(language: string): ChatText {
  const texts = LANGUAGES[knownLanguage(language)] ?? en;
  return (key, vars = {}) => texts[key].replace(/\{(\w+)\}/g, (whole, name: string) => vars[name] ?? whole);
}
