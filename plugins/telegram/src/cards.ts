/**
 * An agent's HTML card as a Telegram widget (https://core.telegram.org/bots/widgets):
 * a sandbox with no network, whose only way out is a request of 64 bytes to the
 * bot, answered within 15 seconds. Widgets reach private chats only.
 */
import { deflateSync } from 'node:zlib';
import type { PluginContext, PluginTransportCards } from '../../../packages/sdk/src/index.js';
import { timon } from './timon.js';

/** Telegram's limits for `sendWidget`, the second after zlib level 9. */
const MAX_HTML = 32_768;
const MAX_COMPRESSED = 4_096;
const MAX_REQUEST = 64;
/**
 * Two parts compressed together can weigh more than each alone: up to 120 bytes
 * for a page dense with base64, nothing for ordinary markup. The page is measured
 * again as it leaves.
 */
const MARGIN = 128;
/** As many as Timon keeps for one connection. */
const KEPT = 500;

/**
 * Starts what a tap sent. The bot cannot tell a request made in the background
 * from one a person made, so the page marks only what follows a tap.
 */
export const TAP_MARK = '!';

/** `timon.submit` for a widget. Kept short: it counts against the 4096 bytes. */
export const BRIDGE = `<script>(function(){
var W=window,D=document,tapped=false;
function on(e){if(e.isTrusted===false)return;tapped=true;setTimeout(function(){tapped=false},0)}
D.addEventListener('click',on,true);D.addEventListener('pointerup',on,true);
function no(m){return Promise.reject(new Error(m))}
function submit(v){
var d;try{d='${TAP_MARK}'+JSON.stringify(v===undefined?{}:v)}catch(e){return no('Not JSON')}
if(new TextEncoder().encode(d).length>${MAX_REQUEST})return no('Too long for Telegram: ${MAX_REQUEST - TAP_MARK.length} bytes of JSON at most');
if(!W.TelegramWidget||!tapped)return no('Only a tap can send');
return W.TelegramWidget.request(d).then(function(a){
var r=JSON.parse(a.result||'{}');if(r.status)return r;throw new Error(r.error||'No answer')})}
W.timon={ready:Promise.resolve(),submit:submit,
openLink:function(u){W.TelegramWidget.openLink(u);return Promise.resolve()},
message:function(){return no('Not available in Telegram')},
fullscreen:function(){return Promise.resolve('inline')}}})()</script>`;

const compressed = (html: string): number => deflateSync(html, { level: 9 }).byteLength;

const maxHtmlBytes = MAX_HTML - Buffer.byteLength(BRIDGE) - MARGIN;
const maxCompressedBytes = MAX_COMPRESSED - compressed(BRIDGE) - MARGIN;

export const CARD_LIMITS: PluginTransportCards = {
  maxHtmlBytes,
  maxCompressedBytes,
  guide: [
    "A card becomes a Telegram widget, in a private chat with the person's own bot only: in a group, or through the Timon app, they get its title.",
    `Keep it under ${maxHtmlBytes} bytes of HTML and ${maxCompressedBytes} once compressed (zlib level 9).`,
    'One self-contained page with inline CSS and JavaScript. No network at all, no form, input, select or textarea, no keyboard,',
    'no external file or font, images only as data: PNG or JPEG, at most 600px tall and nothing scrolls.',
    `To take an answer, call timon.submit(value) directly in a button's click handler: its JSON is ${MAX_REQUEST - TAP_MARK.length} bytes at most,`,
    'it returns a promise (show success or the error) and travels by TelegramWidget.request, whose own direct calls are ignored.',
    'Leave reply off: a tap comes back to you as a new message.',
    'Colors follow the chat: var(--tg-theme-text-color), --tg-theme-bg-color, --tg-theme-hint-color, --tg-theme-link-color,',
    '--tg-theme-button-color, --tg-theme-button-text-color, --tg-theme-secondary-bg-color, each with a fallback; do not paint the page background.',
  ].join(' '),
};

/** Whether the page needs the bridge, and the right to ask the bot. */
const talks = (html: string): boolean => /\btimon\b/.test(html);
const DOCTYPE = /^\s*<!doctype[^>]*>/i;

/** The page to send, or null when Telegram would refuse it for its size. */
export function widgetOf(html: string): { html: string; allow_queries?: true } | null {
  const doctype = DOCTYPE.exec(html)?.[0] ?? '';
  // Before anything of the page, so that its first script finds `timon`.
  const page = talks(html) ? { html: doctype + BRIDGE + html.slice(doctype.length), allow_queries: true as const } : { html };
  return Buffer.byteLength(page.html) <= MAX_HTML && compressed(page.html) <= MAX_COMPRESSED ? page : null;
}

/**
 * Which card a message shows: a query from a widget names only its message.
 * Kept across restarts, the latest of them.
 */
export function sentCards(kv: PluginContext['storage']['kv'], key: string) {
  const { z } = timon.kit;
  const schema = z.array(z.tuple([z.string(), z.string()]));
  const known = new Map<string, string>();
  let loading: Promise<void> | undefined;
  const load = (): Promise<void> => loading ??= kv.get(key).then((saved) => {
    for (const [message, card] of schema.safeParse(saved).data ?? []) known.set(message, card);
  });
  return {
    async of(chat: string, message: number): Promise<string | undefined> {
      await load();
      return known.get(`${chat}:${message}`);
    },
    async add(chat: string, message: number, card: string): Promise<void> {
      await load();
      known.set(`${chat}:${message}`, card);
      for (const oldest of known.keys()) { if (known.size <= KEPT) break; known.delete(oldest); }
      await kv.set(key, [...known]);
    },
  };
}
