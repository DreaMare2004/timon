// src/settings.tsx
import { Fragment as Fragment2, createElement as createElement4, useCallback, useEffect, useState } from "react";

// ../../app/node_modules/lucide-react/dist/esm/createLucideIcon.js
import { forwardRef as forwardRef2, createElement as createElement2 } from "react";

// ../../app/node_modules/lucide-react/dist/esm/shared/src/utils.js
var toKebabCase = (string) => string.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
var mergeClasses = (...classes) => classes.filter((className, index, array) => {
  return Boolean(className) && className.trim() !== "" && array.indexOf(className) === index;
}).join(" ").trim();

// ../../app/node_modules/lucide-react/dist/esm/Icon.js
import { forwardRef, createElement } from "react";

// ../../app/node_modules/lucide-react/dist/esm/defaultAttributes.js
var defaultAttributes = {
  xmlns: "http://www.w3.org/2000/svg",
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round"
};

// ../../app/node_modules/lucide-react/dist/esm/Icon.js
var Icon = forwardRef(
  ({
    color = "currentColor",
    size = 24,
    strokeWidth = 2,
    absoluteStrokeWidth,
    className = "",
    children,
    iconNode,
    ...rest
  }, ref) => {
    return createElement(
      "svg",
      {
        ref,
        ...defaultAttributes,
        width: size,
        height: size,
        stroke: color,
        strokeWidth: absoluteStrokeWidth ? Number(strokeWidth) * 24 / Number(size) : strokeWidth,
        className: mergeClasses("lucide", className),
        ...rest
      },
      [
        ...iconNode.map(([tag, attrs]) => createElement(tag, attrs)),
        ...Array.isArray(children) ? children : [children]
      ]
    );
  }
);

// ../../app/node_modules/lucide-react/dist/esm/createLucideIcon.js
var createLucideIcon = (iconName, iconNode) => {
  const Component = forwardRef2(
    ({ className, ...props }, ref) => createElement2(Icon, {
      ref,
      iconNode,
      className: mergeClasses(`lucide-${toKebabCase(iconName)}`, className),
      ...props
    })
  );
  Component.displayName = `${iconName}`;
  return Component;
};

// ../../app/node_modules/lucide-react/dist/esm/icons/external-link.js
var ExternalLink = createLucideIcon("ExternalLink", [
  ["path", { d: "M15 3h6v6", key: "1q9fwt" }],
  ["path", { d: "M10 14 21 3", key: "gplh6r" }],
  ["path", { d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6", key: "a6xqqp" }]
]);

// src/settings.tsx
import {
  PRIVACY_DOCS_URL,
  fetchTelemetryPreference,
  putTelemetryPreference,
  telemetryStatusText
} from "@timon/system";
import {
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DropdownMenuItem,
  ProviderSection,
  ProviderSettingRow
} from "@timon/ui";

// src/dialog-scope.tsx
import { Fragment, createElement as createElement3 } from "react";
import { scopedToPackage } from "@timon/system";
var DialogScope = scopedToPackage("telemetry", ({ children }) => /* @__PURE__ */ createElement3(Fragment, null, children));

// src/strings.ts
import { createTranslator } from "@timon/ui";

// locales/de.json
var de_default = {
  title: "Anonyme Nutzungsstatistik",
  share: "Anonyme Nutzungsstatistik teilen",
  turnOff: "Ausschalten",
  turnOn: "Einschalten",
  details: "Was gesendet wird",
  more: "Weitere Aktionen",
  close: "Schließen",
  sentTitle: "Was gesendet wird",
  sent: "App-Version, Betriebssystem, Prozessortyp und Lizenzstufe; Starts und Updates der App; welche Bereiche der App geöffnet werden; Einrichtungsschritte; genutzte Funktionen und ob sie funktioniert haben; Durchläufe mit Dauer, Ergebnis und Token-Anzahl; welche eingebauten Werkzeuge und KI-Anbieter genutzt werden; eine tägliche Zahl der Agenten, Projekte und Plugins; Aktionen zu Aufgaben, Plugins, Lizenz und Browser.",
  neverTitle: "Was nie gesendet wird",
  never: "Deine Prompts, Antworten oder Dateien; Namen deiner Projekte, Agenten, Skills, Routinen oder MCP-Server; Pfade, URLs und Befehle; Fehlermeldungen; deine E-Mail-Adresse, dein Benutzername oder Computername. Deine Netzwerkadresse steht nie in einem Ereignis, auch wenn der Server sie sieht, wie jeder Server.",
  learnMore: "Datenschutzhinweis lesen",
  loadFailed: "Diese Einstellung konnte nicht gelesen werden."
};

// locales/en.json
var en_default = {
  title: "Anonymous usage statistics",
  share: "Share anonymous usage statistics",
  turnOff: "Turn off",
  turnOn: "Turn on",
  details: "What is sent",
  more: "More actions",
  close: "Close",
  sentTitle: "What is sent",
  sent: "App version, operating system, processor type and licence tier; app starts and updates; which parts of the app are opened; setup steps; features used and whether they worked; turns, their duration, outcome and token counts; which built-in tools and AI providers are used; a daily count of agents, projects and plugins; task, plugin, licence and browser actions.",
  neverTitle: "What is never sent",
  never: "Your prompts, answers or files; names of your projects, agents, skills, routines or MCP servers; paths, URLs and commands; error messages; your email, user name or computer name. Your network address is never put in an event, though the server sees it, like any server.",
  learnMore: "Read the privacy notice",
  loadFailed: "Could not read this setting."
};

// locales/es.json
var es_default = {
  title: "Estadísticas de uso anónimas",
  share: "Compartir estadísticas de uso anónimas",
  turnOff: "Desactivar",
  turnOn: "Activar",
  details: "Qué se envía",
  more: "Más acciones",
  close: "Cerrar",
  sentTitle: "Qué se envía",
  sent: "Versión de la app, sistema operativo, tipo de procesador y nivel de licencia; inicios y actualizaciones de la app; qué partes de la app se abren; pasos de configuración; funciones usadas y si funcionaron; turnos, su duración, resultado y número de tokens; qué herramientas integradas y proveedores de IA se usan; un recuento diario de agentes, proyectos y complementos; acciones de tareas, complementos, licencia y navegador.",
  neverTitle: "Qué nunca se envía",
  never: "Tus prompts, respuestas o archivos; nombres de tus proyectos, agentes, skills, rutinas o servidores MCP; rutas, URL y comandos; mensajes de error; tu correo, nombre de usuario o nombre del ordenador. Tu dirección de red nunca se incluye en un evento, aunque el servidor la ve, como cualquier servidor.",
  learnMore: "Leer el aviso de privacidad",
  loadFailed: "No se pudo leer este ajuste."
};

// locales/fr.json
var fr_default = {
  title: "Statistiques d'usage anonymes",
  share: "Partager des statistiques d'usage anonymes",
  turnOff: "Désactiver",
  turnOn: "Activer",
  details: "Ce qui est envoyé",
  more: "Plus d'actions",
  close: "Fermer",
  sentTitle: "Ce qui est envoyé",
  sent: "Version de l'app, système d'exploitation, type de processeur et niveau de licence ; démarrages et mises à jour ; parties de l'app ouvertes ; étapes de l'installation ; fonctionnalités utilisées et leur réussite ; tours, leur durée, leur issue et leur nombre de jetons ; outils intégrés et fournisseurs d'IA utilisés ; un décompte quotidien des agents, projets et plugins ; actions sur les tâches, plugins, licence et navigateur.",
  neverTitle: "Ce qui n'est jamais envoyé",
  never: "Vos prompts, réponses ou fichiers ; les noms de vos projets, agents, skills, routines ou serveurs MCP ; chemins, URL et commandes ; messages d'erreur ; votre e-mail, nom d'utilisateur ou nom d'ordinateur. Votre adresse réseau n'est jamais mise dans un événement, même si le serveur la voit, comme tout serveur.",
  learnMore: "Lire la notice de confidentialité",
  loadFailed: "Impossible de lire ce réglage."
};

// locales/it.json
var it_default = {
  title: "Statistiche d’uso anonime",
  share: "Condividi statistiche d’uso anonime",
  turnOff: "Disattiva",
  turnOn: "Attiva",
  details: "Che cosa viene inviato",
  more: "Altre azioni",
  close: "Chiudi",
  sentTitle: "Cosa viene inviato",
  sent: "Versione dell’app, sistema operativo, tipo di processore e livello di licenza; avvii e aggiornamenti dell’app; quali parti dell’app vengono aperte; passaggi di configurazione; funzioni usate e se hanno funzionato; turni, con durata, esito e numero di token; quali strumenti integrati e fornitori di IA vengono usati; un conteggio giornaliero di agenti, progetti e plugin; azioni su attività, plugin, licenza e browser.",
  neverTitle: "Cosa non viene mai inviato",
  never: "I tuoi prompt, le risposte o i file; i nomi dei tuoi progetti, agenti, skill, routine o server MCP; percorsi, URL e comandi; messaggi di errore; la tua email, il nome utente o il nome del computer. Il tuo indirizzo di rete non viene mai inserito in un evento, anche se il server lo vede, come ogni server.",
  learnMore: "Leggi l’informativa sulla privacy",
  loadFailed: "Impossibile leggere questa impostazione."
};

// locales/ja.json
var ja_default = {
  title: "匿名の使用状況統計",
  share: "匿名の使用状況統計を共有",
  turnOff: "オフにする",
  turnOn: "オンにする",
  details: "送信される内容",
  more: "その他の操作",
  close: "閉じる",
  sentTitle: "送信されるもの",
  sent: "アプリのバージョン、オペレーティングシステム、プロセッサの種類、ライセンスの種別。アプリの起動と更新。開かれたアプリの画面。セットアップの手順。使用した機能とその成否。ターンの所要時間、結果、トークン数。使用した組み込みツールとAIプロバイダー。エージェント、プロジェクト、プラグインの1日ごとの数。タスク、プラグイン、ライセンス、ブラウザーの操作。",
  neverTitle: "送信されないもの",
  never: "プロンプト、回答、ファイル。プロジェクト、エージェント、スキル、ルーティン、MCPサーバーの名前。パス、URL、コマンド。エラーメッセージ。メールアドレス、ユーザー名、コンピューター名。ネットワークアドレスがイベントに含まれることはありませんが、どのサーバーでも同じように、サーバー側からは見えます。",
  learnMore: "プライバシーに関する通知を読む",
  loadFailed: "この設定を読み取れませんでした。"
};

// locales/ko.json
var ko_default = {
  title: "익명 사용 통계",
  share: "익명 사용 통계 공유",
  turnOff: "끄기",
  turnOn: "켜기",
  details: "전송되는 내용",
  more: "추가 작업",
  close: "닫기",
  sentTitle: "전송되는 것",
  sent: "앱 버전, 운영 체제, 프로세서 종류, 라이선스 등급. 앱 시작과 업데이트. 앱에서 연 화면. 설정 단계. 사용한 기능과 정상 작동 여부. 턴의 소요 시간, 결과, 토큰 수. 사용한 내장 도구와 AI 제공자. 에이전트, 프로젝트, 플러그인의 일일 개수. 작업, 플러그인, 라이선스, 브라우저 관련 동작.",
  neverTitle: "절대 전송되지 않는 것",
  never: "프롬프트, 답변, 파일. 프로젝트, 에이전트, 스킬, 루틴, MCP 서버의 이름. 경로, URL, 명령. 오류 메시지. 이메일, 사용자 이름, 컴퓨터 이름. 네트워크 주소는 이벤트에 절대 포함되지 않지만, 다른 서버와 마찬가지로 서버에는 보입니다.",
  learnMore: "개인정보 처리 안내 읽기",
  loadFailed: "이 설정을 읽을 수 없습니다."
};

// locales/nl.json
var nl_default = {
  title: "Anonieme gebruiksstatistieken",
  share: "Anonieme gebruiksstatistieken delen",
  turnOff: "Uitschakelen",
  turnOn: "Inschakelen",
  details: "Wat er wordt verstuurd",
  more: "Meer acties",
  close: "Sluiten",
  sentTitle: "Wat er wordt verstuurd",
  sent: "App-versie, besturingssysteem, processortype en licentieniveau; starts en updates van de app; welke delen van de app worden geopend; installatiestappen; gebruikte functies en of ze werkten; beurten met hun duur, resultaat en aantal tokens; welke ingebouwde tools en AI-aanbieders worden gebruikt; een dagelijkse telling van agents, projecten en plug-ins; acties rond taken, plug-ins, licentie en browser.",
  neverTitle: "Wat er nooit wordt verstuurd",
  never: "Je prompts, antwoorden of bestanden; namen van je projecten, agents, skills, routines of MCP-servers; paden, URL’s en opdrachten; foutmeldingen; je e-mailadres, gebruikersnaam of computernaam. Je netwerkadres komt nooit in een gebeurtenis, al ziet de server het wel, zoals elke server.",
  learnMore: "Privacyverklaring lezen",
  loadFailed: "Deze instelling kon niet worden gelezen."
};

// locales/pl.json
var pl_default = {
  title: "Anonimowe statystyki użycia",
  share: "Udostępniaj anonimowe statystyki użycia",
  turnOff: "Wyłącz",
  turnOn: "Włącz",
  details: "Co jest wysyłane",
  more: "Więcej działań",
  close: "Zamknij",
  sentTitle: "Co jest wysyłane",
  sent: "Wersja aplikacji, system operacyjny, typ procesora i poziom licencji; uruchomienia i aktualizacje aplikacji; otwierane części aplikacji; kroki konfiguracji; używane funkcje i to, czy zadziałały; tury, ich czas trwania, wynik i liczba tokenów; używane wbudowane narzędzia i dostawcy AI; dzienna liczba agentów, projektów i wtyczek; działania dotyczące zadań, wtyczek, licencji i przeglądarki.",
  neverTitle: "Co nigdy nie jest wysyłane",
  never: "Twoje prompty, odpowiedzi i pliki; nazwy twoich projektów, agentów, umiejętności, rutyn i serwerów MCP; ścieżki, adresy URL i polecenia; komunikaty o błędach; twój e-mail, nazwa użytkownika i nazwa komputera. Twój adres sieciowy nigdy nie trafia do zdarzenia, choć serwer go widzi, jak każdy serwer.",
  learnMore: "Przeczytaj informację o prywatności",
  loadFailed: "Nie udało się odczytać tego ustawienia."
};

// locales/pt-BR.json
var pt_BR_default = {
  title: "Estatísticas de uso anônimas",
  share: "Compartilhar estatísticas de uso anônimas",
  turnOff: "Desativar",
  turnOn: "Ativar",
  details: "O que é enviado",
  more: "Mais ações",
  close: "Fechar",
  sentTitle: "O que é enviado",
  sent: "Versão do app, sistema operacional, tipo de processador e nível de licença; inicializações e atualizações do app; quais partes do app são abertas; etapas de configuração; recursos usados e se funcionaram; turnos, com duração, resultado e contagem de tokens; quais ferramentas integradas e provedores de IA são usados; uma contagem diária de agentes, projetos e plugins; ações de tarefas, plugins, licença e navegador.",
  neverTitle: "O que nunca é enviado",
  never: "Seus prompts, respostas ou arquivos; nomes dos seus projetos, agentes, skills, rotinas ou servidores MCP; caminhos, URLs e comandos; mensagens de erro; seu e-mail, nome de usuário ou nome do computador. Seu endereço de rede nunca é colocado em um evento, embora o servidor o veja, como qualquer servidor.",
  learnMore: "Ler o aviso de privacidade",
  loadFailed: "Não foi possível ler esta configuração."
};

// locales/zh-CN.json
var zh_CN_default = {
  title: "匿名使用统计",
  share: "共享匿名使用统计",
  turnOff: "关闭",
  turnOn: "开启",
  details: "发送哪些内容",
  more: "更多操作",
  close: "关闭",
  sentTitle: "会发送哪些信息",
  sent: "应用版本、操作系统、处理器类型和许可证等级；应用的启动和更新；打开了应用的哪些部分；设置步骤；使用的功能及其是否成功；每轮对话的时长、结果和 token 数；使用的内置工具和 AI 提供商；智能体、项目和插件的每日数量；任务、插件、许可证和浏览器相关操作。",
  neverTitle: "绝不会发送哪些信息",
  never: "你的提示词、回答或文件；你的项目、智能体、技能、例行任务或 MCP 服务器的名称；路径、网址和命令；错误消息；你的邮箱、用户名或计算机名。你的网络地址绝不会写入事件，但与任何服务器一样，服务器能看到它。",
  learnMore: "阅读隐私声明",
  loadFailed: "无法读取此设置。"
};

// src/strings.ts
var t = createTranslator({ de: de_default, en: en_default, es: es_default, fr: fr_default, it: it_default, ja: ja_default, ko: ko_default, nl: nl_default, pl: pl_default, "pt-BR": pt_BR_default, "zh-CN": zh_CN_default });

// src/settings.tsx
function TelemetrySettings() {
  const [pref, setPref] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [details, setDetails] = useState(false);
  const load = useCallback(async () => {
    const read = await fetchTelemetryPreference();
    if (read) setPref(read);
    else setError(t("loadFailed"));
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  const toggle = async (enabled) => {
    setBusy(true);
    setError("");
    const result = await putTelemetryPreference(enabled);
    if (result.ok) setPref(result.pref);
    else setError(result.message);
    setBusy(false);
  };
  return /* @__PURE__ */ createElement4("div", { className: "max-w-2xl space-y-2", "data-telemetry-settings": "" }, /* @__PURE__ */ createElement4(ProviderSection, { title: t("title") }, /* @__PURE__ */ createElement4(
    ProviderSettingRow,
    {
      "data-telemetry-row": "",
      title: t("share"),
      status: pref ? /* @__PURE__ */ createElement4("span", null, telemetryStatusText(pref)) : void 0,
      action: pref?.editable ? /* @__PURE__ */ createElement4(
        Button,
        {
          type: "button",
          size: "sm",
          variant: "outline",
          className: "h-8",
          disabled: busy,
          onClick: () => {
            void toggle(!pref.enabled);
          },
          "data-telemetry-toggle": pref.enabled ? "off" : "on"
        },
        t(pref.enabled ? "turnOff" : "turnOn")
      ) : void 0,
      menu: /* @__PURE__ */ createElement4(Fragment2, null, /* @__PURE__ */ createElement4(DropdownMenuItem, { onSelect: () => {
        setDetails(true);
      }, "data-telemetry-details": "" }, t("details")), /* @__PURE__ */ createElement4(DropdownMenuItem, { asChild: true }, /* @__PURE__ */ createElement4("a", { href: PRIVACY_DOCS_URL, target: "_blank", rel: "noopener noreferrer", "data-telemetry-notice": "" }, t("learnMore"), /* @__PURE__ */ createElement4(ExternalLink, { className: "ml-auto size-3", "aria-hidden": true })))),
      menuLabel: t("more")
    }
  )), error && /* @__PURE__ */ createElement4("p", { role: "alert", className: "text-[12px] text-destructive" }, error), /* @__PURE__ */ createElement4(Dialog, { open: details, onOpenChange: setDetails }, /* @__PURE__ */ createElement4(DialogContent, { style: { maxWidth: "28rem" } }, /* @__PURE__ */ createElement4(DialogScope, null, /* @__PURE__ */ createElement4(DialogHeader, null, /* @__PURE__ */ createElement4(DialogTitle, null, t("title"))), /* @__PURE__ */ createElement4("div", { className: "space-y-3 text-[13px]" }, /* @__PURE__ */ createElement4("div", { className: "space-y-1" }, /* @__PURE__ */ createElement4("p", { className: "font-medium" }, t("sentTitle")), /* @__PURE__ */ createElement4("p", { className: "leading-snug text-muted-foreground" }, t("sent"))), /* @__PURE__ */ createElement4("div", { className: "space-y-1" }, /* @__PURE__ */ createElement4("p", { className: "font-medium" }, t("neverTitle")), /* @__PURE__ */ createElement4("p", { className: "leading-snug text-muted-foreground" }, t("never")))), /* @__PURE__ */ createElement4(DialogFooter, null, /* @__PURE__ */ createElement4(Button, { type: "button", variant: "ghost", onClick: () => {
    setDetails(false);
  } }, t("close")))))));
}
export {
  TelemetrySettings
};
