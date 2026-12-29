'use client';

/**
 * One sign-in run by the daemon, from its start to its verdict: an added account's
 * (`backend-accounts-settings.tsx`) or the host's own (`host-sign-in-dialog.tsx`). It starts when
 * the surface mounts and is cancelled when the surface goes before the end.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { cleanPastedCode, isLoginOver, type AccountLogin } from '@/lib/backend-accounts';
import { t } from '@/lib/i18n';

export type SignInCalls = {
  start: () => Promise<AccountLogin>;
  /** Null once the daemon no longer has the flow for this session. */
  read: () => Promise<AccountLogin | null>;
  sendCode: (code: string) => Promise<AccountLogin>;
  cancel: () => Promise<void>;
  onConnected: (login: AccountLogin) => void;
};

/**
 * The surface showing each flow. The daemon keeps one flow per key, so a surface that was closed
 * before the answer to its start came must not cancel the flow the next one is now showing: the
 * person would read that a sign-in they never stopped was stopped.
 */
const onScreen = new Map<string, symbol>();

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : t('backendAccounts.errorGeneric');
}

export function useSignInFlow(key: string, calls: SignInCalls, pollMs: number): {
  login: AccountLogin | null;
  /** Why the daemon did not start the flow at all. */
  problem: string | null;
  /** Nothing runs any more: a verdict, or a start that was refused. */
  over: boolean;
  code: string;
  setCode: (code: string) => void;
  busy: boolean;
  submit: () => Promise<void>;
  retry: () => void;
} {
  const [login, setLogin] = useState<AccountLogin | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const latest = useRef<AccountLogin | null>(null);
  latest.current = login;
  const current = useRef(calls);
  current.current = calls;

  useEffect(() => {
    let alive = true;
    let missed = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const { start, cancel } = current.current;
    const self = Symbol(key);
    onScreen.set(key, self);
    const settle = (next: AccountLogin) => {
      setLogin(next);
      latest.current = next;
      if (next.state === 'connected') current.current.onConnected(next);
      if (!isLoginOver(next)) timer = setTimeout(() => void poll(), pollMs);
    };
    const poll = async () => {
      try {
        const next = await current.current.read();
        if (!alive) return;
        missed = false;
        const before = latest.current;
        if (next) settle(next);
        else if (before) settle({ ...before, state: 'failed', prompt: null, failure: 'lost' });
      } catch (error) {
        if (!alive) return;
        // The daemon may only be restarting: said once, then asked again.
        if (!missed) toast.error(messageOf(error));
        missed = true;
        timer = setTimeout(() => void poll(), pollMs);
      }
    };
    setLogin(null);
    setProblem(null);
    setCode('');
    start()
      .then((started) => {
        if (alive) settle(started);
        // Closed before the daemon answered: the flow exists now, stop it.
        else if (!onScreen.has(key) && !isLoginOver(started)) void cancel().catch(() => {});
      })
      .catch((error: unknown) => { if (alive) setProblem(messageOf(error)); });
    return () => {
      alive = false;
      if (onScreen.get(key) === self) onScreen.delete(key);
      if (timer) clearTimeout(timer);
      // A flow left open would hold the CLI until its time runs out. Not started yet (null): the
      // start handler above cancels it when it lands.
      if (latest.current && !isLoginOver(latest.current)) void cancel().catch(() => {});
    };
  }, [key, attempt, pollMs]);

  const submit = useCallback(async () => {
    setBusy(true);
    try {
      setLogin(await current.current.sendCode(cleanPastedCode(code)));
      setCode('');
    } catch (error) {
      toast.error(messageOf(error));
    } finally {
      setBusy(false);
    }
  }, [code]);

  return {
    login, problem, over: problem !== null || (login !== null && isLoginOver(login)),
    code, setCode, busy, submit, retry: () => setAttempt((n) => n + 1),
  };
}
