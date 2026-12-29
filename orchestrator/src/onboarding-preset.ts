/**
 * What the person picked under "What will it do?" on the onboarding's agent
 * step, as the main agent's welcome reads it.
 *
 * The step writes the choice as the first line of the agent's directives,
 * `Onboarding preset: <id>`: the directives are the one thing that already
 * travels from that screen to the first conversation. Anything else (an agent
 * named before the presets, a line edited by hand) is `custom`, whose question
 * fits everybody.
 */

export const ONBOARDING_PRESETS = Object.freeze(['assist', 'code', 'watch', 'write', 'custom'] as const);
export type OnboardingPreset = (typeof ONBOARDING_PRESETS)[number];

const PRESET_LINE = /^Onboarding preset: (\S+)$/;

export function onboardingPreset(directives: string | null | undefined): OnboardingPreset {
  const first = directives?.trimStart().split(/\r?\n/, 1)[0]?.trimEnd() ?? '';
  const id = PRESET_LINE.exec(first)?.[1];
  return ONBOARDING_PRESETS.find((preset) => preset === id) ?? 'custom';
}

/** Registering the folder they named, or the demo: the daemon still checks `projects:manage` and the folder. */
const PROJECT_TOOLS = ['mcp__timon__project_create', 'mcp__timon__project_demo_create'] as const;
/** Searching only. Opening a page stays with the agent's judge: the first digest does not need it. */
const SEARCH_TOOLS = ['WebSearch'] as const;

/**
 * The tools a preset calls before its first result that no other rule already
 * spares a card: granted to the welcome's own mission (`extraAllowedTools`),
 * never to every agent (`PRE_APPROVED_MCP_TOOLS`). Exact names, no pattern. An
 * Allow/Deny card there would come before the person has seen the agent do
 * anything. `custom` may turn out to be any of the others.
 */
const FIRST_RESULT_TOOLS: Readonly<Record<OnboardingPreset, readonly string[]>> = Object.freeze({
  assist: [],
  code: PROJECT_TOOLS,
  watch: SEARCH_TOOLS,
  write: [],
  custom: [...PROJECT_TOOLS, ...SEARCH_TOOLS],
});

export function firstResultTools(preset: OnboardingPreset): string[] {
  return [...FIRST_RESULT_TOOLS[preset]];
}
