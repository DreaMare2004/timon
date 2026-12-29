/**
 * The person chose their main agent's AI: until the welcome is over, Timon
 * never replaces it by itself. Falling back to another installed CLI is right
 * for an agent seeded without a choice; after one, it would send the person's
 * first messages to a provider they did not pick, a cloud one after a local
 * model for instance.
 *
 * Recorded, never read off the config: a choice may hold no model, like a seed.
 * A module of its own because the spawn path (`agent.ts`) reads it too.
 */
import { dbApi } from './db.js';

/** `source.channel` of the setup conversation: the client hides its bootstrap turn by origin. */
export const SETUP_CHANNEL = 'setup';

export const MAIN_AGENT_AI_CHOSEN_KEY = 'onboarding.mainAgent.aiChosen';

/** The welcome whose first turn went through: the conversation to come back to once its AI answers again. */
export const MAIN_AGENT_WELCOME_KEY = 'onboarding.mainAgent.welcome';

/**
 * When the AI was last chosen (epoch ms), `null` when nobody chose one. Dated, so
 * that a choice made since a conversation started is told from the one it started on.
 */
export function mainAgentAiChosenAt(): number | null {
  const at = Number(dbApi.getAllSettings()[MAIN_AGENT_AI_CHOSEN_KEY]);
  return at > 0 ? at : null;
}

export function mainAgentAiChosen(): boolean {
  return mainAgentAiChosenAt() !== null;
}

export function recordMainAgentAiChoice(): void {
  dbApi.setSetting(MAIN_AGENT_AI_CHOSEN_KEY, String(Date.now()));
}

export function noteWelcome(missionId: string): void {
  dbApi.setSetting(MAIN_AGENT_WELCOME_KEY, missionId);
}

export function notedWelcome(): string | null {
  return dbApi.getAllSettings()[MAIN_AGENT_WELCOME_KEY] || null;
}

export function forgetWelcome(): void {
  dbApi.deleteSetting(MAIN_AGENT_WELCOME_KEY);
}

/** The welcome is over: the conversation is a plain one, with the fallbacks of any other. */
export function forgetMainAgentAiChoice(): void {
  dbApi.deleteSetting(MAIN_AGENT_AI_CHOSEN_KEY);
}

/** Must this conversation stay on its AI, even out of quota? */
export function keepsChosenAi(mission: { source_channel: string | null }): boolean {
  return mission.source_channel === SETUP_CHANNEL && mainAgentAiChosen();
}
