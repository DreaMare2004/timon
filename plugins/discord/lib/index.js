// ../../packages/messaging-kit/src/plugin.ts
import { AsyncLocalStorage } from "node:async_hooks";

// ../../packages/messaging-kit/locales/de.json
var chat = {
  claimed: "Diese Verbindung gehört jetzt dir. Schreib mir, wann immer du willst.",
  requested: "Deine Anfrage wurde weitergeleitet. Du kannst hier schreiben, sobald sie in Timon angenommen ist.",
  nothingToStop: "Hier läuft gerade nichts.",
  needsTimon: "Der Agent wartet auf eine Antwort in Timon.",
  settled: "Bereits in Timon erledigt.",
  closed: "Diese Frage ist geschlossen.",
  notYours: "Diese Entscheidung liegt nicht bei dir.",
  typeNumber: "Antworte mit der Nummer deiner Wahl.",
  typeNumbers: "Antworte mit den Nummern deiner Wahl, zum Beispiel 1, 3.",
  ownWords: "Du kannst auch in eigenen Worten antworten.",
  done: "Bestätigen",
  allow: "Einmal erlauben",
  deny: "Ablehnen",
  filesSkipped: "Nicht gelesen: {names}. Eine Nachricht kann 10 Dateien und 18 MB enthalten.",
  failed: "Der Agent konnte nicht antworten. Die Details stehen in Timon."
};

// ../../packages/messaging-kit/locales/en.json
var chat2 = {
  claimed: "You are now the owner of this connection. Write to me whenever you like.",
  requested: "Your request was passed on. You can write here once it is accepted in Timon.",
  nothingToStop: "Nothing is running here.",
  needsTimon: "The agent is waiting for an answer in Timon.",
  settled: "Already settled in Timon.",
  closed: "This question is closed.",
  notYours: "This choice is not yours to make.",
  typeNumber: "Reply with the number of your choice.",
  typeNumbers: "Reply with the numbers of your choices, for example 1, 3.",
  ownWords: "You can also reply in your own words.",
  done: "Confirm",
  allow: "Allow once",
  deny: "Deny",
  filesSkipped: "Not read: {names}. A message can carry 10 files and 18 MB.",
  failed: "The agent could not answer. The details are in Timon."
};

// ../../packages/messaging-kit/locales/es.json
var chat3 = {
  claimed: "Ahora eres el propietario de esta conexión. Escríbeme cuando quieras.",
  requested: "Tu solicitud se ha transmitido. Podrás escribir aquí cuando se acepte en Timon.",
  nothingToStop: "No hay nada en curso aquí.",
  needsTimon: "El agente espera una respuesta en Timon.",
  settled: "Ya resuelto en Timon.",
  closed: "Esta pregunta está cerrada.",
  notYours: "Esta decisión no te corresponde.",
  typeNumber: "Responde con el número de tu opción.",
  typeNumbers: "Responde con los números de tus opciones, por ejemplo 1, 3.",
  ownWords: "También puedes responder con tus palabras.",
  done: "Confirmar",
  allow: "Permitir una vez",
  deny: "Denegar",
  filesSkipped: "Sin leer: {names}. Un mensaje admite 10 archivos y 18 MB.",
  failed: "El agente no pudo responder. Los detalles están en Timon."
};

// ../../packages/messaging-kit/locales/fr.json
var chat4 = {
  claimed: "Vous êtes maintenant propriétaire de cette connexion. Écrivez-moi quand vous voulez.",
  requested: "Votre demande est transmise. Vous pourrez écrire ici dès qu'elle sera acceptée dans Timon.",
  nothingToStop: "Rien n'est en cours ici.",
  needsTimon: "L'agent attend une réponse dans Timon.",
  settled: "Déjà réglé dans Timon.",
  closed: "Cette question est close.",
  notYours: "Ce choix ne vous revient pas.",
  typeNumber: "Répondez par le numéro de votre choix.",
  typeNumbers: "Répondez par les numéros de vos choix, par exemple 1, 3.",
  ownWords: "Vous pouvez aussi répondre avec vos mots.",
  done: "Confirmer",
  allow: "Autoriser une fois",
  deny: "Refuser",
  filesSkipped: "Non lu : {names}. Un message peut porter 10 fichiers et 18 Mo.",
  failed: "L'agent n'a pas pu répondre. Le détail est dans Timon."
};

// ../../packages/messaging-kit/locales/it.json
var chat5 = {
  claimed: "Ora questa connessione è tua. Scrivimi quando vuoi.",
  requested: "La tua richiesta è stata inoltrata. Potrai scrivere qui quando sarà accettata in Timon.",
  nothingToStop: "Qui non c'è nulla in corso.",
  needsTimon: "L'agente attende una risposta in Timon.",
  settled: "Già risolto in Timon.",
  closed: "Questa domanda è chiusa.",
  notYours: "Questa scelta non spetta a te.",
  typeNumber: "Rispondi con il numero della tua scelta.",
  typeNumbers: "Rispondi con i numeri delle tue scelte, per esempio 1, 3.",
  ownWords: "Puoi anche rispondere con parole tue.",
  done: "Conferma",
  allow: "Consenti una volta",
  deny: "Nega",
  filesSkipped: "Non letti: {names}. Un messaggio può contenere 10 file e 18 MB.",
  failed: "L'agente non ha potuto rispondere. I dettagli sono in Timon."
};

// ../../packages/messaging-kit/locales/ja.json
var chat6 = {
  claimed: "あなたがこの接続のオーナーになりました。いつでもメッセージを送ってください。",
  requested: "リクエストを伝えました。Timon で承認されると、ここに書き込めるようになります。",
  nothingToStop: "ここでは何も実行されていません。",
  needsTimon: "エージェントは Timon での回答を待っています。",
  settled: "すでに Timon で対応済みです。",
  closed: "この質問は終了しました。",
  notYours: "この選択はあなたには行えません。",
  typeNumber: "選択肢の番号で返信してください。",
  typeNumbers: "選択肢の番号で返信してください（例: 1, 3）。",
  ownWords: "自分の言葉で返信することもできます。",
  done: "確定",
  allow: "今回のみ許可",
  deny: "拒否",
  filesSkipped: "読み取れませんでした: {names}。1 件のメッセージに添付できるのは 10 ファイル、18 MB までです。",
  failed: "エージェントは回答できませんでした。詳細は Timon にあります。"
};

// ../../packages/messaging-kit/locales/ko.json
var chat7 = {
  claimed: "이제 이 연결의 소유자입니다. 언제든지 메시지를 보내 주세요.",
  requested: "요청을 전달했습니다. Timon에서 승인되면 여기에 메시지를 쓸 수 있습니다.",
  nothingToStop: "여기서 진행 중인 작업이 없습니다.",
  needsTimon: "에이전트가 Timon에서 답변을 기다리고 있습니다.",
  settled: "이미 Timon에서 처리되었습니다.",
  closed: "이 질문은 종료되었습니다.",
  notYours: "이 선택은 할 수 없습니다.",
  typeNumber: "선택할 번호로 답장하세요.",
  typeNumbers: "선택할 번호들로 답장하세요. 예: 1, 3.",
  ownWords: "직접 작성해서 답장할 수도 있습니다.",
  done: "확인",
  allow: "한 번 허용",
  deny: "거부",
  filesSkipped: "읽지 못함: {names}. 메시지 하나에 파일 10개, 18MB까지 첨부할 수 있습니다.",
  failed: "에이전트가 답변하지 못했습니다. 자세한 내용은 Timon에 있습니다."
};

// ../../packages/messaging-kit/locales/nl.json
var chat8 = {
  claimed: "Je bent nu eigenaar van deze verbinding. Schrijf me wanneer je wilt.",
  requested: "Je verzoek is doorgegeven. Je kunt hier schrijven zodra het in Timon is geaccepteerd.",
  nothingToStop: "Er loopt hier niets.",
  needsTimon: "De agent wacht op een antwoord in Timon.",
  settled: "Al afgehandeld in Timon.",
  closed: "Deze vraag is gesloten.",
  notYours: "Deze keuze is niet aan jou.",
  typeNumber: "Antwoord met het nummer van je keuze.",
  typeNumbers: "Antwoord met de nummers van je keuzes, bijvoorbeeld 1, 3.",
  ownWords: "Je kunt ook in je eigen woorden antwoorden.",
  done: "Bevestigen",
  allow: "Eén keer toestaan",
  deny: "Weigeren",
  filesSkipped: "Niet gelezen: {names}. Een bericht kan 10 bestanden en 18 MB bevatten.",
  failed: "De agent kon niet antwoorden. De details staan in Timon."
};

// ../../packages/messaging-kit/locales/pl.json
var chat9 = {
  claimed: "To połączenie należy teraz do Ciebie. Pisz do mnie, kiedy chcesz.",
  requested: "Twoja prośba została przekazana. Możesz tu pisać, gdy zostanie przyjęta w Timon.",
  nothingToStop: "Nic tu teraz nie działa.",
  needsTimon: "Agent czeka na odpowiedź w Timon.",
  settled: "Już rozstrzygnięte w Timon.",
  closed: "To pytanie jest zamknięte.",
  notYours: "Ta decyzja nie należy do Ciebie.",
  typeNumber: "Odpowiedz numerem wybranej opcji.",
  typeNumbers: "Odpowiedz numerami wybranych opcji, na przykład 1, 3.",
  ownWords: "Możesz też odpowiedzieć własnymi słowami.",
  done: "Potwierdź",
  allow: "Zezwól raz",
  deny: "Odmów",
  filesSkipped: "Nie odczytano: {names}. Wiadomość może zawierać 10 plików i 18 MB.",
  failed: "Agent nie mógł odpowiedzieć. Szczegóły są w Timon."
};

// ../../packages/messaging-kit/locales/pt-BR.json
var chat10 = {
  claimed: "Agora esta conexão é sua. Escreva para mim quando quiser.",
  requested: "Seu pedido foi encaminhado. Você poderá escrever aqui assim que ele for aceito no Timon.",
  nothingToStop: "Não há nada em andamento aqui.",
  needsTimon: "O agente aguarda uma resposta no Timon.",
  settled: "Já resolvido no Timon.",
  closed: "Esta pergunta está encerrada.",
  notYours: "Esta escolha não cabe a você.",
  typeNumber: "Responda com o número da sua escolha.",
  typeNumbers: "Responda com os números das suas escolhas, por exemplo 1, 3.",
  ownWords: "Você também pode responder com suas palavras.",
  done: "Confirmar",
  allow: "Permitir uma vez",
  deny: "Negar",
  filesSkipped: "Não lidos: {names}. Uma mensagem pode ter 10 arquivos e 18 MB.",
  failed: "O agente não conseguiu responder. Os detalhes estão no Timon."
};

// ../../packages/messaging-kit/locales/zh-CN.json
var chat11 = {
  claimed: "你现在是此连接的所有者。随时可以给我发消息。",
  requested: "你的请求已转达。在 Timon 中获准后，你就可以在这里发消息。",
  nothingToStop: "这里没有正在进行的任务。",
  needsTimon: "智能体正在 Timon 中等待答复。",
  settled: "已在 Timon 中处理。",
  closed: "此问题已关闭。",
  notYours: "你无权做出此选择。",
  typeNumber: "请回复所选项的编号。",
  typeNumbers: "请回复所选项的编号，例如 1, 3。",
  ownWords: "你也可以用自己的话回复。",
  done: "确认",
  allow: "允许一次",
  deny: "拒绝",
  filesSkipped: "未读取：{names}。每条消息最多可附带 10 个文件，共 18 MB。",
  failed: "智能体未能答复。详情请见 Timon。"
};

// ../../packages/messaging-kit/src/chat-texts.ts
var LANGUAGES = { de: chat, en: chat2, es: chat3, fr: chat4, it: chat5, ja: chat6, ko: chat7, nl: chat8, pl: chat9, "pt-BR": chat10, "zh-CN": chat11 };
var knownLanguage = (tag) => typeof tag === "string" && Object.hasOwn(LANGUAGES, tag) ? tag : "en";
function chatTexts(language) {
  const texts = LANGUAGES[knownLanguage(language)] ?? chat2;
  return (key, vars = {}) => texts[key].replace(/\{(\w+)\}/g, (whole, name) => vars[name] ?? whole);
}

// ../../packages/messaging-kit/src/driver.ts
var DriverError = class _DriverError extends Error {
  constructor(code, message2, retryAfterMs) {
    super(message2);
    this.code = code;
    this.retryAfterMs = retryAfterMs;
    this.name = "DriverError";
  }
  code;
  retryAfterMs;
  /** What an HTTP status means, for a platform reached over HTTP. */
  static fromStatus(platform, status, retryAfterMs) {
    const code = status === 429 ? "rate_limited" : status === 401 || status === 403 ? "not_allowed" : status === 413 ? "too_large" : status >= 500 ? "unavailable" : "platform_error";
    return new _DriverError(code, `${platform} answered ${status}`, retryAfterMs);
  }
};
var isDriverError = (error, code) => error instanceof DriverError && (code === void 0 || error.code === code);

// ../../packages/messaging-kit/src/keep.ts
import { randomBytes } from "node:crypto";

// ../../packages/messaging-kit/src/relay/protocol.ts
var PLATFORMS = ["slack", "discord", "telegram", "whatsapp"];
var MAX_FRAME_BYTES = 512 * 1024;
var FILE_CHUNK_BYTES = 256 * 1024;
var CLOSE = { replaced: 4001, unauthorized: 4401, tooManyRequests: 4429 };
var ERROR_CODES = /* @__PURE__ */ new Set([
  "bad_request",
  "not_linked",
  "not_allowed",
  "platform_off",
  "rate_limited",
  "platform_error",
  "too_large",
  "unavailable"
]);
var isFields = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
var isText = (value, max, min = 1) => typeof value === "string" && value.length >= min && value.length <= max;
var isPlatform = (value) => PLATFORMS.includes(value);
function parseFrame(text) {
  let frame2;
  try {
    frame2 = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isFields(frame2)) return null;
  switch (frame2.t) {
    case "challenge":
      return isText(frame2.nonce, 256) && isText(frame2.relay, 2048) ? { t: "challenge", nonce: frame2.nonce, relay: frame2.relay } : null;
    case "ready": {
      if (!isText(frame2.host, 64) || !isFields(frame2.platforms) || !Array.isArray(frame2.routes)) return null;
      const { platforms } = frame2;
      return {
        t: "ready",
        host: frame2.host,
        platforms: Object.fromEntries(PLATFORMS.map((name) => [name, platforms[name] === true])),
        routes: frame2.routes.map(parseRoute).filter((route) => route !== null)
      };
    }
    case "result": {
      if (!isText(frame2.id, 64)) return null;
      if (frame2.ok === true) return { t: "result", id: frame2.id, ok: true, value: frame2.value };
      const error = isFields(frame2.error) ? frame2.error : {};
      return {
        t: "result",
        id: frame2.id,
        ok: false,
        code: ERROR_CODES.has(String(error.code)) ? error.code : "platform_error",
        message: isText(error.message, 1e3) ? error.message : "The relay refused the request",
        ...typeof error.retryAfterMs === "number" && error.retryAfterMs >= 0 ? { retryAfterMs: error.retryAfterMs } : {}
      };
    }
    case "event":
      return isText(frame2.id, 64) && isText(frame2.route, 64) ? { t: "event", id: frame2.id, route: frame2.route, event: parseEvent(frame2.event) } : null;
    case "route.added": {
      const route = parseRoute(frame2.route);
      return route && { t: "route.added", route };
    }
    case "route.removed":
      return isText(frame2.route, 64) ? { t: "route.removed", route: frame2.route, reason: frame2.reason === "revoked" ? "revoked" : "app_removed" } : null;
    default:
      return null;
  }
}
function parseRoute(value) {
  if (!isFields(value) || !isText(value.id, 64) || !isPlatform(value.platform) || !isText(value.external, 512)) return null;
  return {
    id: value.id,
    platform: value.platform,
    external: value.external,
    label: typeof value.label === "string" ? value.label.slice(0, 200) : "",
    createdAt: typeof value.createdAt === "number" ? value.createdAt : 0
  };
}
function parseEvent(value) {
  if (!isFields(value) || !isFields(value.place) || !isFields(value.sender) || !isFields(value.reply)) return null;
  const { place, sender, reply, action } = value;
  if (!isText(value.externalId, 512) || !isText(value.conversation, 512) || !isText(place.id, 512) || !isText(sender.id, 512)) return null;
  if (!isText(value.text, 64e3, 0) || !Object.values(reply).every((item) => typeof item === "string")) return null;
  if (value.kind !== "message" && value.kind !== "action") return null;
  const files = Array.isArray(value.files) ? value.files.filter(isFields) : [];
  return {
    externalId: value.externalId,
    kind: value.kind,
    conversation: value.conversation,
    place: { id: place.id, kind: place.kind === "direct" ? "direct" : "group", ...isText(place.name, 512) ? { name: place.name } : {} },
    sender: { id: sender.id, isBot: sender.isBot === true, ...isText(sender.name, 512) ? { name: sender.name } : {} },
    addressed: value.addressed === true,
    text: value.text,
    ...isFields(action) && typeof action.id === "string" && typeof action.value === "string" ? { action: { id: action.id, value: action.value } } : {},
    files: files.flatMap(({ id: id2, name, mime, size }) => isText(id2, 4e3) ? [{ id: id2, name: isText(name, 512) ? name : "file", mime: isText(mime, 255) ? mime : "application/octet-stream", size: typeof size === "number" ? size : 0 }] : []),
    at: Number.isSafeInteger(value.at) ? Number(value.at) : 0,
    reply
  };
}
function relayOrigin(address) {
  if (!URL.canParse(address)) throw new Error("The relay address is not a valid URL");
  const url = new URL(address);
  const local = ["127.0.0.1", "[::1]", "localhost"].includes(url.hostname);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && local)) throw new Error("The relay address must start with https://");
  return url.origin;
}

// ../../packages/messaging-kit/src/keep.ts
var VAULT = /^[a-f0-9]{16}$/;
var newVault = () => randomBytes(8).toString("hex");
var isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
function parseConfig(platform, value) {
  if (!isObject(value) || typeof value.vault !== "string" || !VAULT.test(value.vault)) throw new Error("Invalid connection settings");
  const { mode, vault, bot: bot2, relay, renewed } = value;
  if (mode !== "own" && mode !== "official" || !platform[mode]) throw new Error("This platform has no such mode");
  if (mode === "official" && typeof relay !== "string") throw new Error("The relay of this connection is missing");
  const parsedBot = isObject(bot2) && typeof bot2.id === "string" && typeof bot2.name === "string" ? { id: bot2.id.slice(0, 256), name: bot2.name.slice(0, 256), ...typeof bot2.url === "string" && /^https:\/\//.test(bot2.url) ? { url: bot2.url.slice(0, 2048) } : {} } : void 0;
  if (mode === "own" && !parsedBot) throw new Error("The bot of this connection is missing");
  return {
    mode,
    vault,
    language: knownLanguage(value.language),
    ...parsedBot ? { bot: parsedBot } : {},
    ...typeof relay === "string" ? { relay: relayOrigin(relay) } : {},
    ...typeof renewed === "number" ? { renewed } : {},
    own: platform.own?.parseConfig && mode === "own" ? platform.own.parseConfig(value.own ?? {}) : {}
  };
}
var asJson = (config2) => JSON.parse(JSON.stringify(config2));
var RELAY_KEY = "relay";
var Vault = class {
  constructor(secrets) {
    this.secrets = secrets;
  }
  secrets;
  async write(vault, values) {
    for (const [name, value] of Object.entries(values)) await this.secrets.set(`${vault}.${name}`, value);
  }
  /** Throws when one is missing: a connection does not open with half of its credentials. */
  async read(vault, names) {
    const values = {};
    for (const name of names) {
      const value = await this.secrets.get(`${vault}.${name}`);
      if (value === void 0) throw new Error("The credentials of this connection are missing: enter them again");
      values[name] = value;
    }
    return values;
  }
  async erase(vault, names) {
    for (const name of names) await this.secrets.delete(`${vault}.${name}`);
  }
};
function scrubber(values) {
  const hidden = [...new Set(values.flatMap((value) => [value, encodeURIComponent(value)]))].filter((value) => value.length >= 4).sort((a, b) => b.length - a.length);
  return (text) => hidden.reduce((clean, value) => clean.replaceAll(value, "***"), text);
}
var messageOf = (error) => (error instanceof Error ? error.message : String(error)).slice(0, 500);
function networkOf(ctx) {
  if (!ctx.fetch) throw new Error("The manifest of this plugin does not declare the http:outbound capability");
  return ctx.fetch;
}
var DEFAULT_RELAY = "https://relay.timon-ai.com";
function relayAddress(ctx) {
  const set = ctx.can("settings") ? ctx.settings.get("relayUrl") : void 0;
  return relayOrigin(typeof set === "string" && set.trim() ? set.trim() : DEFAULT_RELAY);
}

// ../../packages/messaging-kit/src/voice.ts
import { createHash, randomUUID } from "node:crypto";

// ../../packages/messaging-kit/src/pace.ts
function sleep(ms, signal2) {
  return new Promise((resolve) => {
    if (signal2?.aborted) {
      resolve();
      return;
    }
    const done = () => {
      clearTimeout(timer);
      signal2?.removeEventListener("abort", done);
      resolve();
    };
    const timer = setTimeout(done, ms);
    signal2?.addEventListener("abort", done, { once: true });
  });
}
async function patiently(work, options) {
  let left = options.maxWaitMs;
  for (; ; ) {
    try {
      return await work();
    } catch (error) {
      if (!isDriverError(error, "rate_limited")) throw error;
      const wait = Math.max(250, error.retryAfterMs ?? 1e3);
      if (wait > left) throw error;
      left -= wait;
      await sleep(wait, options.signal);
      if (options.signal?.aborted) throw error;
    }
  }
}
var Pace = class {
  constructor(everyMs) {
    this.everyMs = everyMs;
  }
  everyMs;
  #last = /* @__PURE__ */ new Map();
  async run(place, work, signal2) {
    const before = this.#last.get(place) ?? Promise.resolve();
    let release;
    const mine = new Promise((resolve) => {
      release = resolve;
    });
    this.#last.set(place, mine);
    await before;
    try {
      return await work();
    } finally {
      void sleep(this.everyMs, signal2).then(() => {
        release();
        if (this.#last.get(place) === mine) this.#last.delete(place);
      });
    }
  }
};

// ../../packages/messaging-kit/src/render.ts
var MAX_DEPTH = 6;
var MAX_HREF = 2050;
function renderMarkdown(markdown, dialect, limit2) {
  const pieces = [];
  let current = "";
  let previous;
  for (const block of parseBlocks(markdown)) {
    const separator = previous?.type === "item" && block.type === "item" ? "\n" : "\n\n";
    previous = block;
    const [first = "", ...others] = renderBlock(block, dialect, limit2);
    if (current && others.length === 0 && current.length + separator.length + first.length <= limit2) {
      current += separator + first;
      continue;
    }
    if (current) pieces.push(current);
    pieces.push(first, ...others);
    current = pieces.pop() ?? "";
  }
  if (current) pieces.push(current);
  return pieces.filter((piece) => piece.trim() !== "");
}
function blockMassMentions(value) {
  return value.replace(/@(?=(?:everyone|here|channel)\b)/gi, "@​").replace(/<(?=!(?:everyone|here|channel|subteam)|@&|#[0-9CG])/gi, "<​");
}
function render(block, dialect) {
  const raw = (() => {
    switch (block.type) {
      case "code":
        return dialect.codeBlock(block.value, block.language);
      case "heading":
        return dialect.heading(renderInline(block.children, dialect), block.level);
      case "quote":
        return dialect.quote(renderInline(block.children, dialect));
      case "item":
        return dialect.item(renderInline(block.children, dialect), block.marker, block.depth);
      case "paragraph":
        return renderInline(block.children, dialect);
    }
  })();
  return blockMassMentions(raw);
}
function renderInline(nodes, dialect) {
  return nodes.map((node) => {
    switch (node.type) {
      case "text":
        return dialect.text(node.value);
      case "code":
        return dialect.code(node.value);
      case "link":
        return dialect.link(renderInline(node.children, dialect), node.href);
      default:
        return dialect[node.type](renderInline(node.children, dialect));
    }
  }).join("");
}
function renderBlock(whole, dialect, limit2) {
  let plain = whole.type === "code" ? whole.value : plainText(whole.children);
  const complete = plain.length <= limit2 ? render(whole, dialect) : "";
  if (plain.length <= limit2 && complete.length <= limit2) return [complete];
  const tight = whole.type !== "code" && longestHref(whole.children) > limit2 / 2;
  let block = tight ? { ...whole, children: withoutLinks(whole.children) } : whole;
  const pieces = [];
  while (plain !== "") {
    let low = 1;
    let high = Math.min(limit2, plain.length);
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      if (render(headOf(block, middle), dialect).length <= limit2) low = middle;
      else high = middle - 1;
    }
    const cut = low === plain.length ? low : goodCut(plain, low);
    pieces.push(render(headOf(block, cut), dialect));
    const skipped = block.type === "code" && plain[cut] === "\n" ? 1 : 0;
    block = tailOf(block, cut + skipped);
    plain = plain.slice(cut + skipped);
  }
  return pieces;
}
function headOf(block, position) {
  if (block.type === "code") return { ...block, value: block.value.slice(0, position) };
  return { ...block, children: takeInline(block.children, position) };
}
function tailOf(block, position) {
  if (block.type === "code") return { ...block, value: block.value.slice(position) };
  const children = dropInline(block.children, position);
  return block.type === "item" ? { ...block, children, marker: "" } : { ...block, children };
}
function goodCut(plain, position) {
  const window = plain.slice(0, position + 1);
  const line = window.lastIndexOf("\n");
  if (line > position / 2) return line;
  const word = window.lastIndexOf(" ");
  if (word > position / 2) return word;
  const code = plain.charCodeAt(position - 1);
  return position > 1 && code >= 55296 && code <= 56319 ? position - 1 : position;
}
function longestHref(nodes) {
  return nodes.reduce((longest, node) => {
    if ("value" in node) return longest;
    return Math.max(longest, node.type === "link" ? node.href.length : 0, longestHref(node.children));
  }, 0);
}
function withoutLinks(nodes) {
  return nodes.flatMap((node) => {
    if ("value" in node) return [node];
    const children = withoutLinks(node.children);
    return node.type === "link" ? children : [{ ...node, children }];
  });
}
function plainText(nodes) {
  return nodes.map((node) => "value" in node ? node.value : plainText(node.children)).join("");
}
function lengthOf(node) {
  return "value" in node ? node.value.length : node.children.reduce((sum, child) => sum + lengthOf(child), 0);
}
function takeInline(nodes, length) {
  const taken = [];
  let left = length;
  for (const node of nodes) {
    if (left <= 0) break;
    if ("value" in node) taken.push(node.value.length <= left ? node : { ...node, value: node.value.slice(0, left) });
    else taken.push({ ...node, children: takeInline(node.children, left) });
    left -= lengthOf(node);
  }
  return taken;
}
function dropInline(nodes, length) {
  let left = length;
  for (const [index, node] of nodes.entries()) {
    const size = lengthOf(node);
    if (size <= left) {
      left -= size;
      continue;
    }
    if (left === 0) return nodes.slice(index);
    const rest = "value" in node ? { ...node, value: node.value.slice(left) } : { ...node, children: dropInline(node.children, left) };
    return [rest, ...nodes.slice(index + 1)];
  }
  return [];
}
function parseBlocks(markdown) {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const blocks = [];
  let paragraph = [];
  const flush = () => {
    if (paragraph.length > 0) blocks.push({ type: "paragraph", children: parseInline(paragraph.join("\n")) });
    paragraph = [];
  };
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? "";
    const fence = /^ {0,3}(`{3,}|~{3,})\s*([\w+#.-]{0,32})[^`]*$/.exec(line);
    if (fence) {
      flush();
      const mark = fence[1] ?? "";
      const body2 = [];
      for (index += 1; index < lines.length; index += 1) {
        const inner = lines[index] ?? "";
        const trimmed = inner.trim();
        if (trimmed.length >= mark.length && trimmed === (mark[0] ?? "").repeat(trimmed.length)) break;
        body2.push(inner);
      }
      if (body2.length > 0) blocks.push({ type: "code", value: body2.join("\n"), language: fence[2] ?? "" });
      continue;
    }
    if (line.startsWith("|") && isTableRule(lines[index + 1] ?? "")) {
      flush();
      const rows = [];
      for (; lines[index]?.startsWith("|"); index += 1) rows.push(lines[index] ?? "");
      index -= 1;
      blocks.push({ type: "code", value: rows.join("\n"), language: "" });
      continue;
    }
    const heading = /^(#{1,6})\s+(\S.*)$/.exec(line);
    if (heading) {
      flush();
      blocks.push({ type: "heading", level: (heading[1] ?? "").length, children: parseInline(heading[2] ?? "") });
      continue;
    }
    if (line.startsWith(">")) {
      flush();
      const quoted = [];
      for (; lines[index]?.startsWith(">"); index += 1) quoted.push((lines[index] ?? "").replace(/^>+ ?/, ""));
      index -= 1;
      blocks.push({ type: "quote", children: parseInline(quoted.join("\n")) });
      continue;
    }
    const item = /^(\s{0,32})([-*+]|\d{1,9}[.)])\s+(\S.*)$/.exec(line);
    if (item && !isRule(line)) {
      flush();
      const marker = item[2] ?? "";
      blocks.push({
        type: "item",
        depth: Math.floor((item[1] ?? "").replaceAll("	", "    ").length / 2),
        marker: /^\d/.test(marker) ? marker : "•",
        children: parseInline(item[3] ?? "")
      });
      continue;
    }
    if (line.trim() === "" || isRule(line)) flush();
    else paragraph.push(line);
  }
  flush();
  return blocks;
}
function isTableRule(line) {
  return line.startsWith("|") && line.includes("-") && /^[\s:|-]+$/.test(line);
}
function isRule(line) {
  const compact = line.replace(/\s/g, "");
  return compact.length >= 3 && /^(?:-+|\*+|_+)$/.test(compact);
}
var MARKS = [
  { mark: "**", type: "strong" },
  { mark: "__", type: "strong" },
  { mark: "~~", type: "strike" },
  { mark: "*", type: "emphasis" },
  { mark: "_", type: "emphasis" }
];
var WORD = /[\p{L}\p{N}]/u;
function parseInline(source, depth = 0, inLabel = false) {
  const nodes = [];
  const hopeless = /* @__PURE__ */ new Set();
  let runs;
  let closings;
  let text = "";
  const push = (node) => {
    if (text) nodes.push({ type: "text", value: text });
    text = "";
    nodes.push(node);
  };
  let index = 0;
  while (index < source.length) {
    const char = source[index] ?? "";
    if (char === "\\" && /[\\`*_~[\]()<>#+.!|{}-]/.test(source[index + 1] ?? "")) {
      text += source[index + 1];
      index += 2;
      continue;
    }
    if (char === "`") {
      const ticks = runLength(source, index, "`");
      runs ??= tickRuns(source);
      const end = findTicks(runs, index + ticks, ticks);
      if (end !== -1) {
        const value = source.slice(index + ticks, end);
        const padded = value.startsWith(" ") && value.endsWith(" ") && value.trim() !== "";
        push({ type: "code", value: padded ? value.slice(1, -1) : value });
        index = end + ticks;
      } else {
        text += source.slice(index, index + ticks);
        index += ticks;
      }
      continue;
    }
    if (char === "[" && depth < MAX_DEPTH) {
      const link = readLink(source, index, () => closings ??= closingParentheses(source));
      if (link) {
        const children = parseInline(link.label, MAX_DEPTH, true);
        if (link.href) push({ type: "link", href: link.href, children });
        else for (const child of children) push(child);
        index = link.end;
        continue;
      }
    }
    if (!inLabel && (char === "<" || char === "h")) {
      const url = readUrl(source, index);
      if (url?.href === null) {
        text += source.slice(index, url.end);
        index = url.end;
        continue;
      }
      if (url) {
        push({ type: "link", href: url.href, children: [{ type: "text", value: url.href }] });
        index = url.end;
        continue;
      }
    }
    const span = depth < MAX_DEPTH ? MARKS.find(({ mark }) => source.startsWith(mark, index)) : void 0;
    if (span) {
      const { mark, type } = span;
      const start = index + mark.length;
      const opens = /\S/.test(source[start] ?? "") && (mark[0] !== "_" || !WORD.test(source[index - 1] ?? ""));
      const end = opens && !hopeless.has(mark) ? findClosing(source, start, mark) : -1;
      if (end !== -1) {
        push({ type, children: parseInline(source.slice(start, end), depth + 1) });
        index = end + mark.length;
      } else {
        if (opens) hopeless.add(mark);
        text += mark;
        index = start;
      }
      continue;
    }
    text += char;
    index += 1;
  }
  if (text) nodes.push({ type: "text", value: text });
  return nodes;
}
function runLength(source, from, char) {
  let end = from;
  while (source[end] === char) end += 1;
  return end - from;
}
function tickRuns(source) {
  const runs = /* @__PURE__ */ new Map();
  let end = source.length;
  for (let at = source.lastIndexOf("`"); at !== -1; at = end > 0 ? source.lastIndexOf("`", end - 1) : -1) {
    end = at;
    while (end > 0 && source[end - 1] === "`") end -= 1;
    const length = at - end + 1;
    const starts = runs.get(length);
    if (starts) starts.push(end);
    else runs.set(length, [end]);
  }
  return runs;
}
function findTicks(runs, from, ticks) {
  const starts = runs.get(ticks) ?? [];
  while (starts.length > 0 && (starts.at(-1) ?? 0) < from) starts.pop();
  return starts.at(-1) ?? -1;
}
function closingParentheses(source) {
  const closings = /* @__PURE__ */ new Map();
  let open = [];
  for (let at = 0; at < source.length; at += 1) {
    const char = source[at] ?? "";
    if (char === "(") open.push(at);
    else if (char === ")") {
      const start = open.pop();
      if (start !== void 0) closings.set(start, at);
    } else if (open.length > 0 && /\s/.test(char)) open = [];
  }
  return closings;
}
function findClosing(source, from, mark) {
  const char = mark[0] ?? "";
  for (let at = source.indexOf(char, from); at !== -1; at = source.indexOf(char, at)) {
    const length = runLength(source, at, char);
    const close = at + length - mark.length;
    const fits = mark.length === 1 ? length !== 2 : length >= 2;
    const closes = fits && close > from && /\S/.test(source[at - 1] ?? "") && source[at - 1] !== "\\" && (char !== "_" || !WORD.test(source[at + length] ?? ""));
    if (closes) return close;
    at += length;
  }
  return -1;
}
function readLink(source, from, closings) {
  let close = from + 1;
  while (close < source.length && source[close] !== "]" && source[close] !== "[" && source[close] !== "\n") close += 1;
  if (source[close] !== "]" || source[close + 1] !== "(" || close === from + 1) return null;
  const end = closings().get(close + 1);
  if (end === void 0 || end - close > MAX_HREF) return null;
  return { label: source.slice(from + 1, close), href: safeHref(source.slice(close + 2, end)), end: end + 1 };
}
function readUrl(source, from) {
  const bracket = source[from] === "<";
  if (!bracket && WORD.test(source[from - 1] ?? "")) return null;
  const window = source.slice(from, from + MAX_HREF);
  const match = (bracket ? /^<(https?:\/\/[^\s<>]+)>/ : /^https?:\/\/[^\s<>*`"')\]|]+/).exec(window);
  if (!match) return null;
  const address = bracket ? match[1] ?? "" : match[0].replace(/[.,;:!?]{1,8}$/, "");
  return { href: safeHref(address), end: from + (bracket ? match[0].length : address.length) };
}
function safeHref(value) {
  if (!URL.canParse(value)) return null;
  const { href, protocol } = new URL(value);
  return ["http:", "https:", "mailto:"].includes(protocol) ? href : null;
}
function splitMarkdown(markdown, limit2) {
  const pieces = [];
  let lines = [];
  let size = 0;
  let gap = 0;
  let fence = null;
  const keep = (rest) => {
    lines = rest;
    size = rest.reduce((sum, line) => sum + line.length + 1, 0);
    gap = 0;
  };
  for (const line of markdown.replace(/\r\n?/g, "\n").split("\n").flatMap((whole) => slices(whole, Math.ceil(limit2 / 2)))) {
    if (lines.length > 0 && size + line.length + 1 + (fence?.mark.length ?? 0) > limit2) {
      const rest = lines.slice(gap);
      if (gap > 0 && rest.reduce((sum, item) => sum + item.length + 1, 0) <= limit2 / 2) {
        pieces.push(lines.slice(0, gap).join("\n"));
        keep(rest);
      } else if (fence) {
        pieces.push([...lines, fence.mark].join("\n"));
        keep([fence.opening]);
      } else {
        pieces.push(lines.join("\n"));
        keep([]);
      }
    }
    lines.push(line);
    size += line.length + 1;
    const mark = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (!fence && mark) fence = { opening: line, mark };
    else if (fence && mark && mark.length >= fence.mark.length && line.trim() === mark && mark[0] === fence.mark[0]) fence = null;
    if (!fence && line.trim() === "") gap = lines.length;
  }
  pieces.push(lines.join("\n"));
  return pieces.map((piece) => piece.replace(/^\n+|\s+$/g, "")).filter((piece) => piece !== "");
}
function slices(line, limit2) {
  const parts = [];
  let rest = line;
  while (rest.length > limit2) {
    const cut = goodCut(rest, limit2);
    parts.push(rest.slice(0, cut));
    rest = rest.slice(cut);
  }
  return [...parts, rest];
}

// ../../packages/messaging-kit/src/voice.ts
var RELAY_PIECE = 8e3;
var RELAY_SMALL_PIECE = 2e3;
var REMEMBERED = 500;
var FILE_PATIENCE_MS = 3e4;
var messageKey = (idempotencyKey, index) => createHash("sha256").update(`${idempotencyKey}:${index}`).digest("hex").slice(0, 24);
var Voice = class {
  constructor(driver, signal2, everyMs = 1e3, maxWaitMs = 8e3) {
    this.driver = driver;
    this.signal = signal2;
    this.maxWaitMs = maxWaitMs;
    this.#pace = new Pace(everyMs);
  }
  driver;
  signal;
  maxWaitMs;
  /** What left in this life of the daemon: a step repeated because its end was not recorded sends nothing twice. */
  #sent = /* @__PURE__ */ new Map();
  #pace;
  /** The messages a text makes, each ready to send. */
  pieces(markdown) {
    const { text } = this.driver;
    return text === "markdown" ? splitMarkdown(markdown, RELAY_PIECE) : renderMarkdown(markdown, text.dialect, text.limit);
  }
  /** Sends one piece of `pieces`. */
  async send(to, piece, key, buttons = []) {
    const known = this.#sent.get(key);
    if (known !== void 0) return known;
    const place = "post" in to ? to.post : to.place;
    const send = (text, part) => this.#pace.run(place, () => patiently(async () => {
      const message2 = { text, key: part, ...buttons.length ? { buttons } : {} };
      if (!("post" in to)) return this.driver.send(to.reply, message2);
      if (!this.driver.post) throw new DriverError("not_allowed", "This platform takes no message out of a conversation");
      return this.driver.post(to.post, message2);
    }, { maxWaitMs: this.maxWaitMs, signal: this.signal }), this.signal);
    let id2 = "";
    try {
      id2 = await send(piece, key);
    } catch (error) {
      if (this.driver.text !== "markdown" || !isDriverError(error, "too_large") || piece.length <= RELAY_SMALL_PIECE) throw error;
      for (const [index, part] of splitMarkdown(piece, RELAY_SMALL_PIECE).entries()) {
        const partKey = messageKey(key, index);
        id2 = this.#sent.get(partKey) ?? await send(part, partKey);
        this.#remember(partKey, id2);
      }
    }
    this.#remember(key, id2);
    return id2;
  }
  /** Sends one file, in its turn among the messages of the place. */
  async file(to, file, signal2) {
    const { driver } = this;
    if (!driver.sendFile) throw new DriverError("not_allowed", "This platform takes no file");
    const ending = AbortSignal.any([this.signal, signal2]);
    await this.#pace.run(to.place, () => patiently(async () => {
      if (ending.aborted) throw new DriverError("unavailable", "The file took too long");
      await driver.sendFile(to.reply, file, ending);
    }, { maxWaitMs: FILE_PATIENCE_MS, signal: ending }), this.signal);
  }
  /** Sends one HTML card, in its turn among the messages of the place. */
  async card(to, card, signal2) {
    const { driver } = this;
    if (!driver.sendCard) throw new DriverError("not_allowed", "This platform takes no card");
    const ending = AbortSignal.any([this.signal, signal2]);
    await this.#pace.run(to.place, () => patiently(async () => {
      if (ending.aborted) throw new DriverError("unavailable", "The card took too long");
      await driver.sendCard(to.reply, card, ending);
    }, { maxWaitMs: this.maxWaitMs, signal: ending }), this.signal);
  }
  /** A short notice of the kit. Returns the id of its last message. */
  async say(to, markdown, buttons = []) {
    const pieces = this.pieces(markdown);
    const key = randomUUID();
    let id2 = "";
    for (const [index, piece] of pieces.entries()) id2 = await this.send(to, piece, messageKey(key, index), index === pieces.length - 1 ? buttons : []);
    return { id: id2, piece: pieces.at(-1) ?? "" };
  }
  /** False when this platform or this message cannot be changed. */
  async edit(to, id2, text, buttons = []) {
    const { edit } = this.driver;
    if (!edit) return false;
    try {
      await this.#pace.run(to.place, () => patiently(() => edit.call(this.driver, to.reply, id2, { text, ...buttons.length ? { buttons } : {} }), { maxWaitMs: this.maxWaitMs, signal: this.signal }), this.signal);
      return true;
    } catch (error) {
      if (isDriverError(error, "not_allowed") || isDriverError(error, "platform_error") || isDriverError(error, "bad_request")) return false;
      throw error;
    }
  }
  #remember(key, id2) {
    this.#sent.set(key, id2);
    for (const oldest of this.#sent.keys()) {
      if (this.#sent.size <= REMEMBERED) break;
      this.#sent.delete(oldest);
    }
  }
};

// ../../packages/messaging-kit/src/live.ts
var MAX_FILES = 10;
var MAX_FILE_BYTES = 18 * 1024 * 1024;
var FILES_DEADLINE_MS = 45e3;
var TYPING_EVERY_MS = 4500;
var REMEMBERED2 = 500;
var STOP = /^\s*[/!]stop(?:@\w{1,64})?\s*$/i;
var NEW = /^\s*!new(?=\s|$)/i;
var Live = class {
  #options;
  #turns = /* @__PURE__ */ new Map();
  /** Events already handled. Timon knows its messages; a button or a `/stop` would count twice. */
  #handled = /* @__PURE__ */ new Set();
  #handling = /* @__PURE__ */ new Map();
  /** By conversation, the end of its last message: the next one waits for it. */
  #lines = /* @__PURE__ */ new Map();
  #held = /* @__PURE__ */ new Set();
  #voice;
  #open;
  #opened = new Promise((resolve) => {
    this.#open = resolve;
  });
  constructor(options) {
    this.#options = options;
  }
  async attach(driver) {
    const { prompts, text, sink, signal: signal2, paceMs, log } = this.#options;
    const voice = new Voice(driver, signal2, paceMs);
    this.#voice = voice;
    prompts.attach({
      voice,
      text,
      answer: (id2, choice2, sender) => sink.answer(id2, choice2, sender),
      isOwner: async (id2) => (await this.#options.access()).owner?.id === id2,
      mayTalk: async (event) => mayTalk(await this.#options.access(), event)
    }).catch(() => {
      log.warn("an earlier question kept its buttons");
    });
    this.#open();
  }
  /** Throws while the connection opens: Timon tries again. */
  get #speaking() {
    if (!this.#voice) throw new Error("The connection is still opening");
    return this.#voice;
  }
  // --- From the platform ------------------------------------------------------
  /** See `DriverSession.receive`. */
  receive(event) {
    if (event.kind === "card") return event.sender.isBot ? Promise.resolve() : this.#tap(event);
    if (event.sender.isBot || event.kind === "message" && !event.addressed || this.#handled.has(event.externalId)) return Promise.resolve();
    const known = this.#handling.get(event.externalId);
    if (known) return known;
    const handling = this.#handle(event).finally(() => {
      this.#handling.delete(event.externalId);
    });
    this.#handling.set(event.externalId, handling);
    return handling;
  }
  async #handle(event) {
    await this.#opened;
    try {
      await (event.kind === "action" ? this.#options.prompts.press(event) : this.#message(event));
    } catch (error) {
      if (codeOf(error) !== "invalid") throw error;
      this.#options.log.warn("a message Timon cannot take was skipped");
    }
    this.#handled.add(event.externalId);
    for (const oldest of this.#handled) {
      if (this.#handled.size <= REMEMBERED2) break;
      this.#handled.delete(oldest);
    }
  }
  /** A tap on a card: Timon alone says whether it counts. */
  async #tap({ externalId, card, sender, place }) {
    await this.#opened;
    if (!card) return;
    try {
      const result = await this.#options.sink.cardAction({
        externalId,
        cardId: card.id,
        data: card.data,
        place,
        sender: { id: sender.id, ...sender.name ? { name: sender.name } : {} }
      });
      return result.status;
    } catch (error) {
      if (codeOf(error) !== "invalid") throw error;
      this.#options.log.warn("a tap Timon cannot take was skipped");
      return "gone";
    }
  }
  async #message(event) {
    const { sink, prompts, text } = this.#options;
    const here = { reply: event.reply, place: event.place.id };
    const deadline = Date.now() + FILES_DEADLINE_MS;
    if (STOP.test(event.text)) {
      const dropped = await this.#takeBack(event);
      const stopped = await sink.stop(event.conversation, event.sender.id);
      await Promise.all(dropped.map(({ reply }) => this.#speaking.driver.react?.(reply, "stopped").catch(() => void 0)));
      if (stopped || dropped.length) return;
      if (mayTalk(await this.#options.access(), event)) {
        await this.#say(here, text("nothingToStop"));
        return;
      }
    }
    const held = { event, dropped: new AbortController() };
    this.#held.add(held);
    const handed = await this.#inTurn(event.conversation, () => this.#hand(held, deadline)).finally(() => {
      this.#held.delete(held);
    });
    if (!handed) return;
    const { result, skipped } = handed;
    if (skipped.length) await this.#say(here, text("filesSkipped", { names: skipped.join(", ") }));
    if (result?.status === "claimed") await this.#say(here, text("claimed"));
    else if (result?.status === "refused" && result.notify) await this.#say(here, text("requested"));
    else if (result?.status === "accepted") await prompts.answeredInWords(event).catch(() => void 0);
  }
  /** One at a time in a conversation, in the order they came. One that fails does not hold the others. */
  #inTurn(conversation, work) {
    const mine = (this.#lines.get(conversation) ?? Promise.resolve()).then(work);
    const line = mine.then(() => void 0, () => void 0).then(() => {
      if (this.#lines.get(conversation) === line) this.#lines.delete(conversation);
    });
    this.#lines.set(conversation, line);
    return mine;
  }
  /** What `/stop` takes back before Timon has it: the sender's own messages, anybody's for the owner. */
  async #takeBack({ conversation, sender, place }) {
    const earlier = [...this.#held].filter(({ event }) => event.conversation === conversation);
    if (!earlier.length) return [];
    const access = await this.#options.access();
    if (!mayTalk(access, { sender, place })) return [];
    const all = access.owner?.id === sender.id;
    const taken = earlier.filter((held) => (all || held.event.sender.id === sender.id) && this.#held.delete(held));
    for (const { dropped } of taken) dropped.abort();
    return taken.map(({ event }) => event);
  }
  /** Gives a message to Timon. Null: it was the answer to a question, or `/stop` took it back. */
  async #hand(held, deadline) {
    const { sink, prompts } = this.#options;
    const { event, dropped } = held;
    if (!this.#held.has(held) || await prompts.typed(event)) return null;
    const known = !event.files?.length || mayTalk(await this.#options.access(), event);
    const { attachments, skipped } = known ? await this.#download(event.files ?? [], deadline, dropped.signal) : { attachments: [], skipped: [] };
    if (dropped.signal.aborted) return null;
    const words = event.text.replace(NEW, "/new");
    if (known && !words.trim() && !attachments.length) return { skipped };
    if (!this.#held.delete(held)) return null;
    const result = await sink.message({
      externalId: event.externalId,
      text: words.trim() || attachments.length ? words : "(file)",
      conversationKey: event.conversation,
      sender: { id: event.sender.id, ...event.sender.name ? { name: event.sender.name } : {} },
      place: event.place,
      replyContext: { reply: event.reply, place: event.place.id, sender: event.sender.id, event: event.externalId },
      ...attachments.length ? { attachments } : {}
    });
    return { result, skipped };
  }
  async #say(to, words) {
    await this.#speaking.say(to, words).catch(() => {
      this.#options.log.warn("a notice could not be sent");
    });
  }
  async #download(files, deadline, dropped) {
    const attachments = [];
    const skipped = [];
    if (!files.length) return { attachments, skipped };
    const { driver } = this.#speaking;
    const signal2 = AbortSignal.any([this.#options.signal, dropped, AbortSignal.timeout(Math.max(0, deadline - Date.now()))]);
    const late = new Promise((resolve) => {
      if (signal2.aborted) resolve(null);
      else signal2.addEventListener("abort", () => resolve(null), { once: true });
    });
    let left = MAX_FILE_BYTES;
    for (const file of files) {
      const data = attachments.length < MAX_FILES && file.size <= left && driver.getFile ? await Promise.race([driver.getFile(file, signal2).catch(() => null), late]) : null;
      if (!data || data.byteLength > left) {
        skipped.push(file.name);
        continue;
      }
      left -= data.byteLength;
      attachments.push({ name: file.name, mime: file.mime, data });
    }
    return { attachments, skipped };
  }
  // --- From Timon -------------------------------------------------------------
  /** One piece or one file per step: Timon records it before it asks for the next. */
  async send(reply, signal2) {
    if (reply.attachments?.length) {
      await this.#opened;
      for (const { name, mime, data } of reply.attachments) await this.#speaking.file(turnOf(reply.replyContext), { name, mime, data }, signal2);
      return { done: true, checkpoint: null };
    }
    if (reply.card) {
      await this.#opened;
      await this.#speaking.card(turnOf(reply.replyContext), { ...reply.card, key: messageKey(reply.idempotencyKey, 0) }, signal2);
      return { done: true, checkpoint: null };
    }
    const pieces = this.#speaking.pieces(reply.text);
    const next = isCheckpoint(reply.checkpoint) ? reply.checkpoint.next : 0;
    const piece = pieces[next];
    if (piece === void 0) return { done: true, checkpoint: { next } };
    await this.#speaking.send(turnOf(reply.replyContext), piece, messageKey(reply.idempotencyKey, next));
    return { done: next + 1 >= pieces.length, checkpoint: { next: next + 1 } };
  }
  async accepted(context) {
    const turn = turnOf(context);
    await Promise.all([this.#react(turn, "seen"), this.#type(turn)]);
  }
  async progress({ replyContext, state }) {
    const { prompts, text } = this.#options;
    const turn = turnOf(replyContext);
    const seen = this.#turn(turn.key);
    if (state === "working") {
      seen.waiting = 0;
      await Promise.all([this.#type(turn), prompts.working(turn.key)]);
      return;
    }
    if (prompts.waiting(turn.key)) {
      seen.waiting = 0;
      return;
    }
    seen.waiting += 1;
    if (seen.waiting < 2 || seen.told) return;
    seen.told = true;
    await this.#say(turn, text("needsTimon"));
  }
  async finished(context, status) {
    const turn = turnOf(context);
    this.#turns.delete(turn.key);
    await this.#options.prompts.finished(turn.key);
    if (this.#speaking.driver.react) await this.#react(turn, status);
    else if (status === "failed") await this.#say(turn, this.#options.text("failed"));
  }
  ask(prompt) {
    return this.#options.prompts.ask(prompt, turnOf(prompt.replyContext));
  }
  async places(cursor) {
    return await this.#speaking.driver.places?.(cursor) ?? { places: [] };
  }
  async post({ placeId, text, idempotencyKey }) {
    let id2 = "";
    for (const [index, piece] of this.#speaking.pieces(text).entries()) id2 = await this.#speaking.send({ post: placeId }, piece, messageKey(idempotencyKey, index));
    return id2 ? { messageId: id2 } : {};
  }
  async #react(turn, state) {
    await this.#speaking.driver.react?.(turn.reply, state);
  }
  async #type(turn) {
    const seen = this.#turn(turn.key);
    if (Date.now() - seen.typedAt < TYPING_EVERY_MS) return;
    seen.typedAt = Date.now();
    await this.#speaking.driver.typing?.(turn.reply);
  }
  #turn(key) {
    const known = this.#turns.get(key);
    if (known) return known;
    const turn = { waiting: 0, told: false, typedAt: 0 };
    this.#turns.set(key, turn);
    for (const oldest of this.#turns.keys()) {
      if (this.#turns.size <= REMEMBERED2) break;
      this.#turns.delete(oldest);
    }
    return turn;
  }
};
function turnOf(context) {
  const { reply, place, sender, event } = context ?? {};
  if (typeof reply !== "object" || reply === null || typeof place !== "string" || typeof sender !== "string" || typeof event !== "string") throw new Error("The message to answer is unknown");
  return { reply, place, author: sender, key: event };
}
var isCheckpoint = (value) => typeof value === "object" && value !== null && !Array.isArray(value) && Number.isSafeInteger(value.next) && Number(value.next) >= 0;
var codeOf = (error) => error instanceof Error && "code" in error ? error.code : void 0;
function mayTalk(access, { sender, place }) {
  return access.owner?.id === sender.id || access.people.some((person) => person.id === sender.id && person.place.id === place.id) || place.kind === "group" && !access.refused.some((person) => person.id === sender.id && person.place.id === place.id) && access.places.some((open) => open.id === place.id && open.members === "everyone");
}

// ../../packages/messaging-kit/src/official.ts
import { createHash as createHash2 } from "node:crypto";
var ROUTE = "timon:route";
var MAX_ID = 256;
var MAX_FILE_BYTES2 = 18 * 1024 * 1024;
var within = (route, id2) => id2 === route.external ? id2 : `${route.external}/${id2}`;
var bounded = (id2) => id2.length <= MAX_ID ? id2 : `sha256:${createHash2("sha256").update(id2).digest("hex")}`;
function eventOfRoute(route, event, official) {
  return {
    ...event,
    externalId: bounded(`${route.external}/${event.externalId}`),
    conversation: bounded(within(route, event.conversation)),
    place: { ...event.place, id: bounded(within(route, event.place.id)), name: event.place.name || route.label },
    sender: { ...event.sender, id: bounded(official.senderIds === "route" ? `${route.external}/${event.sender.id}` : event.sender.id) },
    ...event.files ? { files: event.files.map((file) => ({ ...file, id: `${route.id} ${file.id}` })) } : {},
    reply: { ...event.reply, [ROUTE]: route.id }
  };
}
function officialDriver(client, official) {
  const target = ({ [ROUTE]: route = "", ...reply }) => ({ route, reply });
  const messageOf2 = (value) => {
    if (!isFields(value) || typeof value.message !== "string") throw new DriverError("platform_error", "The relay did not say what it sent");
    return value.message;
  };
  const content = (message2) => ({ text: message2.text, ...message2.buttons?.length ? { buttons: message2.buttons } : {} });
  return {
    text: "markdown",
    maxButtons: official.platform === "whatsapp" ? 10 : 25,
    async send(to, message2) {
      const { route, reply } = target(to);
      return messageOf2(await client.call(route, "send", { reply, ...content(message2) }, void 0, message2.key));
    },
    // A message sent on WhatsApp cannot be changed.
    ...official.platform === "whatsapp" ? {} : {
      async edit(to, id2, message2) {
        const { route, reply } = target(to);
        await client.call(route, "edit", { reply, message: id2, text: message2.text, buttons: message2.buttons ?? [] });
      }
    },
    async react(to, state) {
      const { route, reply } = target(to);
      await client.call(route, "react", { reply, state });
    },
    async typing(to) {
      const { route, reply } = target(to);
      await client.call(route, "typing", { reply });
    },
    /** One page is one page of one route: `<route>` or `<route> <its own cursor>`. */
    async places(cursor) {
      const [id2, inner] = cursor?.split(/ (.*)/s) ?? [];
      const { routes } = client;
      const at = id2 === void 0 ? 0 : routes.findIndex((route2) => route2.id === id2);
      const route = routes[at];
      if (!route) return { places: [] };
      const value = await client.call(route.id, "places", inner ? { cursor: inner } : {}).catch((error) => {
        if (isDriverError(error, "not_allowed")) return {};
        throw error;
      });
      const found = isFields(value) && Array.isArray(value.places) ? value.places.filter(isFields) : [];
      const more = isFields(value) && typeof value.cursor === "string" ? value.cursor : "";
      const next = more ? `${route.id} ${more}` : routes[at + 1]?.id;
      return {
        places: found.flatMap((place) => typeof place.id === "string" && place.id ? [{ id: bounded(within(route, place.id)), name: typeof place.name === "string" && place.name ? place.name : route.label, kind: place.kind === "direct" ? "direct" : "group" }] : []),
        ...next === void 0 ? {} : { cursor: next }
      };
    },
    async post(placeId, message2) {
      const route = client.routes.find(({ external }) => placeId === external || placeId.startsWith(`${external}/`));
      if (!route) throw new DriverError("not_linked", "This place is not linked any more");
      const place = placeId === route.external ? placeId : placeId.slice(route.external.length + 1);
      return messageOf2(await client.call(route.id, "post", { place, text: message2.text }));
    },
    async getFile(file, signal2) {
      const [route = "", id2 = ""] = file.id.split(/ (.*)/s);
      return client.getFile(route, id2, { maxBytes: MAX_FILE_BYTES2, signal: signal2 });
    },
    async sendFile(to, file, signal2) {
      const { route, reply } = target(to);
      await client.sendFile(route, reply, file, signal2);
    },
    close: () => client.close()
  };
}

// ../../packages/messaging-kit/src/prompts.ts
var CONFIRM = "!done";
var MAX_LABEL = 80;
var LONG_LABEL = 40;
var REMEMBERED3 = 200;
var shorten = (text, max) => text.length <= max ? text : `${text.slice(0, max - 1).replace(/[\ud800-\udbff]$/, "")}…`;
var oneLine = (text) => text.replace(/\s+/g, " ").trim();
var promptsKey = (connectionId) => `prompt/${connectionId}/`;
var Prompts = class {
  constructor(kv, connectionId) {
    this.kv = kv;
    this.connectionId = connectionId;
  }
  kv;
  connectionId;
  #open = /* @__PURE__ */ new Map();
  /** Over: a late press says nothing more. */
  #over = /* @__PURE__ */ new Set();
  #port;
  /** A listener opened. Questions of an earlier life of the daemon are gone from Timon: their buttons go too. */
  async attach(port) {
    this.#port = port;
    for (const { key, value } of await this.kv.list(this.#key(""))) {
      if (this.#open.has(key.slice(this.#key("").length))) continue;
      const { reply, place, message: message2 } = value;
      await port.voice.edit({ reply, place }, message2, port.voice.pieces(port.text("closed"))[0] ?? "").catch(() => false);
      await this.kv.del(key);
    }
  }
  async ask(prompt, turn) {
    const port = this.#port;
    if (!port) throw new Error("The connection is not open");
    const { voice, text } = port;
    const buttons = prompt.choices.length > 0 && prompt.choices.length < (voice.driver.maxButtons ?? 25) && (!prompt.multiple || voice.driver.edit !== void 0);
    const open = { prompt, turn, message: "", piece: "", buttons, picked: /* @__PURE__ */ new Set(), working: 0 };
    const listed = prompt.kind === "question" && (!buttons || prompt.choices.some(({ label, description }) => description || label.length > LONG_LABEL));
    const markdown = [
      prompt.text,
      ...listed ? [prompt.choices.map(({ label, description }, index) => `${index + 1}. **${oneLine(label)}**${description ? `: ${oneLine(description)}` : ""}`).join("\n")] : [],
      ...!buttons && prompt.choices.length ? [`_${text(prompt.multiple ? "typeNumbers" : "typeNumber")}_`] : [],
      ...prompt.freeText && prompt.choices.length ? [`_${text("ownWords")}_`] : []
    ].join("\n\n");
    this.#open.set(prompt.id, open);
    try {
      const said = await voice.say(turn, markdown, buttons ? this.#buttons(open, text) : []);
      open.message = said.id;
      open.piece = said.piece;
    } catch (error) {
      this.#open.delete(prompt.id);
      throw error;
    }
    if (!buttons || !voice.driver.edit) return;
    if (this.#open.get(prompt.id) !== open) await voice.edit(turn, open.message, open.piece);
    else {
      await this.kv.set(this.#key(prompt.id), { reply: turn.reply, place: turn.place, message: open.message });
    }
  }
  /** A button of a prompt was pressed. */
  async press(event) {
    const port = this.#port;
    const [id2 = "", choice2 = ""] = (event.action?.value ?? "").split(/:(.*)/s);
    if (!port || !id2 || this.#over.has(id2)) return;
    const { voice, text } = port;
    const open = this.#open.get(id2);
    if (open?.prompt.multiple && choice2 !== CONFIRM) {
      if (!open.prompt.choices.some((item) => item.id === choice2)) return;
      if (event.sender.id !== open.turn.author && !await port.isOwner(event.sender.id)) {
        await this.#notYours(event);
        return;
      }
      if (!open.picked.delete(choice2)) open.picked.add(choice2);
      await voice.edit(open.turn, open.message, open.piece, this.#buttons(open, text));
      return;
    }
    if (open?.prompt.multiple && open.picked.size === 0) return;
    const picked = open?.prompt.multiple ? [...open.picked] : [choice2];
    await this.#settleWith(await port.answer(id2, open?.prompt.multiple ? picked : choice2, event.sender.id), id2, picked, event);
  }
  /**
   * The numbers of a question shown without buttons. False: the message is
   * something else, a number from somebody the question is not for included.
   */
  async typed(event) {
    const port = this.#port;
    const open = [...this.#open.values()].find(({ prompt, buttons }) => !buttons && prompt.choices.length > 0 && prompt.conversationKey === event.conversation);
    if (!port || !open || !/^\s*\d{1,2}(?:\s*[,;\s]\s*\d{1,2})*\s*$/.test(event.text)) return false;
    const picked = [...new Set(event.text.match(/\d+/g))].map((number3) => open.prompt.choices[Number(number3) - 1]?.id);
    if (!picked.every((item) => item !== void 0) || picked.length > 1 && !open.prompt.multiple) return false;
    if (!await port.mayTalk(event)) return false;
    const outcome = await port.answer(open.prompt.id, open.prompt.multiple ? picked : picked[0], event.sender.id);
    if (outcome === "invalid" || outcome === "forbidden") return false;
    if (outcome === "gone" && event.sender.id !== open.turn.author && !await port.isOwner(event.sender.id)) {
      await this.#close(open, "settled");
      return false;
    }
    await this.#settleWith(outcome, open.prompt.id, picked, event);
    return true;
  }
  /** Someone who may answer wrote in their own words: Timon took them as the answer. */
  async answeredInWords(event) {
    if (event.text.trimStart().startsWith("/") || event.files?.length) return;
    for (const open of [...this.#open.values()]) {
      if (open.prompt.kind !== "question" || open.prompt.conversationKey !== event.conversation) continue;
      if (event.sender.id === open.turn.author || await this.#port?.isOwner(event.sender.id)) await this.#close(open, null);
    }
  }
  /** Whether a question of this turn waits in the chat. */
  waiting(turnKey) {
    return [...this.#open.values()].some(({ turn }) => turn.key === turnKey);
  }
  /** The agent is at work again: what it asked was settled in Timon. Twice, since the first look may be older than the question. */
  async working(turnKey) {
    for (const open of [...this.#open.values()]) if (open.turn.key === turnKey && ++open.working >= 2) await this.#close(open, "settled");
  }
  async finished(turnKey) {
    for (const open of [...this.#open.values()]) if (open.turn.key === turnKey) await this.#close(open, "settled");
  }
  async #settleWith(outcome, id2, picked, event) {
    const { voice, text } = this.#port;
    if (outcome === "invalid") return;
    if (outcome === "forbidden") {
      await this.#notYours(event);
      return;
    }
    const open = this.#open.get(id2);
    if (open) {
      await this.#close(open, outcome === "gone" ? "settled" : picked);
      return;
    }
    if (!await this.#port.mayTalk(event) || this.#over.has(id2)) return;
    this.#forget(id2);
    await voice.say({ reply: event.reply, place: event.place.id }, text("closed"));
  }
  async #notYours(event) {
    const { voice, text, mayTalk: mayTalk2 } = this.#port;
    if (await mayTalk2(event)) await voice.say({ reply: event.reply, place: event.place.id }, text("notYours"));
  }
  /** `how`: the choices that were taken, or that it was settled elsewhere, or nothing to add. */
  async #close(open, how) {
    const { prompt, turn } = open;
    const port = this.#port;
    if (!this.#open.delete(prompt.id) || !port) return;
    this.#forget(prompt.id);
    const { voice, text } = port;
    const labels = Array.isArray(how) ? prompt.choices.filter(({ id: id2 }) => how.includes(id2)).map((choice2) => `✓ ${this.#label(prompt, choice2, text)}`) : [];
    const note = how === "settled" ? text("settled") : labels.join(", ");
    if (open.message && open.buttons) {
      const [added = ""] = note ? voice.pieces(`**${note}**`) : [];
      const whole = added ? `${open.piece}

${added}` : open.piece;
      const { text: rendering } = voice.driver;
      const fits = rendering === "markdown" || whole.length <= rendering.limit;
      if (await voice.edit(turn, open.message, fits ? whole : added)) {
        await this.kv.del(this.#key(prompt.id));
        return;
      }
    }
    await this.kv.del(this.#key(prompt.id));
    if (how === "settled") await voice.say(turn, text("settled"));
  }
  #forget(id2) {
    this.#over.add(id2);
    for (const oldest of this.#over) {
      if (this.#over.size <= REMEMBERED3) break;
      this.#over.delete(oldest);
    }
  }
  #key(id2) {
    return `${promptsKey(this.connectionId)}${id2}`;
  }
  #label(prompt, choice2, text) {
    if (prompt.kind === "permission" && (choice2.id === "allow" || choice2.id === "deny")) return text(choice2.id);
    return oneLine(choice2.label);
  }
  #buttons({ prompt, picked }, text) {
    const buttons = prompt.choices.map((choice2) => ({
      id: choice2.id,
      value: `${prompt.id}:${choice2.id}`,
      label: shorten(`${picked.has(choice2.id) ? "✓ " : ""}${this.#label(prompt, choice2, text)}`, MAX_LABEL) || choice2.id
    }));
    return prompt.multiple ? [...buttons, { id: CONFIRM, value: `${prompt.id}:${CONFIRM}`, label: text("done") }] : buttons;
  }
};

// ../../packages/messaging-kit/src/relay/client.ts
var RELAY_TIMING = {
  firstDelayMs: 1e3,
  maxDelayMs: 3e5,
  stableMs: 6e4,
  handshakeMs: 15e3,
  requestMs: 35e3,
  fileMs: 125e3,
  patienceMs: 5e3,
  silenceMs: 6e4,
  answerMs: 15e3
};
var MAX_RUNNING = 24;
var NO_ROUTE = `r_${"A".repeat(22)}`;
var RelayClient = class {
  #options;
  #timing;
  #origin;
  #stop = new AbortController();
  #routes = /* @__PURE__ */ new Map();
  #waiting = /* @__PURE__ */ new Map();
  #handling = /* @__PURE__ */ new Map();
  #queue = [];
  #running = 0;
  #nextId = 1;
  #nextTransfer = 1;
  #online;
  #seeded = false;
  #whenOnline = signal();
  #loop;
  constructor(options) {
    this.#options = options;
    this.#timing = { ...RELAY_TIMING, ...options.timing };
    this.#origin = relayOrigin(options.url);
  }
  start() {
    this.#loop ??= this.#run();
  }
  /** Resolves once the socket is closed: nothing is received after that. */
  async close() {
    this.#stop.abort();
    for (const go of this.#queue.splice(0)) go();
    await this.#loop;
  }
  get online() {
    return this.#online !== void 0;
  }
  get routes() {
    return [...this.#routes.values()];
  }
  route(id2) {
    return this.#routes.get(id2);
  }
  /** Whether the relay carries this platform today. Undefined until it said so. */
  offers(platform) {
    return this.#online && this.#online.platforms[platform] === true;
  }
  // --- Requests -------------------------------------------------------------
  async startLink(platform) {
    const value = await this.#request({ t: "link.start", platform });
    const link = isFields(value) ? value : {};
    if (!isWebAddress(link.url) || typeof link.expiresAt !== "number" || typeof link.check !== "string" || !/^\d{6}$/.test(link.check)) throw new DriverError("platform_error", "The relay gave no link");
    return {
      url: link.url,
      check: link.check,
      expiresAt: link.expiresAt,
      ...isWebAddress(link.groupUrl) ? { groupUrl: link.groupUrl } : {},
      ...isWebAddress(link.directUrl) ? { directUrl: link.directUrl } : {},
      ...typeof link.code === "string" && link.code.length <= 64 ? { code: link.code } : {}
    };
  }
  async unlink(route) {
    try {
      await this.#request({ t: "unlink", route });
    } catch (error) {
      if (!isDriverError(error, "not_linked")) throw error;
    }
    this.#routes.delete(route);
  }
  /** Deletes everything the relay holds for this identity. The client is of no use after it. */
  async forget() {
    await this.#request({ t: "forget" });
    await this.close();
  }
  call(route, op, args, timeoutMs = this.#timing.requestMs, messageKey2) {
    return this.#request({ t: "call", route, op, args }, timeoutMs, messageKey2);
  }
  /** A whole file, in pieces. More than `maxBytes` is `too_large`. */
  async getFile(route, file, options) {
    const chunks = [];
    let offset = 0;
    for (; ; ) {
      if (options.signal.aborted) throw new DriverError("unavailable", "The file took too long");
      const value = await patiently(() => this.call(route, "file.get", { file, offset }, this.#timing.fileMs), { maxWaitMs: 2e4, signal: options.signal });
      if (!isFields(value) || typeof value.base64 !== "string") throw new DriverError("platform_error", "The relay sent no file");
      const data = Buffer.from(value.base64, "base64");
      offset += data.length;
      if (offset > options.maxBytes) throw new DriverError("too_large", "The file is too large");
      chunks.push(data);
      if (value.next === void 0) return Buffer.concat(chunks);
      if (value.next !== offset || data.length === 0) throw new DriverError("platform_error", "The relay sent a broken file");
    }
  }
  async sendFile(route, reply, file, signal2) {
    const transfer = `f${Date.now().toString(36)}-${this.#nextTransfer++}`;
    const data = Buffer.from(file.data.buffer, file.data.byteOffset, file.data.byteLength);
    let offset = 0;
    do {
      if (signal2?.aborted) throw new DriverError("unavailable", "The file took too long");
      const end = Math.min(offset + FILE_CHUNK_BYTES, data.length);
      const args = { reply, transfer, name: file.name, mime: file.mime, base64: data.toString("base64", offset, end), offset, last: end === data.length };
      await this.call(route, "file.send", args, this.#timing.fileMs);
      offset = end;
    } while (offset < data.length);
  }
  async #request(frame2, timeoutMs = this.#timing.requestMs, messageKey2) {
    await this.#turn();
    try {
      const { socket } = await this.#connection();
      if (frame2.t === "call" && this.#options.beforeCall) {
        const route = this.route(String(frame2.route));
        if (!route) throw new DriverError("not_linked", "This chat is no longer linked");
        await this.#options.beforeCall(route, String(frame2.op), messageKey2);
        if (socket !== this.#online?.socket || this.route(route.id) !== route) throw new DriverError("unavailable", "The connection changed");
      }
      const id2 = `q${this.#nextId++}`;
      const text = JSON.stringify({ ...frame2, id: id2 });
      if (Buffer.byteLength(text) > MAX_FRAME_BYTES) throw new DriverError("too_large", "The message is too large for the relay");
      return await this.#answer(id2, timeoutMs, () => socket.send(text));
    } finally {
      this.#running -= 1;
      this.#queue.shift()?.();
    }
  }
  #answer(id2, timeoutMs, send) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.#waiting.delete(id2);
        reject(new DriverError("unavailable", "The relay did not answer in time"));
      }, timeoutMs);
      this.#waiting.set(id2, { resolve, reject, timer });
      send();
    });
  }
  async #turn() {
    while (this.#running >= MAX_RUNNING && !this.#stop.signal.aborted) await new Promise((resolve) => {
      this.#queue.push(resolve);
    });
    this.#running += 1;
  }
  async #connection() {
    if (!this.#online && !this.#stop.signal.aborted) await Promise.race([this.#whenOnline.promise, sleep(this.#timing.patienceMs, this.#stop.signal)]);
    if (!this.#online) throw new DriverError("unavailable", "The relay cannot be reached");
    return this.#online;
  }
  // --- The connection -------------------------------------------------------
  async #run() {
    let failures = 0;
    while (!this.#stop.signal.aborted) {
      const { code, onlineMs, reason } = await this.#connect();
      if (this.#stop.signal.aborted) return;
      failures = onlineMs >= this.#timing.stableMs ? 1 : failures + 1;
      this.#options.onOffline?.(reason);
      await sleep(this.#delay(code, failures), this.#stop.signal);
    }
  }
  #delay(code, failures) {
    const { firstDelayMs, maxDelayMs } = this.#timing;
    const least = code === CLOSE.replaced || code === CLOSE.unauthorized ? maxDelayMs : code === CLOSE.tooManyRequests ? maxDelayMs / 5 : 0;
    const delay = Math.max(least, Math.min(maxDelayMs, firstDelayMs * 2 ** Math.min(failures - 1, 20)));
    return delay * (0.75 + Math.random() * 0.25);
  }
  /** One socket, from its opening to its end. */
  #connect() {
    return new Promise((resolve) => {
      const socket = new WebSocket(`${this.#origin.replace(/^http/, "ws")}/v1/connect`);
      let onlineAt = 0;
      let heardAt = Date.now();
      let watch;
      let over = false;
      const end = (code, reason) => {
        if (over) return;
        over = true;
        clearTimeout(handshake);
        clearInterval(watch);
        this.#stop.signal.removeEventListener("abort", stopped);
        this.#offline();
        if (socket.readyState <= WebSocket.OPEN) socket.close();
        resolve({ code, onlineMs: onlineAt ? Date.now() - onlineAt : 0, reason });
      };
      const stopped = () => end(1e3, "Closed");
      this.#stop.signal.addEventListener("abort", stopped, { once: true });
      const handshake = setTimeout(() => end(0, "The relay does not answer"), this.#timing.handshakeMs);
      socket.addEventListener("error", () => end(0, "The relay cannot be reached"));
      socket.addEventListener("close", ({ code }) => end(code, closeReason(code)));
      socket.addEventListener("message", ({ data }) => {
        if (over || typeof data !== "string") return;
        heardAt = Date.now();
        const frame2 = parseFrame(data);
        if (!frame2) return;
        if (frame2.t === "challenge") {
          if (onlineAt || frame2.relay !== this.#origin) {
            end(CLOSE.unauthorized, "The relay does not say it is the one at this address");
            return;
          }
          const { identity, client } = this.#options;
          socket.send(JSON.stringify({ t: "hello", v: 1, key: identity.key, sig: identity.sign(frame2.relay, frame2.nonce), client }));
        } else if (frame2.t === "ready") {
          if (onlineAt) return;
          clearTimeout(handshake);
          onlineAt = Date.now();
          watch = setInterval(() => {
            if (Date.now() - heardAt < this.#timing.silenceMs) return;
            this.#ping(socket).then((alive) => {
              if (!alive) end(0, "The relay stopped answering");
            });
          }, this.#timing.silenceMs);
          this.#ready(socket, frame2);
        } else if (onlineAt) this.#receive(socket, frame2);
      });
    });
  }
  /** The relay's own pings are answered below this API and cannot be seen from here. */
  async #ping(socket) {
    const id2 = `p${this.#nextId++}`;
    try {
      await this.#answer(id2, this.#timing.answerMs, () => socket.send(JSON.stringify({ t: "call", id: id2, route: NO_ROUTE, op: "typing", args: {} })));
      return true;
    } catch (error) {
      return isDriverError(error) && error.code !== "unavailable";
    }
  }
  #ready(socket, frame2) {
    const before = new Map(this.#routes);
    this.#routes.clear();
    for (const route of frame2.routes) this.#routes.set(route.id, route);
    this.#online = { socket, platforms: frame2.platforms };
    this.#whenOnline.resolve();
    this.#options.onOnline?.();
    if (this.#seeded) {
      for (const route of frame2.routes) if (!before.has(route.id)) this.#options.onRouteAdded?.(route);
      for (const route of before.values()) if (!this.#routes.has(route.id)) this.#options.onRouteRemoved?.(route, "app_removed");
    }
    this.#seeded = true;
  }
  #offline() {
    if (!this.#online) return;
    this.#online = void 0;
    this.#whenOnline = signal();
    for (const { reject, timer } of this.#waiting.values()) {
      clearTimeout(timer);
      reject(new DriverError("unavailable", "The connection to the relay was cut"));
    }
    this.#waiting.clear();
  }
  #receive(socket, frame2) {
    if (frame2.t === "result") {
      const waiting = this.#waiting.get(frame2.id);
      if (!waiting) return;
      this.#waiting.delete(frame2.id);
      clearTimeout(waiting.timer);
      if (frame2.ok) waiting.resolve(frame2.value);
      else waiting.reject(new DriverError(frame2.code, frame2.message, frame2.retryAfterMs));
    } else if (frame2.t === "route.added") {
      const moved = this.#routes.has(frame2.route.id);
      this.#routes.set(frame2.route.id, frame2.route);
      if (!moved) this.#options.onRouteAdded?.(frame2.route);
    } else if (frame2.t === "route.removed") {
      const route = this.#routes.get(frame2.route);
      this.#routes.delete(frame2.route);
      if (route) this.#options.onRouteRemoved?.(route, frame2.reason);
    } else if (frame2.t === "event") {
      const ack = () => {
        if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ t: "ack", id: frame2.id }));
      };
      const route = this.#routes.get(frame2.route);
      if (!frame2.event || !route) {
        ack();
        return;
      }
      this.#handle(route, frame2.event).then(ack, () => {
      });
    }
  }
  /** The same event sent again while it is being handled waits for that one. */
  #handle(route, event) {
    const key = `${route.id} ${event.externalId}`;
    const known = this.#handling.get(key);
    if (known) return known;
    const handling = this.#options.onEvent(route, event).finally(() => {
      this.#handling.delete(key);
    });
    this.#handling.set(key, handling);
    return handling;
  }
};
async function askRelay(options, timeoutMs = 8e3) {
  const found = {};
  let answered;
  const answer = new Promise((resolve) => {
    answered = resolve;
  });
  const client = new RelayClient({ ...options, onEvent: () => Promise.reject(new Error("Not listening")), onOnline: () => answered(true), onOffline: () => answered(false) });
  const timer = setTimeout(() => answered(false), timeoutMs);
  client.start();
  const online = await answer;
  if (online) for (const platform of PLATFORMS) found[platform] = client.offers(platform) === true;
  clearTimeout(timer);
  await client.close();
  return online ? found : null;
}
function signal() {
  let resolve;
  const promise = new Promise((done) => {
    resolve = done;
  });
  return { promise, resolve };
}
var isWebAddress = (value) => typeof value === "string" && value.length <= 2048 && /^https?:\/\//.test(value) && URL.canParse(value);
function closeReason(code) {
  if (code === CLOSE.replaced) return "Another Timon is connected to the relay with the same key";
  if (code === CLOSE.unauthorized) return "The relay refused the key of this connection";
  if (code === CLOSE.tooManyRequests) return "The relay asks to slow down";
  return "The connection to the relay was cut";
}

// ../../packages/messaging-kit/src/relay/identity.ts
import { createHash as createHash3, createPrivateKey, createPublicKey, generateKeyPairSync, sign } from "node:crypto";
function createIdentitySecret() {
  return generateKeyPairSync("ed25519").privateKey.export({ type: "pkcs8", format: "der" }).toString("base64url");
}
function openIdentity(secret) {
  let privateKey;
  try {
    privateKey = createPrivateKey({ key: Buffer.from(secret, "base64url"), type: "pkcs8", format: "der" });
  } catch {
    throw new Error("The relay key of this connection cannot be read");
  }
  const key = createPublicKey(privateKey).export({ format: "jwk" }).x ?? "";
  return {
    key,
    host: `h_${createHash3("sha256").update(Buffer.from(key, "base64url")).digest("hex").slice(0, 32)}`,
    sign: (relay, nonce) => sign(null, Buffer.from(`timon-relay-v1
${relay}
${nonce}`), privateKey).toString("base64url")
  };
}

// ../../packages/messaging-kit/src/routes.ts
var STATUS = {
  person_required: 403,
  not_found: 404,
  invalid: 400,
  bot_refused: 422,
  bot_unreachable: 502,
  host_closed: 409,
  bot_taken: 409,
  bot_other: 409,
  official_off: 409,
  relay_unreachable: 502,
  relay_busy: 429,
  failed: 500
};
var Refusal = class extends Error {
  constructor(reason, message2) {
    super(message2);
    this.reason = reason;
  }
  reason;
};
var IDENTIFY_MS = 15e3;
var MAX_SECRET = 8192;
var PROBE_VAULT = "0".repeat(16);
var AVAILABILITY_MS = 3e4;
function mountRoutes(messaging) {
  const { ctx, platform, vault, open } = messaging;
  const router = ctx.router();
  router.use((_req, res, next) => {
    const caller = ctx.caller();
    if (caller?.kind === "person") {
      next();
      return;
    }
    res.status(caller ? 403 : 401).json({ error: "A connection is set up by a signed-in person", reason: "person_required" });
  });
  const answer = (work) => (req, res, next) => {
    work(req).then((body2) => {
      res.json(body2 ?? { ok: true });
    }, next);
  };
  const mine = async (req) => {
    const connection = await ctx.connections.get(String(req.params.id)).catch(() => void 0);
    if (!connection || connection.transport !== messaging.transport) throw new Refusal("not_found", "No such connection");
    return { connection, config: parseConfig(platform, connection.config) };
  };
  const view = (connection) => {
    const { mode, bot: bot2 } = parseConfig(platform, connection.config);
    const { client, known = bot2 } = open.get(connection.id) ?? {};
    const official = platform.official;
    const offered = official && client?.offers(official.platform);
    return {
      id: connection.id,
      mode,
      bot: known ? { name: known.name, url: known.url ?? null } : null,
      relay: mode === "official" ? {
        online: offered === true,
        ...offered === false ? { off: true } : {},
        routes: (client?.routes ?? []).filter((route) => route.platform === official?.platform).map((route) => ({
          id: route.id,
          label: route.label || route.external
        }))
      } : null
    };
  };
  router.get("/connections", answer(async () => ({
    modes: { own: platform.own !== void 0, official: platform.official !== void 0 },
    connections: (await ctx.connections.list()).filter(({ transport }) => transport === messaging.transport).map(view)
  })));
  let asked;
  router.get("/official", answer(async () => {
    if (!asked || Date.now() - asked.at > AVAILABILITY_MS) asked = { at: Date.now(), answer: availability(messaging) };
    return { availability: await asked.answer };
  }));
  router.post("/connections", answer(async (req) => {
    const { mode, agent, secrets, config: config2, language } = body(req);
    if (typeof agent !== "string" || !agent || mode !== "own" && mode !== "official" || !platform[mode]) throw new Refusal("invalid", "Choose an agent and a mode");
    const base = { mode, vault: newVault(), language, own: config2 ?? {} };
    let values;
    let kept;
    if (mode === "official") {
      const relay = relayAddress(ctx);
      values = { [RELAY_KEY]: createIdentitySecret() };
      const found = await askRelay({ url: relay, identity: openIdentity(values[RELAY_KEY]), client: messaging.client });
      if (!found) throw new Refusal("relay_unreachable", "The Timon relay cannot be reached");
      if (!found[platform.official.platform]) throw new Refusal("official_off", "The Timon app is not available for this platform");
      kept = parse(messaging, { ...base, relay });
    } else {
      values = credentials(platform.own, secrets);
      kept = parse(messaging, { ...base, bot: { id: "?", name: "?" } });
      kept.bot = await identify(messaging, values, kept);
      const { id: id2 } = kept.bot;
      if ([...open.values()].some(({ bot: bot2 }) => bot2 === id2)) throw new Refusal("bot_taken", "Another connection already uses this bot");
    }
    await vault.write(kept.vault, values);
    try {
      const connection = await ctx.connections.create({ transport: messaging.transport, agent, config: asJson(kept) });
      return { connection: view(connection) };
    } catch (error) {
      await vault.erase(kept.vault, Object.keys(values));
      throw error;
    }
  }));
  router.patch("/connections/:id", answer(async (req) => {
    const { connection, config: config2 } = await mine(req);
    const { agent, enabled, secrets } = body(req);
    const patch = {
      ...typeof agent === "string" && agent ? { agent } : {},
      ...typeof enabled === "boolean" ? { enabled } : {}
    };
    if (secrets === void 0) return { connection: view(await ctx.connections.update(connection.id, patch)) };
    if (config2.mode !== "own") throw new Refusal("invalid", "This connection has no credentials to enter");
    const values = credentials(platform.own, secrets);
    const bot2 = await identify(messaging, values, config2);
    if (bot2.id !== config2.bot?.id) throw new Refusal("bot_other", "This is another bot");
    await vault.write(config2.vault, values);
    return { connection: view(await ctx.connections.update(connection.id, { ...patch, config: asJson({ ...config2, bot: bot2, renewed: Date.now() }) })) };
  }));
  router.delete("/connections/:id", answer(async (req) => {
    const { connection, config: config2 } = await mine(req);
    await ctx.connections.remove(connection.id);
    if (config2.mode === "official") {
      await messaging.farewell(config2);
      await platform.official?.forget?.(connection.id);
    } else await vault.erase(config2.vault, platform.own.secrets);
    for (const { key } of await ctx.storage.kv.list(promptsKey(connection.id))) await ctx.storage.kv.del(key);
  }));
  router.post("/connections/:id/link", answer(async (req) => {
    const { connection } = await mine(req);
    const client = open.get(connection.id)?.client;
    if (!client) throw new Refusal("relay_unreachable", "The connection to the relay is not open");
    const official = platform.official;
    const link = await client.startLink(official.platform);
    if (!official.validateLink) return link;
    if (!official.validateLink(link.url)) throw new Refusal("invalid", "The relay returned an invalid link");
    return { url: link.url, check: link.check, expiresAt: link.expiresAt };
  }));
  router.delete("/connections/:id/routes/:route", answer(async (req) => {
    const { connection } = await mine(req);
    const client = open.get(connection.id)?.client;
    if (!client) throw new Refusal("relay_unreachable", "The connection to the relay is not open");
    await client.unlink(String(req.params.route));
    await platform.official?.forget?.(connection.id, String(req.params.route));
  }));
  router.use((error, _req, res, _next) => {
    const { reason, message: message2 } = refusalOf(error);
    if (reason === "failed") ctx.log.error(`a settings request failed: ${message2}`);
    res.status(STATUS[reason]).json({ error: message2, reason });
  });
}
function refusalOf(error) {
  if (error instanceof Refusal) return error;
  if (isDriverError(error)) {
    const reason = error.code === "platform_off" ? "official_off" : error.code === "rate_limited" ? "relay_busy" : error.code === "unavailable" ? "relay_unreachable" : "failed";
    return { reason, message: error.message };
  }
  return { reason: "failed", message: messageOf(error) };
}
function body(req) {
  const value = req.body;
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Refusal("invalid", "Invalid request");
  return value;
}
function parse({ platform }, value) {
  try {
    return parseConfig(platform, value);
  } catch (error) {
    throw new Refusal("invalid", messageOf(error));
  }
}
function credentials(own2, value) {
  const given = typeof value === "object" && value !== null ? value : {};
  return Object.fromEntries(own2.secrets.map((name) => {
    const secret = given[name];
    if (typeof secret !== "string" || !secret.trim() || secret.length > MAX_SECRET) throw new Refusal("invalid", `Enter ${name}`);
    return [name, secret.trim()];
  }));
}
async function identify({ ctx, platform }, secrets, config2) {
  const scrub = scrubber(Object.values(secrets));
  const reach = networkOf(ctx);
  let closed = false;
  const fetch = async (...input) => {
    try {
      return await reach(...input);
    } catch (error) {
      closed ||= error instanceof Error && error.name === "PluginPolicyError";
      throw error;
    }
  };
  try {
    return await platform.own.identify({ secrets, config: config2.own, fetch, signal: AbortSignal.timeout(IDENTIFY_MS) });
  } catch (error) {
    if (closed) throw new Refusal("host_closed", "Timon does not let this plugin reach the platform yet");
    const refused2 = isDriverError(error, "not_allowed") || isDriverError(error, "bad_request");
    throw new Refusal(refused2 ? "bot_refused" : "bot_unreachable", scrub(messageOf(error)));
  }
}
async function availability({ ctx, platform, vault, client }) {
  if (!platform.official) return "none";
  let relay;
  try {
    relay = relayOrigin(relayAddress(ctx));
  } catch {
    return "unreachable";
  }
  let key = (await vault.read(PROBE_VAULT, [RELAY_KEY]).catch(() => null))?.[RELAY_KEY];
  if (!key) {
    key = createIdentitySecret();
    await vault.write(PROBE_VAULT, { [RELAY_KEY]: key });
  }
  const found = await askRelay({ url: relay, identity: openIdentity(key), client });
  if (!found) return "unreachable";
  return found[platform.official.platform] ? "available" : "off";
}

// ../../packages/messaging-kit/src/plugin.ts
var TRANSPORT = { name: "chat", version: 1 };
var FAREWELL_EVERY_MS = 36e5;
var FAREWELL = "farewell/";
function installMessaging(ctx, platform, options = {}) {
  const vault = new Vault(ctx.storage.secrets);
  const open = /* @__PURE__ */ new Map();
  const prompts = /* @__PURE__ */ new Map();
  const shared = { ctx, platform, options, vault, open, reading: /* @__PURE__ */ new Set(), transport: `${ctx.id}:${TRANSPORT.name}@${TRANSPORT.version}`, client: `timon/${ctx.version}` };
  const messaging = { ...shared, farewell: platform.official ? farewells(shared) : async () => void 0 };
  const promptsOf = (id2) => {
    const known = prompts.get(id2) ?? new Prompts(ctx.storage.kv, id2);
    prompts.set(id2, known);
    return known;
  };
  const liveOf = (context) => {
    const connection = open.get(context.connection.id);
    if (!connection) throw new Error("The connection is not open yet");
    return connection.live;
  };
  ctx.transports.register({
    ...TRANSPORT,
    configSchema: { parse: (value) => JSON.parse(JSON.stringify(parseConfig(platform, value))) },
    listen: (context, sink) => listen(messaging, context, sink, promptsOf(context.connection.id)),
    sendsAttachments: true,
    ...platform.cards ? { cards: platform.cards } : {},
    send: (context, reply) => liveOf(context).send(reply, context.signal),
    onAccepted: (context, target) => liveOf(context).accepted(target.replyContext),
    onProgress: (context, progress) => liveOf(context).progress(progress),
    onFinished: (context, result) => liveOf(context).finished(result.replyContext, result.status),
    onQuestion: (context, prompt) => liveOf(context).ask(prompt),
    places: (context, { cursor }) => liveOf(context).places(cursor),
    post: (context, post) => liveOf(context).post(post)
  });
  mountRoutes(messaging);
  return messaging;
}
async function listen(messaging, context, sink, prompts) {
  const { ctx, platform, open, reading, options } = messaging;
  const { connection } = context;
  const asOwner = AsyncLocalStorage.snapshot();
  const config2 = parseConfig(platform, connection.config);
  const bot2 = config2.bot?.id;
  const secrets = await messaging.vault.read(config2.vault, config2.mode === "official" ? [RELAY_KEY] : platform.own?.secrets ?? []);
  if (bot2 !== void 0 && reading.has(bot2)) throw new Error("Another connection already uses this bot");
  if (bot2 !== void 0) reading.add(bot2);
  const release = () => {
    if (bot2 !== void 0) reading.delete(bot2);
  };
  const scrub = scrubber(Object.values(secrets));
  const closing = new AbortController();
  const tell = (state, reason) => {
    try {
      sink.status(state, reason === void 0 ? void 0 : scrub(reason));
    } catch {
    }
  };
  const live = new Live({
    sink,
    prompts,
    log: ctx.log,
    text: chatTexts(config2.language),
    signal: closing.signal,
    access: () => asOwner(() => ctx.connections.access(connection.id)),
    ...options.paceMs === void 0 ? {} : { paceMs: options.paceMs }
  });
  const entry = { live, bot: bot2 };
  open.set(connection.id, entry);
  const session = {
    signal: closing.signal,
    config: config2.own,
    secrets,
    fetch: networkOf(ctx),
    log: ctx.log,
    online: () => tell("online"),
    known: (identity) => {
      if (identity.id === bot2) entry.known = identity;
    },
    connecting: (reason) => tell("connecting", reason),
    failed: (error) => tell("error", messageOf(error)),
    receive: (event) => asOwner(() => live.receive(event))
  };
  tell("connecting");
  let driver;
  try {
    driver = config2.mode === "official" ? openOfficial(messaging, connection.id, config2, secrets[RELAY_KEY] ?? "", session, sink, entry) : await platform.own.open(session);
    await live.attach(driver);
  } catch (error) {
    closing.abort();
    if (open.get(connection.id) === entry) open.delete(connection.id);
    release();
    throw new Error(scrub(messageOf(error)));
  }
  return async () => {
    closing.abort();
    if (open.get(connection.id) === entry) open.delete(connection.id);
    try {
      await driver.close();
    } finally {
      release();
    }
  };
}
function openOfficial(messaging, id2, config2, key, session, sink, entry) {
  const official = messaging.platform.official;
  const client = new RelayClient({
    url: config2.relay,
    identity: openIdentity(key),
    client: messaging.client,
    ...messaging.options.relayTiming ? { timing: messaging.options.relayTiming } : {},
    async onEvent(route, event) {
      if (route.platform !== official.platform || !client.offers(official.platform)) return;
      if (official.accept && !await official.accept(id2, route, event)) return;
      await session.receive(eventOfRoute(route, event, official));
    },
    async beforeCall(route, op, messageKey2) {
      if (route.platform !== official.platform || !client.offers(official.platform)) throw new DriverError("platform_off", "The Timon app is switched off for this platform");
      await official.beforeCall?.(id2, route, op, messageKey2);
    },
    onRouteRemoved: (route) => {
      void official.forget?.(id2, route.id).catch(() => messaging.ctx.log.warn("Could not clear the chat state"));
    },
    onOnline: () => {
      if (client.offers(official.platform)) session.online();
      else session.connecting("The Timon app is switched off for this platform");
    },
    onOffline: (reason) => session.connecting(reason),
    onRouteAdded: (route) => {
      if (route.platform !== official.platform || !client.offers(official.platform)) return;
      const owner = official.ownerOf(route);
      if (owner) sink.claimOwner({ ...owner, ...owner.name ?? route.label ? { name: owner.name ?? route.label } : {} }).catch(() => void 0);
    }
  });
  entry.client = client;
  client.start();
  return officialDriver(client, official);
}
function farewells({ ctx, vault, options, client: introduction }) {
  const stop = new AbortController();
  const round = async () => {
    for (const { key, value } of await ctx.storage.kv.list(FAREWELL)) {
      if (stop.signal.aborted) return;
      const name = key.slice(FAREWELL.length);
      const { relay } = value;
      const secrets = await vault.read(name, [RELAY_KEY]).catch(() => null);
      if (secrets) {
        const client = new RelayClient({ url: relay, identity: openIdentity(secrets[RELAY_KEY]), client: introduction, onEvent: async () => void 0, ...options.relayTiming ? { timing: options.relayTiming } : {} });
        client.start();
        try {
          await client.forget();
        } catch {
          await client.close();
          continue;
        }
        await vault.erase(name, [RELAY_KEY]);
      }
      await ctx.storage.kv.del(key);
    }
  };
  let running = Promise.resolve();
  const start = () => {
    running = running.then(round).catch(() => {
      ctx.log.warn("the relay could not be told about a removed connection yet");
    });
  };
  ctx.effect(() => {
    const timer = setInterval(start, FAREWELL_EVERY_MS);
    timer.unref();
    start();
    return async () => {
      stop.abort();
      clearInterval(timer);
      await running;
    };
  });
  return async ({ vault: name, relay }) => {
    await ctx.storage.kv.set(`${FAREWELL}${name}`, { relay });
    start();
  };
}

// ../../packages/messaging-kit/src/dialects.ts
var escapeMarkdown = (value) => value.replace(/[\\*_~`|<>[\]]/g, "\\$&").replace(/^([ \t]{0,8})([#+-])/gm, "$1\\$2").replace(/^([ \t]{0,8}\d{1,9})(?=[.)])/gm, "$1\\");
var discordDialect = {
  text: escapeMarkdown,
  strong: (value) => `**${value}**`,
  emphasis: (value) => `*${value}*`,
  strike: (value) => `~~${value}~~`,
  code: (value) => value.includes("`") ? `\`\` ${value.replaceAll("``", "`​`")} \`\`` : `\`${value}\``,
  codeBlock: (value, language) => `\`\`\`${language}
${value.replaceAll("```", "`​``")}
\`\`\``,
  link: (label, href) => {
    if (label === escapeMarkdown(href)) return `<${href}>`;
    const line = label.replaceAll("\n", " ");
    return /https?:\/\//i.test(line) ? `${line} (<${href}>)` : `[${line}](<${href}>)`;
  },
  heading: (value, level) => level <= 3 ? `${"#".repeat(level)} ${value}` : `**${value}**`,
  quote: (value) => `> ${value.replaceAll("\n", "\n> ")}`,
  item: (value, marker, depth) => `${"  ".repeat(depth)}${marker && `${marker === "•" ? "-" : marker} `}${value}`
};

// src/gateway.ts
import { createHash as createHash4 } from "node:crypto";

// ../../orchestrator/node_modules/zod/v4/core/util.js
function jsonStringifyReplacer(_, value) {
  if (typeof value === "bigint")
    return value.toString();
  return value;
}
var Cached = class {
  constructor(getter) {
    this._getter = getter;
    this._value = void 0;
  }
  get value() {
    const getter = this._getter;
    if (getter !== void 0) {
      this._value = getter();
      this._getter = void 0;
    }
    return this._value;
  }
};
function cached(getter) {
  return new Cached(getter);
}
function nullish(input) {
  return input === null || input === void 0;
}
function cleanRegex(source) {
  const start = source.startsWith("^") ? 1 : 0;
  const end = source.endsWith("$") ? source.length - 1 : source.length;
  return source.slice(start, end);
}
function assignProp(target, prop, value) {
  Object.defineProperty(target, prop, {
    value,
    writable: true,
    enumerable: true,
    configurable: true
  });
}
var captureStackTrace = "captureStackTrace" in Error ? Error.captureStackTrace : (..._args) => {
};
function isObject2(data) {
  return typeof data === "object" && data !== null && !Array.isArray(data);
}
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function clone(inst, def, params) {
  const cl = new inst._zod.constr(def ?? inst._zod.def);
  if (!def || params?.parent)
    cl._zod.parent = inst;
  return cl;
}
function normalizeParams(_params) {
  const params = _params;
  if (!params)
    return {};
  if (typeof params === "string")
    return { error: () => params };
  if (params?.message !== void 0) {
    if (params?.error !== void 0)
      throw new Error("Cannot specify both `message` and `error` params");
    params.error = params.message;
  }
  delete params.message;
  if (typeof params.error === "string")
    return { ...params, error: () => params.error };
  return params;
}
function optionalKeys(shape) {
  return Object.keys(shape).filter((k) => {
    return shape[k]._zod.optin !== void 0 && shape[k]._zod.optout === "optional";
  });
}
var NUMBER_FORMAT_RANGES = /* @__PURE__ */ (() => ({
  safeint: [Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER],
  int32: [-2147483648, 2147483647],
  uint32: [0, 4294967295],
  float32: [-34028234663852886e22, 34028234663852886e22],
  float64: [-Number.MAX_VALUE, Number.MAX_VALUE]
}))();
function aborted(x, startIndex = 0) {
  if (x.aborted === true)
    return true;
  for (let i = startIndex; i < x.issues.length; i++) {
    if (x.issues[i]?.continue !== true) {
      return true;
    }
  }
  return false;
}
function explicitlyAborted(x, startIndex = 0) {
  if (x.aborted === true)
    return true;
  for (let i = startIndex; i < x.issues.length; i++) {
    if (x.issues[i]?.continue === false) {
      return true;
    }
  }
  return false;
}
function prefixIssues(path, issues) {
  return issues.map((iss) => {
    var _a2;
    (_a2 = iss).path ?? (_a2.path = []);
    iss.path.unshift(path);
    return iss;
  });
}
function unwrapMessage(message2) {
  return typeof message2 === "string" ? message2 : message2?.message;
}
function sizeCaps(defChecks) {
  const caps = [];
  for (const ch of defChecks ?? []) {
    const d = ch._zod.def;
    if (!/_(length|size)$|_equals$/.test(d.check))
      break;
    const max = d.maximum ?? d.length ?? d.size;
    if (max >= 0)
      caps.push([max, ch]);
  }
  return caps;
}
function attachSchema(issues, start, inst) {
  var _a2;
  for (let i = start; i < issues.length; i++) {
    (_a2 = issues[i]).schema ?? (_a2.schema = inst);
  }
}
function finalizeIssue(iss, ctx, config2) {
  var _a2;
  const traits = iss.inst?._zod?.traits;
  if (traits?.has("$ZodType")) {
    if (traits.has("$ZodCheck"))
      (_a2 = iss).schema ?? (_a2.schema = iss.inst);
    else
      iss.schema = iss.inst;
  }
  const schemaError = iss.schema !== iss.inst ? iss.schema?._zod.def?.error : void 0;
  const message2 = iss.message ? iss.message : unwrapMessage(iss.inst?._zod.def?.error?.(iss)) ?? unwrapMessage(schemaError?.(iss)) ?? unwrapMessage(ctx?.error?.(iss)) ?? unwrapMessage(config2.customError?.(iss)) ?? unwrapMessage(config2.localeError?.(iss)) ?? "Invalid input";
  const full = {};
  for (const k of Object.keys(iss)) {
    if (k === "inst" || k === "schema" || k === "continue" || k === "input" || k === "__proto__")
      continue;
    full[k] = iss[k];
  }
  full.path ?? (full.path = []);
  full.message = message2;
  if (ctx?.reportInput) {
    full.input = iss.input;
  }
  return full;
}
var highSurrogate = /[\uD800-\uDBFF]/;
function codePointLength(str) {
  const units = str.length;
  if (!highSurrogate.test(str))
    return units;
  let count = units;
  for (let i = 0; i < units - 1; i++) {
    if ((str.charCodeAt(i) & 64512) === 55296 && (str.charCodeAt(i + 1) & 64512) === 56320) {
      count--;
      i++;
    }
  }
  return count;
}
function getLengthableOrigin(input) {
  if (Array.isArray(input))
    return "array";
  if (typeof input === "string")
    return "string";
  return "unknown";
}
function members(proto, table) {
  for (const key in table) {
    const desc = Object.getOwnPropertyDescriptor(table, key);
    if (desc.get)
      Object.defineProperty(proto, key, { ...desc, enumerable: false });
    else
      defineBound(proto, key, desc.value);
  }
}
function own(inst, key, value, enumerable = true) {
  Object.defineProperty(inst, key, { configurable: true, writable: true, enumerable, value });
  return value;
}
function hide(inst, key, value) {
  return own(inst, key, value, false);
}
function defineBound(proto, key, fn) {
  Object.defineProperty(proto, key, {
    configurable: true,
    get() {
      return this == null ? fn : own(this, key, fn.bind(this));
    },
    set(value) {
      own(this, key, value);
    }
  });
}
function claim(inst, sentinel) {
  const proto = Object.getPrototypeOf(inst);
  return sentinel in proto ? void 0 : proto;
}
var installing;
var broke = false;
var breaker = {
  configurable: true,
  get() {
    broke = true;
    return void 0;
  }
};
function defineLazyInternal(inst, key, compute) {
  const proto = Object.getPrototypeOf(inst._zod);
  if (key in proto && installing !== inst._zod) {
    installing = void 0;
    return;
  }
  installing = inst._zod;
  Object.defineProperty(proto, key, {
    configurable: true,
    get() {
      Object.defineProperty(this, key, breaker);
      const outer = broke;
      broke = false;
      try {
        const value = compute(this);
        if (broke)
          delete this[key];
        else
          Object.defineProperty(this, key, { configurable: true, writable: true, value });
        broke = broke || outer;
        return value;
      } catch (err) {
        delete this[key];
        broke = broke || outer;
        throw err;
      }
    },
    set(value) {
      Object.defineProperty(this, key, { configurable: true, writable: true, value });
    }
  });
}
function installLazyProp(inst, key, make, enumerable) {
  const proto = claim(inst, key);
  if (!proto)
    return;
  Object.defineProperty(proto, key, {
    configurable: true,
    get() {
      const desc = { configurable: true, writable: true, enumerable, value: void 0 };
      Object.defineProperty(this, key, desc);
      desc.value = make(this);
      Object.defineProperty(this, key, desc);
      return desc.value;
    },
    set(value) {
      Object.defineProperty(this, key, { configurable: true, writable: true, enumerable, value });
    }
  });
}

// ../../orchestrator/node_modules/zod/v4/core/core.js
var _a;
var _zodDesc = { value: void 0, enumerable: false };
var _E = "captureStackTrace" in Error ? Error : null;
function newError(Definition) {
  const E = _E;
  if (E) {
    const saved = E.stackTraceLimit;
    if (typeof saved === "number") {
      try {
        E.stackTraceLimit = 0;
      } catch {
        _E = null;
        return new Definition();
      }
      try {
        return new Definition();
      } finally {
        E.stackTraceLimit = saved;
      }
    }
  }
  return new Definition();
}
// @__NO_SIDE_EFFECTS__
function $constructor(name, initializer2, proto, params) {
  const zodProto = {};
  function Internals(def) {
    this.def = def;
    this.constr = _;
    this.traits = /* @__PURE__ */ new Set();
  }
  Internals.prototype = zodProto;
  const protoMembers = proto;
  const initialized = protoMembers && /* @__PURE__ */ new WeakSet();
  function init(inst, def) {
    if (!inst._zod) {
      _zodDesc.value = new Internals(def);
      try {
        Object.defineProperty(inst, "_zod", _zodDesc);
      } finally {
        _zodDesc.value = void 0;
      }
    } else if (inst._zod.traits.has(name)) {
      return;
    }
    inst._zod.traits.add(name);
    initializer2(inst, def);
    if (initialized) {
      const own2 = Object.getPrototypeOf(inst);
      const ctorProto = inst._zod.constr.prototype;
      let up = own2;
      while (up && up !== ctorProto)
        up = Object.getPrototypeOf(up);
      const target = up ?? own2;
      if (!initialized.has(target)) {
        initialized.add(target);
        members(target, protoMembers);
      }
    }
    const proto2 = _.prototype;
    for (const k in proto2) {
      if (!Object.prototype.hasOwnProperty.call(proto2, k))
        continue;
      if (!(k in inst)) {
        inst[k] = proto2[k].bind(inst);
      }
    }
  }
  const Parent = params?.Parent ?? Object;
  class Definition extends Parent {
  }
  Object.defineProperty(Definition, "name", { value: name });
  function _(def) {
    const inst = params?.Parent ? newError(Definition) : this;
    init(inst, def);
    const deferred = inst._zod.deferred;
    if (deferred) {
      for (const fn of deferred) {
        fn();
      }
      inst._zod.deferred = void 0;
    }
    const pp = globalThis.__zod_globalConfig?.postProcessor;
    if (pp)
      pp(inst);
    return inst;
  }
  Object.defineProperty(_, "init", { value: init });
  Object.defineProperty(_, Symbol.hasInstance, {
    value: (inst) => {
      if (params?.Parent && inst instanceof params.Parent)
        return true;
      return inst?._zod?.traits?.has(name);
    }
  });
  Object.defineProperty(_, "name", { value: name });
  return _;
}
var $ZodAsyncError = class extends Error {
  constructor() {
    super(`Encountered Promise during synchronous parse. Use .parseAsync() instead.`);
  }
};
(_a = globalThis).__zod_globalConfig ?? (_a.__zod_globalConfig = {});
var globalConfig = globalThis.__zod_globalConfig;
function config(newConfig) {
  if (newConfig)
    Object.assign(globalConfig, newConfig);
  return globalConfig;
}

// ../../orchestrator/node_modules/zod/v4/core/errors.js
function _getMessage() {
  const internals = this._zod;
  internals.message ?? (internals.message = JSON.stringify(internals.def, jsonStringifyReplacer, 2));
  return internals.message;
}
function _setMessage(value) {
  this._zod.message = value;
}
var _messageDesc = {
  get: _getMessage,
  set: _setMessage,
  enumerable: true,
  configurable: true
};
var _issuesDesc = { value: void 0, enumerable: false };
var _installedToString = /* @__PURE__ */ new WeakSet([Object.prototype, Error.prototype]);
var initializer = (inst, def) => {
  inst.name = "$ZodError";
  _issuesDesc.value = def;
  Object.defineProperty(inst, "issues", _issuesDesc);
  _issuesDesc.value = void 0;
  Object.defineProperty(inst, "message", _messageDesc);
  const proto = Object.getPrototypeOf(inst);
  if (!_installedToString.has(proto)) {
    _installedToString.add(proto);
    Object.defineProperty(proto, "toString", {
      configurable: true,
      enumerable: false,
      get() {
        const value = () => this.message;
        Object.defineProperty(this, "toString", { value, configurable: true, writable: true });
        return value;
      },
      set(value) {
        Object.defineProperty(this, "toString", { value, configurable: true, writable: true });
      }
    });
  }
};
var $ZodError = $constructor("$ZodError", initializer);
var $ZodRealError = $constructor("$ZodError", initializer, void 0, {
  Parent: Error
});

// ../../orchestrator/node_modules/zod/v4/core/parse.js
var _parse = (_Err) => {
  const fn = (schema, value, _ctx, _params) => {
    const ctx = _ctx ? { ..._ctx, async: false } : { async: false };
    const result = schema._zod.run({ value, issues: [] }, ctx);
    if (result instanceof Promise) {
      throw new $ZodAsyncError();
    }
    if (result.issues.length) {
      const e = new (_params?.Err ?? _Err)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())));
      captureStackTrace(e, _params?.callee ?? fn);
      throw e;
    }
    return result.value;
  };
  return fn;
};
var parse2 = /* @__PURE__ */ _parse($ZodRealError);
var _parseAsync = (_Err) => {
  const fn = async (schema, value, _ctx, params) => {
    const ctx = _ctx ? { ..._ctx, async: true } : { async: true };
    let result = schema._zod.run({ value, issues: [] }, ctx);
    if (result instanceof Promise)
      result = await result;
    if (result.issues.length) {
      const e = new (params?.Err ?? _Err)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())));
      captureStackTrace(e, params?.callee ?? fn);
      throw e;
    }
    return result.value;
  };
  return fn;
};
var parseAsync = /* @__PURE__ */ _parseAsync($ZodRealError);
var _safeParse = (_Err) => (schema, value, _ctx) => {
  const ctx = _ctx ? { ..._ctx, async: false } : { async: false };
  const result = schema._zod.run({ value, issues: [] }, ctx);
  if (result instanceof Promise) {
    throw new $ZodAsyncError();
  }
  return result.issues.length ? failure(_Err, result.issues, ctx) : { success: true, data: result.value };
};
var safeParse = /* @__PURE__ */ _safeParse($ZodRealError);
function failure(Err, issues, ctx) {
  let error;
  return {
    success: false,
    get error() {
      if (!error) {
        error = new Err(issues.map((iss) => finalizeIssue(iss, ctx, config())));
        issues = void 0;
        ctx = void 0;
      }
      return error;
    },
    set error(e) {
      error = e;
      issues = void 0;
      ctx = void 0;
    }
  };
}
var _safeParseAsync = (_Err) => async (schema, value, _ctx) => {
  const ctx = _ctx ? { ..._ctx, async: true } : { async: true };
  let result = schema._zod.run({ value, issues: [] }, ctx);
  if (result instanceof Promise)
    result = await result;
  return result.issues.length ? failure(_Err, result.issues, ctx) : { success: true, data: result.value };
};
var safeParseAsync = /* @__PURE__ */ _safeParseAsync($ZodRealError);

// ../../orchestrator/node_modules/zod/v4/core/regexes.js
var anyString = /^[\s\S]{0,}$/;
var number = /^-?\d+(?:\.\d+)?$/;
var boolean = /^(?:true|false)$/i;

// ../../orchestrator/node_modules/zod/v4/core/checks.js
var $ZodCheck = /* @__PURE__ */ $constructor("$ZodCheck", (inst, def) => {
  var _a2;
  inst._zod ?? (inst._zod = {});
  inst._zod.def = def;
  (_a2 = inst._zod).onattach ?? (_a2.onattach = []);
});
var _whenHasLength = (payload) => {
  const val = payload.value;
  return !nullish(val) && val.length !== void 0;
};
var numericOriginMap = {
  number: "number",
  bigint: "bigint",
  object: "date"
};
var $ZodCheckLessThan = /* @__PURE__ */ $constructor("$ZodCheckLessThan", (inst, def) => {
  $ZodCheck.init(inst, def);
  const origin = numericOriginMap[typeof def.value];
  inst._zod.check = (payload) => {
    if (def.inclusive ? payload.value <= def.value : payload.value < def.value) {
      return;
    }
    payload.issues.push({
      origin: numericOriginMap[typeof payload.value] ?? origin,
      code: "too_big",
      maximum: typeof def.value === "object" ? def.value.getTime() : def.value,
      input: payload.value,
      inclusive: def.inclusive,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckGreaterThan = /* @__PURE__ */ $constructor("$ZodCheckGreaterThan", (inst, def) => {
  $ZodCheck.init(inst, def);
  const origin = numericOriginMap[typeof def.value];
  inst._zod.check = (payload) => {
    if (def.inclusive ? payload.value >= def.value : payload.value > def.value) {
      return;
    }
    payload.issues.push({
      origin: numericOriginMap[typeof payload.value] ?? origin,
      code: "too_small",
      minimum: typeof def.value === "object" ? def.value.getTime() : def.value,
      input: payload.value,
      inclusive: def.inclusive,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckNumberFormat = /* @__PURE__ */ $constructor("$ZodCheckNumberFormat", (inst, def) => {
  $ZodCheck.init(inst, def);
  def.format = def.format || "float64";
  const isInt = def.format?.includes("int");
  const origin = isInt ? "int" : "number";
  const [minimum, maximum] = NUMBER_FORMAT_RANGES[def.format];
  inst._zod.check = (payload) => {
    const input = payload.value;
    if (isInt) {
      if (!Number.isInteger(input)) {
        payload.issues.push({
          expected: origin,
          format: def.format,
          code: "invalid_type",
          continue: false,
          input,
          inst
        });
        return;
      }
      if (!Number.isSafeInteger(input)) {
        if (input > 0) {
          payload.issues.push({
            input,
            code: "too_big",
            maximum: Number.MAX_SAFE_INTEGER,
            note: "Integers must be within the safe integer range.",
            inst,
            origin,
            inclusive: true,
            continue: !def.abort
          });
        } else {
          payload.issues.push({
            input,
            code: "too_small",
            minimum: Number.MIN_SAFE_INTEGER,
            note: "Integers must be within the safe integer range.",
            inst,
            origin,
            inclusive: true,
            continue: !def.abort
          });
        }
        return;
      }
    }
    if (input < minimum) {
      payload.issues.push({
        origin: "number",
        input,
        code: "too_small",
        minimum,
        inclusive: true,
        inst,
        continue: !def.abort
      });
    }
    if (input > maximum) {
      payload.issues.push({
        origin: "number",
        input,
        code: "too_big",
        maximum,
        inclusive: true,
        inst,
        continue: !def.abort
      });
    }
  };
});
var $ZodCheckMaxLength = /* @__PURE__ */ $constructor("$ZodCheckMaxLength", (inst, def) => {
  var _a2;
  $ZodCheck.init(inst, def);
  (_a2 = inst._zod.def).when ?? (_a2.when = _whenHasLength);
  inst._zod.check = (payload) => {
    const input = payload.value;
    const units = input.length;
    const length = typeof input === "string" && units > def.maximum ? codePointLength(input) : units;
    if (length <= def.maximum)
      return;
    const origin = getLengthableOrigin(input);
    payload.issues.push({
      origin,
      code: "too_big",
      maximum: def.maximum,
      inclusive: true,
      input,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckMinLength = /* @__PURE__ */ $constructor("$ZodCheckMinLength", (inst, def) => {
  var _a2;
  $ZodCheck.init(inst, def);
  (_a2 = inst._zod.def).when ?? (_a2.when = _whenHasLength);
  inst._zod.check = (payload) => {
    const input = payload.value;
    const units = input.length;
    const length = typeof input === "string" && units >= def.minimum && units < def.minimum * 2 ? codePointLength(input) : units;
    if (length >= def.minimum)
      return;
    const origin = getLengthableOrigin(input);
    payload.issues.push({
      origin,
      code: "too_small",
      minimum: def.minimum,
      inclusive: true,
      input,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckStringFormat = /* @__PURE__ */ $constructor("$ZodCheckStringFormat", (inst, def) => {
  var _a2, _b;
  $ZodCheck.init(inst, def);
  if (def.pattern)
    (_a2 = inst._zod).check ?? (_a2.check = (payload) => {
      def.pattern.lastIndex = 0;
      if (def.pattern.test(payload.value))
        return;
      payload.issues.push({
        origin: "string",
        code: "invalid_format",
        format: def.format,
        input: payload.value,
        ...def.pattern ? { pattern: def.pattern.toString() } : {},
        inst,
        continue: !def.abort
      });
    });
  else
    (_b = inst._zod).check ?? (_b.check = () => {
    });
});
var $ZodCheckRegex = /* @__PURE__ */ $constructor("$ZodCheckRegex", (inst, def) => {
  $ZodCheckStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    def.pattern.lastIndex = 0;
    if (def.pattern.test(payload.value))
      return;
    payload.issues.push({
      origin: "string",
      code: "invalid_format",
      format: "regex",
      input: payload.value,
      pattern: def.pattern.toString(),
      inst,
      continue: !def.abort
    });
  };
});

// ../../orchestrator/node_modules/zod/v4/core/versions.js
var version = {
  major: 4,
  minor: 6,
  patch: 7
};

// ../../orchestrator/node_modules/zod/v4/core/schemas.js
var $ZodType = /* @__PURE__ */ $constructor("$ZodType", (inst, def) => {
  var _a2;
  inst ?? (inst = {});
  inst._zod.def = def;
  inst._zod.bag = inst._zod.bag || {};
  inst._zod.version = version;
  const defChecks = inst._zod.def.checks;
  const checks = inst._zod.traits.has("$ZodCheck") ? [inst, ...defChecks ?? []] : defChecks?.length ? [...defChecks] : [];
  for (const ch of checks) {
    for (const fn of ch._zod.onattach) {
      fn(inst);
    }
  }
  if (checks.length === 0) {
    (_a2 = inst._zod).deferred ?? (_a2.deferred = []);
    inst._zod.deferred?.push(() => {
      inst._zod.run = inst._zod.parse;
    });
  } else {
    const runChecks = (payload, checks2, ctx) => {
      if (payload.memo)
        return payload;
      let isAborted = aborted(payload);
      let asyncResult;
      for (const ch of checks2) {
        if (ch._zod.def.when) {
          if (explicitlyAborted(payload))
            continue;
          const shouldRun = ch._zod.def.when(payload);
          if (!shouldRun)
            continue;
        } else if (isAborted) {
          continue;
        }
        const currLen = payload.issues.length;
        const _ = ch._zod.check(payload);
        if (_ instanceof Promise && ctx?.async === false) {
          throw new $ZodAsyncError();
        }
        if (asyncResult || _ instanceof Promise) {
          asyncResult = (asyncResult ?? Promise.resolve()).then(async () => {
            await _;
            const nextLen = payload.issues.length;
            if (nextLen === currLen)
              return;
            attachSchema(payload.issues, currLen, inst);
            if (!isAborted)
              isAborted = aborted(payload, currLen);
          });
        } else {
          const nextLen = payload.issues.length;
          if (nextLen === currLen)
            continue;
          attachSchema(payload.issues, currLen, inst);
          if (!isAborted)
            isAborted = aborted(payload, currLen);
        }
      }
      if (asyncResult) {
        return asyncResult.then(() => {
          return payload;
        });
      }
      return payload;
    };
    const handleCanaryResult = (canary, payload, ctx) => {
      if (aborted(canary)) {
        canary.aborted = true;
        return canary;
      }
      const checkResult = runChecks(payload, checks, ctx);
      if (checkResult instanceof Promise) {
        if (ctx.async === false)
          throw new $ZodAsyncError();
        return checkResult.then((checkResult2) => inst._zod.parse(checkResult2, ctx));
      }
      return inst._zod.parse(checkResult, ctx);
    };
    inst._zod.run = (payload, ctx) => {
      if (ctx.skipChecks) {
        return inst._zod.parse(payload, ctx);
      }
      if (ctx.direction === "backward") {
        const canary = inst._zod.parse({ value: payload.value, issues: [] }, { ...ctx, skipChecks: true });
        if (canary instanceof Promise) {
          return canary.then((canary2) => {
            return handleCanaryResult(canary2, payload, ctx);
          });
        }
        return handleCanaryResult(canary, payload, ctx);
      }
      const result = inst._zod.parse(payload, ctx);
      if (result instanceof Promise) {
        if (ctx.async === false)
          throw new $ZodAsyncError();
        return result.then((result2) => runChecks(result2, checks, ctx));
      }
      return runChecks(result, checks, ctx);
    };
  }
}, {
  // Wrappers extend this by installing a richer factory over it; reading it eagerly would defeat the laziness.
  get "~standard"() {
    return hide(this, "~standard", standardProps(this));
  },
  set "~standard"(value) {
    own(this, "~standard", value);
  }
});
var toStandardResult = (r, ctx) => r.issues.length ? { issues: r.issues.map((iss) => finalizeIssue(iss, ctx, config())) } : { value: r.value };
async function validateAsync(inst, value) {
  const ctx = { async: true };
  return toStandardResult(await inst._zod.run({ value, issues: [] }, ctx), ctx);
}
function standardProps(inst) {
  return {
    validate: (value) => {
      const ctx = { async: false };
      try {
        const r = inst._zod.run({ value, issues: [] }, ctx);
        if (!(r instanceof Promise))
          return toStandardResult(r, ctx);
      } catch (_) {
      }
      return validateAsync(inst, value);
    },
    vendor: "zod",
    version: 1
  };
}
var $ZodString = /* @__PURE__ */ $constructor("$ZodString", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.pattern = def.pattern ?? anyString;
  inst._zod.parse = (payload, _) => {
    if (def.coerce)
      try {
        payload.value = String(payload.value);
      } catch (_2) {
      }
    if (typeof payload.value === "string")
      return payload;
    payload.issues.push({
      expected: "string",
      code: "invalid_type",
      input: payload.value,
      inst
    });
    return payload;
  };
});
var $ZodNumber = /* @__PURE__ */ $constructor("$ZodNumber", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.pattern = number;
  inst._zod.parse = (payload, _ctx) => {
    if (def.coerce)
      try {
        payload.value = Number(payload.value);
      } catch (_) {
      }
    const input = payload.value;
    if (typeof input === "number" && !Number.isNaN(input) && Number.isFinite(input)) {
      return payload;
    }
    const received = typeof input === "number" ? Number.isNaN(input) ? "NaN" : !Number.isFinite(input) ? String(input) : void 0 : void 0;
    payload.issues.push({
      expected: "number",
      code: "invalid_type",
      input,
      inst,
      ...received ? { received } : {}
    });
    return payload;
  };
});
var $ZodNumberFormat = /* @__PURE__ */ $constructor("$ZodNumberFormat", (inst, def) => {
  $ZodCheckNumberFormat.init(inst, def);
  $ZodNumber.init(inst, def);
});
var $ZodBoolean = /* @__PURE__ */ $constructor("$ZodBoolean", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.pattern = boolean;
  inst._zod.parse = (payload, _ctx) => {
    if (def.coerce)
      try {
        payload.value = Boolean(payload.value);
      } catch (_) {
      }
    const input = payload.value;
    if (typeof input === "boolean")
      return payload;
    payload.issues.push({
      expected: "boolean",
      code: "invalid_type",
      input,
      inst
    });
    return payload;
  };
});
var $ZodUnknown = /* @__PURE__ */ $constructor("$ZodUnknown", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.parse = (payload) => payload;
});
function capSize(inst, size) {
  const caps = sizeCaps(inst._zod.def.checks);
  if (!caps.length)
    return;
  const cap = Math.min(...caps.map((c) => c[0]));
  const parse3 = inst._zod.parse;
  inst._zod.parse = (payload, ctx) => {
    const n = size(payload.value);
    if (n > cap && !ctx?.skipChecks && ctx?.direction !== "backward") {
      for (const [max, ch] of sizeCaps(inst._zod.def.checks)) {
        if (n > max && ch._zod.def.when(payload)) {
          const start = payload.issues.length;
          ch._zod.check(payload);
          payload.issues[start].continue = false;
          attachSchema(payload.issues, start, inst);
          return payload;
        }
      }
    }
    return parse3(payload, ctx);
  };
}
var arraySize = (input) => Array.isArray(input) ? input.length : -1;
function handleArrayResult(result, final, index) {
  if (result.issues.length) {
    final.issues.push(...prefixIssues(index, result.issues));
  }
  final.value[index] = result.value;
}
var $ZodArray = /* @__PURE__ */ $constructor("$ZodArray", (inst, def) => {
  $ZodType.init(inst, def);
  const memo = globalConfig.memoizer;
  memo?.attach(inst);
  inst._zod.parse = (payload, ctx) => {
    const input = payload.value;
    if (!Array.isArray(input)) {
      payload.issues.push({
        expected: "array",
        code: "invalid_type",
        input,
        inst
      });
      return payload;
    }
    payload.value = memo ? memo.alloc(inst, payload, Array(input.length), ctx) : Array(input.length);
    const proms = [];
    const abortEarly = ctx?.abortEarly;
    for (let i = 0; i < input.length; i++) {
      const item = input[i];
      const result = def.element._zod.run({
        value: item,
        issues: []
      }, ctx);
      if (result instanceof Promise) {
        proms.push(result.then((result2) => handleArrayResult(result2, payload, i)));
      } else {
        handleArrayResult(result, payload, i);
        if (abortEarly && result.issues.length !== 0 && aborted(result))
          break;
      }
    }
    if (proms.length) {
      return Promise.all(proms).then(() => payload);
    }
    return payload;
  };
  capSize(inst, arraySize);
});
function handlePropertyResult(result, final, key, input, optin, optout) {
  const isPresent = key in input;
  const isOptionalOut = optout === "optional";
  if (!isPresent && isOptionalOut && optin === "optional") {
    return;
  }
  if (result.issues.length) {
    if (optin !== void 0 && isOptionalOut && !isPresent) {
      return;
    }
    final.issues.push(...prefixIssues(key, result.issues));
  }
  if (!isPresent && optin === void 0) {
    if (!result.issues.length) {
      final.issues.push({
        code: "invalid_type",
        expected: "nonoptional",
        input: void 0,
        path: [key]
      });
    }
    return;
  }
  if (result.value === void 0) {
    if (isPresent || optin === "defaulted" && !isOptionalOut) {
      final.value[key] = void 0;
    }
  } else {
    final.value[key] = result.value;
  }
}
var NO_SYMBOL_KEYS = [];
function normalizeDef(def) {
  const keys = Object.keys(def.shape);
  const ownSymbols = Object.getOwnPropertySymbols(def.shape);
  const symbolKeys = ownSymbols.length ? ownSymbols : NO_SYMBOL_KEYS;
  const allKeys = symbolKeys.length ? [...keys, ...symbolKeys] : keys;
  for (const k of allKeys) {
    if (!def.shape?.[k]?._zod?.traits?.has("$ZodType")) {
      throw new Error(`Invalid element at key "${String(k)}": expected a Zod schema`);
    }
  }
  const okeys = optionalKeys(def.shape);
  return {
    ...def,
    allKeys,
    symbolKeys,
    // string-only: handleCatchall matches it against `for...in`, which never yields a symbol
    keySet: new Set(keys),
    numKeys: keys.length,
    optionalKeys: new Set(okeys)
  };
}
function handleCatchall(proms, input, payload, ctx, def, inst, abortEarly) {
  const unrecognized = [];
  const keySet = def.keySet;
  const _catchall = def.catchall._zod;
  const t = _catchall.def.type;
  const optin = _catchall.optin;
  const optout = _catchall.optout;
  let seen = 0;
  for (const key in input) {
    if (abortEarly && payload.issues.length !== seen) {
      if (aborted(payload, seen))
        break;
      seen = payload.issues.length;
    }
    if (keySet.has(key))
      continue;
    if (key === "__proto__") {
      if (t === "never")
        unrecognized.push(key);
      continue;
    }
    if (t === "never") {
      unrecognized.push(key);
      continue;
    }
    const r = _catchall.run({ value: input[key], issues: [] }, ctx);
    if (r instanceof Promise) {
      proms.push(r.then((r2) => handlePropertyResult(r2, payload, key, input, optin, optout)));
    } else {
      handlePropertyResult(r, payload, key, input, optin, optout);
    }
  }
  if (unrecognized.length) {
    payload.issues.push({
      code: "unrecognized_keys",
      keys: unrecognized,
      input,
      inst,
      // Describes the shape of the input, not the validity of the parsed value, so it never aborts. The parse still fails; the schema's own checks just get to run first, and an enclosing intersection can reconcile the key against a sibling operand.
      continue: true
    });
  }
  if (!proms.length)
    return payload;
  return Promise.all(proms).then(() => {
    return payload;
  });
}
var $ZodObject = /* @__PURE__ */ $constructor("$ZodObject", (inst, def) => {
  $ZodType.init(inst, def);
  const desc = Object.getOwnPropertyDescriptor(def, "shape");
  const sh = desc?.get ? desc.get.raw : def.shape ?? {};
  if (sh) {
    const get = () => {
      const newSh = { ...sh };
      Object.defineProperty(def, "shape", { value: newSh });
      get.raw = newSh;
      return newSh;
    };
    get.raw = sh;
    Object.defineProperty(def, "shape", { get });
  }
  const _normalized = cached(() => normalizeDef(def));
  defineLazyInternal(inst, "propValues", (zod) => {
    const shape = zod.def.shape;
    const propValues = {};
    for (const key in shape) {
      const field = shape[key]._zod;
      if (field.values) {
        if (!Object.prototype.hasOwnProperty.call(propValues, key)) {
          assignProp(propValues, key, /* @__PURE__ */ new Set());
        }
        for (const v of field.values)
          propValues[key].add(v);
        if (field.optin !== void 0)
          propValues[key].add(void 0);
      }
    }
    return propValues;
  });
  const isObject3 = isObject2;
  const catchall = def.catchall;
  let value;
  const memo = globalConfig.memoizer;
  memo?.attach(inst);
  inst._zod.parse = (payload, ctx) => {
    value ?? (value = _normalized.value);
    const input = payload.value;
    if (!isObject3(input)) {
      payload.issues.push({
        expected: "object",
        code: "invalid_type",
        input,
        inst
      });
      return payload;
    }
    payload.value = memo ? memo.alloc(inst, payload, {}, ctx) : {};
    const proms = [];
    const shape = value.shape;
    const abortEarly = ctx?.abortEarly;
    let seen = payload.issues.length;
    for (const key of value.allKeys) {
      if (abortEarly && payload.issues.length !== seen) {
        if (aborted(payload, seen))
          break;
        seen = payload.issues.length;
      }
      if (key === "__proto__")
        continue;
      const el = shape[key];
      const optin = el._zod.optin;
      const optout = el._zod.optout;
      const r = el._zod.run({ value: input[key], issues: [] }, ctx);
      if (r instanceof Promise) {
        proms.push(r.then((r2) => handlePropertyResult(r2, payload, key, input, optin, optout)));
      } else {
        handlePropertyResult(r, payload, key, input, optin, optout);
      }
    }
    if (!catchall) {
      return proms.length ? Promise.all(proms).then(() => payload) : payload;
    }
    return handleCatchall(proms, input, payload, ctx, _normalized.value, inst, abortEarly === true);
  };
});
var $ZodTuple = /* @__PURE__ */ $constructor("$ZodTuple", (inst, def) => {
  $ZodType.init(inst, def);
  const items = def.items;
  const memo = globalConfig.memoizer;
  memo?.attach(inst);
  inst._zod.parse = (payload, ctx) => {
    const input = payload.value;
    if (!Array.isArray(input)) {
      payload.issues.push({
        input,
        inst,
        expected: "tuple",
        code: "invalid_type"
      });
      return payload;
    }
    payload.value = memo ? memo.alloc(inst, payload, [], ctx) : [];
    const proms = [];
    const optinStart = getTupleOptStart(items, "optin");
    const optoutStart = getTupleOptStart(items, "optout");
    if (!def.rest) {
      if (input.length < optinStart) {
        payload.issues.push({
          code: "too_small",
          minimum: optinStart,
          inclusive: true,
          input,
          inst,
          origin: "array"
        });
        return payload;
      }
      if (input.length > items.length) {
        payload.issues.push({
          code: "too_big",
          maximum: items.length,
          inclusive: true,
          input,
          inst,
          origin: "array"
        });
      }
    }
    const itemResults = new Array(items.length);
    const abortEarly = def.rest ? ctx?.abortEarly : void 0;
    let itemAborted = false;
    for (let i = 0; i < items.length; i++) {
      const r = items[i]._zod.run({ value: input[i], issues: [] }, ctx);
      if (r instanceof Promise) {
        proms.push(r.then((rr) => {
          itemResults[i] = rr;
        }));
      } else {
        itemResults[i] = r;
        if (abortEarly && !itemAborted && r.issues.length)
          itemAborted = aborted(r);
      }
    }
    if (def.rest && !itemAborted) {
      let i = items.length - 1;
      const rest = input.slice(items.length);
      let seen = payload.issues.length;
      for (const el of rest) {
        if (abortEarly && payload.issues.length !== seen) {
          if (aborted(payload, seen))
            break;
          seen = payload.issues.length;
        }
        i++;
        const result = def.rest._zod.run({ value: el, issues: [] }, ctx);
        if (result instanceof Promise) {
          proms.push(result.then((r) => handleTupleResult(r, payload, i)));
        } else {
          handleTupleResult(result, payload, i);
        }
      }
    }
    if (proms.length) {
      return Promise.all(proms).then(() => handleTupleResults(itemResults, payload, items, input, optoutStart));
    }
    return handleTupleResults(itemResults, payload, items, input, optoutStart);
  };
});
function getTupleOptStart(items, key) {
  for (let i = items.length - 1; i >= 0; i--) {
    const omittable = key === "optin" ? items[i]._zod.optin !== void 0 : items[i]._zod.optout === "optional";
    if (!omittable)
      return i + 1;
  }
  return 0;
}
function handleTupleResult(result, final, index) {
  if (result.issues.length) {
    final.issues.push(...prefixIssues(index, result.issues));
  }
  final.value[index] = result.value;
}
function handleTupleResults(itemResults, final, items, input, optoutStart) {
  for (let i = 0; i < items.length; i++) {
    const r = itemResults[i];
    const isPresent = i < input.length;
    if (!isPresent && i >= optoutStart && items[i]._zod.optin === "optional") {
      final.value.length = i;
      break;
    }
    if (r.issues.length) {
      if (!isPresent && i >= optoutStart) {
        final.value.length = i;
        break;
      }
      final.issues.push(...prefixIssues(i, r.issues));
    }
    final.value[i] = r.value;
  }
  for (let i = final.value.length - 1; i >= input.length; i--) {
    if (items[i]._zod.optout === "optional" && final.value[i] === void 0) {
      final.value.length = i;
    } else {
      break;
    }
  }
  return final;
}
var $ZodLiteral = /* @__PURE__ */ $constructor("$ZodLiteral", (inst, def) => {
  $ZodType.init(inst, def);
  const values = new Set(def.values);
  inst._zod.values = values;
  defineLazyInternal(inst, "pattern", (zod) => {
    const vals = zod.def.values;
    return new RegExp(vals.length ? `^(${vals.map((o) => typeof o === "string" ? escapeRegex(o) : o ? escapeRegex(o.toString()) : String(o)).join("|")})$` : "^[^\\s\\S]$");
  });
  inst._zod.parse = (payload, _ctx) => {
    const input = payload.value;
    if (values.has(input)) {
      return payload;
    }
    payload.issues.push({
      code: "invalid_value",
      values: def.values,
      input,
      inst
    });
    return payload;
  };
});
function handleOptionalResult(payload, result) {
  payload.value = result.issues.length ? void 0 : result.value;
  return payload;
}
var $ZodOptional = /* @__PURE__ */ $constructor("$ZodOptional", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "optin", (zod) => zod.def.innerType._zod.optin === "defaulted" ? "defaulted" : "optional");
  inst._zod.optout = "optional";
  defineLazyInternal(inst, "values", (zod) => {
    const values = zod.def.innerType._zod.values;
    return values ? /* @__PURE__ */ new Set([...values, void 0]) : void 0;
  });
  defineLazyInternal(inst, "pattern", (zod) => {
    const pattern = zod.def.innerType._zod.pattern;
    return pattern ? new RegExp(`^(${cleanRegex(pattern.source)})?$`) : void 0;
  });
  inst._zod.parse = (payload, ctx) => {
    if (payload.value === void 0) {
      if (def.innerType._zod.optin !== "defaulted")
        return payload;
      const result = def.innerType._zod.run({ value: payload.value, issues: [] }, ctx);
      if (result instanceof Promise)
        return result.then((result2) => handleOptionalResult(payload, result2));
      return handleOptionalResult(payload, result);
    }
    return def.innerType._zod.run(payload, ctx);
  };
});
var $ZodNullable = /* @__PURE__ */ $constructor("$ZodNullable", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "optin", (zod) => zod.def.innerType._zod.optin);
  defineLazyInternal(inst, "optout", (zod) => zod.def.innerType._zod.optout);
  defineLazyInternal(inst, "pattern", (zod) => {
    const pattern = zod.def.innerType._zod.pattern;
    return pattern ? new RegExp(`^(${cleanRegex(pattern.source)}|null)$`) : void 0;
  });
  defineLazyInternal(inst, "values", (zod) => {
    return zod.def.innerType._zod.values ? /* @__PURE__ */ new Set([...zod.def.innerType._zod.values, null]) : void 0;
  });
  inst._zod.parse = (payload, ctx) => {
    if (payload.value === null)
      return payload;
    return def.innerType._zod.run(payload, ctx);
  };
});

// ../../orchestrator/node_modules/zod/v4/core/api.js
function snapshotChecks(def) {
  if (def.checks)
    def.checks = [...def.checks];
  return def;
}
// @__NO_SIDE_EFFECTS__
function _string(Class, params) {
  return new Class(snapshotChecks({ type: "string", ...normalizeParams(params) }));
}
// @__NO_SIDE_EFFECTS__
function _number(Class, params) {
  return new Class(snapshotChecks({ type: "number", checks: [], ...normalizeParams(params) }));
}
// @__NO_SIDE_EFFECTS__
function _int(Class, params) {
  return new Class({
    type: "number",
    check: "number_format",
    abort: false,
    format: "safeint",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _boolean(Class, params) {
  return new Class({
    type: "boolean",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _unknown(Class) {
  return new Class({
    type: "unknown"
  });
}
// @__NO_SIDE_EFFECTS__
function _lte(value, params) {
  return new $ZodCheckLessThan({
    check: "less_than",
    ...normalizeParams(params),
    value,
    inclusive: true
  });
}
// @__NO_SIDE_EFFECTS__
function _gt(value, params) {
  return new $ZodCheckGreaterThan({
    check: "greater_than",
    ...normalizeParams(params),
    value,
    inclusive: false
  });
}
// @__NO_SIDE_EFFECTS__
function _gte(value, params) {
  return new $ZodCheckGreaterThan({
    check: "greater_than",
    ...normalizeParams(params),
    value,
    inclusive: true
  });
}
// @__NO_SIDE_EFFECTS__
function _positive(params) {
  return /* @__PURE__ */ _gt(0, params);
}
// @__NO_SIDE_EFFECTS__
function _nonnegative(params) {
  return /* @__PURE__ */ _gte(0, params);
}
// @__NO_SIDE_EFFECTS__
function _maxLength(maximum, params) {
  const ch = new $ZodCheckMaxLength({
    check: "max_length",
    ...normalizeParams(params),
    maximum
  });
  return ch;
}
// @__NO_SIDE_EFFECTS__
function _minLength(minimum, params) {
  return new $ZodCheckMinLength({
    check: "min_length",
    ...normalizeParams(params),
    minimum
  });
}
// @__NO_SIDE_EFFECTS__
function _regex(pattern, params) {
  return new $ZodCheckRegex({
    check: "string_format",
    format: "regex",
    ...normalizeParams(params),
    pattern
  });
}

// ../../orchestrator/node_modules/zod/v4/mini/schemas.js
var ZodMiniType = /* @__PURE__ */ $constructor("ZodMiniType", (inst, def) => {
  if (!inst._zod)
    throw new Error("Uninitialized schema in ZodMiniType.");
  $ZodType.init(inst, def);
  inst.def = def;
  inst.type = def.type;
}, {
  // `with` is an alias for `check`: the same function object, not a wrapper.
  get with() {
    return this.check;
  },
  set with(value) {
    own(this, "with", value);
  },
  parse(data, params) {
    return parse2(this, data, params, { callee: this.parse });
  },
  parseAsync(data, params) {
    return parseAsync(this, data, params, { callee: this.parseAsync });
  },
  safeParse(data, params) {
    return safeParse(this, data, params);
  },
  safeParseAsync(data, params) {
    return safeParseAsync(this, data, params);
  },
  check(...checks) {
    const def = this.def;
    return this.clone({
      ...def,
      checks: [
        ...def.checks ?? [],
        ...checks.map((ch) => typeof ch === "function" ? { _zod: { check: ch, def: { check: "custom" }, onattach: [] } } : ch)
      ]
    }, { parent: true });
  },
  clone(_def, params) {
    return clone(this, _def, params);
  },
  brand() {
    return this;
  },
  register(reg, meta2) {
    reg.add(this, meta2);
    return this;
  },
  apply(fn, ...args) {
    return args.length === 0 ? fn(this) : fn(this, ...args);
  }
});
var ZodMiniString = /* @__PURE__ */ $constructor("ZodMiniString", (inst, def) => {
  $ZodString.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function string2(params) {
  return _string(ZodMiniString, params);
}
var ZodMiniNumber = /* @__PURE__ */ $constructor("ZodMiniNumber", (inst, def) => {
  $ZodNumber.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function number2(params) {
  return _number(ZodMiniNumber, params);
}
var ZodMiniNumberFormat = /* @__PURE__ */ $constructor("ZodMiniNumberFormat", (inst, def) => {
  $ZodNumberFormat.init(inst, def);
  ZodMiniNumber.init(inst, def);
});
function int(params) {
  return _int(ZodMiniNumberFormat, params);
}
var ZodMiniBoolean = /* @__PURE__ */ $constructor("ZodMiniBoolean", (inst, def) => {
  $ZodBoolean.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function boolean2(params) {
  return _boolean(ZodMiniBoolean, params);
}
var ZodMiniUnknown = /* @__PURE__ */ $constructor("ZodMiniUnknown", (inst, def) => {
  $ZodUnknown.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function unknown() {
  return _unknown(ZodMiniUnknown);
}
var ZodMiniArray = /* @__PURE__ */ $constructor("ZodMiniArray", (inst, def) => {
  $ZodArray.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function array(element, params) {
  return new ZodMiniArray({
    type: "array",
    element,
    ...normalizeParams(params)
  });
}
var ZodMiniObject = /* @__PURE__ */ $constructor("ZodMiniObject", (inst, def) => {
  $ZodObject.init(inst, def);
  ZodMiniType.init(inst, def);
  installLazyProp(inst, "shape", (self) => self._zod.def.shape, false);
});
// @__NO_SIDE_EFFECTS__
function object(shape, params) {
  const def = {
    type: "object",
    shape: shape ?? {},
    ...normalizeParams(params)
  };
  return new ZodMiniObject(def);
}
var ZodMiniTuple = /* @__PURE__ */ $constructor("ZodMiniTuple", (inst, def) => {
  $ZodTuple.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function tuple(items, _paramsOrRest, _params) {
  const hasRest = _paramsOrRest instanceof $ZodType;
  const params = hasRest ? _params : _paramsOrRest;
  const rest = hasRest ? _paramsOrRest : null;
  return new ZodMiniTuple({
    type: "tuple",
    items,
    rest,
    ...normalizeParams(params)
  });
}
var ZodMiniLiteral = /* @__PURE__ */ $constructor("ZodMiniLiteral", (inst, def) => {
  $ZodLiteral.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function literal(value, params) {
  return new ZodMiniLiteral({
    type: "literal",
    values: Array.isArray(value) ? value : [value],
    ...normalizeParams(params)
  });
}
var ZodMiniOptional = /* @__PURE__ */ $constructor("ZodMiniOptional", (inst, def) => {
  $ZodOptional.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function optional(innerType) {
  return new ZodMiniOptional({
    type: "optional",
    innerType
  });
}
var ZodMiniNullable = /* @__PURE__ */ $constructor("ZodMiniNullable", (inst, def) => {
  $ZodNullable.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function nullable(innerType) {
  return new ZodMiniNullable({
    type: "nullable",
    innerType
  });
}
// @__NO_SIDE_EFFECTS__
function nullish2(innerType) {
  return /* @__PURE__ */ optional(/* @__PURE__ */ nullable(innerType));
}

// src/rest.ts
var API = "https://discord.com/api/v10";
var SHORT_WAIT_MS = 1e3;
var snowflake = string2().check(_regex(/^[0-9]{1,20}$/));
var bot = object({ id: snowflake, username: string2(), bot: literal(true) });
var sent = object({ id: snowflake });
var limit = object({ retry_after: optional(number2()), global: optional(boolean2()) });
var allowed_mentions = { parse: [], replied_user: false };
var reactions = { seen: "👀", done: "✅", failed: "❌", stopped: "⏹️" };
var permissions = [10, 11, 6, 15, 16, 38].reduce((mask, bit) => mask + 2 ** bit, 0);
var unavailable = () => new DriverError("unavailable", "Discord could not be reached");
var invalid = () => new DriverError("platform_error", "Discord returned an unexpected response");
var id = (value) => {
  if (!snowflake.safeParse(value).success) throw new DriverError("bad_request", "Invalid Discord destination");
  return value;
};
var identify2 = async (session) => {
  const result = bot.safeParse(await new Rest(session).request("GET", "/users/@me"));
  if (!result.success) throw new DriverError("not_allowed", "Use the token of a Discord bot");
  const { id: id2, username } = result.data;
  return { id: id2, name: username, url: `https://discord.com/oauth2/authorize?client_id=${id2}&scope=bot&permissions=${permissions}` };
};
async function acknowledge(session, interaction, token) {
  try {
    await session.fetch(`${API}/interactions/${interaction}/${encodeURIComponent(token)}/callback`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: 6 }),
      redirect: "error",
      signal: AbortSignal.any([session.signal, AbortSignal.timeout(2800)])
    });
  } catch {
  }
}
var Rest = class {
  constructor(session) {
    this.session = session;
  }
  session;
  buckets = /* @__PURE__ */ new Map();
  until = /* @__PURE__ */ new Map();
  /** By channel, the end of its last request: limits are counted there, and a slow channel holds up no other. */
  lines = /* @__PURE__ */ new Map();
  /** In order within a channel: the next request knows the bucket the last one used. */
  request(method, path, body2) {
    const channel2 = path.split("/")[2];
    const work = () => this.run(channel2, method, path, body2);
    const next = (this.lines.get(channel2) ?? Promise.resolve()).then(work);
    const line = next.then(() => void 0, () => void 0).then(() => {
      if (this.lines.get(channel2) === line) this.lines.delete(channel2);
    });
    this.lines.set(channel2, line);
    return next;
  }
  /** Out of the line: an upload can last nearly as long as Timon gives it. `signal` aborts when Timon stops waiting. */
  upload(path, body2, signal2) {
    return this.run(path.split("/")[2], "POST", path, body2, signal2);
  }
  /**
   * Waits out a short limit here: nobody repeats a reaction, and Discord counts
   * those by the quarter of a second. A longer one goes to the kit, with its delay.
   */
  async run(channel2, method, path, body2, stop) {
    const signal2 = stop ? AbortSignal.any([this.session.signal, stop]) : this.session.signal;
    let left = SHORT_WAIT_MS;
    for (; ; ) {
      if (signal2.aborted) throw unavailable();
      const answer = await this.attempt(channel2, method, path, body2, signal2);
      if (!("wait" in answer)) return answer.data;
      if (answer.wait > left) throw DriverError.fromStatus("Discord", 429, answer.wait);
      left -= answer.wait;
      await sleep(answer.wait, signal2);
    }
  }
  /** `wait`: nothing was done, Discord or an earlier answer asks for that delay. */
  async attempt(channel2, method, path, body2, signal2) {
    const route = method + path.replace(/\/\d+(?=\/|$)/g, "/:id").replace(/reactions\/.+/, "reactions");
    const key = () => channel2 + ":" + (this.buckets.get(route) ?? route);
    for (const [bucket2, time2] of this.until) if (time2 <= Date.now()) this.until.delete(bucket2);
    const delay = Math.max(this.until.get("*") ?? 0, this.until.get(key()) ?? 0) - Date.now();
    if (delay > 0) return { wait: delay };
    const form = body2 instanceof FormData;
    let response;
    try {
      response = await this.session.fetch(API + path, {
        method,
        redirect: "error",
        signal: AbortSignal.any([signal2, AbortSignal.timeout(form ? 11e4 : 2e4)]),
        headers: { Authorization: "Bot " + this.session.secrets.token, ...form ? {} : { "Content-Type": "application/json" } },
        body: form ? body2 : JSON.stringify(body2)
      });
    } catch {
      throw unavailable();
    }
    const { headers, status } = response;
    const bucket = headers.get("X-RateLimit-Bucket");
    if (bucket) this.buckets.set(route, bucket);
    const reset = Number(headers.get("X-RateLimit-Reset-After")) * 1e3 || Number(headers.get("X-RateLimit-Reset")) * 1e3 - Date.now();
    if (headers.get("X-RateLimit-Remaining") === "0" && reset > 0) this.until.set(key(), Date.now() + Math.ceil(reset));
    const data = status === 204 ? null : await response.json().catch(() => null);
    if (status === 429) {
      const info = limit.safeParse(data).data;
      const wait = Math.ceil(Math.max(250, Number(headers.get("Retry-After") || 0) * 1e3 || 0, (info?.retry_after ?? 0) * 1e3, reset || 0));
      this.until.set(info?.global || headers.get("X-RateLimit-Global") === "true" ? "*" : key(), Date.now() + wait);
      return { wait };
    }
    if (status === 401) throw new DriverError("not_allowed", "Discord rejected the bot token. Replace it in the connection settings.");
    if (!response.ok) throw DriverError.fromStatus("Discord", status);
    return { data };
  }
};
function components(buttons = []) {
  return Array.from({ length: Math.ceil(buttons.length / 5) }, (_, row) => ({
    type: 1,
    components: buttons.slice(5 * row, 5 * row + 5).map(({ label, id: id2, value }) => ({
      type: 2,
      style: 1,
      label: Array.from(label).slice(0, 80).join(""),
      custom_id: JSON.stringify([id2, value])
    }))
  }));
}
var reference = (reply) => ({ message_reference: { message_id: id(reply.message), fail_if_not_exists: false } });
function outgoing(session) {
  const rest = new Rest(session);
  const send = async (channel2, { text, buttons, key }, reply) => {
    const result = sent.safeParse(await rest.request("POST", `/channels/${id(channel2)}/messages`, {
      content: text,
      allowed_mentions,
      components: components(buttons),
      nonce: key,
      enforce_nonce: true,
      ...reply && reference(reply)
    }));
    if (!result.success) throw invalid();
    return result.data.id;
  };
  return {
    text: { dialect: discordDialect, limit: 2e3 },
    send: (reply, message2) => send(id(reply.channel), message2, reply),
    post: (channel2, message2) => send(channel2, message2),
    async edit(reply, message2, { text, buttons }) {
      await rest.request("PATCH", `/channels/${id(reply.channel)}/messages/${id(message2)}`, { content: text, components: components(buttons), allowed_mentions });
    },
    async typing(reply) {
      await rest.request("POST", `/channels/${id(reply.channel)}/typing`);
    },
    async react(reply, state) {
      const path = (emoji2) => `/channels/${id(reply.channel)}/messages/${id(reply.message)}/reactions/${encodeURIComponent(emoji2)}/@me`;
      if (state !== "seen") await rest.request("DELETE", path(reactions.seen)).catch(() => void 0);
      await rest.request("PUT", path(reactions[state]));
    },
    async getFile(file, signal2) {
      if (!/^https:\/\/cdn\.discordapp\.com\/attachments\/\d+\/\d+\//.test(file.id)) throw invalid();
      const response = await session.fetch(file.id, { signal: AbortSignal.any([signal2, session.signal]), redirect: "error" }).catch(() => {
        throw unavailable();
      });
      const reader = response.body?.getReader();
      if (!reader || !response.ok || file.size > 18 * 1024 * 1024) throw invalid();
      const data = new Uint8Array(file.size);
      let offset = 0;
      for (; ; ) {
        const chunk = await reader.read().catch(() => {
          throw unavailable();
        });
        if (chunk.done) break;
        if (chunk.value.length > data.length - offset) {
          await reader.cancel().catch(() => void 0);
          throw invalid();
        }
        data.set(chunk.value, offset);
        offset += chunk.value.length;
      }
      if (offset !== file.size) throw invalid();
      return data;
    },
    async sendFile(reply, file, signal2) {
      const body2 = new FormData();
      body2.set("payload_json", JSON.stringify({ ...reference(reply), allowed_mentions, attachments: [{ id: 0, filename: file.name }] }));
      body2.set("files[0]", new Blob([Uint8Array.from(file.data)], { type: file.mime }), file.name);
      await rest.upload(`/channels/${id(reply.channel)}/messages`, body2, signal2);
    }
  };
}

// src/events.ts
var user = object({ id: snowflake, username: string2(), bot: optional(boolean2()) });
var channel = object({
  id: snowflake,
  guild_id: optional(snowflake),
  type: int(),
  name: nullish2(string2()),
  parent_id: nullish2(snowflake)
});
var guild = object({ id: snowflake, name: string2(), channels: array(channel), threads: optional(array(channel)) });
var threads = object({ guild_id: snowflake, threads: array(channel) });
var message = object({
  id: snowflake,
  channel_id: snowflake,
  guild_id: optional(snowflake),
  author: user,
  type: int(),
  content: string2().check(_maxLength(64e3)),
  mentions: array(object({ id: snowflake })),
  referenced_message: nullish2(object({ author: object({ id: snowflake }) })),
  webhook_id: optional(snowflake),
  attachments: array(object({
    filename: string2(),
    size: int().check(_nonnegative()),
    content_type: optional(string2()),
    url: string2()
  })).check(_maxLength(10))
});
var button = object({
  type: literal(3),
  id: snowflake,
  channel_id: snowflake,
  guild_id: optional(snowflake),
  token: string2().check(_regex(/^[\w.+/=-]{3,512}$/)),
  message: object({ id: snowflake, author: object({ id: snowflake }) }),
  data: object({ component_type: literal(2), custom_id: string2().check(_maxLength(100)) }),
  member: optional(object({ user })),
  user: optional(user)
});
var choice = tuple([string2().check(_maxLength(20)), string2().check(_maxLength(40))]);
var Events = class {
  constructor(bot2, session) {
    this.bot = bot2;
    this.session = session;
  }
  bot;
  session;
  channels = /* @__PURE__ */ new Map();
  guilds = /* @__PURE__ */ new Map();
  remember(item, server = item.guild_id) {
    if (!server) return;
    if ([10, 11, 12].includes(item.type) && item.parent_id) {
      this.channels.set(item.id, { guild: server, name: item.name ?? item.id, parent: item.parent_id });
    } else if ([0, 2, 5, 13, 15, 16].includes(item.type)) {
      this.channels.set(item.id, { guild: server, name: item.name ?? item.id });
    }
  }
  forget(server) {
    this.guilds.delete(server);
    for (const [id2, info] of this.channels) if (info.guild === server) this.channels.delete(id2);
  }
  place(channel2, server) {
    if (!server) return { id: channel2, kind: "direct" };
    const id2 = this.channels.get(channel2)?.parent ?? channel2;
    const name = this.channels.get(id2)?.name ?? id2;
    return { id: id2, kind: "group", name: `${this.guilds.get(server) ?? server} / #${name}`.slice(0, 200) };
  }
  places(cursor) {
    const list = [...this.channels].filter(([, info]) => !info.parent);
    const start = Number(cursor) || 0;
    return {
      places: list.slice(start, start + 100).map(([id2, info]) => this.place(id2, info.guild)),
      ...list.length > start + 100 ? { cursor: String(start + 100) } : {}
    };
  }
  dispatch(type, data) {
    switch (type) {
      case "GUILD_CREATE": {
        const server = guild.safeParse(data).data;
        if (!server) return;
        this.forget(server.id);
        this.guilds.set(server.id, server.name);
        for (const item of [...server.channels, ...server.threads ?? []]) this.remember(item, server.id);
        return;
      }
      case "GUILD_DELETE": {
        const server = object({ id: snowflake }).safeParse(data).data;
        if (server) this.forget(server.id);
        return;
      }
      case "THREAD_LIST_SYNC": {
        const sync = threads.safeParse(data).data;
        if (sync) for (const item of sync.threads) this.remember(item, sync.guild_id);
        return;
      }
      case "CHANNEL_CREATE":
      case "CHANNEL_UPDATE":
      case "THREAD_CREATE":
      case "THREAD_UPDATE":
      case "CHANNEL_DELETE":
      case "THREAD_DELETE": {
        const item = channel.safeParse(data).data;
        if (item && type.endsWith("_DELETE")) this.channels.delete(item.id);
        else if (item) this.remember(item);
        return;
      }
      case "MESSAGE_CREATE": {
        const m = message.safeParse(data).data;
        if (!m || m.author.bot || m.webhook_id || m.author.id === this.bot || ![0, 19].includes(m.type)) return;
        const addressed = !m.guild_id || m.mentions.some(({ id: id2 }) => id2 === this.bot) || m.type === 19 && m.referenced_message?.author.id === this.bot;
        if (!addressed) return;
        return {
          kind: "message",
          externalId: m.id,
          conversation: m.channel_id,
          place: this.place(m.channel_id, m.guild_id),
          sender: { id: m.author.id, name: m.author.username, isBot: false },
          addressed,
          at: Date.now(),
          text: m.content.replaceAll(`<@${this.bot}>`, "").replaceAll(`<@!${this.bot}>`, "").trim(),
          files: m.attachments.map((file) => ({ id: file.url, name: file.filename, size: file.size, mime: file.content_type ?? "application/octet-stream" })),
          reply: { channel: m.channel_id, message: m.id }
        };
      }
      case "INTERACTION_CREATE": {
        const click = button.safeParse(data).data;
        const sender = click?.member?.user ?? click?.user;
        if (!click || click.message.author.id !== this.bot || !sender || sender.bot) return;
        void acknowledge(this.session, click.id, click.token);
        let value;
        try {
          value = JSON.parse(click.data.custom_id);
        } catch {
          return;
        }
        const action = choice.safeParse(value).data;
        if (!action) return;
        return {
          kind: "action",
          externalId: click.id,
          conversation: click.channel_id,
          place: this.place(click.channel_id, click.guild_id),
          sender: { id: sender.id, name: sender.username, isBot: false },
          addressed: true,
          at: Date.now(),
          text: "",
          action: { id: action[0], value: action[1] },
          reply: { channel: click.channel_id, message: click.message.id }
        };
      }
    }
  }
};

// src/gateway.ts
var GATEWAY = "wss://gateway.discord.gg";
var INTENTS = 1 << 0 | 1 << 9 | 1 << 12;
var frame = object({ op: int(), s: nullish2(int()), t: nullish2(string2()), d: unknown() });
var hello = object({ heartbeat_interval: int().check(_positive(), _lte(12e4)) });
var ready = object({
  user: object({ id: snowflake }),
  session_id: string2().check(_minLength(1)),
  resume_gateway_url: string2().check(_regex(/^wss:\/\/gateway(?:-[a-z0-9-]+)?\.discord\.gg\/?$/))
});
var fatal = {
  4004: "Discord rejected the bot token. Replace it in the connection settings.",
  4010: "Discord rejected the shard number. A single shard is required.",
  4011: "This bot belongs to too many servers for a single connection.",
  4012: "Discord no longer supports this Gateway version. Update the plugin.",
  4013: "Discord rejected the requested Gateway intents. Update the plugin.",
  4014: "Discord refused a Gateway intent. Check the bot application. Timon needs no privileged intents."
};
var refused = /* @__PURE__ */ new Map();
var fingerprint = (token) => createHash4("sha256").update(token).digest("hex");
function checked(token) {
  refused.delete(fingerprint(token));
}
function openDiscord(session) {
  const key = fingerprint(session.secrets.token);
  const reason = refused.get(key);
  if (reason) throw new DriverError("not_allowed", reason);
  const stop = new AbortController();
  const signal2 = AbortSignal.any([session.signal, stop.signal]);
  let events;
  let resume;
  let sequence = null;
  let attempts = 0;
  let identifyAfter = 0;
  const forget = () => {
    resume = void 0;
    sequence = null;
    events = void 0;
  };
  async function deliver(event) {
    for (let retry = 0; !signal2.aborted; retry++) {
      try {
        await session.receive(event);
        return;
      } catch {
        if (retry >= 3) {
          session.log.warn("Discord could not deliver a message to Timon");
          return;
        }
        await sleep(500 * 2 ** retry, signal2);
      }
    }
  }
  function connect() {
    return new Promise((resolve) => {
      const socket = new WebSocket(new URL("/?v=10&encoding=json", resume?.resume_gateway_url ?? GATEWAY));
      let ended = false;
      let waiting = false;
      let heartbeat;
      const timeout = setTimeout(() => finish(), 3e4);
      const abort = () => finish(1e3);
      function finish(code = 4e3) {
        if (ended) return;
        ended = true;
        clearTimeout(timeout);
        clearTimeout(heartbeat);
        signal2.removeEventListener("abort", abort);
        if (socket.readyState <= WebSocket.OPEN) socket.close(code === 1e3 ? 1e3 : 4e3);
        resolve(code);
      }
      function send(op, d) {
        if (ended || socket.readyState !== WebSocket.OPEN) return;
        socket.send(JSON.stringify({ op, d }));
      }
      signal2.addEventListener("abort", abort, { once: true });
      socket.onclose = ({ code }) => finish(code);
      socket.onerror = () => finish();
      socket.onmessage = ({ data }) => {
        if (ended || typeof data !== "string") return;
        let json;
        try {
          json = JSON.parse(data);
        } catch {
          return;
        }
        const packet = frame.safeParse(json).data;
        if (!packet) return;
        const { op, d, s, t } = packet;
        if (op === 10 && !heartbeat) {
          const interval = hello.safeParse(d).data?.heartbeat_interval;
          if (!interval) return finish();
          const tick = () => {
            if (waiting) return finish();
            waiting = true;
            send(1, sequence);
            heartbeat = setTimeout(tick, interval);
          };
          heartbeat = setTimeout(tick, Math.random() * interval);
          const token = session.secrets.token;
          if (resume) send(6, { token, session_id: resume.session_id, seq: sequence });
          else {
            identifyAfter = Date.now() + 5e3;
            send(2, { token, intents: INTENTS, properties: { os: process.platform, browser: "Timon", device: "Timon" } });
          }
        } else if (op === 11) waiting = false;
        else if (op === 1) send(1, sequence);
        else if (op === 7) finish();
        else if (op === 9) {
          if (d !== true) forget();
          finish();
        } else if (op === 0 && s != null && t) {
          sequence = s;
          if (t === "READY" || t === "RESUMED") {
            if (t === "READY") {
              resume = ready.safeParse(d).data;
              if (!resume) return finish();
              events = new Events(resume.user.id, session);
            }
            clearTimeout(timeout);
            attempts = 0;
            session.online();
          } else {
            const event = events?.dispatch(t, d);
            if (event) void deliver(event);
          }
        }
      };
    });
  }
  const run = async () => {
    while (!signal2.aborted) {
      const code = await connect().catch(() => 4e3);
      if (signal2.aborted) return;
      if (fatal[code]) {
        refused.set(key, fatal[code]);
        session.failed(new DriverError("not_allowed", fatal[code]));
        return;
      }
      if ([4007, 4009, 1e3, 1001].includes(code)) forget();
      session.connecting("Reconnecting to Discord");
      const delay = Math.min(6e4, 1e3 * 2 ** Math.min(attempts++, 6)) * (1 + Math.random() / 2);
      await sleep(Math.max(delay, resume ? 0 : identifyAfter - Date.now()), signal2);
    }
  };
  const running = run();
  return {
    ...outgoing(session),
    places: async (cursor) => events?.places(cursor) ?? { places: [] },
    async close() {
      stop.abort();
      await running;
    }
  };
}

// src/index.ts
var discord = {
  own: {
    secrets: ["token"],
    open: openDiscord,
    async identify(input) {
      const bot2 = await identify2(input);
      checked(input.secrets.token);
      return bot2;
    }
  },
  // A guild installation alone says nothing about who can run an agent.
  official: { platform: "discord", ownerOf: () => null }
};
function apply(ctx) {
  installMessaging(ctx, discord);
}
export {
  apply,
  discord
};
