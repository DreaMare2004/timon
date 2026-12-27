// src/client.tsx
import { installPackageStyles, scopedToPackage } from "@timon/system";

// timon:styles
var styles_default = ":where([data-timon-in-mcp-apps]) .m-0, :where([data-timon-in-mcp-apps]).m-0 {\nmargin: 0px\n}\n:where([data-timon-in-mcp-apps]) .mb-2, :where([data-timon-in-mcp-apps]).mb-2 {\nmargin-bottom: 0.5rem\n}\n:where([data-timon-in-mcp-apps]) .mb-3, :where([data-timon-in-mcp-apps]).mb-3 {\nmargin-bottom: 0.75rem\n}\n:where([data-timon-in-mcp-apps]) .mb-8, :where([data-timon-in-mcp-apps]).mb-8 {\nmargin-bottom: 2rem\n}\n:where([data-timon-in-mcp-apps]) .ml-1, :where([data-timon-in-mcp-apps]).ml-1 {\nmargin-left: 0.25rem\n}\n:where([data-timon-in-mcp-apps]) .ml-auto, :where([data-timon-in-mcp-apps]).ml-auto {\nmargin-left: auto\n}\n:where([data-timon-in-mcp-apps]) .flex, :where([data-timon-in-mcp-apps]).flex {\ndisplay: flex\n}\n:where([data-timon-in-mcp-apps]) .max-w-\\[760px\\], :where([data-timon-in-mcp-apps]).max-w-\\[760px\\] {\nmax-width: 760px\n}\n:where([data-timon-in-mcp-apps]) .flex-col, :where([data-timon-in-mcp-apps]).flex-col {\nflex-direction: column\n}\n:where([data-timon-in-mcp-apps]) .items-baseline, :where([data-timon-in-mcp-apps]).items-baseline {\nalign-items: baseline\n}\n:where([data-timon-in-mcp-apps]) .gap-3, :where([data-timon-in-mcp-apps]).gap-3 {\ngap: 0.75rem\n}\n:where([data-timon-in-mcp-apps]) .gap-8, :where([data-timon-in-mcp-apps]).gap-8 {\ngap: 2rem\n}\n:where([data-timon-in-mcp-apps]) .text-\\[12\\.5px\\], :where([data-timon-in-mcp-apps]).text-\\[12\\.5px\\] {\nfont-size: 12.5px\n}\n:where([data-timon-in-mcp-apps]) .text-\\[12px\\], :where([data-timon-in-mcp-apps]).text-\\[12px\\] {\nfont-size: 12px\n}\n:where([data-timon-in-mcp-apps]) .text-\\[13px\\], :where([data-timon-in-mcp-apps]).text-\\[13px\\] {\nfont-size: 13px\n}\n:where([data-timon-in-mcp-apps]) .text-\\[18px\\], :where([data-timon-in-mcp-apps]).text-\\[18px\\] {\nfont-size: 18px\n}\n:where([data-timon-in-mcp-apps]) .font-medium, :where([data-timon-in-mcp-apps]).font-medium {\nfont-weight: 500\n}\n:where([data-timon-in-mcp-apps]) .font-normal, :where([data-timon-in-mcp-apps]).font-normal {\nfont-weight: 400\n}\n:where([data-timon-in-mcp-apps]) .font-semibold, :where([data-timon-in-mcp-apps]).font-semibold {\nfont-weight: 600\n}\n:where([data-timon-in-mcp-apps]) .tabular-nums, :where([data-timon-in-mcp-apps]).tabular-nums {\n--tw-numeric-spacing: tabular-nums;\nfont-variant-numeric: var(--tw-ordinal) var(--tw-slashed-zero) var(--tw-numeric-figure) var(--tw-numeric-spacing) var(--tw-numeric-fraction)\n}\n:where([data-timon-in-mcp-apps]) .leading-relaxed, :where([data-timon-in-mcp-apps]).leading-relaxed {\nline-height: 1.625\n}\n:where([data-timon-in-mcp-apps]) .-tracking-\\[0\\.01em\\], :where([data-timon-in-mcp-apps]).-tracking-\\[0\\.01em\\] {\nletter-spacing: -0.01em\n}\n:where([data-timon-in-mcp-apps]) .text-muted-foreground, :where([data-timon-in-mcp-apps]).text-muted-foreground {\ncolor: hsl(var(--muted-foreground))\n}\n:where([data-timon-in-mcp-apps]) .text-primary, :where([data-timon-in-mcp-apps]).text-primary {\ncolor: hsl(var(--primary))\n}\n:where([data-timon-in-mcp-apps]) .filter, :where([data-timon-in-mcp-apps]).filter {\nfilter: var(--tw-blur) var(--tw-brightness) var(--tw-contrast) var(--tw-grayscale) var(--tw-hue-rotate) var(--tw-invert) var(--tw-saturate) var(--tw-sepia) var(--tw-drop-shadow)\n}\n@keyframes enter {\nfrom {\nopacity: var(--tw-enter-opacity, 1);\ntransform: translate3d(var(--tw-enter-translate-x, 0), var(--tw-enter-translate-y, 0), 0) scale3d(var(--tw-enter-scale, 1), var(--tw-enter-scale, 1), var(--tw-enter-scale, 1)) rotate(var(--tw-enter-rotate, 0))\n}\n}\n@keyframes exit {\nto {\nopacity: var(--tw-exit-opacity, 1);\ntransform: translate3d(var(--tw-exit-translate-x, 0), var(--tw-exit-translate-y, 0), 0) scale3d(var(--tw-exit-scale, 1), var(--tw-exit-scale, 1), var(--tw-exit-scale, 1)) rotate(var(--tw-exit-rotate, 0))\n}\n}\n:where([data-timon-in-mcp-apps]) .hover\\:underline:hover, :where([data-timon-in-mcp-apps]).hover\\:underline:hover {\ntext-decoration-line: underline\n}\n:where([data-timon-in-mcp-apps]) .focus-visible\\:underline:focus-visible, :where([data-timon-in-mcp-apps]).focus-visible\\:underline:focus-visible {\ntext-decoration-line: underline\n}";

// src/connectors-section.tsx
import { createElement, useCallback, useEffect, useRef, useState } from "react";
import { ConnectorCards, connectorCategories, Link, onConnectorsChanged } from "@timon/system";
import { useMcpTab } from "@timon/ui";

// src/order.ts
var HOME_PER_CATEGORY = 6;
function connectorsInOrder(views) {
  return [...views].sort((a, b) => Number(b.state.connected) - Number(a.state.connected));
}
function sectionViews(apps, view) {
  if (view.category) return connectorsInOrder(apps.filter((app) => app.category === view.category));
  return view.inSpace ? apps.filter((app) => !app.state.connected && !app.state.blocked) : connectorsInOrder(apps);
}

// src/strings.ts
import { createTranslator } from "@timon/ui";

// locales/de.json
var de_default = {
  loadFailed: "Die Konnektoren konnten nicht geladen werden. Prüfe, ob Timon läuft, und lade die Seite neu.",
  seeAll: "Alle ansehen",
  seeAllNamed: "Alle Konnektoren in {name} ansehen",
  footer: "Jeder Konnektor ist ein entfernter MCP-Server seines Anbieters, der empfängt, was deine Agents ihm senden. Nur die Agents, die du auswählst, erhalten ihn. Agents auf einem Backend, das nur lokale MCP-Server lädt, überspringen entfernte Konnektoren."
};

// locales/en.json
var en_default = {
  loadFailed: "The connectors could not be loaded. Check that Timon is running, then reload the page.",
  seeAll: "See all",
  seeAllNamed: "See all connectors in {name}",
  footer: "Each connector is a remote MCP server hosted by its publisher, which receives what your agents send it. Only the agents you choose get it. Agents on a backend that only loads local MCP servers skip remote connectors."
};

// locales/es.json
var es_default = {
  loadFailed: "No se pudieron cargar los conectores. Comprueba que Timon esté en ejecución y recarga la página.",
  seeAll: "Ver todo",
  seeAllNamed: "Ver todos los conectores de {name}",
  footer: "Cada conector es un servidor MCP remoto alojado por su editor, que recibe lo que tus agentes le envían. Solo lo reciben los agentes que elijas. Los agentes de un backend que solo carga servidores MCP locales omiten los conectores remotos."
};

// locales/fr.json
var fr_default = {
  loadFailed: "Impossible de charger les connecteurs. Vérifiez que Timon tourne, puis rechargez la page.",
  seeAll: "Tout voir",
  seeAllNamed: "Voir tous les connecteurs de {name}",
  footer: "Chaque connecteur est un serveur MCP distant hébergé par son éditeur, qui reçoit ce que vos agents lui envoient. Seuls les agents que vous choisissez le reçoivent. Les agents d’un backend qui ne charge que des serveurs MCP locaux ignorent les connecteurs distants."
};

// locales/it.json
var it_default = {
  loadFailed: "Impossibile caricare i connettori. Controlla che Timon sia in esecuzione, poi ricarica la pagina.",
  seeAll: "Mostra tutti",
  seeAllNamed: "Mostra tutti i connettori di {name}",
  footer: "Ogni connettore è un server MCP remoto ospitato dal suo editore, che riceve ciò che i tuoi agenti gli inviano. Lo ricevono solo gli agenti che scegli. Gli agenti su un backend che carica solo server MCP locali ignorano i connettori remoti."
};

// locales/ja.json
var ja_default = {
  loadFailed: "コネクタを読み込めませんでした。Timon が実行中か確認してから、ページを再読み込みしてください。",
  seeAll: "すべて表示",
  seeAllNamed: "{name}のコネクタをすべて表示",
  footer: "各コネクタは提供元がホストするリモート MCP サーバーで、エージェントが送る内容を受け取ります。使えるのは選んだエージェントだけです。ローカルの MCP サーバーしか読み込まないバックエンドのエージェントは、リモートコネクタを使いません。"
};

// locales/ko.json
var ko_default = {
  loadFailed: "커넥터를 불러올 수 없습니다. Timon이 실행 중인지 확인한 뒤 페이지를 새로 고치세요.",
  seeAll: "모두 보기",
  seeAllNamed: "{name}의 모든 커넥터 보기",
  footer: "각 커넥터는 게시자가 호스팅하는 원격 MCP 서버이며, 에이전트가 보내는 내용을 받습니다. 선택한 에이전트만 사용할 수 있습니다. 로컬 MCP 서버만 불러오는 백엔드의 에이전트는 원격 커넥터를 건너뜁니다."
};

// locales/nl.json
var nl_default = {
  loadFailed: "De connectors konden niet worden geladen. Controleer of Timon draait en herlaad de pagina.",
  seeAll: "Alles bekijken",
  seeAllNamed: "Alle connectors in {name} bekijken",
  footer: "Elke connector is een externe MCP-server van de uitgever, die ontvangt wat je agents ernaar sturen. Alleen de agents die je kiest, krijgen hem. Agents op een backend die alleen lokale MCP-servers laadt, slaan externe connectors over."
};

// locales/pl.json
var pl_default = {
  loadFailed: "Nie udało się wczytać konektorów. Sprawdź, czy Timon działa, i odśwież stronę.",
  seeAll: "Zobacz wszystkie",
  seeAllNamed: "Zobacz wszystkie złącza w kategorii {name}",
  footer: "Każde złącze to zdalny serwer MCP prowadzony przez wydawcę, który otrzymuje to, co wysyłają mu agenci. Dostają go tylko wybrani przez Ciebie agenci. Agenci na backendzie, który ładuje tylko lokalne serwery MCP, pomijają zdalne złącza."
};

// locales/pt-BR.json
var pt_BR_default = {
  loadFailed: "Não foi possível carregar os conectores. Verifique se o Timon está em execução e recarregue a página.",
  seeAll: "Ver tudo",
  seeAllNamed: "Ver todos os conectores de {name}",
  footer: "Cada conector é um servidor MCP remoto hospedado pelo seu editor, que recebe o que seus agentes enviam. Só os agentes que você escolher o recebem. Agentes em um backend que só carrega servidores MCP locais ignoram conectores remotos."
};

// locales/zh-CN.json
var zh_CN_default = {
  loadFailed: "无法加载连接器。请确认 Timon 正在运行，然后重新加载页面。",
  seeAll: "查看全部",
  seeAllNamed: "查看 {name} 中的所有连接器",
  footer: "每个连接器都是由发布方托管的远程 MCP 服务器，会接收你的智能体发送的内容。只有你选择的智能体能使用它。仅加载本地 MCP 服务器的后端上的智能体会跳过远程连接器。"
};

// src/strings.ts
var t = createTranslator({ de: de_default, en: en_default, es: es_default, fr: fr_default, it: it_default, ja: ja_default, ko: ko_default, nl: nl_default, pl: pl_default, "pt-BR": pt_BR_default, "zh-CN": zh_CN_default });

// src/connectors-section.tsx
function ConnectorsSection() {
  const tab = useMcpTab();
  const category = tab?.category;
  const listedElsewhere = tab?.connectedOnly === true || (tab?.query ?? "") !== "";
  const inSpace = tab !== null;
  const [apps, setApps] = useState(null);
  const [vaultOff, setVaultOff] = useState(false);
  const [failed, setFailed] = useState(false);
  const mounted = useRef(true);
  const refresh = useCallback(async () => {
    try {
      const r = await fetch("/api/ui/mcp-apps", { cache: "no-store" });
      if (!r.ok) throw new Error(String(r.status));
      const j = await r.json();
      if (!mounted.current) return;
      setApps(j.apps);
      setVaultOff(j.vault === false);
      setFailed(false);
    } catch {
      if (mounted.current) setFailed(true);
    }
  }, []);
  useEffect(() => {
    mounted.current = true;
    void refresh();
    const leave = onConnectorsChanged(() => {
      void refresh();
    });
    return () => {
      mounted.current = false;
      leave();
    };
  }, [refresh]);
  const views = sectionViews(apps ?? [], { category, inSpace });
  const groups = connectorCategories().map(({ id, label, href }) => ({ id, label, href, items: views.filter((view) => view.category === id) })).filter(({ items }) => items.length > 0);
  const bounded = inSpace && !category;
  if (listedElsewhere) return null;
  if (failed && !apps) return /* @__PURE__ */ createElement("p", { className: "mb-2 text-[12.5px] text-muted-foreground" }, t("loadFailed"));
  if (groups.length === 0) return null;
  return /* @__PURE__ */ createElement("div", { className: "mb-8 flex flex-col gap-8", "data-connectors-section": true }, groups.map(({ id, label, href, items }) => /* @__PURE__ */ createElement("section", { key: id, "aria-label": label }, !tab?.category && /* @__PURE__ */ createElement("div", { className: "mb-3 flex items-baseline gap-3" }, /* @__PURE__ */ createElement(
    "h2",
    {
      id: `mcp-connectors-${id}`,
      "data-toc": label,
      "data-toc-count": items.length,
      className: "m-0 text-[18px] font-semibold -tracking-[0.01em]"
    },
    label,
    " ",
    /* @__PURE__ */ createElement("span", { className: "ml-1 font-normal tabular-nums text-muted-foreground" }, items.length)
  ), bounded && items.length > HOME_PER_CATEGORY && /* @__PURE__ */ createElement(
    Link,
    {
      href,
      "aria-label": t("seeAllNamed", { name: label }),
      className: "ml-auto text-[13px] font-medium text-primary hover:underline focus-visible:underline"
    },
    t("seeAll")
  )), /* @__PURE__ */ createElement(ConnectorCards, { apps: bounded ? items.slice(0, HOME_PER_CATEGORY) : items, vaultOff }))), /* @__PURE__ */ createElement("p", { className: "m-0 max-w-[760px] text-[12px] leading-relaxed text-muted-foreground" }, t("footer")));
}

// src/client.tsx
var PLUGIN = "mcp-apps";
function apply(ctx) {
  ctx.effect(() => installPackageStyles(PLUGIN, styles_default));
  ctx.effect(() => ctx.slots.register({ slot: "mcp.featured", order: 10 }, scopedToPackage(PLUGIN, ConnectorsSection)));
}
export {
  apply
};
