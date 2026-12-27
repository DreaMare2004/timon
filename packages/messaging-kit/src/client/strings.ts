/** The words of the screens, in every language of the app. */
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

export const t = createTranslator({ de, en, es, fr, it, ja, ko, nl, pl, 'pt-BR': ptBR, 'zh-CN': zhCN });
