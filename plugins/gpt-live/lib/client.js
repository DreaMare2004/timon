// src/client.tsx
import { installPackageStyles, scopedToPackage } from "@timon/system";

// timon:styles
var styles_default = ":where([data-timon-in-gpt-live]) .mt-0\\.5, :where([data-timon-in-gpt-live]).mt-0\\.5 {\nmargin-top: 0.125rem\n}\n:where([data-timon-in-gpt-live]) .flex, :where([data-timon-in-gpt-live]).flex {\ndisplay: flex\n}\n:where([data-timon-in-gpt-live]) .hidden, :where([data-timon-in-gpt-live]).hidden {\ndisplay: none\n}\n:where([data-timon-in-gpt-live]) .h-7, :where([data-timon-in-gpt-live]).h-7 {\nheight: 1.75rem\n}\n:where([data-timon-in-gpt-live]) .w-40, :where([data-timon-in-gpt-live]).w-40 {\nwidth: 10rem\n}\n:where([data-timon-in-gpt-live]) .min-w-0, :where([data-timon-in-gpt-live]).min-w-0 {\nmin-width: 0px\n}\n:where([data-timon-in-gpt-live]) .flex-wrap, :where([data-timon-in-gpt-live]).flex-wrap {\nflex-wrap: wrap\n}\n:where([data-timon-in-gpt-live]) .items-center, :where([data-timon-in-gpt-live]).items-center {\nalign-items: center\n}\n:where([data-timon-in-gpt-live]) .justify-between, :where([data-timon-in-gpt-live]).justify-between {\njustify-content: space-between\n}\n:where([data-timon-in-gpt-live]) .gap-3, :where([data-timon-in-gpt-live]).gap-3 {\ngap: 0.75rem\n}\n:where([data-timon-in-gpt-live]) .gap-6, :where([data-timon-in-gpt-live]).gap-6 {\ngap: 1.5rem\n}\n:where([data-timon-in-gpt-live]) :is(.space-y-4 > :not([hidden]) ~ :not([hidden])), :where([data-timon-in-gpt-live]):is(.space-y-4 > :not([hidden]) ~ :not([hidden])) {\n--tw-space-y-reverse: 0;\nmargin-top: calc(1rem * calc(1 - var(--tw-space-y-reverse)));\nmargin-bottom: calc(1rem * var(--tw-space-y-reverse))\n}\n:where([data-timon-in-gpt-live]) .text-\\[12px\\], :where([data-timon-in-gpt-live]).text-\\[12px\\] {\nfont-size: 12px\n}\n:where([data-timon-in-gpt-live]) .text-\\[13px\\], :where([data-timon-in-gpt-live]).text-\\[13px\\] {\nfont-size: 13px\n}\n:where([data-timon-in-gpt-live]) .font-medium, :where([data-timon-in-gpt-live]).font-medium {\nfont-weight: 500\n}\n:where([data-timon-in-gpt-live]) .leading-snug, :where([data-timon-in-gpt-live]).leading-snug {\nline-height: 1.375\n}\n:where([data-timon-in-gpt-live]) .text-destructive, :where([data-timon-in-gpt-live]).text-destructive {\ncolor: hsl(var(--destructive))\n}\n:where([data-timon-in-gpt-live]) .text-emerald-600, :where([data-timon-in-gpt-live]).text-emerald-600 {\n--tw-text-opacity: 1;\ncolor: rgb(5 150 105 / var(--tw-text-opacity, 1))\n}\n:where([data-timon-in-gpt-live]) .text-muted-foreground, :where([data-timon-in-gpt-live]).text-muted-foreground {\ncolor: hsl(var(--muted-foreground))\n}\n:where([data-timon-in-gpt-live]) .text-warning, :where([data-timon-in-gpt-live]).text-warning {\ncolor: hsl(var(--warning))\n}\n:where([data-timon-in-gpt-live]) .ring, :where([data-timon-in-gpt-live]).ring {\n--tw-ring-offset-shadow: var(--tw-ring-inset) 0 0 0 var(--tw-ring-offset-width) var(--tw-ring-offset-color);\n--tw-ring-shadow: var(--tw-ring-inset) 0 0 0 calc(3px + var(--tw-ring-offset-width)) var(--tw-ring-color);\nbox-shadow: var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow, 0 0 #0000)\n}\n:where([data-timon-in-gpt-live]) .filter, :where([data-timon-in-gpt-live]).filter {\nfilter: var(--tw-blur) var(--tw-brightness) var(--tw-contrast) var(--tw-grayscale) var(--tw-hue-rotate) var(--tw-invert) var(--tw-saturate) var(--tw-sepia) var(--tw-drop-shadow)\n}\n@keyframes enter {\nfrom {\nopacity: var(--tw-enter-opacity, 1);\ntransform: translate3d(var(--tw-enter-translate-x, 0), var(--tw-enter-translate-y, 0), 0) scale3d(var(--tw-enter-scale, 1), var(--tw-enter-scale, 1), var(--tw-enter-scale, 1)) rotate(var(--tw-enter-rotate, 0))\n}\n}\n@keyframes exit {\nto {\nopacity: var(--tw-exit-opacity, 1);\ntransform: translate3d(var(--tw-exit-translate-x, 0), var(--tw-exit-translate-y, 0), 0) scale3d(var(--tw-exit-scale, 1), var(--tw-exit-scale, 1), var(--tw-exit-scale, 1)) rotate(var(--tw-exit-rotate, 0))\n}\n}\n:where([data-timon-in-gpt-live]) .running, :where([data-timon-in-gpt-live]).running {\nanimation-play-state: running\n}\n:where([data-timon-in-gpt-live]) .paused, :where([data-timon-in-gpt-live]).paused {\nanimation-play-state: paused\n}";

// src/client/daemon.ts
var BEAT_MS = 5e3;
var RETRY_MS = 1e3;
var MAX_FAILURES = 5;
async function readStatus(api) {
  try {
    const res = await api("status", { cache: "no-store" });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}
async function readAccounts(api) {
  const res = await api("accounts", { cache: "no-store" });
  if (!res.ok) throw new Error("the accounts could not be read");
  return (await res.json()).accounts;
}
async function accountDetails() {
  const details = /* @__PURE__ */ new Map();
  try {
    const res = await fetch("/api/ui/providers/overview/provider-codex", { cache: "no-store", signal: AbortSignal.timeout(2e3) });
    if (!res.ok) return details;
    const { provider } = await res.json();
    const { host, accounts } = provider.connection;
    if (host?.identity) details.set(host.backend, host.identity);
    for (const account of accounts) {
      if (account.identity) details.set(account.instance, account.identity);
    }
  } catch {
  }
  return details;
}
var json = (body) => ({ method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
var call = (id) => `calls/${encodeURIComponent(id)}`;
var codeOf = (body) => {
  const code = body?.code;
  return typeof code === "string" ? code : "";
};
async function openSession(api, callId, input, signal) {
  const res = await api(call(callId), { ...json(input), signal });
  const body = await res.json().catch(() => null);
  return res.ok && typeof body?.sdp === "string" ? { ok: true, sdp: body.sdp } : { ok: false, code: codeOf(body) };
}
function createBell(realtime, callId, signal) {
  let rung = false;
  let wake = () => {
  };
  const ring = () => {
    rung = true;
    wake();
  };
  const off = realtime.subscribe("changed", (payload) => {
    if (payload?.callId === callId) ring();
  });
  const stop = () => {
    off();
    ring();
  };
  signal.addEventListener("abort", stop, { once: true });
  return {
    /** Before a read: what rings during it asks for another. */
    reset() {
      rung = false;
    },
    async wait(ms) {
      if (rung) return;
      await new Promise((resolve) => {
        const timer = setTimeout(resolve, ms);
        wake = () => {
          clearTimeout(timer);
          resolve();
        };
      });
    },
    off() {
      off();
      signal.removeEventListener("abort", stop);
    }
  };
}
async function watchSession(api, realtime, callId, handlers, signal, retryMs = RETRY_MS) {
  let after = 0;
  let failures = 0;
  const bell = createBell(realtime, callId, signal);
  try {
    while (!signal.aborted) {
      let body;
      bell.reset();
      try {
        const res = await api(`${call(callId)}/events?after=${after}`, { cache: "no-store", signal });
        const answer = await res.json();
        if (res.status === 404 || res.status === 401 || res.status === 403) {
          if (!signal.aborted) handlers.ended(codeOf(answer) || "unreachable");
          return;
        }
        if (!res.ok) throw new Error(String(res.status));
        body = answer;
      } catch {
        if (signal.aborted) return;
        failures += 1;
        if (failures >= MAX_FAILURES) {
          handlers.ended("unreachable");
          return;
        }
        await bell.wait(retryMs);
        continue;
      }
      failures = 0;
      if (signal.aborted) return;
      for (const event of body.events ?? []) {
        if (typeof event.seq === "number") after = Math.max(after, event.seq);
        if (event.type === "delegation" && typeof event.id === "string") {
          handlers.delegation(event.id, typeof event.request === "string" ? event.request : "");
        }
      }
      if (body.ended) {
        handlers.ended(body.ended.error ? codeOf(body.ended.error) : null);
        return;
      }
      await bell.wait(BEAT_MS);
    }
  } finally {
    bell.off();
  }
}
async function sayInSession(api, callId, text2, kind) {
  try {
    return (await api(`${call(callId)}/say`, json({ text: text2.slice(0, 4e3), kind }))).ok;
  } catch {
    return false;
  }
}
function reportTrouble(api, callId, what) {
  void api(`${call(callId)}/trouble`, { ...json({ what: what.slice(0, 300) }), keepalive: true }).catch(() => {
  });
}
function closeSession(api, callId) {
  void api(call(callId), { method: "DELETE", keepalive: true }).catch(() => {
  });
}

// src/client/events.ts
var IGNORED = /* @__PURE__ */ new Set([
  "created",
  "updated",
  "usage.updated",
  "context.appended",
  "commentary.appended",
  "thinking.appended",
  "delegation.context.appended",
  "input_audio.appended",
  // The words of the `*.added` fragments again, grouped by turn.
  "turn.created",
  "turn.delta",
  "turn.done"
]);
function timeline(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.round(value) : null;
}
function text(value) {
  return typeof value === "string" && value ? value : null;
}
function contentText(content) {
  if (!Array.isArray(content)) return "";
  return content.map((part) => part && typeof part === "object" ? text(part.text) ?? "" : "").join(" ").trim();
}
function readChannelEvent(data) {
  let raw;
  try {
    const parsed = JSON.parse(data);
    if (!parsed || typeof parsed !== "object") return { kind: "ignored" };
    raw = parsed;
  } catch {
    return { kind: "ignored" };
  }
  const type = text(raw.type);
  if (!type) return { kind: "ignored" };
  const name = type.startsWith("session.") ? type.slice("session.".length) : type;
  const unknown = { kind: "unknown", type: type.replace(/[^\w./-]/g, "?").slice(0, 80) };
  switch (name) {
    case "started":
      return { kind: "started" };
    case "closed":
      return { kind: "closed", reason: [raw.reason, raw.code, raw.error?.code, raw.error?.message].map(text).filter(Boolean).join(", ") || null };
    case "input_transcript.added":
    case "output_transcript.added": {
      const delta = text(raw.item?.text);
      if (!delta) return { kind: "ignored" };
      return {
        kind: "transcript",
        speaker: name.startsWith("input_") ? "user" : "voice",
        delta,
        startMs: timeline(raw.start_ms),
        endMs: timeline(raw.end_ms)
      };
    }
    case "delegation.created": {
      const id = text(raw.item?.id);
      if (!id) return unknown;
      return {
        kind: "delegation",
        id,
        target: text(raw.item?.target),
        request: contentText(raw.item?.content),
        offsetMs: timeline(raw.offset_ms)
      };
    }
    case "error":
      return { kind: "error", message: [raw.error?.type, raw.error?.code, raw.error?.message].map(text).filter(Boolean).join(", ") || "unknown error" };
    default:
      return IGNORED.has(name) ? { kind: "ignored" } : unknown;
  }
}
var SAME_DELEGATION_MS = 1e4;
function createDelegationGate() {
  const seen = /* @__PURE__ */ new Set();
  let channelSpeaks = false;
  let daemonAt = Number.NEGATIVE_INFINITY;
  return {
    /** The user spoke: what comes next is a new request. */
    heard() {
      daemonAt = Number.NEGATIVE_INFINITY;
    },
    fromChannel(id, now) {
      channelSpeaks = true;
      if (seen.has(id) || now - daemonAt < SAME_DELEGATION_MS) return false;
      seen.add(id);
      return true;
    },
    fromDaemon(id, now) {
      if (channelSpeaks || seen.has(id)) return false;
      seen.add(id);
      daemonAt = now;
      return true;
    }
  };
}

// src/client/facts.ts
function missionFacts(facts) {
  const lines = [["Agent", facts.agent], ["Backend", facts.backend], ["Model", facts.model]].map(([label, value]) => [label, value?.replace(/\s+/g, " ").trim().slice(0, 80)]).filter(([, value]) => !!value).map(([label, value]) => `- ${label}: ${value}`);
  const name = facts.agent?.replace(/\s+/g, " ").trim().slice(0, 80);
  return lines.length > 0 ? `Facts about this mission:
${lines.join("\n")}${name ? `
Your name is ${name}.` : ""}` : "Facts about this mission: none are known.";
}

// src/client/strings.ts
import { createTranslator } from "@timon/ui";

// locales/de.json
var de_default = {
  enable: "Unterhaltungsmodus aktivieren",
  toggleFailed: "Die Einstellung konnte nicht geändert werden.",
  pace: "Sprechtempo",
  paceCalm: "Ruhig",
  paceNormal: "Normal",
  paceFast: "Schnell",
  codexChecking: "Codex wird geprüft…",
  codexUnavailable: "Der Status von Codex konnte nicht gelesen werden.",
  codexCliMissing: "Die Codex-CLI ist auf diesem Computer nicht installiert.",
  codexCliOutdated: "Codex {version} ist zu alt: Aktualisieren Sie auf {required} oder neuer.",
  codexNoAccount: "Ihnen steht kein Codex-Konto zur Verfügung.",
  hostAccount: "Codex auf diesem Computer",
  codexSignedOut: "Codex ist nicht mit ChatGPT angemeldet.",
  codexReady: "Bereit: Ihre ChatGPT-Anmeldung wird verwendet (Codex {version}).",
  disabled: "GPT-Live ist in den Einstellungen ausgeschaltet."
};

// locales/en.json
var en_default = {
  enable: "Enable conversation mode",
  toggleFailed: "The setting could not be changed.",
  pace: "Speaking pace",
  paceCalm: "Calm",
  paceNormal: "Normal",
  paceFast: "Fast",
  codexChecking: "Checking Codex…",
  codexUnavailable: "The state of Codex could not be read.",
  codexCliMissing: "The Codex CLI is not installed on this computer.",
  codexCliOutdated: "Codex {version} is too old: update it to {required} or later.",
  codexNoAccount: "You have no Codex account to use.",
  hostAccount: "Codex on this computer",
  codexSignedOut: "Codex is not signed in with ChatGPT.",
  codexReady: "Ready: your ChatGPT sign-in is used (Codex {version}).",
  disabled: "GPT-Live is turned off in the settings."
};

// locales/es.json
var es_default = {
  enable: "Activar el modo conversación",
  toggleFailed: "No se pudo cambiar el ajuste.",
  pace: "Ritmo de la voz",
  paceCalm: "Pausado",
  paceNormal: "Normal",
  paceFast: "Rápido",
  codexChecking: "Comprobando Codex…",
  codexUnavailable: "No se ha podido leer el estado de Codex.",
  codexCliMissing: "La CLI de Codex no está instalada en este equipo.",
  codexCliOutdated: "Codex {version} es demasiado antiguo: actualízalo a {required} o posterior.",
  codexNoAccount: "No tienes ninguna cuenta de Codex que usar.",
  hostAccount: "Codex en este equipo",
  codexSignedOut: "Codex no ha iniciado sesión con ChatGPT.",
  codexReady: "Listo: se usa tu sesión de ChatGPT (Codex {version}).",
  disabled: "GPT-Live está desactivado en los ajustes."
};

// locales/fr.json
var fr_default = {
  enable: "Activer le mode conversation",
  toggleFailed: "Le réglage n'a pas pu être modifié.",
  pace: "Débit de la voix",
  paceCalm: "Calme",
  paceNormal: "Normal",
  paceFast: "Rapide",
  codexChecking: "Vérification de Codex…",
  codexUnavailable: "L’état de Codex n’a pas pu être lu.",
  codexCliMissing: "Le CLI Codex n’est pas installé sur cet ordinateur.",
  codexCliOutdated: "Codex {version} est trop ancien : passez à la version {required} ou plus récente.",
  codexNoAccount: "Vous n’avez aucun compte Codex utilisable.",
  hostAccount: "Codex sur cet ordinateur",
  codexSignedOut: "Codex n’est pas connecté avec ChatGPT.",
  codexReady: "Prêt : votre connexion ChatGPT est utilisée (Codex {version}).",
  disabled: "GPT-Live est désactivé dans les réglages."
};

// locales/it.json
var it_default = {
  enable: "Attiva la modalità conversazione",
  toggleFailed: "Impossibile modificare l’impostazione.",
  pace: "Ritmo della voce",
  paceCalm: "Calmo",
  paceNormal: "Normale",
  paceFast: "Veloce",
  codexChecking: "Verifica di Codex…",
  codexUnavailable: "Impossibile leggere lo stato di Codex.",
  codexCliMissing: "La CLI di Codex non è installata su questo computer.",
  codexCliOutdated: "Codex {version} è troppo vecchio: aggiornalo alla versione {required} o successiva.",
  codexNoAccount: "Non hai alcun account Codex utilizzabile.",
  hostAccount: "Codex su questo computer",
  codexSignedOut: "Codex non ha effettuato l’accesso con ChatGPT.",
  codexReady: "Pronto: viene usato il tuo accesso ChatGPT (Codex {version}).",
  disabled: "GPT-Live è disattivato nelle impostazioni."
};

// locales/ja.json
var ja_default = {
  enable: "会話モードを有効にする",
  toggleFailed: "設定を変更できませんでした。",
  pace: "話す速さ",
  paceCalm: "ゆっくり",
  paceNormal: "標準",
  paceFast: "速い",
  codexChecking: "Codex を確認しています…",
  codexUnavailable: "Codex の状態を読み取れませんでした。",
  codexCliMissing: "このコンピューターに Codex CLI がインストールされていません。",
  codexCliOutdated: "Codex {version} は古すぎます。{required} 以降に更新してください。",
  codexNoAccount: "利用できる Codex アカウントがありません。",
  hostAccount: "このコンピューターの Codex",
  codexSignedOut: "Codex が ChatGPT でサインインしていません。",
  codexReady: "準備完了：ChatGPT のサインインを使用します（Codex {version}）。",
  disabled: "GPT-Live は設定でオフになっています。"
};

// locales/ko.json
var ko_default = {
  enable: "대화 모드 사용",
  toggleFailed: "설정을 변경할 수 없습니다.",
  pace: "말하기 속도",
  paceCalm: "차분하게",
  paceNormal: "보통",
  paceFast: "빠르게",
  codexChecking: "Codex 확인 중…",
  codexUnavailable: "Codex 상태를 읽을 수 없습니다.",
  codexCliMissing: "이 컴퓨터에 Codex CLI가 설치되어 있지 않습니다.",
  codexCliOutdated: "Codex {version} 버전은 너무 오래되었습니다. {required} 이상으로 업데이트하세요.",
  codexNoAccount: "사용할 수 있는 Codex 계정이 없습니다.",
  hostAccount: "이 컴퓨터의 Codex",
  codexSignedOut: "Codex가 ChatGPT로 로그인되어 있지 않습니다.",
  codexReady: "준비 완료: ChatGPT 로그인을 사용합니다(Codex {version}).",
  disabled: "GPT-Live가 설정에서 꺼져 있습니다."
};

// locales/nl.json
var nl_default = {
  enable: "Gespreksmodus inschakelen",
  toggleFailed: "De instelling kon niet worden gewijzigd.",
  pace: "Spreektempo",
  paceCalm: "Rustig",
  paceNormal: "Normaal",
  paceFast: "Snel",
  codexChecking: "Codex controleren…",
  codexUnavailable: "De status van Codex kon niet worden gelezen.",
  codexCliMissing: "De Codex CLI is niet geïnstalleerd op deze computer.",
  codexCliOutdated: "Codex {version} is te oud: werk bij naar {required} of nieuwer.",
  codexNoAccount: "Je hebt geen Codex-account om te gebruiken.",
  hostAccount: "Codex op deze computer",
  codexSignedOut: "Codex is niet aangemeld met ChatGPT.",
  codexReady: "Klaar: je ChatGPT-aanmelding wordt gebruikt (Codex {version}).",
  disabled: "GPT-Live staat uit in de instellingen."
};

// locales/pl.json
var pl_default = {
  enable: "Włącz tryb rozmowy",
  toggleFailed: "Nie udało się zmienić ustawienia.",
  pace: "Tempo mówienia",
  paceCalm: "Spokojne",
  paceNormal: "Normalne",
  paceFast: "Szybkie",
  codexChecking: "Sprawdzanie Codex…",
  codexUnavailable: "Nie udało się odczytać stanu Codex.",
  codexCliMissing: "Codex CLI nie jest zainstalowany na tym komputerze.",
  codexCliOutdated: "Codex {version} jest za stary: zaktualizuj go do wersji {required} lub nowszej.",
  codexNoAccount: "Nie masz konta Codex, którego można użyć.",
  hostAccount: "Codex na tym komputerze",
  codexSignedOut: "Codex nie jest zalogowany przez ChatGPT.",
  codexReady: "Gotowe: używane jest Twoje logowanie ChatGPT (Codex {version}).",
  disabled: "GPT-Live jest wyłączony w ustawieniach."
};

// locales/pt-BR.json
var pt_BR_default = {
  enable: "Ativar o modo de conversa",
  toggleFailed: "Não foi possível alterar a configuração.",
  pace: "Ritmo da voz",
  paceCalm: "Calmo",
  paceNormal: "Normal",
  paceFast: "Rápido",
  codexChecking: "Verificando o Codex…",
  codexUnavailable: "Não foi possível ler o estado do Codex.",
  codexCliMissing: "A CLI do Codex não está instalada neste computador.",
  codexCliOutdated: "O Codex {version} é antigo demais: atualize para a versão {required} ou mais recente.",
  codexNoAccount: "Você não tem uma conta do Codex para usar.",
  hostAccount: "Codex neste computador",
  codexSignedOut: "O Codex não está conectado com o ChatGPT.",
  codexReady: "Pronto: seu login do ChatGPT é usado (Codex {version}).",
  disabled: "O GPT-Live está desativado nas configurações."
};

// locales/zh-CN.json
var zh_CN_default = {
  enable: "启用语音通话模式",
  toggleFailed: "无法更改此设置。",
  pace: "语速",
  paceCalm: "舒缓",
  paceNormal: "正常",
  paceFast: "较快",
  codexChecking: "正在检查 Codex…",
  codexUnavailable: "无法读取 Codex 的状态。",
  codexCliMissing: "这台电脑上未安装 Codex CLI。",
  codexCliOutdated: "Codex {version} 版本过旧：请更新到 {required} 或更高版本。",
  codexNoAccount: "您没有可用的 Codex 账号。",
  hostAccount: "此电脑上的 Codex",
  codexSignedOut: "Codex 尚未使用 ChatGPT 登录。",
  codexReady: "已就绪：使用您的 ChatGPT 登录（Codex {version}）。",
  disabled: "GPT-Live 已在设置中关闭。"
};

// src/client/strings.ts
var t = createTranslator({ de: de_default, en: en_default, es: es_default, fr: fr_default, it: it_default, ja: ja_default, ko: ko_default, nl: nl_default, pl: pl_default, "pt-BR": pt_BR_default, "zh-CN": zh_CN_default });

// src/client/engine.ts
var DAEMON_DELEGATION_GRACE_MS = 1500;
var REASON_MS = 3500;
var ICE_TIMEOUT_MS = 1e4;
var STATUS_MS = 2500;
var TURN_GAP_MS = 400;
var TURN_MAX_CHARS = 8e3;
var QUIET_MS = 1200;
var SAY_START_MS = 15e3;
var TICK_MS = 300;
var OPENING = "The messages you start with are the written history of this chat, already handled. Do not greet, answer or act on them: stay silent until the user speaks. They go from the oldest to the newest: asked to go on or to pick up where you left off, the user means the last ones.";
var HANDLED = { role: "assistant", text: "(Handled in the chat. Waiting for the user to speak.)" };
var ERRORS = {
  gpt_live_disabled: "needs-setup",
  gpt_live_codex_cli_missing: "needs-setup",
  gpt_live_codex_cli_outdated: "needs-setup",
  gpt_live_codex_no_account: "needs-setup",
  gpt_live_codex_signed_out: "needs-setup",
  gpt_live_codex_account_unavailable: "account",
  gpt_live_codex_usage_limit: "quota",
  gpt_live_codex_refused: "unavailable",
  gpt_live_codex_incompatible: "unsupported",
  gpt_live_codex_call_not_found: "network",
  unreachable: "network"
};
var errorOf = (code) => ERRORS[code] ?? "crashed";
function statusLine(status) {
  switch (status.state) {
    case "cli_missing":
      return t("codexCliMissing");
    case "cli_outdated":
      return t("codexCliOutdated", { version: status.version ?? "?", required: status.required });
    case "no_account":
      return t("codexNoAccount");
    case "signed_out":
      return t("codexSignedOut");
    case "ready":
      return t("codexReady", { version: status.version ?? "?" });
  }
}
var later = (ms) => new Promise((resolve) => {
  setTimeout(resolve, ms);
});
async function waitForIce(peer) {
  if (peer.iceGatheringState === "complete") return;
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      peer.removeEventListener("icegatheringstatechange", onState);
      reject(new Error("ICE gathering timed out"));
    }, ICE_TIMEOUT_MS);
    function onState() {
      if (peer.iceGatheringState !== "complete") return;
      clearTimeout(timer);
      peer.removeEventListener("icegatheringstatechange", onState);
      resolve();
    }
    peer.addEventListener("icegatheringstatechange", onState);
  });
}
var letters = (text2) => text2.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
async function startSession(api, realtime, options) {
  const { callId, account, microphone, output, signal, onEvent } = options;
  const peer = new RTCPeerConnection();
  const watching = new AbortController();
  const gate = createDelegationGate();
  const timers = /* @__PURE__ */ new Set();
  const unknown = /* @__PURE__ */ new Set();
  const turns = { user: null, voice: null };
  let readings = [];
  let over = false;
  let gone = false;
  let detach = () => {
  };
  let remote = null;
  let spokeAt = 0;
  let asked = null;
  const emit = (event) => {
    if (!over) onEvent(event);
  };
  const after = (ms, run) => {
    const timer = setTimeout(() => {
      timers.delete(timer);
      run();
    }, ms);
    timers.add(timer);
  };
  const settle = (result, which = () => true) => {
    const due = readings.filter(which);
    readings = readings.filter((reading) => !due.includes(reading));
    for (const reading of due) reading.done(result);
  };
  const stop = () => {
    if (over) return;
    over = true;
    signal.removeEventListener("abort", stop);
    watching.abort();
    clearInterval(tick);
    timers.forEach(clearTimeout);
    timers.clear();
    detach();
    channel.close();
    peer.close();
    if (!gone) closeSession(api, callId);
    settle("dropped");
  };
  const end = (code) => {
    if (over) return;
    if (code === "gpt_live_codex_max_duration") emit({ type: "ended", reason: "limit" });
    else if (code === null || code === "gpt_live_codex_closed") emit({ type: "ended", reason: "service" });
    else {
      emit({ type: "error", code: errorOf(code), message: code || "the session ended", fatal: true });
      emit({ type: "ended", reason: "error" });
    }
    stop();
  };
  const closeTurn = (speaker) => {
    const turn = turns[speaker];
    turns[speaker] = null;
    if (turn) emit(told(speaker, turn, true));
  };
  const hear = (speaker, delta, startMs, endMs) => {
    let turn = turns[speaker];
    const apart = turn && startMs !== null && turn.endMs !== null && startMs - turn.endMs > TURN_GAP_MS;
    if (turn && (apart || turn.text.length > TURN_MAX_CHARS)) {
      closeTurn(speaker);
      turn = null;
    }
    turn = turn ? { ...turn, text: turn.text + delta, endMs: endMs ?? turn.endMs } : { id: crypto.randomUUID(), text: delta, startMs, endMs };
    turns[speaker] = turn;
    emit(told(speaker, turn, false));
  };
  const request = (id, text2) => {
    closeTurn("user");
    emit({ type: "request", requestId: id, text: text2.trim() || null });
  };
  const onMessage = (raw) => {
    const event = readChannelEvent(raw);
    switch (event.kind) {
      case "started":
        emit({ type: "connected" });
        return;
      case "transcript":
        if (event.speaker === "user") {
          if (asked && event.startMs !== null && event.startMs < asked.until && letters(asked.text).includes(letters(event.delta))) return;
          if (letters(event.delta.replace(/\[[^\]]*\]?/g, ""))) {
            gate.heard();
            listen();
          }
        } else {
          spokeAt = Date.now();
          for (const reading of readings) reading.started = true;
        }
        hear(event.speaker, event.delta, event.startMs, event.endMs);
        return;
      case "delegation":
        if (event.target !== null && event.target !== "client") return;
        if (event.request && event.offsetMs !== null) asked = { text: event.request, until: event.offsetMs };
        if (gate.fromChannel(event.id, Date.now())) request(event.id, event.request);
        return;
      case "closed":
        reportTrouble(api, callId, `the service closed the session, ${event.reason ?? "no reason given"}`);
        after(REASON_MS, () => end(null));
        return;
      case "error":
        console.warn(`[gpt-live] ${event.message}`);
        reportTrouble(api, callId, `the service told an error, ${event.message}`);
        return;
      case "unknown":
        if (!unknown.has(event.type)) console.info(`[gpt-live] unknown event: ${event.type}`);
        unknown.add(event.type);
        return;
      case "ignored":
    }
  };
  const listen = () => {
    if (remote) remote.enabled = true;
  };
  peer.addEventListener("track", (event) => {
    if (over) return;
    detach();
    remote = event.track;
    detach = output.attach(new MediaStream([event.track]), () => peer.getStats());
  });
  for (const track of microphone.stream.getAudioTracks()) peer.addTrack(track, microphone.stream);
  const channel = peer.createDataChannel("oai-events");
  channel.addEventListener("message", ({ data }) => {
    if (!over && typeof data === "string") onMessage(data);
  });
  channel.addEventListener("close", () => {
    if (over) return;
    reportTrouble(api, callId, `its channel closed, link ${peer.connectionState}, ice ${peer.iceConnectionState}`);
    after(REASON_MS, () => end("unreachable"));
  });
  const tick = setInterval(() => {
    const now = Date.now();
    if (now - spokeAt <= QUIET_MS) return;
    listen();
    settle("said", (reading) => reading.started);
    settle("dropped", (reading) => now - reading.since > SAY_START_MS);
  }, TICK_MS);
  signal.addEventListener("abort", stop, { once: true });
  try {
    await peer.setLocalDescription(await peer.createOffer());
    await waitForIce(peer);
    const sdp = peer.localDescription?.sdp;
    if (!sdp) throw new Error("no SDP offer");
    const history = options.context?.history ?? [];
    const opened = await openSession(api, callId, {
      sdp,
      // How a voice behaves in Timon is in the prompt the daemon opens the session with: `brief` would say it twice.
      instructions: `The user's interface language is ${options.language ?? "unknown"}.
${missionFacts(options.context?.facts ?? {})}
${OPENING}`,
      history: history.at(-1)?.role === "user" ? [...history, HANDLED] : history,
      ...account === null ? {} : { account }
    }, signal);
    if (over) throw new Error("the call ended while it was opening");
    if (!opened.ok) {
      gone = opened.code !== "";
      const code = account !== null && opened.code === "gpt_live_codex_signed_out" ? "account" : errorOf(opened.code);
      emit({ type: "error", code, message: opened.code || "the session did not open", fatal: true });
      throw new Error(opened.code || "the session did not open");
    }
    void watchSession(api, realtime, callId, {
      delegation: (id, text2) => after(DAEMON_DELEGATION_GRACE_MS, () => {
        if (gate.fromDaemon(id, Date.now())) request(id, text2);
      }),
      ended: (code) => {
        gone = code !== "unreachable";
        end(code);
      }
    }, watching.signal);
    await peer.setRemoteDescription({ type: "answer", sdp: opened.sdp });
  } catch (error) {
    stop();
    throw error;
  }
  return {
    async say({ text: text2, kind }) {
      if (over) return "dropped";
      const reading = new Promise((resolve) => {
        readings.push({ started: false, since: Date.now(), done: resolve });
      });
      const mine = readings.at(-1);
      if (!await sayInSession(api, callId, text2, kind)) settle("dropped", (each) => each === mine);
      return reading;
    },
    interrupt() {
      if (remote && Date.now() - spokeAt <= QUIET_MS) remote.enabled = false;
      settle("interrupted", (reading) => reading.started);
    },
    stop,
    setHidden(hidden) {
      if (hidden || over) return;
      const { connectionState } = peer;
      if (connectionState === "failed" || connectionState === "closed" || channel.readyState === "closed") end("unreachable");
    }
  };
}
function told(speaker, { id, text: text2, startMs, endMs }, final) {
  return {
    type: speaker === "user" ? "heard" : "spoken",
    turnId: id,
    text: text2,
    final,
    ...startMs === null ? {} : { startMs },
    ...endMs === null || startMs !== null && endMs < startMs ? {} : { endMs }
  };
}
function createEngine(api, realtime) {
  return {
    id: "gpt-live",
    label: "GPT-Live",
    accountProvider: "ChatGPT",
    languages: { codes: [], mode: "auto" },
    capabilities: { bargeIn: true, verbatim: false },
    async availability() {
      const status = await Promise.race([readStatus(api), later(STATUS_MS).then(() => "slow")]);
      if (status === "slow") return { state: "ready" };
      if (!status) return { state: "unavailable", reason: t("codexUnavailable") };
      if (!status.enabled) return { state: "needs-setup", reason: t("disabled") };
      return status.state === "ready" ? { state: "ready" } : { state: "needs-setup", reason: statusLine(status) };
    },
    async accounts(options) {
      const listed = await readAccounts(api);
      const details = options?.forSettings && listed.length > 1 ? await accountDetails() : null;
      return listed.map(({ id, label, usable, reopensAt }) => ({
        id,
        label: label ?? t("hostAccount"),
        detail: details?.get(id),
        usable,
        ...reopensAt === null ? {} : { reopensAt }
      }));
    },
    start: (options) => startSession(api, realtime, options)
  };
}

// src/client/settings.tsx
import { createElement, useCallback, useEffect, useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Switch } from "@timon/ui";
var ENABLED_KEY = "TIMON_GPT_LIVE_ENABLED";
var PACE_KEY = "TIMON_GPT_LIVE_PACE";
var CHANGED = "timon:call-settings-changed";
function settingsOf(api) {
  return function GptLiveSettings() {
    const [status, setStatus] = useState("loading");
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);
    const refresh = useCallback(async () => {
      setStatus(await readStatus(api));
    }, []);
    useEffect(() => {
      void refresh();
    }, [refresh]);
    const save = async (key, value) => {
      setBusy(true);
      setFailed(false);
      try {
        const res = await fetch("/api/ui/settings", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ key, value })
        });
        if (!res.ok) throw new Error(String(res.status));
        await refresh();
        window.dispatchEvent(new Event(CHANGED));
      } catch {
        setFailed(true);
      } finally {
        setBusy(false);
      }
    };
    const known = status !== "loading" && status !== null ? status : null;
    const line = known ? statusLine(known) : t(status === "loading" ? "codexChecking" : "codexUnavailable");
    const tone = !known ? "text-muted-foreground" : known.state === "ready" ? "text-emerald-600" : "text-warning";
    return /* @__PURE__ */ createElement("div", { className: "space-y-4" }, /* @__PURE__ */ createElement("div", { className: "flex items-center justify-between gap-6" }, /* @__PURE__ */ createElement("div", { className: "min-w-0" }, /* @__PURE__ */ createElement("p", { className: "text-[13px] font-medium leading-snug" }, t("enable")), /* @__PURE__ */ createElement("p", { role: "status", className: `mt-0.5 text-[12px] leading-snug ${tone}` }, line)), /* @__PURE__ */ createElement(
      Switch,
      {
        checked: known?.enabled ?? false,
        disabled: busy || !known,
        onCheckedChange: (on) => {
          void save(ENABLED_KEY, on ? "1" : "0");
        },
        "aria-label": t("enable")
      }
    )), /* @__PURE__ */ createElement("div", { className: "flex flex-wrap items-center justify-between gap-3" }, /* @__PURE__ */ createElement("p", { className: "text-[13px] font-medium leading-snug" }, t("pace")), /* @__PURE__ */ createElement(Select, { value: known?.pace ?? "normal", disabled: busy || !known, onValueChange: (value) => {
      void save(PACE_KEY, value);
    } }, /* @__PURE__ */ createElement(SelectTrigger, { className: "h-7 w-40 text-[12px]", "aria-label": t("pace") }, /* @__PURE__ */ createElement(SelectValue, null)), /* @__PURE__ */ createElement(SelectContent, null, /* @__PURE__ */ createElement(SelectItem, { value: "calm" }, t("paceCalm")), /* @__PURE__ */ createElement(SelectItem, { value: "normal" }, t("paceNormal")), /* @__PURE__ */ createElement(SelectItem, { value: "fast" }, t("paceFast"))))), failed && /* @__PURE__ */ createElement("p", { role: "alert", className: "text-[12px] text-destructive" }, t("toggleFailed")));
  };
}

// src/client.tsx
var PLUGIN = "gpt-live";
function apply(ctx) {
  ctx.effect(() => installPackageStyles(PLUGIN, styles_default));
  const engine = createEngine(ctx.api, ctx.realtime);
  ctx.slots.register({ slot: "voice.engine", key: engine.id, voice: engine }, scopedToPackage(PLUGIN, settingsOf(ctx.api)));
}
export {
  apply
};
