'use client';

/**
 * The one way to open a chat (`docs/CHAT-NAVIGATION.md`).
 *
 * `/chat` is a `force-dynamic` page whose content is a client component that
 * reads its conversation from the URL. Reaching it from another page goes
 * through the router (one RSC request, no reload). Moving from one chat to
 * another goes through `history.pushState`: Next (≥ 14.1) keeps
 * `useSearchParams` in step with it, `ChatRoute` re-keys on the new
 * agent/mission, and the server is never asked for a page it would render
 * the same. A full page load (`location.href`, a bare `<a>`) is never used:
 * it re-renders the root layout on the server and re-parses the app's JS.
 */
import { preloadChatMission } from './chat-mission-preload';
import { getCachedChatMission } from './chat-mission-cache';
import { preloadWorkspace } from '@/components/workspace-layout-provider';

const CHAT_PATH = '/chat';

export type ChatNavigationMode = 'none' | 'history' | 'router';

interface Pusher { push(href: string): void }

function relative(url: URL): string {
  return `${url.pathname}${url.search}${url.hash}`;
}

/**
 * How `href` is reached from the page at `current`: `none` when it is already
 * on screen, `history` from a chat to another chat, `router` otherwise.
 */
export function chatNavigationMode(href: string, current: string): ChatNavigationMode {
  let from: URL;
  let to: URL;
  try {
    from = new URL(current);
    to = new URL(href, from);
  } catch {
    return 'router';
  }
  if (to.origin !== from.origin || to.pathname !== CHAT_PATH || from.pathname !== CHAT_PATH) return 'router';
  return relative(to) === relative(from) ? 'none' : 'history';
}

/** Starts reading the mission `href` opens, if it names one. */
export function preloadChatHref(href: string): void {
  preloadTarget(new URL(href, window.location.href));
}

function preloadTarget(to: URL): void {
  if (to.pathname !== CHAT_PATH) return;
  const mission = to.searchParams.get('mission');
  // Ahead of the render the URL change triggers: the log is on its way while
  // React works out the new tree.
  // A cache hit paints immediately and requests only the delta. On reset,
  // bindMission still fetches the tail. Keep the workspace preload below.
  // Reading the entry marks it most recent: caching the conversation being
  // left must not evict the one about to open.
  if (mission && !getCachedChatMission(mission)) preloadChatMission(mission);
  // The agent's project, and the layout the screen takes there. Without an
  // agent the route resolves its owner first, then names it.
  if (to.searchParams.get('agent')) preloadWorkspace(CHAT_PATH, to.searchParams);
}

/**
 * Moves from the chat on screen to the chat at `href`, in place. `false` when
 * `href` is not a chat-to-chat move: the router has to take it.
 */
export function switchChat(href: string): boolean {
  const mode = chatNavigationMode(href, window.location.href);
  if (mode === 'router') return false;
  if (mode === 'history') {
    const to = new URL(href, window.location.href);
    preloadTarget(to);
    window.history.pushState(null, '', relative(to));
  }
  return true;
}

/** Opens `href` (a `/chat` address, or any in-app one) without reloading the page. */
export function openChat(href: string, router: Pusher): void {
  if (switchChat(href)) return;
  const to = new URL(href, window.location.href);
  preloadTarget(to);
  router.push(relative(to));
}

/** Answers of the server rather than pages: the browser fetches them itself. */
const NOT_A_PAGE = /^\/(api|_next|static|assets)(\/|$)/;

/** The in-app address this click opens in place, `null` when it is the browser's to follow. */
function clickedAppHref(event: MouseEvent, root: HTMLElement | null): string | null {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const link = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
  if (!link || !root?.contains(link)) return null;
  const target = link.getAttribute('target');
  if ((target && target !== '_self') || link.hasAttribute('download') || link.getAttribute('href')?.startsWith('#')) return null;
  let to: URL;
  try { to = new URL(link.href); } catch { return null; }
  return to.origin === window.location.origin && !NOT_A_PAGE.test(to.pathname) ? relative(to) : null;
}

/**
 * Opens in place the links to Timon's own pages written in a message: their
 * `<a>` comes from rendered markdown, so no `next/link` answers it and the
 * browser would load the page anew, which ends a call. On `window`, after
 * every handler of React: a click someone already answered is left alone.
 */
export function followAppLinks(root: () => HTMLElement | null, router: Pusher): () => void {
  const onClick = (event: MouseEvent) => {
    const href = clickedAppHref(event, root());
    if (href === null) return;
    event.preventDefault();
    openChat(href, router);
  };
  window.addEventListener('click', onClick);
  return () => window.removeEventListener('click', onClick);
}
