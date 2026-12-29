'use client';

import { useEffect, useRef, useState, type ReactElement } from 'react';
import { ArrowRight, ClipboardList, CodeXml, Feather, Loader2, SlidersHorizontal, Telescope } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { isAgentLook, normalizeAgentLook } from '@/components/mascot/agent-look';
import { usePrefersReducedMotion } from '@/components/mascot/agent-mascot';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { creationPatch, initialDraft, lookOf, namePool, parseAgentDraft, PRESETS, randomName, surprise } from '../agent-draft';
import { createMainAgent, loadMainAgent } from '../agent-create';
import { IdentityCard } from '../agent/identity-card';
import { useOnboarding } from '../onboarding-context';
import { clearDraft, draftOwner, readDraft, writeDraft } from '../setup-draft';

const ICONS = { assist: ClipboardList, code: CodeXml, watch: Telescope, write: Feather, custom: SlidersHorizontal };
const SEED_NAMES = new Set(['_main', 'timon.main']);

export function AgentStep(): ReactElement {
  const { next, goTo } = useOnboarding();
  const reduced = usePrefersReducedMotion();
  const [blank] = useState(initialDraft);
  const [draft, setDraft] = useState(blank);
  /** Whose draft it is, known once the kept one was read: nothing is written before, nor once the agent is made. */
  const owner = useRef<string | null>(null);
  const [jump, setJump] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const leaving = useRef<number | null>(null);
  const pool = namePool(t('onboarding.agent.names'));
  const poolRef = useRef(pool);
  poolRef.current = pool;

  useEffect(() => {
    let live = true;
    void Promise.all([loadMainAgent(), draftOwner()]).then(([state, account]) => {
      if (!live) return;
      // What this tab was drawing up before a reload, or before "Back".
      const kept = parseAgentDraft(readDraft(account).agent);
      owner.current = account;
      const name = state.named && state.name && !SEED_NAMES.has(state.name.toLowerCase())
        ? state.name : randomName(poolRef.current, '');
      const saved = isAgentLook(state.look) ? normalizeAgentLook(state.look) : null;
      setDraft((now) => {
        // A choice made before the answer came stays the last word.
        const d = kept && now === blank ? kept : now;
        return {
          ...d, name: d.name || name,
          customLook: saved ? { shape: saved.shape, color: saved.color, eyes: saved.eyes, ...d.customLook } : d.customLook,
        };
      });
    });
    return () => {
      live = false;
      if (leaving.current !== null) window.clearTimeout(leaving.current);
    };
  }, [blank]);
  useEffect(() => { writeDraft(owner.current, { agent: draft }); }, [draft]);

  const bounce = (): void => setJump((n) => n + 1);
  const shownName = draft.name.trim();

  const create = async (): Promise<void> => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const name = shownName || randomName(pool, '');
    setDraft({ ...draft, name });
    const result = await createMainAgent(name, creationPatch(draft));
    if (!result.ok) {
      if (result.error === 'sessionExpired') {
        goTo('signin');
        return;
      }
      setError(result.stage === 'name' ? t(`mainAgentSetup.${result.error}`) : t('onboarding.agent.configFailed', { name }));
      setBusy(false);
      return;
    }
    owner.current = null;
    clearDraft();
    bounce();
    // Let the mascot land before the conversation opens.
    leaving.current = window.setTimeout(next, reduced ? 0 : 520);
  };

  return (
    <section data-onboarding-step="agent" className="flex w-full max-w-[920px] flex-col items-center text-center">
      <h1 id="agent-job" className="text-[30px] font-bold leading-tight tracking-tight">{t('onboarding.agent.title')}</h1>
      <div role="group" aria-labelledby="agent-job" className="mt-5 grid w-full grid-cols-2 gap-2 sm:grid-cols-5 sm:gap-3">
        {PRESETS.map((preset) => {
          const Icon = ICONS[preset];
          const selected = draft.preset === preset;
          return (
            <button
              key={preset}
              type="button"
              disabled={busy}
              data-preset={preset}
              aria-pressed={selected}
              onClick={() => { setDraft({ ...draft, preset }); bounce(); }}
              className={cn(
                'flex min-h-20 flex-col items-center justify-center gap-2 rounded-2xl px-2 py-3 text-sm font-semibold leading-tight transition-colors [overflow-wrap:anywhere] max-sm:last:col-span-2',
                selected ? 'bg-primary/10 text-primary ring-2 ring-inset ring-primary' : 'bg-card shadow-sm hover:bg-muted',
              )}
            >
              <Icon className="size-5" aria-hidden />
              {t(`onboarding.agent.presets.${preset}`)}
            </button>
          );
        })}
      </div>
      <IdentityCard
        look={lookOf(draft)}
        name={draft.name}
        jump={jump}
        disabled={busy}
        onName={(name) => { setDraft({ ...draft, name }); setError(null); }}
        onSurprise={() => { setDraft(surprise(draft, pool)); setError(null); bounce(); }}
        onLook={(choice) => setDraft((d) => ({ ...d, customLook: { ...d.customLook, ...choice } }))}
      />
      <Button type="button" size="lg" className="mt-6 h-auto min-h-12 w-full max-w-sm whitespace-normal rounded-2xl font-semibold [overflow-wrap:anywhere]" data-create disabled={busy} onClick={() => { void create(); }}>
        {busy
          ? <><Loader2 className="animate-spin" aria-hidden />{t('onboarding.agent.creating', { name: shownName })}</>
          : <>{shownName ? t('onboarding.agent.create', { name: shownName }) : t('onboarding.agent.createNoName')}<ArrowRight aria-hidden /></>}
      </Button>
      {error && <p className="mt-2 text-sm text-destructive" role="alert" data-create-hint>{error}</p>}
    </section>
  );
}
