/**
 * What a text of the agent says of the jobs of a call: which one, and how it
 * ended. A job is covered by a statement that names it with its outcome, never
 * by the mere presence of a long answer. When in doubt nothing is read: a piece
 * of news told twice is better than one that is lost.
 *
 * An agent answers in the language of the person: every language of the app is
 * tried, accents off.
 */

/** How a job ended, as a sentence tells it. */
export type Told = 'done' | 'stopped' | 'waiting';

export type Statement = {
  text: string;
  /** `null`: it reports no outcome, or denies or hedges it. */
  told: Told | null;
  /** The jobs it names, by id. */
  jobs: readonly string[];
};
export type Sentence = { text: string; statements: readonly Statement[] };

/** What the person has heard of a job: its title, and what was said with it. */
export type Heard = { title: string | null; summary: string | null; merged: boolean };

const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
const HANGUL = /\p{Script=Hangul}/u;
/** A Latin title sticks to the particles of the sentence around it. */
const SCRIPT_CHANGE = /(?<=[\p{Script=Latin}\p{N}])(?=[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}])|(?<=[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}])(?=[\p{Script=Latin}\p{N}])/gu;

/** Only the Latin accents come off: a Korean syllable is no accented letter. */
export function wordsOf(text: string): string[] {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLowerCase()
    .replace(SCRIPT_CHANGE, ' ').match(/[\p{L}\p{N}]+/gu) ?? [];
}

/** What a word keeps whatever its ending in the sentence; `null` for one that names nothing ("the", "for"). */
function stem(word: string): string | null {
  // "Phase 1" is not "Phase 2".
  if (/\p{N}/u.test(word)) return word;
  if (HANGUL.test(word)) return word.length > 1 ? word.slice(0, 2) : null;
  return word.length > 3 ? word.slice(0, 5) : null;
}

/** `*`: whatever follows. */
function lexicon(...languages: string[]): (word: string) => boolean {
  const all = languages.join(' ').split(/\s+/);
  const whole = new Set(all.filter((word) => !word.endsWith('*')));
  const starts = all.filter((word) => word.endsWith('*')).map((word) => word.slice(0, -1));
  return (word) => whole.has(word) || starts.some((start) => word.startsWith(start));
}

// One line per language, in this order: en, fr, de, es, it, pt, nl, pl.
const MERGED = lexicon(
  'merged', 'fusionne fusionnee fusionnes fusionnees', 'gemergt gemerged zusammengefuhrt', 'fusionad*',
  'mergiat*', 'mesclad*', 'samengevoegd', 'scalon*',
);
const DONE = lexicon(
  'finished complete completed done ready delivered landed shipped succeeded successful',
  'termine terminee termines terminees fini finie finis finies pret prete prets pretes acheve achevee acheves achevees livree livrees',
  'fertig fertiggestellt abgeschlossen erledigt beendet bereit',
  'terminad* finalizad* completad* acabad* listo lista listos listas',
  'finito finita finiti finite terminat* completat* pronto pronta pronti pronte',
  'concluid* prontos prontas',
  'klaar afgerond voltooid gereed',
  'gotow* zakonczon* ukonczon* skonczon*',
);
const STOPPED = lexicon(
  'blocked stuck failed fails failing failure',
  'bloque bloquee bloques bloquees echoue echouee echoues echouees echec echecs',
  'blockiert fehlgeschlagen gescheitert',
  'bloquead* fallado fallo fallido fallida fracasado',
  'bloccat* fallit*',
  'falhou falhado falha',
  'geblokkeerd vastgelopen mislukt',
  'zablokowan* nieudan*',
);
const WAITING = lexicon(
  'waiting waits awaiting awaits decision decide approval approve',
  'attend attendent attente decider approbation approuver validation valider',
  'wartet warten entscheidung entscheiden genehmigung freigabe',
  'espera esperando decidir aprobacion aprobar',
  'attende attesa aspetta decisione decidere approvazione approvare',
  'aguarda aguardando decisao aprovacao aprovar',
  'wacht wachten beslissing beslissen goedkeuring',
  'czeka oczekuje decyzja decyzji zatwierdzenia',
);
const DENIED = lexicon(
  'not no never isn aren wasn weren hasn haven didn doesn don cannot without neither nor nothing none longer',
  'pas jamais aucun aucune sans ni rien plus',
  'nicht kein keine keinen nie ohne weder',
  'nunca sin ningun ninguna',
  'non mai senza nessun nessuna',
  'nao sem nem',
  'niet geen nooit zonder',
  'nie bez nigdy',
);
/** Anywhere around it, these leave a job unfinished, or speak of a part of it. */
const PARTIAL = lexicon(
  'almost nearly mostly still yet soon if when once until unless except before after partly partially half part step review tests tomorrow',
  'presque encore bientot si quand lorsque avant apres sauf partiellement moitie partie etape relecture cours demain',
  'fast bald noch wenn falls sobald bevor nachdem bis teilweise halb teil schritt morgen',
  'casi todavia aun cuando antes despues hasta salvo parcialmente mitad parte paso revision pruebas',
  'quasi presto ancora quando prima dopo finche tranne parzialmente meta passo revisione domani',
  'quase ainda depois ate exceto parcialmente metade etapa revisao testes amanha',
  'bijna binnenkort nog als wanneer zodra voordat nadat tot behalve gedeeltelijk deel stap',
  'prawie wkrotce jeszcze jesli gdy kiedy zanim oprocz czesciowo czesc krok jutro',
);
/** Before it, these say what will or should be. */
const MODAL = lexicon(
  'will would should could can may might must going expected supposed being',
  'sera seront serait devrait doit peut pourra',
  'wird werden soll sollte kann',
  'seran estara estaran deberia debe puede',
  'saranno dovrebbe deve puo',
  'serao estarao pode',
  'zal zou zullen moet',
  'bedzie beda powinno powinna moze',
);
/** Words that add nothing to a job and its outcome. */
const FILLER = lexicon(
  'the a an this that these those it its they is are was were has have had been be now all both just already also too and finally for your you i we ve s ok okay noted great good news perfect yes job jobs task tasks need needs',
  'le la les l un une des de d du ce cette ces c est sont ont ete etait maintenant deja aussi et tous toutes tout enfin bien bon bonne nouvelle parfait note votre vos ton ta tes pour vous toi t elle il elles ils j ai nous avons en besoin',
  'der die das den dem ein eine einen ist sind wurde wurden worden war jetzt nun schon bereits auch und alle beide es sie gut gute nachricht perfekt aufgabe ihr ihre dein deine dich ich habe wir haben auf',
  'el los las una esta estan ha han sido es son ya ahora tambien y todo todos todas perfecto buena noticia tarea he hemos se su tu',
  'lo gli uno e sono stato stata stati state hanno ora adesso gia anche tutto tutti tutte bene perfetto attivita ho abbiamo in tua tuo',
  'o os as um uma estao foi foram ja agora tudo bom perfeito tarefa sua',
  'het een zijn werd nu al ook alles goed perfect taak ik heb we hebben op je jouw',
  'jest sa został została zostało zostały juz teraz tez i wszystko dobrze zadanie na',
  // The Korean particles left once a title is taken out.
  '가 이 은 는 을 를 도 와 과',
);

const NATIVE = {
  merged: /マージ|병합|合并/gu,
  done: /完了|完成|終わりました|終わった|終了|できました|仕上が(?:りました|った)|完了|做好了|结束|就绪|완료|끝났|끝냈|마쳤|완성|준비됐|준비되었/gu,
  stopped: /ブロック|失敗|止まっ|停止|失败|受阻|被阻|阻塞|卡住|막혔|막혀|차단|실패/gu,
  waiting: /お待ち|待って|待ち|判断|承認|决定|批准|确认|等待|等你|等您|기다|대기|결정|승인/gu,
  denied: /ない|ません|なかった|不|没|未|无|않|못|(?:^|\s)안\s/u,
  partial: /まだ|もうすぐ|ほぼ|予定|作業中|たら|れば|一部|即将|快要|几乎|进行中|如果|部分|아직|곧|거의|예정|진행|일부|면(?=\s|$)/u,
  filler: /しました|されました|しています|ました|です|ます|した|もう|すでに|既に|すべて|全部|已经|现在|都|已|了|的|是|は|が|を|も|に|の|と|되었습니다|됐습니다|했습니다|습니다|입니다|이제|이미|모두/gu,
} as const;

const isUnspaced = (word: string): boolean => UNSPACED.test(word) || HANGUL.test(word);

/** How much of `title` is in `text`, and which parts of it; `null` when it is not named. */
function match(text: string, title: string): { found: ReadonlySet<string>; share: number } | null {
  if (UNSPACED.test(title)) {
    // A language that puts no space between words is compared as it is written.
    const whole = title.replace(/\s/g, '');
    if (!text.replace(/\s/g, '').includes(whole)) return null;
    return { found: new Set(Array.from(whole, (char, at) => char + (whole[at + 1] ?? ''))), share: 1 };
  }
  const words = wordsOf(text);
  const wanted = [...new Set(wordsOf(title).flatMap((word) => stem(word) ?? []))];
  if (wanted.length === 0) {
    const short = wordsOf(title);
    return short.length > 0 && ` ${words.join(' ')} `.includes(` ${short.join(' ')} `) ? { found: new Set(short), share: 1 } : null;
  }
  const said = new Set(words.map(stem));
  const found = wanted.filter((one) => said.has(one));
  const share = found.length / wanted.length;
  return found.length >= Math.min(2, wanted.length) && share >= 0.4 ? { found: new Set(found), share } : null;
}

/** Does `text` speak of the job called `title`? An agent rarely quotes a title word for word. */
export function names(text: string, title: string): boolean {
  return match(text, title) !== null;
}

/**
 * The jobs `text` names. Titles of one conversation look alike: words that fit
 * another job as well, or better, name neither or the other.
 */
function named(text: string, titles: ReadonlyMap<string, string>): string[] {
  const matches = [...titles].flatMap(([id, title]) => {
    const one = match(text, title);
    return one ? [{ id, ...one }] : [];
  });
  return matches.filter((one) => !matches.some((other) => other !== one
    && [...one.found].every((part) => other.found.has(part))
    && (other.found.size > one.found.size || other.share >= one.share))).map(({ id }) => id);
}

/** The outcome `clause` reports, the words of the titles it names apart: "Fix the blocked page" is no blocked job. */
function outcomeOf(clause: string, titles: readonly string[]): Told | null {
  const ofTitles = new Set(titles.flatMap(wordsOf));
  const words = wordsOf(clause).map((word) => (ofTitles.has(word) ? '' : word));
  const done = words.findIndex((word) => DONE(word) || MERGED(word));
  const stopped = words.findIndex(STOPPED);
  const native = titles.reduce((rest, title) => rest.replaceAll(title, ' '), clause);
  const has = (pattern: RegExp): boolean => native.search(pattern) >= 0;
  const isDone = done >= 0 || has(NATIVE.done) || has(NATIVE.merged);
  const isStopped = stopped >= 0 || has(NATIVE.stopped);
  if (isDone && isStopped) return null;
  if (isDone) {
    const open = words.some((word) => DENIED(word) || PARTIAL(word)) || words.slice(0, Math.max(done, 0)).some(MODAL)
      || has(NATIVE.denied) || has(NATIVE.partial);
    return open ? null : 'done';
  }
  const waiting = words.findIndex(WAITING);
  const at = isStopped ? stopped : waiting;
  if (!isStopped && waiting < 0 && !has(NATIVE.waiting)) return null;
  // "Blocked: the build does not start" denies nothing.
  if (words.slice(Math.max(at - 3, 0), Math.max(at, 0)).some(DENIED) || has(NATIVE.denied)) return null;
  return isStopped ? 'stopped' : 'waiting';
}

export function sentencesOf(text: string): string[] {
  return text.split(/(?<=[.!?…])\s+|(?<=[。！？])/u).map((one) => one.trim()).filter(Boolean);
}

/** Where a sentence passes from one statement to the next. */
const JOINT = /(\s*[,;:]\s+(?:(?:and|but|et|mais|und|aber|y|pero|e|ed|ma|mas|en|maar|i|ale)\s+)?|\s*[、，；：]\s*|\s+[–—-]\s+|\s+(?:and|but|et|mais|und|aber|y|pero|e|ed|ma|mas|en|maar|i|ale)\s+)/iu;

function statementsOf(sentence: string, titles: ReadonlyMap<string, string>): Statement[] {
  const asked = /[?？]\s*$/u.test(sentence);
  const titleOf = (id: string): string => titles.get(id)!;
  const stems = new Set([...titles.values()].flatMap((title) => wordsOf(title).map((word) => stem(word) ?? word)));
  /** "Search, Export and" announces the outcome that comes for all of them. */
  const isItem = (clause: string): boolean => {
    const words = wordsOf(clause);
    return words.some((word) => stems.has(stem(word) ?? word)) && words.every((word) => FILLER(word) || stems.has(stem(word) ?? word));
  };
  const parts = sentence.split(JOINT);
  const statements: Statement[] = [];
  let open = '';
  for (let at = 0; at < parts.length; at += 2) {
    const clause = parts[at]!;
    const told = asked ? null : outcomeOf(clause, named(clause, titles).map(titleOf));
    if (told === null && isItem(clause) && at + 2 < parts.length) { open += clause + parts[at + 1]!; continue; }
    const text = (open + clause).trim();
    const statement: Statement = { text, told, jobs: named(text, titles) };
    const before = statements.at(-1);
    if (!open && before && before.jobs.length > 0 && before.told === told && isBare(statement)) {
      // "A is finished and merged" is one statement: "merged" alone has no subject.
      statements[statements.length - 1] = { ...before, text: before.text + parts[at - 1]! + text };
    } else if (text) statements.push(statement);
    open = '';
  }
  return statements;
}

/** `titles`: the jobs of the call, by id. */
export function readReport(line: string, titles: ReadonlyMap<string, string>): Sentence[] {
  return sentencesOf(line).map((text) => ({ text, statements: statementsOf(text, titles) }));
}

/** The words of `text` that are neither filler, nor an outcome when it reports one, nor known to `heard`. */
function newWords(text: string, told: Told | null, heard: readonly Heard[]): string[] {
  const summaries = new Set(heard.flatMap(({ summary }) => wordsOf(summary ?? '')));
  const titles = new Set(heard.flatMap(({ title }) => wordsOf(title ?? '').map((word) => stem(word) ?? word)));
  const merged = heard.length > 0 && heard.every((one) => one.merged);
  let left = text;
  for (const { title } of heard) if (title && isUnspaced(title)) left = left.replaceAll(title, ' ');
  if (told) {
    left = left.replace(NATIVE[told], ' ');
    if (told === 'done' && merged) left = left.replace(NATIVE.merged, ' ');
  }
  const outcome = (word: string): boolean => {
    if (told === 'done') return DONE(word) || (merged && MERGED(word));
    return told === 'stopped' ? STOPPED(word) : told === 'waiting' && WAITING(word);
  };
  return wordsOf(left).filter((word) => {
    if (FILLER(word) || outcome(word) || summaries.has(word) || titles.has(stem(word) ?? word)) return false;
    return !isUnspaced(word) || word.replace(NATIVE.filler, '') !== '';
  });
}

/** It names nothing and only says how it went: "It is finished." */
export function isBare({ text, told, jobs }: Statement): boolean {
  return told !== null && jobs.length === 0
    && newWords(text, told, [{ title: null, summary: null, merged: true }]).length === 0;
}

/** Nothing in it is about a job, or anything else: "Noted." */
export function isEmpty({ text, told, jobs }: Statement): boolean {
  return told === null && jobs.length === 0 && newWords(text, null, []).length === 0;
}

/** Whether `text` says of the jobs in `heard` nothing the person has not heard. */
export function addsNothing(text: string, told: Told, heard: readonly Heard[]): boolean {
  return newWords(text, told, heard).length === 0;
}

/** Whether `text` only says again the summary told with a job. */
export function repeatsSummary(text: string, heard: Heard): boolean {
  if (!heard.summary) return false;
  const words = wordsOf(text);
  const summary = wordsOf(heard.summary);
  const denies = (list: readonly string[]): boolean => list.some(DENIED);
  return newWords(text, null, [heard]).length === 0 && denies(words) === denies(summary)
    && words.some((word) => !FILLER(word) && summary.includes(word));
}

/** A statement taken out of its sentence, as one of its own. */
export function asSentence({ text }: Statement): string {
  const head = text.charAt(0).toLocaleUpperCase() + text.slice(1);
  if (/[.!?…。！？]$/u.test(head)) return head;
  return `${head}${UNSPACED.test(head) ? '。' : '.'}`;
}
