/**
 * Where a reader who just signed in goes: the mailed code first for an invited
 * person who still owes it (the daemon answers nothing else), then the mascot
 * step of the upgrade welcome when the daemon offers it (docs/ONBOARDING.md,
 * `Upgrade welcome`), else the login's own landing. Shared by `/login` and the onboarding's
 * sign-in, so either way of signing in leads to the same place.
 */
import { VERIFY_EMAIL_PATH, type AuthMe } from '@/lib/auth';
import { authLanding } from '@/lib/auth-landing';
import { forgetAllChatMissions } from '@/lib/chat-mission-cache';
import { stepHref } from './onboarding-flow';

type SigninContext = Pick<AuthMe, 'welcome' | 'emailCodeRequired'> & { resumeAgent?: boolean };

export async function signedInTarget(me: SigninContext, landing: () => Promise<string> = authLanding): Promise<string> {
  if (me.emailCodeRequired) return VERIFY_EMAIL_PATH;
  if (me.welcome === 'mascot') return stepHref('mascot');
  return me.resumeAgent ? stepHref('agent') : landing();
}

/**
 * A full navigation, as the login always did: the page was mounted
 * anonymously, and every viewer-scoped store and stream has to start again
 * under the new session.
 */
export async function landAfterSignin(me: SigninContext): Promise<void> {
  const target = await signedInTarget(me);
  forgetAllChatMissions();
  window.location.replace(target);
}
