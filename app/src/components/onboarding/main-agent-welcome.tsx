'use client';

/**
 * The main agent's welcome, on the TIMs page (the maintainer's decision of 05/11/2026,
 * docs/ONBOARDING-AGENT-CHAT.md). Right after the onboarding the person lands
 * here, the main TIM selected, on a first question Timon asks itself
 * (`first-question.tsx`); the TIM starts on the answer, in its own conversation:
 * the setup mission (origin `setup`, the authority of the `setup_*` tools),
 * whose bootstrap turn stays out of the transcript (`ChatClient setup`). The
 * skill `timon-main-agent-setup` drives it, `setup_finish` ends it, and the
 * conversation stays on screen afterwards: the TIM is still there to talk to.
 *
 * The page decides when this replaces the plain chat (`bots-page.tsx`); this
 * module starts or resumes the conversation (`useSetupChat`) once it is on
 * screen — the page may be mounted in a hidden island tab or a background
 * window, and a mission is not spent on a welcome nobody sees — and keeps a way out: "Skip the welcome",
 * quiet while it goes well, a warning when the conversation is stuck.
 *
 * A later visit, the welcome over, reopens that conversation as it ended
 * (`useEndedWelcome`) while it is still the TIM's latest: the plain chat leaves
 * setup conversations out, and the TIM would seem to have forgotten it.
 */
import { useEffect, useRef, useState, type ComponentType, type ReactElement, type RefObject } from 'react';
import dynamic from 'next/dynamic';
import { Button } from '@/components/ui/button';
import { ProviderCliCards } from '@/components/provider-cli/provider-cli-cards';
import { stepHref } from '@/components/onboarding/onboarding-flow';
import { chooseAnotherAi, repairedByCards, startFailureMessage, useSetupChat, type SetupChat } from '@/components/onboarding/setup-chat';
import { WelcomeOpening } from '@/components/onboarding/first-question';
import { SetupLimitNotice } from '@/components/onboarding/setup-limit';
import type { EndedWelcome } from './ended-welcome';
import type { SetupChatSignal } from '@/components/onboarding/setup-trouble';
import { t } from '@/lib/i18n';
import { settingsPath } from '@/lib/settings-path';

/** What the welcome hands the conversation. The product's is `ChatClient` (below); a test passes its own. */
export type WelcomeConversationProps = {
  agent: string;
  missionId: string;
  onThreadShown: () => void;
  onAgentSpoke: () => void;
  onSetupTrouble: (signal: SetupChatSignal) => void;
};

const loadChat = () => import('@/app/chat/chat-client');

// Loaded on demand, like the page's own chat.
const ProductConversation = dynamic(
  () => loadChat().then((m) => {
    function WelcomeConversation(props: WelcomeConversationProps): ReactElement {
      return (
        <m.ChatClient
          forcedAgent={props.agent}
          forcedMission={props.missionId}
          compact
          chromeComplet
          setup
          onThreadShown={props.onThreadShown}
          onAgentSpoke={props.onAgentSpoke}
          onSetupTrouble={props.onSetupTrouble}
        />
      );
    }
    return WelcomeConversation;
  }),
  { ssr: false },
);

const noop = (): void => {};

/** The welcome as it ended, reopened: the same conversation, with nothing above it left to skip. */
export function EndedWelcomeView({ Conversation, welcome }: {
  Conversation: ComponentType<WelcomeConversationProps>;
  welcome: EndedWelcome;
}): ReactElement {
  return (
    <section
      data-bots-welcome="ended"
      aria-label={t('bots.welcomeConversation', { name: welcome.agent })}
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="relative flex min-h-0 flex-1 flex-col">
        <Conversation
          key={welcome.missionId}
          agent={welcome.agent}
          missionId={welcome.missionId}
          onThreadShown={noop}
          onAgentSpoke={noop}
          onSetupTrouble={noop}
        />
      </div>
    </section>
  );
}

export function EndedMainAgentWelcome({ welcome }: { welcome: EndedWelcome }): ReactElement {
  return <EndedWelcomeView Conversation={ProductConversation} welcome={welcome} />;
}

function Unavailable({ chat, onChooseAi }: { chat: SetupChat; onChooseAi: () => void }): ReactElement {
  const failure = chat.stage.kind === 'unavailable' ? chat.stage.failure : undefined;
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5 overflow-auto p-8" data-chat-unavailable={failure?.reason ?? ''}>
      <h1 className="text-2xl font-semibold tracking-tight">{t('setupChat.unavailable.title')}</h1>
      <p role="alert" className="leading-relaxed text-muted-foreground">
        {failure ? startFailureMessage(failure) : t('setupChat.unavailable.body', { settingsPath: settingsPath('models') })}
      </p>
      {chat.first?.answer && <p data-answer-kept className="leading-relaxed text-muted-foreground">{t('setupChat.answerKept')}</p>}
      {repairedByCards(failure) && (
        <div className="space-y-3">
          {!failure && <p className="text-sm font-medium">{t('setupChat.troubleshoot.title')}</p>}
          <ProviderCliCards mode="recovery" only={failure?.cli} disabled={chat.busy} />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <Button type="button" disabled={chat.busy} onClick={() => void chat.retry()}>{t('setupChat.unavailable.retry')}</Button>
        <button
          type="button"
          className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
          disabled={chat.busy}
          onClick={onChooseAi}
        >
          {t('setupChat.chooseAnother')}
        </button>
        <button
          type="button"
          className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
          disabled={chat.busy}
          onClick={() => void chat.skip()}
        >
          {t('bots.welcomeSkip')}
        </button>
      </div>
      {chat.skipError && <p role="alert" className="text-sm text-destructive">{t('setupChat.escape.skipFailed')}</p>}
    </div>
  );
}

/** The way out, above the conversation: a quiet link while it goes well, a warning when it is stuck. */
function WelcomeEscape({ chat, onChooseAi }: { chat: SetupChat; onChooseAi: () => void }): ReactElement {
  const { trouble } = chat;
  return (
    <div data-welcome-escape={trouble.level} className="flex flex-col items-end gap-2 px-4 py-1.5">
      {trouble.level === 'quiet' ? (
        <button
          type="button"
          disabled={chat.busy}
          onClick={() => void chat.skip()}
          className="text-[11px] text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
        >
          {t('bots.welcomeSkip')}
        </button>
      ) : trouble.reason === 'limit' ? (
        <div role="alert" className="w-full space-y-2 rounded-xl bg-muted p-3">
          <SetupLimitNotice
            limit={trouble.limit}
            busy={chat.busy}
            skipLabel={t('bots.welcomeSkip')}
            onChooseAi={onChooseAi}
            onRetry={() => void chat.retry()}
            onSkip={() => void chat.skip()}
          />
        </div>
      ) : (
        <div role="alert" className="w-full space-y-2 rounded-xl bg-muted p-3">
          <p className="text-sm font-medium">{t(`setupChat.escape.${trouble.reason}.title`)}</p>
          <p className="text-sm leading-relaxed text-muted-foreground">{t(`setupChat.escape.${trouble.reason}.body`)}</p>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" disabled={chat.busy} onClick={() => void chat.skip()}>{t('bots.welcomeSkip')}</Button>
            {trouble.canRestart && (
              <>
                <Button type="button" size="sm" variant="outline" disabled={chat.busy} onClick={() => void chat.restart()}>{t('setupChat.escape.restart')}</Button>
                <button type="button" disabled={chat.busy} onClick={onChooseAi} className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
                  {t('setupChat.chooseAnother')}
                </button>
              </>
            )}
          </div>
        </div>
      )}
      {chat.skipError && <p role="alert" className="text-sm text-destructive">{t('setupChat.escape.skipFailed')}</p>}
    </div>
  );
}

export function MainAgentWelcomeView({ Conversation, chat, onMission, onClosed, onUnnamed, onChooseAi }: {
  Conversation: ComponentType<WelcomeConversationProps>;
  chat: SetupChat;
  /** The conversation is on screen: the page keeps showing it once the welcome has ended. */
  onMission: (agent: string, missionId: string) => void;
  /** The reader skipped the welcome: the page goes back to the plain chat. */
  onClosed: () => void;
  /** No named agent yet: back to the onboarding's agent step. */
  onUnnamed: () => void;
  /** "Choose another AI": back to the onboarding's AI step (`chooseAnotherAi`). */
  onChooseAi: () => void;
}): ReactElement {
  const { stage } = chat;
  const unnamedRef = useRef(onUnnamed);
  unnamedRef.current = onUnnamed;
  useEffect(() => { if (stage.kind === 'unnamed') unnamedRef.current(); }, [stage.kind]);
  const missionRef = useRef(onMission);
  missionRef.current = onMission;
  const agent = stage.kind === 'chat' ? stage.agent : null;
  const missionId = stage.kind === 'chat' ? stage.missionId : null;
  useEffect(() => { if (agent && missionId) missionRef.current(agent, missionId); }, [agent, missionId]);
  const closedRef = useRef(onClosed);
  closedRef.current = onClosed;
  useEffect(() => { if (chat.skipped) closedRef.current(); }, [chat.skipped]);

  if (stage.kind === 'unavailable') {
    return <div data-bots-welcome="unavailable" className="flex min-h-0 flex-1 flex-col"><Unavailable chat={chat} onChooseAi={onChooseAi} /></div>;
  }
  if (stage.kind === 'loading' || stage.kind === 'unnamed') {
    return <div data-bots-welcome={stage.kind} className="relative flex-1"><WelcomeOpening chat={chat} /></div>;
  }
  // Once the agent ended the welcome, the conversation is a plain one: no way out to offer, no warning to raise.
  const running = chat.leaving === null;
  return (
    <section
      data-bots-welcome={stage.kind}
      aria-label={t('bots.welcomeConversation', { name: stage.agent })}
      className="flex min-h-0 flex-1 flex-col"
    >
      {running && <WelcomeEscape chat={chat} onChooseAi={onChooseAi} />}
      <div className="relative flex min-h-0 flex-1 flex-col">
        {/* Keyed on the mission: a restarted conversation starts from an empty thread. */}
        {stage.kind === 'chat' && (
          <Conversation
            key={stage.missionId}
            agent={stage.agent}
            missionId={stage.missionId}
            onThreadShown={chat.onThreadShown}
            onAgentSpoke={chat.onAgentSpoke}
            onSetupTrouble={chat.onSetupTrouble}
          />
        )}
        {running && <WelcomeOpening chat={chat} />}
      </div>
    </section>
  );
}

/**
 * The element is on screen, latched: laid out in the viewport (a hidden island
 * tab is `display: none`, which never intersects) while the window is visible.
 * Without `IntersectionObserver` there is nothing to wait for: shown.
 */
export function useShownOnce(ref: RefObject<HTMLElement | null>): boolean {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (shown) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver !== 'function') { setShown(true); return; }
    let inView = false;
    const check = (): void => { if (inView && document.visibilityState !== 'hidden') setShown(true); };
    const observer = new IntersectionObserver((entries) => {
      inView = entries.some((entry) => entry.isIntersecting);
      check();
    });
    observer.observe(el);
    document.addEventListener('visibilitychange', check);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', check);
    };
  }, [ref, shown]);
  return shown;
}

export function MainAgentWelcome({ onMission, onClosed }: {
  onMission: (agent: string, missionId: string) => void;
  onClosed: () => void;
}): ReactElement {
  const box = useRef<HTMLDivElement>(null);
  const shown = useShownOnce(box);
  const chat = useSetupChat({ shown });
  // Fetched while the person reads the question: the conversation it leads to is there when they answer.
  const asking = chat.stage.kind === 'question';
  useEffect(() => { if (asking) void loadChat().catch(() => { /* fetched again when it is shown */ }); }, [asking]);
  return (
    <div ref={box} className="flex min-h-0 flex-1 flex-col">
      <MainAgentWelcomeView
        Conversation={ProductConversation}
        chat={chat}
        onMission={onMission}
        onClosed={onClosed}
        onUnnamed={() => window.location.assign(stepHref('agent'))}
        onChooseAi={() => chooseAnotherAi()}
      />
    </div>
  );
}
