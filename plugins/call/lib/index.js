// src/timon.ts
var timon;
function schema(build) {
  let built = null;
  return () => (built ??= { value: build(timon.kit.z) }).value;
}
function useTimon(api) {
  timon = api;
}

// src/answer.ts
function followTurnEnds(voice) {
  const onEvent = (event) => {
    if (event.kind !== "turn_complete" || event.outcome === "cancelled") return;
    try {
      voice.turnEnded(event.missionId);
    } catch {
      console.warn("[call] an answer could not be read for the voice");
    }
  };
  timon.events.on(onEvent);
}
var LISTED_CARDS = /* @__PURE__ */ new Set(["permission_request", "permission_resolved", "permission_expired"]);
var SCREEN_CARDS = /* @__PURE__ */ new Set(["command_request", "secret_request", "elicitation_request"]);
function followCards(voice) {
  timon.events.on((event) => {
    if (event.kind !== "event" || !(LISTED_CARDS.has(event.type) || SCREEN_CARDS.has(event.type))) return;
    try {
      voice.cardsChanged(event.missionId, SCREEN_CARDS.has(event.type));
    } catch {
      console.warn("[call] a waiting card could not be told to the voice");
    }
  });
}
var MAX_SPOKEN_CHARS = 1400;
var CODE = " (code shown in the chat) ";
var ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", "#39": "'", nbsp: " " };
function plain(markdown) {
  const spans = [];
  const text = markdown.replace(/^ {0,3}(```|~~~)[^\n]*(?:\n[\s\S]*?(?:^ {0,3}\1[^\n]*$|(?![\s\S])))/gm, CODE).replace(/(`+)([\s\S]*?[^`])\1(?!`)/g, (_, __, code) => `\0${spans.push(code) - 1}\0`).replace(/<!--[\s\S]*?-->/g, "").replace(/^ {0,3}\[[^\]]+\]:\s+\S.*$/gm, "").replace(/!\[[^\]]*\](?:\([^)]*\)|\[[^\]]*\])/g, "").replace(/\[([^\]]*)\](?:\((?:[^()]|\([^)]*\))*\)|\[[^\]]*\])/g, "$1").replace(/<((?:https?|mailto):[^>\s]+)>/g, "$1").replace(/<\/?[a-zA-Z][^>\n]*>/g, "").replace(/^[ \t]*\|?[ \t:]*-{3,}[-| \t:]*$/gm, "").replace(/^[ \t]*(?:=+|([-*_])(?:[ \t]*\1){2,})[ \t]*$/gm, "").replace(/^[ \t]*(?:>[ \t]?)+/gm, "").replace(/^ {0,3}#{1,6}[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/gm, "$1").replace(/^[ \t]*(?:[-*+]|\d{1,9}[.)])[ \t]+(?:\[[ xX]\][ \t]+)?/gm, "").replace(/^[ \t]*\|(.*)\|[ \t]*$/gm, (_, row) => row.replace(/\|/g, " ")).replace(/(\*\*|~~)(?=\S)([\s\S]*?\S)\1/g, "$2").replace(/(?<![\p{L}\p{N}])__(?=\S)([\s\S]*?\S)__(?![\p{L}\p{N}])/gu, "$1").replace(/(?<![\\*])\*(?=[^\s*])([^*\n]*?[^\s*\\])\*/g, "$1").replace(/(?<![\p{L}\p{N}\\])_(?=\S)([^\n]*?\S)_(?![\p{L}\p{N}])/gu, "$1").replace(/\\([\\`*_{}[\]()#+\-.!|>~])/g, "$1").replace(/&(amp|lt|gt|quot|apos|#39|nbsp);/g, (_, name) => ENTITIES[name]);
  return text.replace(/\u0000(\d+)\u0000/g, (_, index) => spans[Number(index)] ?? "");
}
function spokenLines(markdown) {
  return plain(markdown).split("\n").map((line) => line.replace(/\s+/g, " ").trim()).filter(Boolean);
}
function cutLines(lines) {
  const text = lines.join(" ");
  if (text.length <= MAX_SPOKEN_CHARS) return [...lines];
  const sentence = text.slice(0, MAX_SPOKEN_CHARS).lastIndexOf(". ");
  let left = sentence > MAX_SPOKEN_CHARS / 2 ? sentence + 1 : MAX_SPOKEN_CHARS;
  const kept = [];
  for (const line of lines) {
    if (left <= 0) break;
    kept.push(line.slice(0, left));
    left -= line.length + 1;
  }
  return [...kept.slice(0, -1), `${kept.at(-1)}… (the rest is in the chat)`];
}
function spokenMarkdown(markdown) {
  return cutLines(spokenLines(markdown)).join(" ");
}
function object(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value : {};
}
function payload(row) {
  try {
    return object(JSON.parse(row.payload));
  } catch {
    return {};
  }
}
function textBlocks(content) {
  if (typeof content === "string") return [content];
  if (!Array.isArray(content)) return [];
  return content.map(object).filter((block) => block.type === "text" && typeof block.text === "string").map((block) => block.text);
}
function turnAnswer(events, request, since) {
  const wanted = request.trim();
  let anchor = -1;
  for (let i = events.length - 1; i >= 0; i -= 1) {
    const row = events[i];
    if (row.timestamp < since) break;
    if (row.type !== "user") continue;
    const p = payload(row);
    if (p.parent_tool_use_id) continue;
    if (textBlocks(object(p.message).content).join("\n").includes(wanted)) {
      anchor = i;
      break;
    }
  }
  if (anchor < 0) return null;
  const written = [];
  for (const row of events.slice(anchor + 1)) {
    if (row.type !== "assistant" && row.type !== "result") continue;
    const p = payload(row);
    if (p.parent_tool_use_id) continue;
    if (row.type === "result") {
      if (p.timon_retry !== void 0 && p.timon_retry !== null || p.timon_steered === true) continue;
      return { lines: cutLines(spokenLines(written.join("\n"))), over: true, last: row.id };
    }
    written.push(...agentTexts(p));
  }
  return { lines: cutLines(spokenLines(written.join("\n"))), over: false, last: lastEvent(events) };
}
function agentTexts(p) {
  return textBlocks(object(p.message).content).filter((text) => text.trim() !== "");
}
function lastEvent(events) {
  return events?.at(-1)?.id ?? 0;
}
function writtenSince(events, after) {
  return spokenLines(events.filter((row) => row.id > after && row.type === "assistant").map(payload).filter((p) => !p.parent_tool_use_id).flatMap(agentTexts).join("\n"));
}

// src/calls.ts
import { randomUUID } from "node:crypto";

// src/errors.ts
var apiError = (...args) => timon.kit.apiError(...args);
var CallError = class extends Error {
  constructor(status, body) {
    super(body.error);
    this.status = status;
    this.body = body;
    this.name = "CallError";
  }
  status;
  body;
};
var callNotFound = () => new CallError(
  404,
  apiError("call_not_found", "no such voice call")
);
var callInProgress = () => new CallError(
  409,
  apiError("call_in_progress", "another voice call of yours is in progress")
);
var callInvalid = (what) => new CallError(
  400,
  apiError("call_invalid", what)
);
var callFailed = () => new CallError(
  500,
  apiError("call_failed", "the voice call did not work")
);
var missionNotFound = () => new CallError(
  404,
  apiError("mission_not_found", "mission not found")
);

// src/report.ts
var UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
var HANGUL = /\p{Script=Hangul}/u;
var SCRIPT_CHANGE = /(?<=[\p{Script=Latin}\p{N}])(?=[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}])|(?<=[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}])(?=[\p{Script=Latin}\p{N}])/gu;
function wordsOf(text) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").toLowerCase().replace(SCRIPT_CHANGE, " ").match(/[\p{L}\p{N}]+/gu) ?? [];
}
function stem(word) {
  if (/\p{N}/u.test(word)) return word;
  if (HANGUL.test(word)) return word.length > 1 ? word.slice(0, 2) : null;
  return word.length > 3 ? word.slice(0, 5) : null;
}
function lexicon(...languages) {
  const all = languages.join(" ").split(/\s+/);
  const whole = new Set(all.filter((word) => !word.endsWith("*")));
  const starts = all.filter((word) => word.endsWith("*")).map((word) => word.slice(0, -1));
  return (word) => whole.has(word) || starts.some((start) => word.startsWith(start));
}
var MERGED = lexicon(
  "merged",
  "fusionne fusionnee fusionnes fusionnees",
  "gemergt gemerged zusammengefuhrt",
  "fusionad*",
  "mergiat*",
  "mesclad*",
  "samengevoegd",
  "scalon*"
);
var DONE = lexicon(
  "finished complete completed done ready delivered landed shipped succeeded successful",
  "termine terminee termines terminees fini finie finis finies pret prete prets pretes acheve achevee acheves achevees livree livrees",
  "fertig fertiggestellt abgeschlossen erledigt beendet bereit",
  "terminad* finalizad* completad* acabad* listo lista listos listas",
  "finito finita finiti finite terminat* completat* pronto pronta pronti pronte",
  "concluid* prontos prontas",
  "klaar afgerond voltooid gereed",
  "gotow* zakonczon* ukonczon* skonczon*"
);
var STOPPED = lexicon(
  "blocked stuck failed fails failing failure",
  "bloque bloquee bloques bloquees echoue echouee echoues echouees echec echecs",
  "blockiert fehlgeschlagen gescheitert",
  "bloquead* fallado fallo fallido fallida fracasado",
  "bloccat* fallit*",
  "falhou falhado falha",
  "geblokkeerd vastgelopen mislukt",
  "zablokowan* nieudan*"
);
var WAITING = lexicon(
  "waiting waits awaiting awaits decision decide approval approve",
  "attend attendent attente decider approbation approuver validation valider",
  "wartet warten entscheidung entscheiden genehmigung freigabe",
  "espera esperando decidir aprobacion aprobar",
  "attende attesa aspetta decisione decidere approvazione approvare",
  "aguarda aguardando decisao aprovacao aprovar",
  "wacht wachten beslissing beslissen goedkeuring",
  "czeka oczekuje decyzja decyzji zatwierdzenia"
);
var DENIED = lexicon(
  "not no never isn aren wasn weren hasn haven didn doesn don cannot without neither nor nothing none longer",
  "pas jamais aucun aucune sans ni rien plus",
  "nicht kein keine keinen nie ohne weder",
  "nunca sin ningun ninguna",
  "non mai senza nessun nessuna",
  "nao sem nem",
  "niet geen nooit zonder",
  "nie bez nigdy"
);
var PARTIAL = lexicon(
  "almost nearly mostly still yet soon if when once until unless except before after partly partially half part step review tests tomorrow",
  "presque encore bientot si quand lorsque avant apres sauf partiellement moitie partie etape relecture cours demain",
  "fast bald noch wenn falls sobald bevor nachdem bis teilweise halb teil schritt morgen",
  "casi todavia aun cuando antes despues hasta salvo parcialmente mitad parte paso revision pruebas",
  "quasi presto ancora quando prima dopo finche tranne parzialmente meta passo revisione domani",
  "quase ainda depois ate exceto parcialmente metade etapa revisao testes amanha",
  "bijna binnenkort nog als wanneer zodra voordat nadat tot behalve gedeeltelijk deel stap",
  "prawie wkrotce jeszcze jesli gdy kiedy zanim oprocz czesciowo czesc krok jutro"
);
var MODAL = lexicon(
  "will would should could can may might must going expected supposed being",
  "sera seront serait devrait doit peut pourra",
  "wird werden soll sollte kann",
  "seran estara estaran deberia debe puede",
  "saranno dovrebbe deve puo",
  "serao estarao pode",
  "zal zou zullen moet",
  "bedzie beda powinno powinna moze"
);
var FILLER = lexicon(
  "the a an this that these those it its they is are was were has have had been be now all both just already also too and finally for your you i we ve s ok okay noted great good news perfect yes job jobs task tasks need needs",
  "le la les l un une des de d du ce cette ces c est sont ont ete etait maintenant deja aussi et tous toutes tout enfin bien bon bonne nouvelle parfait note votre vos ton ta tes pour vous toi t elle il elles ils j ai nous avons en besoin",
  "der die das den dem ein eine einen ist sind wurde wurden worden war jetzt nun schon bereits auch und alle beide es sie gut gute nachricht perfekt aufgabe ihr ihre dein deine dich ich habe wir haben auf",
  "el los las una esta estan ha han sido es son ya ahora tambien y todo todos todas perfecto buena noticia tarea he hemos se su tu",
  "lo gli uno e sono stato stata stati state hanno ora adesso gia anche tutto tutti tutte bene perfetto attivita ho abbiamo in tua tuo",
  "o os as um uma estao foi foram ja agora tudo bom perfeito tarefa sua",
  "het een zijn werd nu al ook alles goed perfect taak ik heb we hebben op je jouw",
  "jest sa został została zostało zostały juz teraz tez i wszystko dobrze zadanie na",
  // The Korean particles left once a title is taken out.
  "가 이 은 는 을 를 도 와 과"
);
var NATIVE = {
  merged: /マージ|병합|合并/gu,
  done: /完了|完成|終わりました|終わった|終了|できました|仕上が(?:りました|った)|完了|做好了|结束|就绪|완료|끝났|끝냈|마쳤|완성|준비됐|준비되었/gu,
  stopped: /ブロック|失敗|止まっ|停止|失败|受阻|被阻|阻塞|卡住|막혔|막혀|차단|실패/gu,
  waiting: /お待ち|待って|待ち|判断|承認|决定|批准|确认|等待|等你|等您|기다|대기|결정|승인/gu,
  denied: /ない|ません|なかった|不|没|未|无|않|못|(?:^|\s)안\s/u,
  partial: /まだ|もうすぐ|ほぼ|予定|作業中|たら|れば|一部|即将|快要|几乎|进行中|如果|部分|아직|곧|거의|예정|진행|일부|면(?=\s|$)/u,
  filler: /しました|されました|しています|ました|です|ます|した|もう|すでに|既に|すべて|全部|已经|现在|都|已|了|的|是|は|が|を|も|に|の|と|되었습니다|됐습니다|했습니다|습니다|입니다|이제|이미|모두/gu
};
var isUnspaced = (word) => UNSPACED.test(word) || HANGUL.test(word);
function match(text, title) {
  if (UNSPACED.test(title)) {
    const whole = title.replace(/\s/g, "");
    if (!text.replace(/\s/g, "").includes(whole)) return null;
    return { found: new Set(Array.from(whole, (char, at) => char + (whole[at + 1] ?? ""))), share: 1 };
  }
  const words = wordsOf(text);
  const wanted = [...new Set(wordsOf(title).flatMap((word) => stem(word) ?? []))];
  if (wanted.length === 0) {
    const short = wordsOf(title);
    return short.length > 0 && ` ${words.join(" ")} `.includes(` ${short.join(" ")} `) ? { found: new Set(short), share: 1 } : null;
  }
  const said = new Set(words.map(stem));
  const found = wanted.filter((one) => said.has(one));
  const share = found.length / wanted.length;
  return found.length >= Math.min(2, wanted.length) && share >= 0.4 ? { found: new Set(found), share } : null;
}
function named(text, titles) {
  const matches = [...titles].flatMap(([id, title]) => {
    const one = match(text, title);
    return one ? [{ id, ...one }] : [];
  });
  return matches.filter((one) => !matches.some((other) => other !== one && [...one.found].every((part) => other.found.has(part)) && (other.found.size > one.found.size || other.share >= one.share))).map(({ id }) => id);
}
function outcomeOf(clause, titles) {
  const ofTitles = new Set(titles.flatMap(wordsOf));
  const words = wordsOf(clause).map((word) => ofTitles.has(word) ? "" : word);
  const done = words.findIndex((word) => DONE(word) || MERGED(word));
  const stopped = words.findIndex(STOPPED);
  const native = titles.reduce((rest, title) => rest.replaceAll(title, " "), clause);
  const has = (pattern) => native.search(pattern) >= 0;
  const isDone = done >= 0 || has(NATIVE.done) || has(NATIVE.merged);
  const isStopped = stopped >= 0 || has(NATIVE.stopped);
  if (isDone && isStopped) return null;
  if (isDone) {
    const open = words.some((word) => DENIED(word) || PARTIAL(word)) || words.slice(0, Math.max(done, 0)).some(MODAL) || has(NATIVE.denied) || has(NATIVE.partial);
    return open ? null : "done";
  }
  const waiting = words.findIndex(WAITING);
  const at = isStopped ? stopped : waiting;
  if (!isStopped && waiting < 0 && !has(NATIVE.waiting)) return null;
  if (words.slice(Math.max(at - 3, 0), Math.max(at, 0)).some(DENIED) || has(NATIVE.denied)) return null;
  return isStopped ? "stopped" : "waiting";
}
function sentencesOf(text) {
  return text.split(/(?<=[.!?…])\s+|(?<=[。！？])/u).map((one) => one.trim()).filter(Boolean);
}
var JOINT = /(\s*[,;:]\s+(?:(?:and|but|et|mais|und|aber|y|pero|e|ed|ma|mas|en|maar|i|ale)\s+)?|\s*[、，；：]\s*|\s+[–—-]\s+|\s+(?:and|but|et|mais|und|aber|y|pero|e|ed|ma|mas|en|maar|i|ale)\s+)/iu;
function statementsOf(sentence, titles) {
  const asked = /[?？]\s*$/u.test(sentence);
  const titleOf = (id) => titles.get(id);
  const stems = new Set([...titles.values()].flatMap((title) => wordsOf(title).map((word) => stem(word) ?? word)));
  const isItem = (clause) => {
    const words = wordsOf(clause);
    return words.some((word) => stems.has(stem(word) ?? word)) && words.every((word) => FILLER(word) || stems.has(stem(word) ?? word));
  };
  const parts = sentence.split(JOINT);
  const statements = [];
  let open = "";
  for (let at = 0; at < parts.length; at += 2) {
    const clause = parts[at];
    const told = asked ? null : outcomeOf(clause, named(clause, titles).map(titleOf));
    if (told === null && isItem(clause) && at + 2 < parts.length) {
      open += clause + parts[at + 1];
      continue;
    }
    const text = (open + clause).trim();
    const statement = { text, told, jobs: named(text, titles) };
    const before = statements.at(-1);
    if (!open && before && before.jobs.length > 0 && before.told === told && isBare(statement)) {
      statements[statements.length - 1] = { ...before, text: before.text + parts[at - 1] + text };
    } else if (text) statements.push(statement);
    open = "";
  }
  return statements;
}
function readReport(line, titles) {
  return sentencesOf(line).map((text) => ({ text, statements: statementsOf(text, titles) }));
}
function newWords(text, told, heard) {
  const summaries = new Set(heard.flatMap(({ summary }) => wordsOf(summary ?? "")));
  const titles = new Set(heard.flatMap(({ title }) => wordsOf(title ?? "").map((word) => stem(word) ?? word)));
  const merged = heard.length > 0 && heard.every((one) => one.merged);
  let left = text;
  for (const { title } of heard) if (title && isUnspaced(title)) left = left.replaceAll(title, " ");
  if (told) {
    left = left.replace(NATIVE[told], " ");
    if (told === "done" && merged) left = left.replace(NATIVE.merged, " ");
  }
  const outcome = (word) => {
    if (told === "done") return DONE(word) || merged && MERGED(word);
    return told === "stopped" ? STOPPED(word) : told === "waiting" && WAITING(word);
  };
  return wordsOf(left).filter((word) => {
    if (FILLER(word) || outcome(word) || summaries.has(word) || titles.has(stem(word) ?? word)) return false;
    return !isUnspaced(word) || word.replace(NATIVE.filler, "") !== "";
  });
}
function isBare({ text, told, jobs }) {
  return told !== null && jobs.length === 0 && newWords(text, told, [{ title: null, summary: null, merged: true }]).length === 0;
}
function isEmpty({ text, told, jobs }) {
  return told === null && jobs.length === 0 && newWords(text, null, []).length === 0;
}
function addsNothing(text, told, heard) {
  return newWords(text, told, heard).length === 0;
}
function repeatsSummary(text, heard) {
  if (!heard.summary) return false;
  const words = wordsOf(text);
  const summary = wordsOf(heard.summary);
  const denies = (list) => list.some(DENIED);
  return newWords(text, null, [heard]).length === 0 && denies(words) === denies(summary) && words.some((word) => !FILLER(word) && summary.includes(word));
}
function asSentence({ text }) {
  const head = text.charAt(0).toLocaleUpperCase() + text.slice(1);
  if (/[.!?…。！？]$/u.test(head)) return head;
  return `${head}${UNSPACED.test(head) ? "。" : "."}`;
}

// src/news.ts
var MAX_TITLE_CHARS = 120;
var MAX_SUMMARY_CHARS = 240;
var MAX_WAITING = 50;
var SEEN_SLACK_MS = 5e3;
var MAX_TITLES = 3;
var TOLD = {
  done: "done",
  blocked: "stopped",
  failed: "stopped",
  needs_decision: "waiting",
  needs_person: "waiting"
};
var TECHNICAL = [
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi,
  /\b(?=[0-9a-f]*\d)(?=[0-9a-f]*[a-f])[0-9a-f]{7,40}\b/gi,
  /\bhttps?:\/\/\S+/gi,
  // A path starts at a root or ends on an extension: "Win/Mac/Linux" does neither.
  /(?:[~.]{0,2}\/)?(?:[\w@.-]+\/)+[\w@-]+\.[a-z]\w{0,5}\b/gi,
  /(?<![\w)])[~.]{0,2}\/[\w@.-]+(?:\/[\w@.-]*)*/gi,
  /\b(?:feat|fix|chore|docs|refactor|release|nightly|hotfix)\/[\w./-]+/gi,
  /\b(?!(?:node|next|nuxt|vue|three|express)\.js\b)[\w-]+\.(?:[cm]?[jt]sx?|json|md|css|html|py|rs|go|sh|ya?ml|toml|sql|swift|kt|java|rb|php)\b/gi,
  /\b[A-Z]{2,}-\d{3,}\b/g,
  /(?:\b(?:TODO|PR|issue|task)\s*)?#\d+\b/gi
];
function isTechnical(text) {
  return TECHNICAL.some((pattern) => {
    pattern.lastIndex = 0;
    return pattern.test(text);
  });
}
function cut(text, max) {
  if (text.length <= max) return text;
  const head = text.slice(0, max);
  const space = head.lastIndexOf(" ");
  return `${(space > max / 2 ? head.slice(0, space) : head).replace(/[\s,;:–-]+$/, "")}…`;
}
function spokenTitle(title) {
  if (!title || /\s–\s#\d+$/.test(title)) return null;
  let text = spokenMarkdown(title).replace(/^[a-z]+(?:\([^)]*\))?!?:\s+/, "");
  for (const pattern of TECHNICAL) text = text.replace(pattern, " ");
  text = text.replace(/\(\s*\)|\[\s*\]/g, " ").replace(/\s+([,.;:!?])/g, "$1").replace(/\s+/g, " ").replace(/^[\s,.;:–—-]+|[\s,.;:–—-]+$/g, "");
  return /[\p{L}\p{N}]{2}/u.test(text) ? cut(text, MAX_TITLE_CHARS) : null;
}
function spokenSummary(summary) {
  if (!summary) return null;
  const text = sentencesOf(spokenMarkdown(summary)).find((sentence) => !isTechnical(sentence));
  return text ? cut(text, MAX_SUMMARY_CHARS) : null;
}
function about(rows, job) {
  return rows.filter((row) => row.timestamp >= job.at - SEEN_SLACK_MS && row.payload.includes(job.job.id));
}
function opens(row) {
  return row.type === "user" && !row.payload.includes('"tool_result"');
}
function createNews() {
  let waiting = [];
  let taken = [];
  const settled = /* @__PURE__ */ new Map();
  const announced = /* @__PURE__ */ new Map();
  let muted = false;
  let leadIn = "";
  const announce = (job, summary) => {
    announced.set(job.job.id, { told: TOLD[job.outcome], title: spokenTitle(job.title), summary, merged: job.merged });
  };
  const titles = () => new Map([...settled.values()].flatMap((job) => {
    const title = spokenTitle(job.title);
    return title ? [[job.job.id, title]] : [];
  }));
  const returned = (rows) => [...settled.values()].filter((job) => about(rows, job).some(opens));
  const repeats = (statement, returns) => {
    if (isEmpty(statement)) return true;
    if ([...announced.values()].some((one) => repeatsSummary(statement.text, one))) return true;
    const { told } = statement;
    if (!told) return false;
    const ids = isBare(statement) ? returns.map(({ job }) => job.id) : statement.jobs;
    const heard = ids.flatMap((id) => announced.get(id) ?? []);
    return ids.length > 0 && heard.length === ids.length && heard.every((one) => one.told === told) && addsNothing(statement.text, told, heard);
  };
  const newIn = ({ text, statements }, returns) => {
    const left = statements.filter((statement) => !repeats(statement, returns));
    if (left.length === 0) return "";
    if (left.length === statements.length || !statements.every((one) => one.told && one.jobs.length > 0)) return text;
    return left.map(asSentence).join(" ");
  };
  return {
    /** Whether there is something new to say. */
    hear(job) {
      settled.set(job.job.id, job);
      announced.delete(job.job.id);
      if (muted) return false;
      waiting = [...waiting.filter((one) => one.job.id !== job.job.id), job].slice(-MAX_WAITING);
      return true;
    },
    /** What to say now: told once, whoever asks again. */
    take(again) {
      leadIn = again;
      taken = waiting;
      waiting = [];
      const said = /* @__PURE__ */ new Map();
      return taken.map((job) => {
        const { outcome, merged } = job;
        const news = { title: spokenTitle(job.title), outcome, merged, summary: spokenSummary(job.summary) };
        const kind = `${outcome} ${merged}`;
        const before = said.get(kind) ?? 0;
        if (news.title) said.set(kind, before + 1);
        if (before < MAX_TITLES) announce(job, taken.length === 1 ? news.summary : null);
        return news;
      });
    },
    /**
     * Someone spoke before the page could say what it took: it waits again, and
     * the answer to come may tell it. A job that settled again since has newer news.
     */
    giveBack() {
      const back = taken.filter((job) => settled.get(job.job.id) === job);
      taken = [];
      for (const { job } of back) announced.delete(job.id);
      waiting = [...back, ...waiting].slice(-MAX_WAITING);
    },
    mute() {
      muted = true;
      waiting = [];
      taken = [];
    },
    /** The call moved to another conversation: what the first one did is no longer its news. */
    clear() {
      waiting = [];
      taken = [];
      settled.clear();
      announced.clear();
    },
    /**
     * The agent is about to say `lines`, written over `rows`: a job they name
     * with its outcome is not told a second time. The others still are, however
     * long the answer.
     */
    answered(lines, rows) {
      const known = titles();
      const statements = lines.flatMap((line) => readReport(line, known)).flatMap((sentence) => sentence.statements);
      const returns = returned(rows);
      const opener = rows.filter(opens).at(-1);
      const only = returns.length === 1 && opener && about([opener], returns[0]).length > 0 ? returns[0].job.id : null;
      waiting = waiting.filter((job) => {
        const { id } = job.job;
        const told = about(rows, job).length > 0 && statements.some((one) => one.told === TOLD[job.outcome] && (one.jobs.includes(id) || only === id && isBare(one)));
        if (told) announce(job, null);
        return !told;
      });
    },
    /**
     * What is left to say of a text nobody asked for, when returns opened its
     * turn: nothing once the person wants no news, otherwise what they have not
     * heard, presented as more on these jobs when all were announced.
     */
    remainder(lines, rows) {
      const returns = returned(rows);
      if (returns.length === 0) return [...lines];
      if (muted) return [];
      const known = titles();
      const left = lines.map((line) => readReport(line, known).map((sentence) => newIn(sentence, returns)).filter(Boolean).join(" ")).filter(Boolean);
      const more = left.length > 0 && leadIn !== "" && returns.every(({ job }) => announced.has(job.id));
      return more ? [leadIn, ...left] : left;
    }
  };
}

// src/calls.ts
var DEFAULT_LIMITS = {
  idleMs: 45e3,
  hiddenIdleMs: 10 * 6e4,
  sweepMs: 5e3,
  retainMs: 6e4
};
var MAX_PENDING = 20;
var ASKED_SLACK_MS = 5e3;
function createCalls(deps) {
  const limits = { ...DEFAULT_LIMITS, ...deps.limits };
  const calls = /* @__PURE__ */ new Map();
  const byUser = /* @__PURE__ */ new Map();
  function end(call, reason) {
    if (call.ended) return;
    call.ended = reason;
    if (reason !== "hung-up") console.warn(`[call] a call ended (${reason}), last heard of ${Date.now() - call.lastSeen} ms ago`);
    if (byUser.get(call.userId) === call) byUser.delete(call.userId);
    call.pending.clear();
    deps.voice.end(call.id);
    deps.changed(call.userId, call.id);
    deps.live(call.userId, false);
    setTimeout(() => calls.delete(call.id), limits.retainMs).unref();
  }
  function start(request, userId, input) {
    const previous = byUser.get(userId);
    if (previous && !input.replace) throw callInProgress();
    const id = randomUUID();
    if (previous) end(previous, "replaced");
    if (!deps.voice.begin(request, id, input.engine.pluginId, input.engine.engineId)) throw new Error("the call could not begin");
    const call = {
      id,
      userId,
      ended: null,
      events: [],
      pending: /* @__PURE__ */ new Map(),
      answered: /* @__PURE__ */ new Map(),
      noted: /* @__PURE__ */ new Set(),
      conversation: null,
      heard: 0,
      news: createNews(),
      notes: 0,
      page: null,
      told: Promise.resolve(),
      hidden: false,
      lastSeen: Date.now()
    };
    if (input.conversation) follow(call, input.conversation);
    calls.set(id, call);
    byUser.set(userId, call);
    deps.live(userId, true);
    return id;
  }
  function follow(call, conversation2) {
    if (call.conversation?.missionId !== conversation2.missionId) moveTo(call, conversation2, lastEvent(conversation2.events()));
    call.conversation = conversation2;
  }
  function moveTo(call, conversation2, heardUntil) {
    if (call.conversation) call.news.clear();
    call.page = null;
    call.conversation = conversation2;
    call.heard = heardUntil;
  }
  function join(userId, callId2, conversation2) {
    const call = liveCall(userId, callId2);
    if (call.conversation?.missionId === conversation2.missionId) return;
    moveTo(call, conversation2, 0);
    if (conversation2.events()?.some((event) => event.type === "result")) note(call, conversation2);
  }
  function owned(userId, callId2) {
    const call = calls.get(callId2);
    if (!call || call.userId !== userId) throw callNotFound();
    return call;
  }
  function liveCall(userId, callId2) {
    const call = owned(userId, callId2);
    if (call.ended) throw callNotFound();
    return call;
  }
  function tell(call, utterance) {
    const told = deps.voice.answer(call.id, utterance).then((said) => {
      if (!call.ended) push(call, { type: "utterance", utterance, said });
      return said;
    });
    call.told = told;
    return told;
  }
  function push(call, event) {
    call.events.push({ seq: call.events.length + 1, ...event });
    deps.changed(call.userId, call.id);
  }
  function cardsChanged(missionId, screen) {
    for (const call of byUser.values()) {
      if (call.conversation?.missionId === missionId && call.conversation.events() !== null) push(call, { type: "cards", screen });
    }
  }
  function deliver(call, requestId, asked, lines) {
    call.pending.delete(requestId);
    call.answered.set(requestId, "answer");
    call.news.answered(lines, asked.conversation.events() ?? []);
    void tell(call, { id: requestId, kind: "answer", text: lines.join(" ") || asked.fallback }).then((said) => {
      if (said) console.info(`[call] answer sent to the voice by the daemon (page ${call.hidden ? "hidden" : "visible"})`);
    });
  }
  function read(asked) {
    const events = asked.conversation.events();
    return events && turnAnswer(events, asked.text, asked.askedAt - ASKED_SLACK_MS);
  }
  function expect(userId, callId2, requestId, asked) {
    const call = liveCall(userId, callId2);
    const previous = call.answered.get(requestId);
    if (previous) return previous;
    if (call.pending.has(requestId)) return "answer";
    const answer = read(asked);
    if (answer?.over && call.noted.has(answer.last)) {
      call.answered.set(requestId, "note");
      return "note";
    }
    follow(call, asked.conversation);
    if (call.pending.size >= MAX_PENDING) {
      call.pending.delete(call.pending.keys().next().value);
    }
    call.pending.set(requestId, asked);
    if (answer?.over) {
      heard(call, asked, answer.last);
      deliver(call, requestId, asked, answer.lines);
    }
    return "answer";
  }
  function heard(call, asked, last) {
    if (call.conversation?.missionId === asked.conversation.missionId) call.heard = Math.max(call.heard, last);
  }
  function turnEnded(missionId) {
    for (const call of [...byUser.values()]) {
      const waiting = [...call.pending].filter(([, asked]) => asked.conversation.missionId === missionId);
      let last = null;
      for (const [requestId, asked] of waiting) {
        const answer = read(asked);
        if (!answer) continue;
        if (last === null) {
          last = answer.last;
          heard(call, asked, last);
          deliver(call, requestId, asked, answer.lines);
        } else if (answer.over && answer.last === last) {
          call.pending.delete(requestId);
          call.answered.set(requestId, "answer");
          push(call, { type: "utterance", utterance: { id: requestId, kind: "answer", text: answer.lines.join(" ") || asked.fallback }, said: true });
        }
      }
      if (waiting.length === 0 && call.conversation?.missionId === missionId) note(call, call.conversation);
      if (call.conversation?.missionId === missionId) askPage(call);
    }
  }
  const page = (userId, missionId, target, suggested) => {
    const call = byUser.get(userId);
    if (!call || call.conversation?.missionId !== missionId) return null;
    const requested = [...call.pending.values()].some((asked) => asked.conversation.missionId === missionId);
    if (suggested || !requested) {
      call.page = target;
      return "asked";
    }
    call.page = null;
    push(call, { type: "page", ask: null, path: target.path, params: target.params });
    return "opened";
  };
  function askPage(call) {
    const target = call.page;
    if (!target) return;
    call.page = null;
    void call.told.catch(() => {
    }).then(() => {
      if (!call.ended) push(call, { type: "page", ask: target.id, path: target.path, params: target.params });
    });
  }
  function note(call, conversation2) {
    const events = conversation2.events();
    if (!events) return;
    const written = writtenSince(events, call.heard);
    const rows = events.filter((row) => row.id > call.heard);
    call.heard = lastEvent(events);
    const lines = cutLines(call.news.remainder(written, rows));
    if (lines.length === 0) return;
    for (const row of rows) if (row.type === "result") call.noted.add(row.id);
    call.news.answered(lines, rows);
    void tell(call, { id: `note-${call.notes += 1}`, kind: "note", text: lines.join(" ") });
  }
  function jobSettled(job) {
    for (const call of [...byUser.values()]) {
      const { conversation: conversation2 } = call;
      if (conversation2?.missionId !== job.missionId || conversation2.ownerId !== call.userId) continue;
      if (!conversation2.events() || !call.news.hear(job)) continue;
      push(call, { type: "news" });
    }
  }
  function takeNews(userId, callId2, again) {
    return liveCall(userId, callId2).news.take(again);
  }
  function giveBackNews(userId, callId2) {
    liveCall(userId, callId2).news.giveBack();
  }
  function muteNews(userId, callId2) {
    liveCall(userId, callId2).news.mute();
  }
  function poll(userId, callId2, after) {
    const call = owned(userId, callId2);
    call.lastSeen = Date.now();
    return { events: call.events.filter((event) => event.seq > after), ended: call.ended };
  }
  function setHidden(userId, callId2, hidden) {
    const call = liveCall(userId, callId2);
    call.hidden = hidden;
    call.lastSeen = Date.now();
  }
  function stop(userId, callId2) {
    end(owned(userId, callId2), "hung-up");
  }
  const sweep = setInterval(() => {
    const now = Date.now();
    for (const call of [...byUser.values()]) {
      if (now - call.lastSeen > (call.hidden ? limits.hiddenIdleMs : limits.idleMs)) end(call, "expired");
      else deps.live(call.userId, true);
    }
  }, limits.sweepMs);
  sweep.unref();
  function dispose() {
    clearInterval(sweep);
    for (const call of [...byUser.values()]) end(call, "stopped");
  }
  return { start, join, expect, turnEnded, page, cardsChanged, jobSettled, takeNews, giveBackNews, muteNews, poll, setHidden, stop, dispose };
}

// src/playback.ts
var AudioRoute = schema((z) => z.enum(["default", "speakerphone", "earpiece", "wired", "bluetooth", "usb", "other"]));
var SphereReport = schema((z) => z.object({
  images: z.number().int().min(0).max(1e8),
  fps: z.number().min(0).max(1e3),
  worstMs: z.number().min(0).max(864e5),
  slowShare: z.number().min(0).max(1),
  rung: z.number().int().min(0).max(20),
  targetFps: z.number().min(0).max(1e3),
  drawMs: z.number().min(0).max(864e5),
  longTasks: z.number().int().min(0).max(1e8).nullable(),
  longTaskMs: z.number().min(0).max(864e5).nullable()
}).strict());
var PlaybackReport = schema((z) => z.object({
  when: z.enum(["anomaly", "end"]),
  verdict: z.enum(["nothing_received", "received_not_played", "played"]),
  refusal: z.enum(["NotAllowedError", "NotSupportedError", "other"]).nullable(),
  attached: z.boolean(),
  paused: z.boolean(),
  muted: z.boolean(),
  silenced: z.boolean(),
  readyState: z.number().int().min(0).max(4),
  advancing: z.boolean(),
  trackMuted: z.boolean(),
  bytes: z.number().int().min(0).max(1e12),
  energy: z.number().min(0).max(1e9).nullable(),
  spoke: z.boolean(),
  blocked: z.boolean(),
  seconds: z.number().int().min(0).max(86400),
  mic: AudioRoute(),
  inputs: z.array(AudioRoute()).max(12),
  sink: z.enum(["default", "chosen"]),
  visibility: z.enum(["visible", "hidden"]),
  /** Null when the sphere never drew. */
  sphere: SphereReport().nullable(),
  /** What went on while the page was off screen, over all such periods. */
  hidden: z.object({
    periods: z.number().int().min(1).max(1e4),
    seconds: z.number().int().min(0).max(86400),
    /** Longest time the page ran nothing: large when the phone froze it. */
    longestGap: z.number().int().min(0).max(86400),
    /** Sound received from the network and played by the player meanwhile. */
    bytes: z.number().int().min(0).max(1e12),
    energy: z.number().min(0).max(1e9).nullable(),
    playedSeconds: z.number().int().min(0).max(86400),
    micMuted: z.boolean()
  }).strict().optional()
}).strict());
var REPORTS_PER_MINUTE = 10;
function createPlaybackLog() {
  const reports = /* @__PURE__ */ new Map();
  return (userId, report) => {
    const now = Date.now();
    const seen = reports.get(userId);
    const window = seen && now - seen.since < 6e4 ? seen : { since: now, count: 0 };
    window.count += 1;
    reports.set(userId, window);
    if (window.count <= REPORTS_PER_MINUTE) console.info(`[call] playback: ${JSON.stringify(report)}`);
  };
}

// src/routes.ts
var GPT_LIVE_SETTING = "TIMON_GPT_LIVE_ENABLED";
var GPT_LIVE = { pluginId: "gpt-live", engineId: "gpt-live" };
var VOICE_TRANSCRIPT_EVENT = "voice_transcript";
var TimelineMs = schema((z) => z.number().int().min(0).max(24 * 36e5));
var VoiceTranscriptBody = schema((z) => z.object({
  /** `voice` is what the engine actually said aloud (its output transcript). */
  role: z.enum(["user", "voice"]),
  text: z.string().trim().min(1).max(4e3),
  startMs: TimelineMs().optional(),
  endMs: TimelineMs().optional(),
  /** Browser-minted id of the bubble already on screen, so the echo coming
   *  back through the stream does not paint it a second time. */
  clientId: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/).optional(),
  /** Said about an answer the agent wrote in the thread, or was about to: kept
   *  for the record, hidden from the thread so it is not shown twice. */
  relay: z.boolean().optional(),
  /** The service that spoke: for the record, the thread shows the agent's name. */
  engine: z.string().trim().min(1).max(80)
}));
var CallId = schema((z) => z.string().uuid());
var MissionId = schema((z) => z.string().min(1).max(100));
var EngineName = schema((z) => z.string().min(1).max(100));
var StartBody = schema((z) => z.object({
  engine: z.object({ pluginId: EngineName(), engineId: EngineName() }).strict(),
  missionId: MissionId().optional(),
  /** The person agreed to end their call in progress. */
  replace: z.boolean().optional()
}).strict());
var ConversationBody = schema((z) => z.object({ missionId: MissionId() }).strict());
var RequestBody = schema((z) => z.object({
  requestId: z.string().min(1).max(200),
  missionId: MissionId(),
  text: z.string().trim().min(1).max(2e4),
  fallback: z.string().trim().min(1).max(500),
  /** Since the page posted the message: its clock may not be the daemon's. */
  askedMsAgo: z.number().int().min(0).max(36e5).default(0)
}).strict());
var EventsQuery = schema((z) => z.object({ after: z.coerce.number().int().min(0).max(1e6).default(0) }));
var NewsBody = schema((z) => z.object({ again: z.string().trim().min(1).max(200) }).strict());
var VisibilityBody = schema((z) => z.object({ hidden: z.boolean() }).strict());
function caller(req, res) {
  const { forbidden, isPersonAuth, rejectIfDenied, requireAuth } = timon.identity;
  if (!requireAuth(req, res)) return null;
  if (!isPersonAuth(req.auth) || !req.auth.user) {
    forbidden(req, res, { kind: "account_required", reason: "a voice call is for a signed-in person" });
    return null;
  }
  if (rejectIfDenied(req, res, "missions:spawn")) return null;
  return req.auth.user.id;
}
function valid(result, what) {
  if (!result.success) throw callInvalid(what);
  return result.data;
}
function callId(req) {
  const id = CallId().safeParse(req.params.id);
  if (!id.success) throw callNotFound();
  return id.data;
}
function conversation(req, missionId) {
  const viewer = timon.identity.viewerFromRequest(req);
  const mission = timon.missions.get(viewer, missionId);
  if (!mission) throw missionNotFound();
  return { missionId, ownerId: mission.owner_user_id, events: () => timon.missions.events(viewer, missionId) };
}
function guarded(run) {
  return async (req, res) => {
    const userId = caller(req, res);
    if (!userId) return;
    try {
      await run(req, res, userId);
    } catch (error) {
      if (!(error instanceof CallError)) console.warn(`[call] route failed: ${error instanceof Error ? error.name : "error"}`);
      const refusal = error instanceof CallError ? error : callFailed();
      res.status(refusal.status).json(refusal.body);
    }
  };
}
function registerRoutes(router, calls) {
  const { apiError: apiError2 } = timon.kit;
  const { settingBool } = timon.settings;
  const { rejectIfDenied, requireAuth, viewerFromRequest } = timon.identity;
  router.get("/api/call/status", guarded((_req, res) => {
    const chosen = settingBool(GPT_LIVE_SETTING) && timon.kit.moduleActive("@timon/gpt-live");
    res.json({ engine: chosen ? GPT_LIVE : null });
  }));
  router.post("/api/call", guarded((req, res, userId) => {
    const { engine, missionId, replace } = valid(StartBody().safeParse(req.body ?? {}), "a voice engine is required");
    const id = calls.start(req, userId, {
      engine,
      replace,
      ...missionId === void 0 ? {} : { conversation: conversation(req, missionId) }
    });
    res.status(201).json({ callId: id });
  }));
  router.post("/api/call/:id/conversation", guarded((req, res, userId) => {
    const id = callId(req);
    calls.join(userId, id, conversation(req, valid(ConversationBody().safeParse(req.body ?? {}), "a mission is required").missionId));
    res.status(204).end();
  }));
  router.post("/api/call/:id/requests", guarded((req, res, userId) => {
    const id = callId(req);
    const { requestId, missionId, text, fallback, askedMsAgo } = valid(
      RequestBody().safeParse(req.body ?? {}),
      "a request, its mission, its text and a fallback text are required"
    );
    const kind = calls.expect(userId, id, requestId, { conversation: conversation(req, missionId), text, fallback, askedAt: Date.now() - askedMsAgo });
    if (kind === "note") res.json({ noted: true });
    else res.status(204).end();
  }));
  router.get("/api/call/:id/events", guarded((req, res, userId) => {
    const id = callId(req);
    const { after } = valid(EventsQuery().safeParse(req.query), "after must be a positive integer");
    res.json(calls.poll(userId, id, after));
  }));
  router.post("/api/call/:id/news", guarded((req, res, userId) => {
    const id = callId(req);
    const { again } = valid(NewsBody().safeParse(req.body ?? {}), "again must be a short text");
    res.json({ news: calls.takeNews(userId, id, again) });
  }));
  router.put("/api/call/:id/news", guarded((req, res, userId) => {
    calls.giveBackNews(userId, callId(req));
    res.status(204).end();
  }));
  router.delete("/api/call/:id/news", guarded((req, res, userId) => {
    calls.muteNews(userId, callId(req));
    res.status(204).end();
  }));
  router.post("/api/call/:id/visibility", guarded((req, res, userId) => {
    const id = callId(req);
    calls.setHidden(userId, id, valid(VisibilityBody().safeParse(req.body ?? {}), "hidden must be a boolean").hidden);
    res.status(204).end();
  }));
  router.delete("/api/call/:id", guarded((req, res, userId) => {
    calls.stop(userId, callId(req));
    res.status(204).end();
  }));
  const logPlayback = createPlaybackLog();
  router.post("/api/call/diagnostics", guarded((req, res, userId) => {
    logPlayback(userId, valid(PlaybackReport().safeParse(req.body ?? {}), "not a playback report"));
    res.status(204).end();
  }));
  router.post("/api/missions/:id/voice-transcript", (req, res) => {
    if (!requireAuth(req, res)) return;
    if (rejectIfDenied(req, res, "missions:spawn")) return;
    const mission = timon.missions.get(viewerFromRequest(req), req.params.id);
    if (!mission) {
      res.status(404).json(apiError2("mission_not_found", "mission not found"));
      return;
    }
    const parsed = VoiceTranscriptBody().safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json(apiError2("gpt_live_transcript_invalid", "a role, a non-empty text (4000 characters max) and the name of the engine are required"));
      return;
    }
    const { role, text, startMs, endMs, clientId, relay, engine } = parsed.data;
    const payload2 = {
      type: VOICE_TRANSCRIPT_EVENT,
      role,
      text,
      start_ms: startMs ?? null,
      end_ms: endMs ?? null,
      client_id: clientId ?? null,
      ...relay && role === "voice" ? { relay: true } : {},
      engine
    };
    res.status(201).json(timon.missions.record(mission.id, VOICE_TRANSCRIPT_EVENT, payload2));
  });
}

// src/index.ts
function apply(ctx) {
  useTimon(ctx.timon);
  const publish = (topic, payload2, ownerUserId) => {
    try {
      ctx.realtime.publish(topic, payload2, { ownerUserId });
    } catch {
      console.warn("[call] the page could not be told");
    }
  };
  const calls = createCalls({
    voice: ctx.timon.voice,
    changed: (ownerUserId, callId2) => publish("changed", { callId: callId2 }, ownerUserId),
    live: (ownerUserId, live) => publish("live", { live }, ownerUserId)
  });
  registerRoutes(ctx.timon.http.router(), calls);
  ctx.effect(() => () => calls.dispose());
  ctx.timon.voice.onPage(calls.page);
  followTurnEnds(calls);
  followCards(calls);
  ctx.events.on("job_settled", (job) => calls.jobSettled(job));
}
export {
  apply
};
