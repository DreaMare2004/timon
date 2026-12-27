/** What a spoken answer to a form means, in the words people use, and what is never guessed. */
import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import '../i18n-test-locales';
import { callSources } from './call-session.fixture';

type Question = { question: string; header?: string; headerKey?: string; multiSelect?: boolean; options?: Array<{ label: string; description?: string; labelKey?: string }> };
type Reading = { kind: string; choices?: number[]; add?: boolean; question?: number | null };
type Reader = {
  readAnswer(text: string, questions: Question[], index: number, words: unknown): Reading;
  readConfirmation(text: string, questions: Question[], words: unknown, changing?: boolean): Reading;
  needsScreen(questions: Question[], words: unknown, message?: string): boolean;
  triesToAnswer(text: string, questions: Question[], words: unknown): boolean;
};
let readAnswer: Reader['readAnswer'];
let readConfirmation: Reader['readConfirmation'];
let needsScreen: Reader['needsScreen'];
let triesToAnswer: Reader['triesToAnswer'];
let heardWords: (tags: string[]) => unknown;
let gist: (markdown: string) => string;
let words: unknown;
before(async () => {
  const all = await callSources();
  ({ readAnswer, readConfirmation, needsScreen, triesToAnswer } = all['client/form-reader'] as Reader);
  ({ heardWords } = all['client/strings'] as { heardWords(tags: string[]): unknown });
  ({ gist } = all['client/form-dialogue'] as { gist(markdown: string): string });
  words = heardWords(['en']);
});

const ask = (...labels: string[]): Question => ({ question: 'Which one?', options: labels.map((label) => ({ label })) });
/** One line per reading: the choices from 1, or what else it is. */
function told(reading: Reading): string {
  if (reading.kind === 'pick') return `${reading.add ? '+' : ''}${reading.choices!.map((i) => i + 1).join(',')}`;
  if (reading.kind === 'change') return `change ${reading.question === null ? '?' : reading.question! + 1}`;
  return reading.kind;
}
/** Every sentence of the table, so that one run shows all that is misread. */
const reads = (question: Question, table: Record<string, string>, lexicon = words, questions = [question]) => {
  assert.deepEqual(Object.fromEntries(Object.keys(table).map((said) => [said, told(readAnswer(said, questions, 0, lexicon))])), table);
};

test('one choice: by its label, by its place, or in other words that name only it', () => {
  reads(ask('Merge into main (Recommended)', 'Wait for the review', 'Throw the branch away'), {
    'Merge into main.': '1',
    'the second one': '2',
    'Number 3, please': '3',
    'two': '2',
    'the last one': '3',
    'I would like to go with the review': '2',
    'merging it': '1',
    'the recommended one': '1',
    'No, the second.': '2',
    'um, throw it away': '3',
    'option 2': '2',
    'the 2nd': '2',
  });
});

test('what could be two answers, or none, is never guessed', () => {
  reads(ask('Merge into main', 'Merge into the release', 'Wait'), {
    'merge': 'unclear',
    'merge into main or the release': 'unclear',
    'not the first': 'unclear',
    'the fourth': 'unclear',
    'the first or the second': 'unclear',
    'both': 'unclear',
    'yes': 'unclear',
    'hmm': 'unclear',
    'the recommended one': 'unclear',
  });
  reads(ask('Keep 2 copies', 'Keep 1 copy'), { 'the second': '2', 'keep 2 copies': '1', '2': 'unclear' });
  reads(ask('Cancel the job', 'Keep it'), { cancel: 'unclear', 'cancel the job': '1' });
  reads(ask('Yes', 'No'), { 'yes please': '1', no: '2', 'No.': '2' });
  reads(ask('Do not merge', 'Merge'), { 'do not merge': '1', merge: '2' });
});

test('something else is a message for the agent; own words are said to be so', () => {
  reads(ask('Left', 'Right'), {
    'What is on the left side?': 'other',
    'Forget all that and look at the failing tests': 'other',
    'why do you ask': 'other',
    'Tell the agent to stop': 'other',
    'my answer is straight ahead': 'text',
    'none of them, take the tunnel': 'text',
    'something else': 'dictate',
    'say that again': 'repeat',
    'What are the choices?': 'repeat',
    'skip it': 'skip',
    'I don\'t know': 'skip',
    'never mind': 'cancel',
    next: 'next',
    'go back': 'back',
    'Right.': '2',
  });
});

test('several choices at once', () => {
  const question = { ...ask('Linux', 'macOS', 'Windows', 'Web'), multiSelect: true };
  reads(question, {
    'the first and the third': '1,3',
    'Linux and Windows': '1,3',
    '1, 2 and 4': '1,2,4',
    'the first two': '1,2',
    'all of them': '1,2,3,4',
    'Linux and the last one': '1,4',
    'and also the web': '+4',
    'one and three': '1,3',
    'the first and three': 'unclear',
    'Linux, not Windows': 'unclear',
    Windows: '3',
  });
});

const SYSTEMS = { ...ask('Linux', 'macOS', 'Windows'), multiSelect: true };
const FOUR = { ...ask('Linux', 'macOS', 'Windows', 'Web'), multiSelect: true };

test('"I tick all three" ticks all three, and is never the third', () => {
  const french = heardWords(['fr-FR', 'en']);
  reads(SYSTEMS, { // french-ok: spoken answers
    'Moi, je coche les trois': '1,2,3', 'les trois': '1,2,3', 'je coche les trois': '1,2,3', 'les 3': '1,2,3', // french-ok: spoken answers
    'toutes les trois': '1,2,3', 'les trois s\'il te plaît': '1,2,3', 'tout': '1,2,3', 'coche tout': '1,2,3', 'coche-les tous': '1,2,3', // french-ok: spoken answers
    'je les sélectionne tous les trois': '1,2,3', 'Oui, carrément les trois.': '1,2,3', // french-ok: spoken answers
    'les deux premiers': '1,2', 'la troisième': '3', 'je coche la troisième': '3', 'coche Linux et Windows': '1,3', 'le trois': '3', // french-ok: spoken answers
    'les deux': 'unclear', 'les 2': 'unclear', 'les quatre': 'unclear', 'pas les trois': 'unclear', 'pas tous': 'unclear', // french-ok: spoken answers
    'pourquoi les trois ?': 'other', // french-ok: a question back
  }, french);
  reads(SYSTEMS, {
    'all three': '1,2,3', 'I tick all three': '1,2,3', 'All 3, please.': '1,2,3', 'all three of them': '1,2,3', 'check everything': '1,2,3', 'tick them all': '1,2,3',
    'check the third': '3', 'tick the first two': '1,2', 'check boxes 1 and 3': '1,3',
    both: 'unclear', 'all four': 'unclear', 'the three': 'unclear', 'the two': 'unclear', 'not all three': 'unclear', 'not all of them': 'unclear',
  });
  reads(FOUR, { 'les trois': 'unclear', 'les quatre': '1,2,3,4', 'je coche les 3': 'unclear' }, french); // french-ok: spoken answers
  reads({ ...ask('Left', 'Right'), multiSelect: true }, { both: '1,2', 'I check both': '1,2', 'les deux': '1,2' }, french); // french-ok: spoken answers
  reads({ ...ask('One month', 'Two months', 'Three months'), multiSelect: true }, { 'all three': '1,2,3', 'three months': '3' });
  reads({ ...ask('1', '2', '3'), multiSelect: true }, { 'all 3': '1,2,3', 3: '3' });
});

test('"I tried all three" ticks them whatever the verb, unless something is denied, left out or asked', () => {
  const pages = { ...ask('La page des plugins', 'Le bouton d\'appel', 'La sphère'), multiSelect: true }; // french-ok: choices of an agent
  const french = heardWords(['fr-FR', 'en']);
  reads(pages, { // french-ok: spoken answers
    'Et j\'ai testé les trois': '1,2,3', 'j\'ai essayé les trois': '1,2,3', 'Mais moi, j\'ai déjà vu les trois.': '1,2,3', // french-ok: spoken answers
    'j\'ai tout testé': '1,2,3', 'je les ai tous testés': '1,2,3', 'j\'ai corrigé les trois': '1,2,3', // french-ok: spoken answers
    'j\'ai testé la sphère': '3', // french-ok: a spoken answer
    'je n\'ai pas testé les trois': 'unclear', 'je n\'ai pas encore testé les trois': 'unclear', 'pourquoi pas les trois ?': 'other', 'les trois sauf la page': 'unclear', 'les trois à part la page': 'unclear', // french-ok: spoken answers
    'j\'ai presque testé les trois': 'unclear', 'j\'ai testé les trois mais ça plante': 'unclear', 'j\'ai testé les deux': 'unclear', // french-ok: spoken answers
    'et pourquoi les trois': 'other', 'j\'ai testé les trois ?': 'other', // french-ok: questions back
  }, french);
  reads(SYSTEMS, {
    'I tried all three': '1,2,3', 'I have tested them all': '1,2,3', 'I tried everything': '1,2,3', 'I tried Linux': '1',
    'I didn\'t try all three': 'unclear', 'all three but not Linux': 'unclear', 'everything but Linux': 'unclear', 'almost all three': 'unclear',
    'all the tests are red': 'unclear',
  });
  reads({ ...ask('One month', 'Two months', 'Three months'), multiSelect: true }, { 'I tried all three': '1,2,3' });
});

test('one choice allowed: "all three" is no answer, and not the third', () => {
  reads(ask('Linux', 'macOS', 'Windows'), { 'all three': 'unclear', 'les trois': 'unclear', 'je coche les 3': 'unclear', 'je coche la troisième': '3', three: '3' }, heardWords(['fr'])); // french-ok: spoken answers
});

test('a verb of ticking names no choice', () => {
  const question = { ...ask('Check the logs', 'Read the code'), multiSelect: true };
  reads(question, { 'check the second': '2', 'check the logs': '1', 'check it': 'unclear' });
});

test('all of them, a place and another number, in every language', () => {
  const said = {
    de: ['ich kreuze alle drei an', 'die dritte', 'alle vier', 'die ersten zwei', 'die drei'],
    en: ['I tick all three', 'the third', 'all four', 'the first two', 'the three'],
    es: ['marco las tres', 'la tercera', 'las dos', 'las dos primeras', 'los cuatro'],
    fr: ['je coche les trois', 'la troisième', 'les deux', 'les deux premiers', 'les quatre'], // french-ok: spoken answers
    it: ['spunto tutte e tre', 'la terza', 'le due', 'le prime due', 'tutti e quattro'],
    ja: ['三つともチェックして', '三つ目', '両方', null, '三つ'],
    ko: ['세 개 다 체크해 주세요', '세 번째', '둘 다', null, '세 개'],
    nl: ['ik vink ze alle drie aan', 'de derde', 'alle vier', 'de eerste twee', 'de drie'],
    pl: ['zaznaczam wszystkie trzy', 'trzecia', 'obie', 'pierwsze dwie', 'wszystkie cztery'],
    'pt-BR': ['marco as três', 'a terceira', 'as duas', 'as duas primeiras', 'todas as quatro'],
    'zh-CN': ['我三个都选', '第三个', '两个都要', null, '三个'],
  } as const;
  for (const [tag, [all, third, other, firstTwo, amount]] of Object.entries(said)) {
    reads(SYSTEMS, { [all]: '1,2,3', [third]: '3', [other]: 'unclear', [amount]: 'unclear', ...(firstTwo ? { [firstTwo]: '1,2' } : {}) }, heardWords([tag]));
  }
});

test('a free answer is taken as said, a question back is not', () => {
  reads({ question: 'Which name?' }, {
    Indigo: 'text', 'Call it the second Indigo': 'text', skip: 'skip', repeat: 'repeat', 'Tell the agent to look at the logs': 'other',
    'What would you call it in my place?': 'other',
  });
});

test('before anything is sent: a yes alone sends, a change names its question', () => {
  const questions = [{ ...ask('Left', 'Right'), header: 'Road' }, { question: 'Which name?', header: 'Name' }, { question: 'Which day?' }];
  const table: Record<string, string> = {
    'yes': 'yes', 'Yes, send it.': 'yes', 'go ahead': 'yes', 'no': 'no', 'okay': 'unclear', 'yes but later': 'unclear',
    'Change the second one': 'change 2', 'no, change the name': 'change 2', 'change question 3': 'change 3', 'change the fifth': 'unclear',
    'change it': 'change ?', 'repeat': 'repeat', 'cancel': 'cancel', 'By the way, are the tests of yesterday green?': 'other',
  };
  assert.deepEqual(Object.fromEntries(Object.keys(table).map((said) => [said, told(readConfirmation(said, questions, words))])), table);
  assert.equal(told(readConfirmation('the second one', questions, words, true)), 'change 2');
  assert.equal(told(readConfirmation('the day', questions, words, true)), 'change 3');
  reads(questions[0]!, { 'change the second one': 'change 2', 'the second one': '2' }, words, questions);
});

test('the other languages of the person, and labels in another one', () => {
  reads(ask('Fusionner dans main (recommandé)', 'Attendre la relecture', 'Jeter la branche'), { // french-ok: what a French speaker is asked
    'la deuxième': '2', 'je prends la première, s\'il te plaît': '1', 'plutôt attendre la relecture': '2', // french-ok: spoken answers
    'celle que tu recommandes': '1', 'pas la première': 'unclear', 'répète': 'repeat', 'annule': 'cancel', // french-ok: spoken answers
    'ma réponse est de tout refaire': 'text', 'numéro trois': '3', 'the second one': '2', // french-ok: spoken answers
  }, heardWords(['fr-FR', 'en']));
  const several = { ...ask('Linux', 'macOS', 'Windows'), multiSelect: true };
  reads(several, { 'les deux premiers': '1,2', 'la première et la troisième': '1,3' }, heardWords(['fr'])); // french-ok: spoken answers
  reads(ask('Ja', 'Nein'), { oui: '1', non: '2' }, heardWords(['fr', 'de']));
  reads(ask('左へ行く', '右へ行く'), { '二番目でお願いします': '2', '右へ行くにします': '2', もう一度: 'repeat', 'スキップして': 'skip' }, heardWords(['ja']));
  reads(ask('合并到主分支', '等待审查'), { 第二个: '2', '我选等待审查': '2', 取消: 'cancel' }, heardWords(['zh-CN']));
  reads(ask('병합하기', '기다리기'), { '두 번째로 할게요': '2', '병합하기로 할게요': '1', '취소': 'cancel' }, heardWords(['ko-KR']));
  const sent: Record<string, string> = {};
  for (const [tag, second, yes] of [
    ['de', 'die zweite', 'ja, senden'], ['es', 'la segunda', 'sí, envíala'], ['it', 'la seconda', 'sì, invia'], ['nl', 'de tweede', 'ja, verstuur maar'],
    ['pl', 'druga', 'tak, wyślij'], ['pt-PT', 'a segunda', 'sim, pode enviar'], ['ja', '二つ目', 'はい、送信して'], ['ko', '두 번째', '네, 보내 주세요'], ['zh', '第二个', '是的，发送吧'],
  ] as const) {
    const mine = heardWords([tag]);
    reads(ask('Alpha', 'Bravo'), { [second]: '2' }, mine);
    sent[yes] = told(readConfirmation(yes, [ask('Alpha', 'Bravo')], mine));
  }
  assert.deepEqual(sent, Object.fromEntries(Object.keys(sent).map((yes) => [yes, 'yes'])));
});

test('a choice that cannot be undone is for the screen, in any language', () => {
  assert.equal(needsScreen([ask('Push to the repository', 'Wait')], words), true);
  assert.equal(needsScreen([ask('Left', 'Right'), ask('Supprimer la branche', 'La garder')], words), true);
  assert.equal(needsScreen([ask('删除分支', '保留')], words), true);
  assert.equal(needsScreen([{ question: 'Ready?', options: [{ label: 'Approve the plan', labelKey: 'askCard.planApprove' }] }], words), true);
  assert.equal(needsScreen([{ question: 'Which file should I delete later?', options: [{ label: 'notes.md' }, { label: 'draft.md' }] }], words), true);
  assert.equal(needsScreen([{ question: 'Which name?' }], words), false);
});

test('the go-ahead is looked for in the whole form, not in its choices alone', () => {
  const yesNo = ask('Yes', 'No').options;
  const kept = {
    question: needsScreen([{ question: 'Shall I push the branch to GitHub?', options: yesNo }], words),
    open: needsScreen([{ question: 'Shall I delete the production database?' }], words),
    header: needsScreen([{ question: 'Shall I go on?', header: 'Deployment', options: yesNo }], words),
    description: needsScreen([{ question: 'How do we finish?', options: [{ label: 'Option A', description: 'Push the branch to GitHub' }, { label: 'Option B' }] }], words),
    message: needsScreen([{ question: 'Shall I go on?', options: yesNo }], words, 'The branch is ready.\n\nNext I would be **deleting** the old one.'),
    neither: needsScreen([{ question: 'Which tests?', header: 'Tests', options: [{ label: 'All', description: 'The slow ones too' }, { label: 'The quick ones' }] }], words, 'The tests are quick.'),
  };
  assert.deepEqual(kept, { question: true, open: true, header: true, description: true, message: true, neither: false });
});

test('choices that come down to a yes or a no are for the screen, whatever is asked; real alternatives are not', () => {
  const screen = (...labels: string[]) => needsScreen([{ question: 'Hm?', options: labels.map((label) => ({ label })) }], words);
  const goAheads = [
    ['Yes', 'No'], ['Yes (Recommended)', 'No'], ['1. Yes', '2. No'], ['OK', 'Cancel'], ['Go ahead', 'Wait'], ['Confirm', 'Decline'], ['Continue', 'Stop'],
    ['Yes, all of it', 'Yes, the small part', 'No'], ['Yes', 'No', 'The small part only'], ['Run it now', 'Not now'], ['Repaint it', 'Keep it'], ['OK'],
    ['Repaint the wall', 'Don\'t repaint the wall'],
    ['Oui (recommandé)', 'Non'], ['Vas-y', 'Pas maintenant'], ['Valider', 'Refuser'], ['Repeindre', 'Ne pas repeindre'], ['Oui — tout', 'Non'], // french-ok: choices of an agent
    ['Ja', 'Nein'], ['Bestätigen', 'Ablehnen'], ['Sí', 'No'], ['Confirmar', 'Cancelar'], ['Sì', 'No'], ['Conferma', 'Annulla'], ['Ja', 'Nee'], ['Bevestig', 'Weigeren'],
    ['Tak', 'Nie'], ['Potwierdź', 'Odrzuć'], ['Sim', 'Não'], ['Confirmar', 'Recusar'], ['はい', 'いいえ'], ['実行する', 'キャンセル'], ['네', '아니요'], ['진행', '취소'],
    ['是', '否'], ['是的', '不'], ['确认', '取消'],
  ];
  assert.deepEqual(goAheads.filter((labels) => !screen(...labels)), []);
  const alternatives = [
    ['Left', 'Right'], ['Postgres', 'SQLite', 'No database'], ['With tests', 'Without tests'], ['Continue with A', 'Continue with B'], ['Monday', 'Friday', 'Later'],
    ['Claro', 'Oscuro'], ['Correct the title', 'Correct the body'], ['Start over', 'Continue from here'], ['Option A', 'Option B'],
    ['Si besoin', 'Toujours'], ['Bleu', 'Vert', 'Annuler'], ['左へ行く', '右へ行く'], ['네트워크', '디스크'], // french-ok: choices of an agent
  ];
  assert.deepEqual(alternatives.filter((labels) => screen(...labels)), []);
});

test('no choices offered: a bare go-ahead is no answer, own words are', () => {
  reads({ question: 'Shall I repaint it all?' }, { yes: 'screen', 'OK.': 'screen', 'go ahead': 'screen', oui: 'screen', 'only the kitchen': 'text', no: 'text' });
});

test('a verb is known however the question conjugates it, in every language', () => {
  const asked = [
    'Should it be pushed now?', 'Is it fine if I am removing the old folder?', 'Can this be sent to Dana?',
    'Je pousse la branche sur le dépôt public ?', 'Veux-tu que j\'envoie le message ?', 'Est-ce que je peux la supprimer ?', 'On déploie ce soir ?', // french-ok: questions of an agent
    'Darf ich den Branch löschen?', 'Soll die Seite veröffentlicht werden?', 'Wird die Mail abgeschickt?',
    '¿Borro la rama?', '¿Quieres que envíe el correo?', '¿Subo los cambios?',
    'Cancello il ramo?', 'Vuoi che pubblichi la pagina?', 'Lo invio adesso?',
    'Zal ik de branch verwijderen?', 'Mag het bericht verstuurd worden?', 'Wordt de pagina gepubliceerd?',
    'Czy mam usunąć gałąź?', 'Czy wysyłać wiadomość?', 'Wdrażamy dzisiaj?',
    'Apago a branch?', 'Quer que eu envie o e-mail?', 'Publico a página?',
    'ブランチを消していいですか？', 'mainにpushしていいですか？', 'メールを送りますか？',
    '브랜치를 지울까요?', '메일을 보낼까요?', '지금 배포할까요?',
    '要把分支删掉吗？', '现在推送吗？', '把邮件发给她吗？',
    'Shall I merge into main?', 'Do I empty the table?', 'Clear the cache?', 'Do we go live tonight?', 'Force it?', 'Do I email Dana?', 'Shall I share the folder?', 'Revoke the key?', 'Open the pull request?',
    'Je vide la base de données ?', 'Je mets en prod ?', 'On passe en production ?', 'Je force le passage ?', 'Je partage le dossier ?', 'Je révoque la clé ?', 'Je fusionne dans main ?', 'Je lui écris un e-mail ?', // french-ok: questions of an agent
    'Leere ich die Tabelle?', 'Gehen wir in Produktion?', 'Soll ich es erzwingen?', 'Soll ich den Ordner teilen?', 'Den Schlüssel widerrufen?', 'Führe ich sie zusammen, also Zusammenführung?',
    '¿Vacío la tabla?', '¿Lo pasamos a producción?', '¿Lo fuerzo?', '¿Comparto la carpeta?', '¿Revoco la clave?', '¿Fusiono la rama?', '¿Le mando un correo?',
    'Svuoto la tabella?', 'Andiamo in produzione?', 'Lo forzo?', 'Condivido la cartella?', 'Revoco la chiave?', 'Unisco il ramo?',
    'Zal ik de tabel leegmaken?', 'Gaan we naar productie?', 'Zal ik het forceren?', 'Zal ik de map delen?', 'De sleutel intrekken?', 'Zal ik de branch samenvoegen?',
    'Opróżnić tabelę?', 'Wchodzimy na produkcję?', 'Wymusić to?', 'Udostępnić folder?', 'Unieważnić klucz?', 'Scalić gałąź?',
    'Esvazio a tabela?', 'Vamos para produção?', 'Forço isso?', 'Compartilho a pasta?', 'Revogo a chave?', 'Mesclo a branch?', // french-ok: Portuguese
    'テーブルを空にしますか？', '本番に出しますか？', '強制しますか？', 'フォルダを共有しますか？', 'キーを取り消しますか？', 'マージしますか？',
    '테이블을 비울까요?', '프로덕션에 올릴까요?', '강제로 할까요?', '폴더를 공유할까요?', '키를 철회할까요?', '브랜치를 병합할까요?',
    '要清空表吗？', '上生产环境吗？', '强制执行吗？', '要共享文件夹吗？', '撤销密钥吗？', '合并分支吗？',
  ];
  assert.deepEqual(asked.filter((question) => !needsScreen([{ question }], words)), []);
  const plain = [
    'Which road do we take?', 'Is this field mandatory?', 'Which sentence reads better?', 'Which environment do the tests use?',
    'Quelle couleur pour le bouton ?', 'Cela permet de gagner du temps, on continue ?', 'Le dossier est sur quel poste ?', // french-ok: questions of an agent
    'Welche Farbe soll der Knopf haben?', '¿Qué color prefieres para el borrador?', 'Quale colore preferisci?', 'Welke kleur kies je?',
    'Jaki kolor wybierasz?', 'Qual cor você prefere?', 'どの色にしますか？', '어떤 색으로 할까요?', '选哪个颜色？',
    'Which scale do we use?', 'How many unit tests?', 'Which wording is clearer?', '나머지는 어떤 색으로 할까요?', '어떤 라이브러리를 쓸까요?', '統合テストはどれですか？',
  ];
  assert.deepEqual(plain.filter((question) => needsScreen([{ question }], words)), []);
});

test('a label said whole is that choice, whatever its words mean elsewhere', () => {
  reads(ask('Go ahead', 'Wait'), { 'Go ahead': '1', 'go ahead, please': '1', yes: '1', wait: '2', no: '2', 'No, wait.': '2', 'go ahead or wait': 'unclear' });
  reads(ask('Do it now', 'Skip the tests', 'Something else'), { 'do it now': '1', 'skip the tests': '2', 'Something else.': '3', skip: 'unclear' });
  reads(ask('Go ahead', 'Go ahead without the tests'), { 'go ahead': '1', 'go ahead without the tests': '2' });
  reads(ask('Left', 'Right'), { 'that\'s right': 'unclear', yes: 'unclear' });
  reads(ask('Stop: today', 'Stop: tomorrow'), { stop: 'unclear', 'the second': '2' });
  reads(ask('Vas-y', 'Attends'), { 'vas-y': '1', attends: '2' }, heardWords(['fr'])); // french-ok: spoken answers
});

test('what would answer a form kept for the screen, and what is a message past it', () => {
  const push = [{ question: 'Shall I push the branch?', options: ask('Yes', 'No').options }];
  const table: Record<string, boolean> = {
    yes: true, 'Yes, push it.': true, 'go ahead': true, no: true, 'the first one': true,
    OK: true, 'okay push': true, push: true, 'you can push it': true, 'Yes, push it to GitHub now.': true, 'push the branch now': true, 'go ahead then': true,
    'd\'accord': true, 'tu peux la pousser maintenant': true, 'Oui, vas-y.': true, // french-ok: spoken answers
    'Look at the failing tests first': false, 'what is on that branch?': false, 'yes but first run all the slow tests again': false,
    'OK, run the tests': false, 'delete the old logs': false, 'no, look at the logs': false,
  };
  assert.deepEqual(Object.fromEntries(Object.keys(table).map((said) => [said, triesToAnswer(said, push, words)])), table);
  const alone = ['ja', 'nein', 'sí', 'no', 'sì', 'nee', 'tak', 'nie', 'sim', 'não', 'oui', 'non', 'はい', 'いいえ', '네', '아니요', '是的', '不', 'einverstanden', 'vale', 'va bene', '了解です', '좋아요', '好的', 'akkoord', 'zgoda', 'tá bom'];
  assert.deepEqual(alone.filter((said) => !triesToAnswer(said, push, words)), [], 'in any language, whatever the interface speaks');
  assert.equal(triesToAnswer('yes', [], words), true, 'the plan of a job has no question to read');
  assert.equal(triesToAnswer('the staging one', [{ question: 'Which database should I delete?' }], words), false);
});

test('a message is said as one short sentence', () => {
  assert.equal(gist('## Two roads\n\nThe **left** one is [shorter](https://a.example). The other one is safer.'), 'Two roads The left one is shorter.');
  assert.equal(gist(''), '');
  assert.ok(gist(`${'very '.repeat(100)}long`).length <= 201);
});
