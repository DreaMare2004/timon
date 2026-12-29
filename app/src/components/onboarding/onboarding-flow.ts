/**
 * The onboarding's order, pure: which step follows which, which ones carry a
 * progress dot, where "Back" leads (docs/ONBOARDING.md).
 *
 * The steps themselves live in `steps/registry.tsx`; this module only knows
 * their ids, so the order can be tested without rendering anything.
 */

/**
 * `profile` asks who the person uses Timon for (`steps/usage-kind.tsx`). It
 * keeps the id of the screen that carried the question before, so its address
 * and its name in the usage statistics stay the same.
 */
export const ONBOARDING_STEP_IDS = ['splash', 'account', 'llm', 'profile', 'agent'] as const;

/**
 * Steps outside that order, for an account made before the new onboarding
 * (docs/ONBOARDING.md, `Upgrade welcome`): the welcome leads to `signin`
 * instead of `account`, and `signin` to `mascot`. Neither has "Back" nor a
 * dot, and "Continue" never reaches them: each step goes on by itself.
 */
export const RETURNING_STEP_IDS = ['signin', 'mascot'] as const;

export type OnboardingStepId = typeof ONBOARDING_STEP_IDS[number] | typeof RETURNING_STEP_IDS[number];

export const DOTTED_STEPS: readonly OnboardingStepId[] = ONBOARDING_STEP_IDS.slice(1);

export const ONBOARDING_PATH = '/onboarding';

/**
 * The main agent's repair screen (`/setup/agent`) reached from the onboarding.
 * The marker tells it the "Choose your LLM" step already showed the provider
 * cards, so its own "Your AIs" is not shown a second time.
 */
export const SETUP_AGENT_FROM_ONBOARDING = '/setup/agent?from=onboarding';

/** Was this screen opened by the onboarding (`?from=onboarding`)? */
export function openedFromOnboarding(search: string): boolean {
  return new URLSearchParams(search).get('from') === 'onboarding';
}

/**
 * Does the login hand this install over to the welcome? Before the first
 * account exists (`needsSetup`): the account is made by the onboarding's
 * account step, the login only signs in. And while an account made before the
 * new onboarding has to sign in again (`welcome: 'returning'`): it meets the
 * welcome, then signs in from the onboarding.
 */
export function loginOpensWelcome(needsSetup: boolean, welcome: 'returning' | 'mascot' | null = null): boolean {
  return needsSetup || welcome === 'returning';
}

/** Where the welcome's "Continue" leads: the sign-in for an install that already has its account. */
export function afterSplash(returning: boolean): OnboardingStepId {
  return returning ? 'signin' : 'account';
}

export function isOnboardingStepId(value: unknown): value is OnboardingStepId {
  return typeof value === 'string'
    && ((ONBOARDING_STEP_IDS as readonly string[]).includes(value) || (RETURNING_STEP_IDS as readonly string[]).includes(value));
}

const inFlow = (id: OnboardingStepId): number => (ONBOARDING_STEP_IDS as readonly string[]).indexOf(id);

export function nextStep(id: OnboardingStepId): OnboardingStepId | null {
  const i = inFlow(id);
  return i < 0 ? null : ONBOARDING_STEP_IDS[i + 1] ?? null;
}

/** The last step of the order: its "Continue" leaves the onboarding (the out-of-order steps go on by themselves). */
export function isLastStep(id: OnboardingStepId): boolean {
  return id === ONBOARDING_STEP_IDS[ONBOARDING_STEP_IDS.length - 1];
}

export function previousStep(id: OnboardingStepId): OnboardingStepId | null {
  // The account is already created. Language is the last editable choice.
  if (id === 'llm') return 'splash';
  const i = inFlow(id);
  return i > 0 ? ONBOARDING_STEP_IDS[i - 1] ?? null : null;
}

/** "Back" shows on the dotted steps only: nothing comes before the welcome splash. */
export function canGoBack(id: OnboardingStepId): boolean {
  return DOTTED_STEPS.includes(id) && previousStep(id) !== null;
}

export type DotState = 'done' | 'current' | 'todo';

/** One state per dot, or `null` when this step shows no dots. */
export function progressDots(id: OnboardingStepId): DotState[] | null {
  const at = DOTTED_STEPS.indexOf(id);
  if (at < 0) return null;
  return DOTTED_STEPS.map((_, k) => (k < at ? 'done' : k === at ? 'current' : 'todo'));
}

/** The step a URL asks for (`/onboarding?step=llm`), the welcome when it names none or an unknown one. */
export function stepFromSearch(search: string): OnboardingStepId | 'welcome' {
  const asked = new URLSearchParams(search).get('step');
  // A tab can outlive an upgrade. Resume after the removed screen.
  if (asked === 'background') return 'account';
  if (asked === 'discover' || asked === 'chat') return 'welcome';
  return isOnboardingStepId(asked) ? asked : 'splash';
}

/**
 * Where an asked step really opens on an install with no account yet: every
 * step past the account needs one (its reads are refused, its writes fail), and
 * "Back" would only walk from one dead screen to the next. The account comes
 * first, then the flow goes on by itself.
 */
export function stepWithoutAccount(asked: OnboardingStepId | 'welcome'): OnboardingStepId {
  return asked === 'splash' ? 'splash' : 'account';
}

/**
 * The AI step reopened from the welcome, when the AI picked there did not
 * answer. The agent is already made: every way out of the step leads back to
 * the welcome, never to the agent step, which would write its card again.
 */
export const AI_STEP_FROM_WELCOME = `${ONBOARDING_PATH}?step=llm&from=welcome`;

export function reopenedFromWelcome(search: string): boolean {
  return new URLSearchParams(search).get('from') === 'welcome' && stepFromSearch(search) === 'llm';
}

/** The address of a step: the welcome has none of its own, every other step can be reopened by its URL. */
export function stepHref(id: OnboardingStepId): string {
  return id === 'splash' ? ONBOARDING_PATH : `${ONBOARDING_PATH}?step=${id}`;
}
