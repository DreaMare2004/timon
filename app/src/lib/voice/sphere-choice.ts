'use client';

import { useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import { currentAccount, onAccountChange } from '../account-change';
import { t } from '../i18n';
import { machineLocalStorage } from '../machines/machine-storage';

/**
 * The style of the call sphere the signed-in account chose. The daemon keeps
 * it, so it follows the person from a desktop to a phone; this browser keeps a
 * copy, so a call opens in the right style without waiting for the answer.
 *
 * `null` is the default sphere. An id is never checked here: whoever paints
 * falls back when nothing answers to it.
 */
const ENDPOINT = '/api/ui/prefs/call-sphere';
const COPY = 'timon.calls.sphere.';
/** Styles Timon no longer draws: whoever chose one is back on the default. */
const RETIRED = new Set(['bars', 'liquid', 'dots']);
const kept = (id: string | null): string | null => (id && !RETIRED.has(id) ? id : null);

let owner: string | null = null;
let style: string | null = null;
/** Bumped by a choice and by a change of account: an older answer says nothing any more. */
let version = 0;
let read = false;
let reading = false;
let queue: Promise<void> = Promise.resolve();
const listeners = new Set<() => void>();

const copyKey = (account: string) => COPY + encodeURIComponent(account);

function readCopy(account: string | null): string | null {
  if (!account) return null;
  try { return kept(machineLocalStorage()?.getItem(copyKey(account)) ?? null); } catch { return null; }
}

function set(next: string | null): void {
  if (owner) {
    try {
      if (next) machineLocalStorage()?.setItem(copyKey(owner), next);
      else machineLocalStorage()?.removeItem(copyKey(owner));
    } catch { /* The daemon has it. */ }
  }
  if (next === style) return;
  style = next;
  for (const listener of listeners) listener();
}

function styleOf(body: unknown): string | null {
  const value = (body as { style?: unknown } | null)?.style;
  return typeof value === 'string' ? kept(value) : null;
}

function load(): void {
  if (read || reading || !owner) return;
  const at = version;
  reading = true;
  void fetch(ENDPOINT, { cache: 'no-store' })
    .then(async (response) => (response.ok ? { style: styleOf(await response.json()) } : null))
    .catch(() => null)
    .then((answer) => {
      if (at !== version) return;
      reading = false;
      // Without an answer the copy stays, and the next sphere asks again.
      if (!answer) return;
      read = true;
      set(answer.style);
    });
}

function follow(next: string | null): void {
  if (next === owner) return;
  owner = next;
  version += 1;
  read = false;
  reading = false;
  const copy = readCopy(next);
  if (copy !== style) {
    style = copy;
    for (const listener of listeners) listener();
  }
  if (listeners.size > 0) load();
}

onAccountChange(follow);

/** Shown at once, then stored. A refusal puts back what was there. */
export function chooseSphereStyle(next: string | null): void {
  follow(currentAccount());
  const previous = style;
  const account = owner;
  version += 1;
  const mine = version;
  read = true;
  reading = false;
  set(next);
  // One after the other: two quick choices must not land in the reverse order.
  queue = queue.then(async () => {
    if (account !== owner) return;
    const stored = await fetch(ENDPOINT, {
      method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ style: next }),
    }).then((response) => response.ok, () => false);
    if (stored || account !== owner) return;
    toast.error(t('callSphere.saveError'), { id: 'call-sphere-save' });
    if (mine === version) set(previous);
  });
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  follow(currentAccount());
  load();
  return () => { listeners.delete(listener); };
}

const snapshot = () => style;
const onServer = () => null;

export function useSphereStyleId(): string | null {
  return useSyncExternalStore(subscribe, snapshot, onServer);
}

/** Resolves once every choice made has been answered (tests). */
export function sphereChoiceSettled(): Promise<void> {
  return queue;
}
