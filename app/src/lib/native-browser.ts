/**
 * What the app itself knows of the built-in browser, whose screens are the package
 * `browser-embedded`: the shapes its bar hands to the plugins (`components/browser-chrome.tsx`), and
 * the call the choice of a profile makes. The daemon authorizes the selected profile on every call.
 */
import { apiErrorMessage, parseApiError } from '@/lib/api-error';
import { isModuleExplicitlyOn, useCapabilities } from '@/lib/capabilities';

/** The browser is a package a person may remove: what opens it, or chooses its profile, is offered only while it runs. */
export function useBuiltInBrowser(): boolean {
  return isModuleExplicitlyOn(useCapabilities(), '@timon/browser-embedded');
}

/** Whose sign-ins a profile holds, as the daemon names it: a superadmin lists every account's profiles. */
export type BrowserProfileOwner = { kind: 'you' | 'user' | 'plugin' | 'system'; name: string | null };
export type BrowserProfile = { id: string; name: string; scope_kind: string; scope_ref: string | null; owner?: BrowserProfileOwner };

export type NativeBrowserStatus = {
  running: boolean; profileId: string; tabs: { id: string; url: string; title: string }[];
  activeTabId: string | null; width: number; height: number; mobile?: boolean;
  control?: { holder: 'you' | 'other' | null; kind: 'human' | 'agent' | null };
  dialog?: { id: string; tabId: string; type: string; message: string; defaultPrompt?: string; url: string } | null;
  permissions?: Array<{ id: string; tabId: string; permission: string; origin: string; mediaTypes?: string[]; hostDevices?: boolean }>;
  fileChooser?: { id: string; tabId: string; multiple: boolean } | null;
  downloads?: Array<{ id: string; name: string; mimeType: string; size: number; receivedBytes: number; state: string; url: string; createdAt: string }>;
  contextMenu?: { id: string; tabId: string; x: number; y: number; selectionText: string; linkURL: string; isEditable: boolean } | null;
  audioMuted?: boolean;
  /** Where an agent's pointer last was on the active tab, in page CSS pixels: the page paints no cursor of its own. */
  agentPointer?: { x: number; y: number } | null;
  /** Every set of tabs of the profile, for its owner only: the daemon drops the list for anyone else. */
  lanes?: NativeBrowserLane[];
  /** Set by a command that opened a site another set of tabs has open (`shared_origin`). */
  warningCode?: string;
};

/** A set of tabs of a profile: the user's own (`main`), or one a mission drives, named by its agent. */
export type NativeBrowserLane = { id: string; tabCount: number; origins: string[]; agent: string | null };

export type BrowserShot = { data: string; mimeType: string; width: number; height: number };

export type BrowserCommand = <T = unknown>(action: string, data?: Record<string, unknown>) => Promise<T>;

export async function nativeBrowserRequest<T>(path: string, body?: unknown, signal?: AbortSignal, method = body === undefined ? 'GET' : 'POST'): Promise<T> {
  const response = await fetch(`/api/ui/native-browser/${path}`, {
    method, credentials: 'same-origin', cache: 'no-store', signal,
    ...(body === undefined ? {} : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
  });
  const value = await response.json().catch(() => ({}));
  // The code goes with the message: some refusals are handled, not shown.
  if (!response.ok) throw Object.assign(new Error(apiErrorMessage(value, { status: response.status })), { code: parseApiError(value)?.code ?? null });
  return value as T;
}
