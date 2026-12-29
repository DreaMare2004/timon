'use client';

/**
 * The welcome's opening, drawn without a model: the question in the same card
 * as those an agent asks, above the same message box, both ready at once. Once
 * answered, the answer is in the thread and the agent is shown at work, until
 * its own conversation takes the place (`ChatClient setup`, which opens on the
 * same exchange): nothing moves when it does.
 */
import { useEffect, useState, type ReactElement } from 'react';
import { Loader2 } from 'lucide-react';
import { AgentAvatar, useAgentIdentities } from '@/components/agent-avatar';
import { AskUserForm } from '@/components/chat/ask-user-form';
import { ComposerStack, SETUP_COMPOSER_COLUMN } from '@/components/chat/composer-stack';
import { SETUP_ANSWERED_CARD, SetupComposerCard } from '@/components/chat/setup-composer';
import { ThinkingDots } from '@/components/chat/tool-call';
import { WaitingCardDock } from '@/components/chat/waiting-card-dock';
import { useAgentLabel } from '@/lib/agent-label';
import { askFormStateFromAnswers, type AskUserQuestion } from '@/lib/ask-user-answers';
import { draftKey, loadDraft, saveDraft } from '@/lib/composer-draft';
import { t } from '@/lib/i18n';
import { changeQuestionForm, useQuestionForm } from '@/lib/question-forms';
import { firstAnswerOf, firstQuestion, type FirstAnswer, type FirstQuestionFacts } from './first-answer';
import type { SetupChat } from './setup-chat';

const noop = (): void => {};
const NOTHING: Readonly<Record<string, never>> = {};

const formOf = (agent: string): string => `first-question:${agent}`;

function AskedCard({ agent, question, onAnswer }: { agent: string; question: AskUserQuestion; onAnswer: (answer: FirstAnswer) => void }): ReactElement {
  // Ticked and typed words live where every other card keeps them: a reload finds them.
  const id = formOf(agent);
  const form = useQuestionForm({ id, missionId: null, questions: [question] });
  const picked = form?.picks[question.question];
  return (
    <WaitingCardDock card={{ id, missionId: null, title: question.question, questions: [], form: true }} oldest agent={agent}>
      <AskUserForm
        questions={[question]}
        picks={form?.picks ?? NOTHING}
        setPicks={(change) => { changeQuestionForm(id, (now) => ({ picks: change({ ...now.picks }) })); }}
        custom={form?.custom ?? NOTHING}
        setCustom={(change) => { changeQuestionForm(id, (now) => ({ custom: change({ ...now.custom }) })); }}
        state="pending"
        busy={false}
        onSubmit={() => {
          const answer = firstAnswerOf(question, { choice: typeof picked === 'string' ? picked : undefined, text: form?.custom[question.question] });
          if (answer) onAnswer(answer);
        }}
        preamble={false}
      />
    </WaitingCardDock>
  );
}

function AnsweredThread({ agent, name, answer }: { agent: string; name: string; answer: FirstAnswer }): ReactElement {
  const { identityOf } = useAgentIdentities();
  const question: AskUserQuestion = { question: answer.question, options: answer.options.map((label) => ({ label })) };
  const given = askFormStateFromAnswers([question], { [answer.question]: { choice: answer.choice, text: answer.text } });
  const row = 'grid grid-cols-1 items-start gap-3 sm:grid-cols-[34px_minmax(0,1fr)_34px]';
  const avatar = <div className="hidden sm:block"><AgentAvatar identity={identityOf(agent)} roleBadge={false} /></div>;
  return (
    <>
      <div className={row} data-first-answer>
        {avatar}
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="text-[11.5px] font-medium">{name}</span>
          <div className={SETUP_ANSWERED_CARD}>
            <AskUserForm questions={[question]} picks={given.picks} setPicks={noop} custom={given.custom} setCustom={noop} state="allowed" busy={false} onSubmit={noop} preamble={false} />
          </div>
        </div>
      </div>
      <div className={row} role="status" aria-live="polite" data-first-working>
        {avatar}
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="text-[11.5px] font-medium">{name}</span>
          <div className="inline-flex items-center gap-2 py-3 text-[12px] text-muted-foreground sm:px-3.5">
            <span>{t('chatCards.thinking')}</span>
            <ThinkingDots />
          </div>
        </div>
      </div>
    </>
  );
}

export function FirstQuestionView({ agent, missionId = null, facts, answer, onAnswer }: {
  agent: string;
  /** Known once the conversation is open, a moment before it is painted. */
  missionId?: string | null;
  facts: Pick<FirstQuestionFacts, 'preset' | 'firstName'>;
  /** Set once the person answered: the thread instead of the card. */
  answer: FirstAnswer | null;
  onAnswer: (answer: FirstAnswer) => void;
}): ReactElement {
  const name = useAgentLabel(agent);
  // What is typed while the agent starts follows into its conversation (`carryEarlyDraft`, `useSetupChat`).
  const key = draftKey(agent, missionId);
  const [text, setText] = useState(() => loadDraft(key));
  const write = (next: string): void => { setText(next); saveDraft(key, next); };
  const question = firstQuestion(facts);
  const send = (): void => {
    const typed = firstAnswerOf(question, { text });
    if (answer || !typed) return;
    write('');
    onAnswer(typed);
  };
  return (
    <div data-first-question={answer ? 'answered' : 'asked'} className="flex min-h-0 flex-1 flex-col bg-background">
      <div className="min-h-0 flex-1 overflow-y-auto px-[14px] pb-12 pt-3 md:pt-[34px]">
        {answer && <div className={`${SETUP_COMPOSER_COLUMN} flex flex-col gap-4`}><AnsweredThread agent={agent} name={name} answer={answer} /></div>}
      </div>
      <ComposerStack compact={false} wide={false} setup>
        {!answer && <AskedCard agent={agent} question={question} onAnswer={onAnswer} />}
      </ComposerStack>
      <SetupComposerCard
        text={text}
        onText={write}
        placeholder={t('chatPage.messagePlaceholder', { name })}
        canSend={!answer && text.trim().length > 0}
        onSend={send}
      />
    </div>
  );
}

/** What the page draws until the conversation is painted; nothing afterwards. Both screens lay it over the conversation. */
export function WelcomeOpening({ chat }: { chat: Pick<SetupChat, 'stage' | 'first' | 'threadShown' | 'answer'> }): ReactElement | null {
  const { stage, first } = chat;
  // The conversation has the answer: a question asked again one day (an instance reset) must not open already ticked.
  const settled = stage.kind === 'chat' ? stage.agent : null;
  useEffect(() => { if (settled) changeQuestionForm(formOf(settled), () => ({ picks: {}, custom: {} })); }, [settled]);
  if (stage.kind === 'unavailable' || stage.kind === 'unnamed' || (stage.kind === 'chat' && chat.threadShown)) return null;
  const asked = stage.kind === 'question';
  const answered = stage.kind === 'starting' || (stage.kind === 'chat' && stage.opened);
  return (
    <div className="absolute inset-0 z-10 flex flex-col bg-background">
      {first && (asked || (answered && first.answer)) ? (
        <FirstQuestionView
          agent={stage.agent}
          missionId={stage.kind === 'chat' ? stage.missionId : null}
          facts={first}
          answer={asked ? null : first.answer}
          onAnswer={(answer) => void chat.answer(answer)}
        />
      ) : (
        <div role="status" aria-live="polite" className="flex flex-1 items-center justify-center">
          <Loader2 className="size-8 animate-spin text-primary" aria-hidden />
          <span className="sr-only">{t('mainAgentSetup.loading')}</span>
        </div>
      )}
    </div>
  );
}
