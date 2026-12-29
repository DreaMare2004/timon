'use client';

/**
 * The composer of the first-run conversation (`ChatComposerSlot variant="setup"`):
 * the field, the model, the voice, send — and nothing else. The person has just
 * installed Timon: no attachments, no slash menu, no terminal, no ceilings.
 */
import type { ReactNode, Ref } from 'react';
import { ArrowUp, Mic, MicOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SETUP_COMPOSER_COLUMN } from '@/components/chat/composer-stack';
import { LlmMenu } from '@/components/chat/llm-menu';
import { BrandMark } from '@/components/brand-mark';
import { modelLabel, useBackendCatalog } from '@/lib/backends';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import type { ChatComposerValue } from './composer';

/** The answered question card of the first-run thread, whoever draws it: a surface, no outline. */
export const SETUP_ANSWERED_CARD = 'min-w-0 rounded-xl rounded-tl-sm bg-card px-3.5 py-3 text-[13px] dark:bg-surface-2';

/** The card itself: the field and send. The conversation adds the model and the voice; the first question, asked before any runs, has neither. */
export function SetupComposerCard({ text, onText, placeholder, canSend, onSend, taRef, children }: {
  text: string;
  onText: (text: string) => void;
  placeholder: string;
  canSend: boolean;
  onSend: () => void;
  taRef?: Ref<HTMLTextAreaElement>;
  children?: ReactNode;
}) {
  return (
    // Over the stack (`relative z-10`, as the usual composer): its last floor runs under this card.
    <div data-setup-composer className={cn(SETUP_COMPOSER_COLUMN, 'relative z-10 mb-4 flex shrink-0 flex-col gap-2 rounded-2xl bg-card p-3 shadow-elev-2')}>
      <textarea
        ref={taRef}
        value={text}
        rows={2}
        autoFocus
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(e) => onText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            if (canSend) onSend();
          }
        }}
        className="max-h-40 min-h-[2.75rem] w-full resize-none bg-transparent px-1 text-[14px] leading-relaxed outline-none placeholder:text-muted-foreground [@media_(pointer:coarse)]:text-[16px]"
      />
      {/* As tall with the model menu as without: the card does not grow when the conversation takes over. */}
      <div className="flex min-h-[37px] items-center gap-2">
        {children}
        <Button
          type="button"
          size="icon"
          disabled={!canSend}
          onClick={onSend}
          aria-label={t('setupChat.send')}
          title={t('setupChat.send')}
          className="ml-auto size-8 rounded-full"
        >
          <ArrowUp className="size-4" strokeWidth={2.5} />
        </Button>
      </div>
    </div>
  );
}

export function SetupComposer({ value }: { value: ChatComposerValue }) {
  const {
    agent, input, setInput, send, taRef, placeholder, thinking,
    recording, toggleDictation, dictationUnavailable,
    effBackend, effModel, applyLlm, currentMissionId, modelSwitching,
    pendingReasoningEffort, missionReasoningEffort, applyReasoningEffort,
  } = value;
  const catalog = useBackendCatalog();
  const effEntry = catalog.backends.find((b) => b.id === effBackend);
  const effort = missionReasoningEffort ?? pendingReasoningEffort ?? null;
  const canSend = input.trim().length > 0 && !thinking;
  return (
    <SetupComposerCard text={input} onText={setInput} placeholder={placeholder} canSend={canSend} onSend={() => send()} taRef={taRef}>
        <LlmMenu
          backend={effBackend}
          model={effModel}
          reasoningEffort={effort}
          onReasoningEffort={applyReasoningEffort}
          onPick={applyLlm}
          target={{ project: agent.project, agent: agent.name }}
          missionId={currentMissionId}
          busy={modelSwitching}
          thinking={thinking}
        >
          <button
            type="button"
            disabled={modelSwitching}
            title={`${t('setupChat.model')}\n${effModel}`}
            className="flex min-w-0 items-center gap-1.5 rounded-md px-2 py-1 text-[12px] text-muted-foreground transition-colors hover:bg-muted/60 disabled:opacity-50"
          >
            {(effEntry?.icon || effEntry?.brand) && (
              <BrandMark icon={effEntry.icon} brand={effEntry.brand} className="size-3.5 shrink-0" />
            )}
            <BrandMark slug={effModel} className="size-3.5 shrink-0" />
            <span className="truncate">{modelLabel(catalog, effBackend, effModel)}</span>
          </button>
        </LlmMenu>
        <span className="flex-1" />
        {!dictationUnavailable && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleDictation}
            aria-pressed={recording}
            aria-label={t(recording ? 'setupChat.voiceStop' : 'setupChat.voice')}
            title={t(recording ? 'setupChat.voiceStop' : 'setupChat.voice')}
            className={recording ? 'text-destructive' : 'text-muted-foreground'}
          >
            {recording ? <MicOff className="size-4" /> : <Mic className="size-4" />}
          </Button>
        )}
    </SetupComposerCard>
  );
}
