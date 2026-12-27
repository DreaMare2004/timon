// src/client.tsx
import { installPackageStyles, scopedToPackage, whileZoneVisible } from "@timon/system";

// timon:styles
var styles_default = ":where([data-timon-in-web-push]) .absolute, :where([data-timon-in-web-push]).absolute {\nposition: absolute\n}\n:where([data-timon-in-web-push]) .ml-auto, :where([data-timon-in-web-push]).ml-auto {\nmargin-left: auto\n}\n:where([data-timon-in-web-push]) .flex, :where([data-timon-in-web-push]).flex {\ndisplay: flex\n}\n:where([data-timon-in-web-push]) .table, :where([data-timon-in-web-push]).table {\ndisplay: table\n}\n:where([data-timon-in-web-push]) .size-2, :where([data-timon-in-web-push]).size-2 {\nwidth: 0.5rem;\nheight: 0.5rem\n}\n:where([data-timon-in-web-push]) .size-3, :where([data-timon-in-web-push]).size-3 {\nwidth: 0.75rem;\nheight: 0.75rem\n}\n:where([data-timon-in-web-push]) .size-4, :where([data-timon-in-web-push]).size-4 {\nwidth: 1rem;\nheight: 1rem\n}\n:where([data-timon-in-web-push]) .w-full, :where([data-timon-in-web-push]).w-full {\nwidth: 100%\n}\n@keyframes spin {\nto {\ntransform: rotate(360deg)\n}\n}\n:where([data-timon-in-web-push]) .animate-spin, :where([data-timon-in-web-push]).animate-spin {\nanimation: spin 1s linear infinite\n}\n:where([data-timon-in-web-push]) .flex-wrap, :where([data-timon-in-web-push]).flex-wrap {\nflex-wrap: wrap\n}\n:where([data-timon-in-web-push]) .items-center, :where([data-timon-in-web-push]).items-center {\nalign-items: center\n}\n:where([data-timon-in-web-push]) .gap-1\\.5, :where([data-timon-in-web-push]).gap-1\\.5 {\ngap: 0.375rem\n}\n:where([data-timon-in-web-push]) .gap-2, :where([data-timon-in-web-push]).gap-2 {\ngap: 0.5rem\n}\n:where([data-timon-in-web-push]) .rounded-full, :where([data-timon-in-web-push]).rounded-full {\nborder-radius: 9999px\n}\n:where([data-timon-in-web-push]) .rounded-md, :where([data-timon-in-web-push]).rounded-md {\nborder-radius: calc(var(--radius) * 0.8)\n}\n:where([data-timon-in-web-push]) .rounded-xl, :where([data-timon-in-web-push]).rounded-xl {\nborder-radius: min(16px, calc(var(--radius) * 1.2))\n}\n:where([data-timon-in-web-push]) .border, :where([data-timon-in-web-push]).border {\nborder-width: 1px\n}\n:where([data-timon-in-web-push]) .border-border\\/60, :where([data-timon-in-web-push]).border-border\\/60 {\nborder-color: hsl(var(--border) / 0.6)\n}\n:where([data-timon-in-web-push]) .border-primary\\/40, :where([data-timon-in-web-push]).border-primary\\/40 {\nborder-color: hsl(var(--primary) / 0.4)\n}\n:where([data-timon-in-web-push]) .bg-emerald-400, :where([data-timon-in-web-push]).bg-emerald-400 {\n--tw-bg-opacity: 1;\nbackground-color: rgb(52 211 153 / var(--tw-bg-opacity, 1))\n}\n:where([data-timon-in-web-push]) .bg-muted-foreground\\/40, :where([data-timon-in-web-push]).bg-muted-foreground\\/40 {\nbackground-color: hsl(var(--muted-foreground) / 0.4)\n}\n:where([data-timon-in-web-push]) .bg-panel-card\\/80, :where([data-timon-in-web-push]).bg-panel-card\\/80 {\nbackground-color: hsl(var(--panel, var(--card)) / var(--panel-alpha, 0.8))\n}\n:where([data-timon-in-web-push]) .bg-primary\\/15, :where([data-timon-in-web-push]).bg-primary\\/15 {\nbackground-color: hsl(var(--primary) / 0.15)\n}\n:where([data-timon-in-web-push]) .px-2\\.5, :where([data-timon-in-web-push]).px-2\\.5 {\npadding-left: 0.625rem;\npadding-right: 0.625rem\n}\n:where([data-timon-in-web-push]) .px-4, :where([data-timon-in-web-push]).px-4 {\npadding-left: 1rem;\npadding-right: 1rem\n}\n:where([data-timon-in-web-push]) .py-1, :where([data-timon-in-web-push]).py-1 {\npadding-top: 0.25rem;\npadding-bottom: 0.25rem\n}\n:where([data-timon-in-web-push]) .py-3, :where([data-timon-in-web-push]).py-3 {\npadding-top: 0.75rem;\npadding-bottom: 0.75rem\n}\n:where([data-timon-in-web-push]) .text-\\[11\\.5px\\], :where([data-timon-in-web-push]).text-\\[11\\.5px\\] {\nfont-size: 11.5px\n}\n:where([data-timon-in-web-push]) .text-\\[11px\\], :where([data-timon-in-web-push]).text-\\[11px\\] {\nfont-size: 11px\n}\n:where([data-timon-in-web-push]) .text-xs, :where([data-timon-in-web-push]).text-xs {\nfont-size: 0.75rem;\nline-height: 1rem\n}\n:where([data-timon-in-web-push]) .text-muted-foreground, :where([data-timon-in-web-push]).text-muted-foreground {\ncolor: hsl(var(--muted-foreground))\n}\n:where([data-timon-in-web-push]) .text-primary, :where([data-timon-in-web-push]).text-primary {\ncolor: hsl(var(--primary))\n}\n:where([data-timon-in-web-push]) .filter, :where([data-timon-in-web-push]).filter {\nfilter: var(--tw-blur) var(--tw-brightness) var(--tw-contrast) var(--tw-grayscale) var(--tw-hue-rotate) var(--tw-invert) var(--tw-saturate) var(--tw-sepia) var(--tw-drop-shadow)\n}\n:where([data-timon-in-web-push]) .transition-colors, :where([data-timon-in-web-push]).transition-colors {\ntransition-property: color, background-color, border-color, text-decoration-color, fill, stroke;\ntransition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);\ntransition-duration: 150ms\n}\n@keyframes enter {\nfrom {\nopacity: var(--tw-enter-opacity, 1);\ntransform: translate3d(var(--tw-enter-translate-x, 0), var(--tw-enter-translate-y, 0), 0) scale3d(var(--tw-enter-scale, 1), var(--tw-enter-scale, 1), var(--tw-enter-scale, 1)) rotate(var(--tw-enter-rotate, 0))\n}\n}\n@keyframes exit {\nto {\nopacity: var(--tw-exit-opacity, 1);\ntransform: translate3d(var(--tw-exit-translate-x, 0), var(--tw-exit-translate-y, 0), 0) scale3d(var(--tw-exit-scale, 1), var(--tw-exit-scale, 1), var(--tw-exit-scale, 1)) rotate(var(--tw-exit-rotate, 0))\n}\n}\n:where([data-timon-in-web-push]) .hover\\:bg-primary\\/25:hover, :where([data-timon-in-web-push]).hover\\:bg-primary\\/25:hover {\nbackground-color: hsl(var(--primary) / 0.25)\n}\n:where([data-timon-in-web-push]) .hover\\:text-foreground:hover, :where([data-timon-in-web-push]).hover\\:text-foreground:hover {\ncolor: hsl(var(--foreground))\n}\n:where([data-timon-in-web-push]) .disabled\\:opacity-50:disabled, :where([data-timon-in-web-push]).disabled\\:opacity-50:disabled {\nopacity: 0.5\n}";

// src/push-toggle.tsx
import { createElement as createElement3, Fragment, useCallback, useEffect, useState } from "react";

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

// ../../app/node_modules/lucide-react/dist/esm/icons/bell-off.js
var BellOff = createLucideIcon("BellOff", [
  ["path", { d: "M8.7 3A6 6 0 0 1 18 8a21.3 21.3 0 0 0 .6 5", key: "o7mx20" }],
  ["path", { d: "M17 17H3s3-2 3-9a4.67 4.67 0 0 1 .3-1.7", key: "16f1lm" }],
  ["path", { d: "M10.3 21a1.94 1.94 0 0 0 3.4 0", key: "qgo35s" }],
  ["path", { d: "m2 2 20 20", key: "1ooewy" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/bell-ring.js
var BellRing = createLucideIcon("BellRing", [
  ["path", { d: "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9", key: "1qo2s2" }],
  ["path", { d: "M10.3 21a1.94 1.94 0 0 0 3.4 0", key: "qgo35s" }],
  ["path", { d: "M4 2C2.8 3.7 2 5.7 2 8", key: "tap9e0" }],
  ["path", { d: "M22 8c0-2.3-.8-4.3-2-6", key: "5bb3ad" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/loader-circle.js
var LoaderCircle = createLucideIcon("LoaderCircle", [
  ["path", { d: "M21 12a9 9 0 1 1-6.219-8.56", key: "13zald" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/send.js
var Send = createLucideIcon("Send", [
  [
    "path",
    {
      d: "M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z",
      key: "1ffxy3"
    }
  ],
  ["path", { d: "m21.854 2.147-10.94 10.939", key: "12cjpa" }]
]);

// src/push-toggle.tsx
import { apiErrorMessage, cn } from "@timon/ui";

// src/strings.ts
import { createTranslator } from "@timon/ui";

// locales/de.json
var de_default = {
  denied: "Benachrichtigungen sind für diese Seite blockiert. Erlaube sie in den Browsereinstellungen wieder und lade die Seite neu.",
  disabled: "Push ist auf dem Server nicht konfiguriert: Die VAPID-Schlüssel fehlen (TIMON_VAPID_PUBLIC_KEY und TIMON_VAPID_PRIVATE_KEY im Tresor). Starte den Dienst neu, sobald sie gesetzt sind.",
  disabledHere: "Benachrichtigungen für dieses Gerät ausgeschaltet.",
  enabled: "Benachrichtigungen für dieses Gerät eingeschaltet.",
  failed: "fehlgeschlagen",
  loading: "Push…",
  off: "Benachrichtigungen sind für dieses Gerät aus",
  on: "Benachrichtigungen sind für dieses Gerät an",
  sent: "An {count, plural, one {# Gerät} other {# Geräte}} gesendet.",
  serverRefused: "Der Server hat das Abonnement abgelehnt.",
  test: "Testen",
  turnOff: "Ausschalten",
  turnOn: "Benachrichtigungen für dieses Gerät einschalten",
  unsupported: "Push ist hier nicht verfügbar: Es braucht einen HTTPS-Ursprung (zum Beispiel eine Tailscale-Adresse) oder localhost."
};

// locales/en.json
var en_default = {
  denied: "Notifications are blocked for this site. Allow them again in the browser settings, then reload the page.",
  disabled: "Push is not configured on the server: the VAPID keys are missing (TIMON_VAPID_PUBLIC_KEY, and TIMON_VAPID_PRIVATE_KEY in the vault). Restart the service once they are set.",
  disabledHere: "Notifications turned off for this device.",
  enabled: "Notifications turned on for this device.",
  failed: "failed",
  loading: "Push…",
  off: "Notifications are off for this device",
  on: "Notifications are on for this device",
  sent: "Sent to {count, plural, one {# device} other {# devices}}.",
  serverRefused: "The server refused the subscription.",
  test: "Test",
  turnOff: "Turn off",
  turnOn: "Turn on notifications for this device",
  unsupported: "Push is unavailable here: it needs an HTTPS origin (for example a Tailscale address) or localhost."
};

// locales/es.json
var es_default = {
  denied: "Las notificaciones están bloqueadas para este sitio. Vuelve a permitirlas en los ajustes del navegador y recarga la página.",
  disabled: "Push no está configurado en el servidor: faltan las claves VAPID (TIMON_VAPID_PUBLIC_KEY y TIMON_VAPID_PRIVATE_KEY en el almacén de secretos). Reinicia el servicio una vez definidas.",
  disabledHere: "Notificaciones desactivadas en este dispositivo.",
  enabled: "Notificaciones activadas en este dispositivo.",
  failed: "error",
  loading: "Push…",
  off: "Las notificaciones están desactivadas en este dispositivo",
  on: "Las notificaciones están activadas en este dispositivo",
  sent: "Enviado a {count, plural, one {# dispositivo} other {# dispositivos}}.",
  serverRefused: "El servidor rechazó la suscripción.",
  test: "Probar",
  turnOff: "Desactivar",
  turnOn: "Activar las notificaciones en este dispositivo",
  unsupported: "Push no está disponible aquí: requiere un origen HTTPS (por ejemplo, una dirección de Tailscale) o localhost."
};

// locales/fr.json
var fr_default = {
  denied: "Notifications refusées pour ce site. Réautorise-les dans les réglages du navigateur, puis recharge la page.",
  disabled: "Push non configuré côté serveur : les clés VAPID manquent (TIMON_VAPID_PUBLIC_KEY, et TIMON_VAPID_PRIVATE_KEY dans le coffre). Redémarre le service une fois qu'elles sont posées.",
  disabledHere: "Notifications désactivées sur cet appareil.",
  enabled: "Notifications activées sur cet appareil.",
  failed: "échec",
  loading: "Push…",
  off: "Notifications inactives sur cet appareil",
  on: "Notifications actives sur cet appareil",
  sent: "Envoyé à {count, plural, one {# appareil} other {# appareils}}.",
  serverRefused: "Le serveur a refusé l'abonnement.",
  test: "Tester",
  turnOff: "Désactiver",
  turnOn: "Activer les notifications sur cet appareil",
  unsupported: "Push indisponible ici : il faut une origine HTTPS (par exemple une adresse Tailscale) ou localhost."
};

// locales/it.json
var it_default = {
  denied: "Le notifiche sono bloccate per questo sito. Consentile di nuovo nelle impostazioni del browser, poi ricarica la pagina.",
  disabled: "Le notifiche push non sono configurate sul server: mancano le chiavi VAPID (TIMON_VAPID_PUBLIC_KEY e TIMON_VAPID_PRIVATE_KEY nell’archivio dei segreti). Riavvia il servizio dopo averle impostate.",
  disabledHere: "Notifiche disattivate per questo dispositivo.",
  enabled: "Notifiche attivate per questo dispositivo.",
  failed: "non riuscita",
  loading: "Push…",
  off: "Le notifiche sono disattivate per questo dispositivo",
  on: "Le notifiche sono attive per questo dispositivo",
  sent: "Inviata a {count, plural, one {# dispositivo} other {# dispositivi}}.",
  serverRefused: "Il server ha rifiutato l’iscrizione.",
  test: "Prova",
  turnOff: "Disattiva",
  turnOn: "Attiva le notifiche per questo dispositivo",
  unsupported: "Le notifiche push non sono disponibili qui: servono un’origine HTTPS (per esempio un indirizzo Tailscale) o localhost."
};

// locales/ja.json
var ja_default = {
  denied: "このサイトの通知はブロックされています。ブラウザーの設定で再度許可してから、ページを再読み込みしてください。",
  disabled: "サーバーでプッシュが設定されていません: VAPID キーがありません (TIMON_VAPID_PUBLIC_KEY と、保管庫の TIMON_VAPID_PRIVATE_KEY)。設定したらサービスを再起動してください。",
  disabledHere: "このデバイスの通知をオフにしました。",
  enabled: "このデバイスの通知をオンにしました。",
  failed: "失敗",
  loading: "プッシュ…",
  off: "このデバイスの通知はオフです",
  on: "このデバイスの通知はオンです",
  sent: "{count} 台のデバイスに送信しました。",
  serverRefused: "サーバーがサブスクリプションを拒否しました。",
  test: "テスト",
  turnOff: "オフにする",
  turnOn: "このデバイスの通知をオンにする",
  unsupported: "ここではプッシュを利用できません: HTTPS のオリジン (例: Tailscale のアドレス) または localhost が必要です。"
};

// locales/ko.json
var ko_default = {
  denied: "이 사이트의 알림이 차단되어 있습니다. 브라우저 설정에서 다시 허용한 뒤 페이지를 새로 고치세요.",
  disabled: "서버에 푸시가 설정되지 않았습니다: VAPID 키가 없습니다 (TIMON_VAPID_PUBLIC_KEY, 볼트의 TIMON_VAPID_PRIVATE_KEY). 설정한 뒤 서비스를 다시 시작하세요.",
  disabledHere: "이 기기의 알림을 껐습니다.",
  enabled: "이 기기의 알림을 켰습니다.",
  failed: "실패",
  loading: "푸시…",
  off: "이 기기의 알림이 꺼져 있습니다",
  on: "이 기기의 알림이 켜져 있습니다",
  sent: "기기 {count}대로 보냈습니다.",
  serverRefused: "서버가 구독을 거부했습니다.",
  test: "테스트",
  turnOff: "끄기",
  turnOn: "이 기기의 알림 켜기",
  unsupported: "여기서는 푸시를 사용할 수 없습니다: HTTPS 출처(예: Tailscale 주소) 또는 localhost가 필요합니다."
};

// locales/nl.json
var nl_default = {
  denied: "Meldingen zijn geblokkeerd voor deze site. Sta ze opnieuw toe in de browserinstellingen en herlaad de pagina.",
  disabled: "Push is niet ingesteld op de server: de VAPID-sleutels ontbreken (TIMON_VAPID_PUBLIC_KEY, en TIMON_VAPID_PRIVATE_KEY in de kluis). Herstart de dienst zodra ze zijn ingesteld.",
  disabledHere: "Meldingen uitgeschakeld voor dit apparaat.",
  enabled: "Meldingen ingeschakeld voor dit apparaat.",
  failed: "mislukt",
  loading: "Push…",
  off: "Meldingen staan uit voor dit apparaat",
  on: "Meldingen staan aan voor dit apparaat",
  sent: "Verzonden naar {count, plural, one {# apparaat} other {# apparaten}}.",
  serverRefused: "De server weigerde het abonnement.",
  test: "Testen",
  turnOff: "Uitschakelen",
  turnOn: "Meldingen inschakelen voor dit apparaat",
  unsupported: "Push is hier niet beschikbaar: het vereist een HTTPS-oorsprong (bijvoorbeeld een Tailscale-adres) of localhost."
};

// locales/pl.json
var pl_default = {
  denied: "Powiadomienia są zablokowane dla tej witryny. Zezwól na nie ponownie w ustawieniach przeglądarki i odśwież stronę.",
  disabled: "Push nie jest skonfigurowany na serwerze: brakuje kluczy VAPID (TIMON_VAPID_PUBLIC_KEY oraz TIMON_VAPID_PRIVATE_KEY w sejfie). Po ich ustawieniu zrestartuj usługę.",
  disabledHere: "Powiadomienia wyłączone dla tego urządzenia.",
  enabled: "Powiadomienia włączone dla tego urządzenia.",
  failed: "nie powiodło się",
  loading: "Push…",
  off: "Powiadomienia są wyłączone dla tego urządzenia",
  on: "Powiadomienia są włączone dla tego urządzenia",
  sent: "Wysłano do urządzeń: {count}.",
  serverRefused: "Serwer odrzucił subskrypcję.",
  test: "Testuj",
  turnOff: "Wyłącz",
  turnOn: "Włącz powiadomienia dla tego urządzenia",
  unsupported: "Push jest tu niedostępny: wymaga źródła HTTPS (np. adresu Tailscale) lub localhost."
};

// locales/pt-BR.json
var pt_BR_default = {
  denied: "As notificações estão bloqueadas para este site. Permita-as novamente nas configurações do navegador e recarregue a página.",
  disabled: "O push não está configurado no servidor: faltam as chaves VAPID (TIMON_VAPID_PUBLIC_KEY e TIMON_VAPID_PRIVATE_KEY no cofre). Reinicie o serviço depois de defini-las.",
  disabledHere: "Notificações desativadas neste dispositivo.",
  enabled: "Notificações ativadas neste dispositivo.",
  failed: "falhou",
  loading: "Push…",
  off: "As notificações estão desativadas neste dispositivo",
  on: "As notificações estão ativadas neste dispositivo",
  sent: "Enviado para {count, plural, one {# dispositivo} other {# dispositivos}}.",
  serverRefused: "O servidor recusou a inscrição.",
  test: "Testar",
  turnOff: "Desativar",
  turnOn: "Ativar as notificações neste dispositivo",
  unsupported: "O push não está disponível aqui: ele exige uma origem HTTPS (por exemplo, um endereço Tailscale) ou localhost."
};

// locales/zh-CN.json
var zh_CN_default = {
  denied: "此网站的通知已被阻止。请在浏览器设置中重新允许通知，再刷新页面。",
  disabled: "服务器未配置推送通知：缺少 VAPID 密钥（TIMON_VAPID_PUBLIC_KEY 和机密库中的 TIMON_VAPID_PRIVATE_KEY）。设置后请重启服务。",
  disabledHere: "已为此设备关闭通知。",
  enabled: "已为此设备开启通知。",
  failed: "失败",
  loading: "正在加载推送设置…",
  off: "此设备已关闭通知",
  on: "此设备已开启通知",
  sent: "已发送到 {count} 台设备。",
  serverRefused: "服务器拒绝了订阅请求。",
  test: "测试",
  turnOff: "关闭",
  turnOn: "为此设备开启通知",
  unsupported: "此处无法使用推送通知：需要 HTTPS 来源（例如 Tailscale 地址）或 localhost。"
};

// src/strings.ts
var t = createTranslator({ de: de_default, en: en_default, es: es_default, fr: fr_default, it: it_default, ja: ja_default, ko: ko_default, nl: nl_default, pl: pl_default, "pt-BR": pt_BR_default, "zh-CN": zh_CN_default });

// src/push-toggle.tsx
function urlBase64ToBytes(base64) {
  const padding = "=".repeat((4 - base64.length % 4) % 4);
  const normalized = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(normalized);
  const buffer = new ArrayBuffer(raw.length);
  const view = new Uint8Array(buffer);
  for (let i = 0; i < raw.length; i++) view[i] = raw.charCodeAt(i);
  return buffer;
}
function deviceLabel() {
  if (typeof navigator === "undefined") return "unknown";
  const ua = navigator.userAgent;
  const os = /Android/i.test(ua) ? "Android" : /iPhone|iPad|iPod/i.test(ua) ? "iOS" : /Windows/i.test(ua) ? "Windows" : /Mac OS X/i.test(ua) ? "macOS" : /Linux/i.test(ua) ? "Linux" : "other";
  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Brave/i.test(ua) ? "Brave" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "browser";
  return `${os} · ${browser}`;
}
function PushToggle() {
  const [state, setState] = useState("loading");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const [publicKey, setPublicKey] = useState(null);
  const refresh = useCallback(async () => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      setState("unsupported");
      return;
    }
    try {
      const r = await fetch("/api/ui/push/config", { cache: "no-store" });
      const j = await r.json();
      if (!j.enabled || !j.public_key) {
        setState("disabled");
        return;
      }
      setPublicKey(j.public_key);
      if (Notification.permission === "denied") {
        setState("denied");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      setState(sub ? "on" : "off");
    } catch {
      setState("disabled");
    }
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  const enable = useCallback(async () => {
    if (!publicKey) return;
    setBusy(true);
    setMessage(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "off");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription() ?? await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToBytes(publicKey)
      });
      const json = sub.toJSON();
      const res = await fetch("/api/ui/push/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          endpoint: json.endpoint,
          keys: json.keys,
          device_label: deviceLabel()
        })
      });
      if (!res.ok) {
        await sub.unsubscribe().catch(() => {
        });
        setMessage(t("serverRefused"));
        setState("off");
        return;
      }
      setState("on");
      setMessage(t("enabled"));
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }, [publicKey]);
  const disable = useCallback(async () => {
    setBusy(true);
    setMessage(null);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/ui/push/unsubscribe", {
          method: "POST",
          headers: { "content-type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({ endpoint: sub.endpoint })
        }).catch(() => {
        });
        await sub.unsubscribe().catch(() => {
        });
      }
      setState("off");
      setMessage(t("disabledHere"));
    } finally {
      setBusy(false);
    }
  }, []);
  const sendTest = useCallback(async () => {
    setBusy(true);
    setMessage(null);
    try {
      const r = await fetch("/api/ui/push/test", { method: "POST", cache: "no-store" });
      const j = await r.json();
      setMessage(r.ok ? t("sent", { count: j.devices ?? 0 }) : apiErrorMessage(j, t("failed")));
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }, []);
  const box = "rounded-xl border border-border/60 bg-panel-card/80 px-4 py-3";
  if (state === "loading") {
    return /* @__PURE__ */ createElement3("div", { className: cn(box, "flex items-center gap-2 text-muted-foreground") }, /* @__PURE__ */ createElement3(LoaderCircle, { className: "size-4 animate-spin" }), /* @__PURE__ */ createElement3("span", { className: "text-xs" }, t("loading")));
  }
  if (state === "unsupported") {
    return /* @__PURE__ */ createElement3("div", { className: cn(box, "text-muted-foreground") }, /* @__PURE__ */ createElement3("p", { className: "text-xs" }, t("unsupported")));
  }
  if (state === "disabled") {
    return /* @__PURE__ */ createElement3("div", { className: cn(box, "text-muted-foreground") }, /* @__PURE__ */ createElement3("p", { className: "text-xs" }, t("disabled")));
  }
  if (state === "denied") {
    return /* @__PURE__ */ createElement3("div", { className: cn(box, "text-muted-foreground") }, /* @__PURE__ */ createElement3("p", { className: "text-xs" }, t("denied")));
  }
  return /* @__PURE__ */ createElement3("div", { className: cn(box, "flex flex-wrap items-center gap-2") }, /* @__PURE__ */ createElement3("span", { className: "flex items-center gap-2 text-xs" }, /* @__PURE__ */ createElement3(
    "span",
    {
      className: cn(
        "size-2 rounded-full",
        state === "on" ? "bg-emerald-400" : "bg-muted-foreground/40"
      )
    }
  ), state === "on" ? t("on") : t("off")), /* @__PURE__ */ createElement3("div", { className: "ml-auto flex items-center gap-2" }, state === "on" ? /* @__PURE__ */ createElement3(Fragment, null, /* @__PURE__ */ createElement3(
    "button",
    {
      type: "button",
      disabled: busy,
      onClick: sendTest,
      className: "flex items-center gap-1.5 rounded-md border border-border/60 px-2.5 py-1 text-[11.5px] text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
    },
    /* @__PURE__ */ createElement3(Send, { className: "size-3" }),
    " ",
    t("test")
  ), /* @__PURE__ */ createElement3(
    "button",
    {
      type: "button",
      disabled: busy,
      onClick: disable,
      className: "flex items-center gap-1.5 rounded-md border border-border/60 px-2.5 py-1 text-[11.5px] text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
    },
    /* @__PURE__ */ createElement3(BellOff, { className: "size-3" }),
    " ",
    t("turnOff")
  )) : /* @__PURE__ */ createElement3(
    "button",
    {
      type: "button",
      disabled: busy,
      onClick: enable,
      className: "flex items-center gap-1.5 rounded-md border border-primary/40 bg-primary/15 px-2.5 py-1 text-[11.5px] text-primary transition-colors hover:bg-primary/25 disabled:opacity-50"
    },
    busy ? /* @__PURE__ */ createElement3(LoaderCircle, { className: "size-3 animate-spin" }) : /* @__PURE__ */ createElement3(BellRing, { className: "size-3" }),
    t("turnOn")
  )), message && /* @__PURE__ */ createElement3("p", { className: "w-full text-[11px] text-muted-foreground" }, message));
}

// src/client.tsx
var PLUGIN = "web-push";
function apply(ctx) {
  ctx.effect(() => installPackageStyles(PLUGIN, styles_default));
  ctx.effect(() => whileZoneVisible("settings.push", () => ctx.slots.register(
    { slot: "settings.notifications", key: "push", order: -10 },
    scopedToPackage(PLUGIN, PushToggle)
  )));
}
export {
  apply
};
