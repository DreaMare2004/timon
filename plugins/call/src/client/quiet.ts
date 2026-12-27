/**
 * "Stop telling me", as a person says it: heard here, so that it costs the
 * agent nothing. Only a sentence that asks for that is taken: "stop telling me
 * to use tabs" and "stop the updates on the server" are the agent's business,
 * and a request swallowed by mistake is worse than one more piece of news.
 * Every language is tried, a person does not always speak the one of the screen.
 */

/** Accents off, apostrophes and spaces alike. Only the Latin ones: a Japanese voicing mark is no accent. */
const plain = (text: string): string => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC')
  .toLowerCase().replace(/[’ʼ`]/g, "'").replace(/[^\p{L}\p{N}']+/gu, ' ').trim();

/**
 * By language: asked with nothing after it, asked about jobs, asked for no more
 * "news". The last two hold to the whole sentence or to the person ("telling me"),
 * for those words are also those of the work itself.
 */
const QUIET: readonly RegExp[] = [
  // en
  /\b(?:stop|quit) (?:telling|announcing|notifying|updating|informing)(?: me| us)?(?: (?:it|that|this|about (?:it|that|this|them)|all that|these things|every time|each time|any ?more|now|please|thanks|thank you))*$/,
  /\b(?:(?:stop|quit) (?:telling|notifying|updating|informing) (?:me|us)|no need to (?:tell|notify|update|inform) (?:me|us)|(?:don't|do not) (?:tell|notify|update|inform) (?:me|us) (?:when|what|which|about|every|each|any ?more))\b.*\b(?:finish\w*|done|over|complet\w*|merged|blocked|jobs?|tasks?|news)\b/,
  /^(?:(?:ok|okay|please|and|so|now|no) )*(?:stop|quit|no more) (?:(?:with|announcing|the|these|those|your|all|finished) )*(?:(?:jobs?|tasks?) )?(?:jobs|tasks|announcements|notifications|updates|news)(?: (?:now|please|thanks|thank you|any ?more|for now|during (?:the|this) call))*$/,
  // fr
  /\b(?:arrete[sz]?|cesse[sz]?|(?:pas|plus) (?:la peine|besoin)) de (?:me |m'|nous )?(?:l'|les? |en )?(?:dire|prevenir|annoncer|avertir|informer|notifier|tenir au courant)(?: (?:ca|cela|tout|a chaque fois|maintenant|s'il te plait|s'il vous plait|stp|merci))*$/,
  /\b(?:arrete[sz]?|cesse[sz]?|(?:pas|plus) (?:la peine|besoin)) de (?:me |m'|nous )(?:dire|prevenir|annoncer|avertir|informer|notifier|tenir au courant)\b.*\b(?:fini\w*|termin\w*|fusionn\w*|bloqu\w*|taches?|travaux|nouvelles)\b/,
  /\bne (?:me |m'|nous )(?:le |l'|les )?(?:dis|dites|previens|prevenez|annonce[sz]?|avertis|avertissez|informe[sz]?) plus\b/,
  /^(?:(?:ok|bon|et|non|allez|s'il te plait|s'il vous plait) )*(?:(?:arrete[sz]?|stop|coupe[sz]?) (?:avec )?(?:les |ces |tes |vos )?|plus (?:de |d'))(?:annonces|notifications|nouvelles)(?: (?:maintenant|merci|s'il te plait|s'il vous plait|stp|pendant l'appel))*$/,
  // de
  /\bhor(?:en sie)? (?:bitte )?auf (?:mir |mich |uns )?(?:das |alles |immer |standig )*(?:zu sagen|bescheid zu (?:sagen|geben)|zu informieren|zu benachrichtigen|anzukundigen)\b/,
  /\b(?:sag|sagen sie|gib|geben sie|melde|informiere?|benachrichtige?) (?:mir|mich|uns) (?:bitte )?nicht mehr\b/,
  /^(?:(?:ok|okay|gut|bitte|und|nein) )*(?:keine|stopp?e? die) (?:ansagen|ankundigungen|benachrichtigungen|meldungen)(?: (?:mehr|bitte|danke|jetzt))*$/,
  // es
  /\b(?:deja|deje|para|pare) de (?:decirme|avisarme|anunciar(?:me)?|informarme|notificarme)(?: (?:eso|esto|todo|cada vez|ya|ahora|por favor|gracias))*$/,
  /\b(?:deja|deje|para|pare) de (?:decirme|avisarme|anunciarme|informarme|notificarme)\b.*\b(?:termin\w*|acab\w*|list[oa]s?|fusion\w*|bloque\w*|tareas?|trabajos?|noticias)\b/,
  /\bno me (?:digas|diga|avises|avise|anuncies|anuncie|informes|informe) mas\b/,
  // it
  /\bsmett(?:i|a|ila|etela|ete) di (?:dirmi|avvisarmi|annunciar(?:mi|e)|informarmi|notificarmi)(?: (?:questo|tutto|ogni volta|adesso|ora|per favore|grazie))*$/,
  /\bsmett(?:i|a|ila|etela|ete) di (?:dirmi|avvisarmi|annunciarmi|informarmi|notificarmi)\b.*\b(?:finit\w*|terminat\w*|pront\w*|bloccat\w*|lavor\w*|attivita|compit\w*|notizie)\b/,
  /\bnon (?:mi dire|dirmi|avvisarmi|mi avvisare|annunciarmi|informarmi) piu\b/,
  // pt
  /\b(?:para|pare|deixa|deixe) de (?:me )?(?:dizer|avisar|anunciar|informar|notificar)(?: me)?(?: (?:isso|isto|tudo|toda vez|agora|por favor|obrigad[oa]))*$/,
  /\b(?:para|pare|deixa|deixe) de (?:me (?:dizer|avisar|anunciar|informar|notificar)|(?:dizer|avisar|anunciar|informar|notificar) me)\b.*\b(?:termin\w*|acab\w*|pront\w*|conclui\w*|bloque\w*|tarefas?|trabalhos?|novidades|noticias)\b/,
  /\bnao me (?:diga|digas|avise|avises|anuncie|informe) mais\b/,
  // nl
  /\b(?:stop|hou op) (?:met|er mee) (?:het )?(?:me |mij |ons )?(?:te )?(?:vertellen|zeggen|melden|aankondigen|informeren)(?: (?:dat|dit|het|nu|alsjeblieft|graag|bedankt))*$/,
  /\b(?:vertel|zeg|meld) (?:me|mij|ons|het me|het) niet meer\b/,
  /^(?:(?:ok|oke|goed|en|nee|graag) )*(?:geen|stop met de) (?:meldingen|aankondigingen|berichten)(?: (?:meer|nu|graag|alsjeblieft|bedankt))*$/,
  // pl
  /\bprzestan(?:cie)? (?:mi |mnie |nam )?(?:mowic|informowac|powiadamiac|oglaszac)(?: (?:o tym|tego|to|za kazdym razem|teraz|prosze|dziekuje))*$/,
  /\bprzestan(?:cie)? (?:mi |mnie |nam )(?:mowic|informowac|powiadamiac|oglaszac)\b.*(?:skoncz|zakoncz|gotow|zablokow|zadan|prac|nowosc)/,
  /\bnie (?:mow|informuj|powiadamiaj) (?:mi|mnie|nas) (?:juz|wiecej)\b/,
  // ja
  /(?:知らせ|報告し?|通知し?|言わ|教え)(?:なくて(?:も)?いい|ないで|るのを?やめて|しなくて(?:も)?いい)(?:です|ください|よ|ね)*$/,
  /(?:報告|通知|お知らせ|アナウンス)(?:は|を)?(?: )?(?:もう)?(?:いらない|いりません|不要|止めて|やめて|しなくていい)(?:です|ください|よ|ね)*$/,
  // ko
  /(?:알려 ?주지|말해 ?주지|말하지|알리지|보고하지|안내하지) ?(?:마|않아도)\S*(?: \S+)?$/,
  /(?:알림|보고|안내)(?:은|는|을|를)? ?(?:그만|필요 ?없|꺼)\S*$/,
  // zh
  /(?:别|不要|不用|不必|停止)(?:再)?(?:告诉我|通知我|提醒我|汇报|播报|报告)(?:了|任务|进度|消息|吧|谢谢| )*$/,
];

/** The sentences of what was said, as an engine punctuates them, or not at all. */
const sentences = (text: string): string[] => text.split(/(?<=[.!?…])\s+|(?<=[。！？])/u).map(plain).filter(Boolean);

/** Long enough to say more than that, it is a request that mentions it. */
const MAX_WORDS = 16;
/** The same where no space parts the words. */
const MAX_UNSPACED = 30;
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;

const short = (sentence: string): boolean =>
  (UNSPACED.test(sentence) ? sentence.length <= MAX_UNSPACED : sentence.split(' ').length <= MAX_WORDS);

const asksIt = (sentence: string): boolean => short(sentence) && QUIET.some((said) => said.test(sentence));

/** Does the person ask not to be told about jobs any more? `only`: and for nothing else. */
export function asksForQuiet(text: string): { asked: boolean; only: boolean } {
  const all = sentences(text);
  const quiet = all.filter(asksIt).length;
  return { asked: quiet > 0, only: quiet > 0 && quiet === all.length };
}
