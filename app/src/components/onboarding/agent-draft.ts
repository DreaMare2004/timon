import { defaultLookFor, isLookEyes, isLookFur, isLookShape, SHAPES, type AgentLook } from '@/components/mascot/agent-look';
import { pick, type Random } from '@/components/mascot/random-look';

export const PRESETS = ['assist', 'code', 'watch', 'write', 'custom'] as const;
export type Preset = typeof PRESETS[number];

export const COLORS = [
  '#7a4f35', '#ff8a2a', '#ffc233', '#7ed957', '#2ec4b6', '#3fa9ff', '#a35bff', '#ff5fbf',
] as const;

export type AgentDraft = {
  name: string;
  preset: Preset;
  customLook: Partial<Pick<AgentLook, 'shape' | 'color' | 'eyes'>>;
};

export function initialDraft(): AgentDraft {
  return { name: '', preset: 'custom', customLook: {} };
}

/** A draft read back from the tab (`setup-draft.ts`): each part that is not valid any more is left out, `null` when it is no draft at all. */
export function parseAgentDraft(raw: unknown): AgentDraft | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const { name, preset, customLook } = raw as Record<string, unknown>;
  const look = typeof customLook === 'object' && customLook !== null ? customLook as Record<string, unknown> : {};
  return {
    name: typeof name === 'string' ? name : '',
    preset: PRESETS.find((known) => known === preset) ?? 'custom',
    customLook: {
      ...(isLookShape(look.shape) ? { shape: look.shape } : {}),
      ...(isLookFur(look.color) ? { color: look.color as AgentLook['color'] } : {}),
      ...(isLookEyes(look.eyes) ? { eyes: look.eyes } : {}),
    },
  };
}

export function lookOf({ preset, customLook }: AgentDraft): AgentLook {
  const base = preset === 'assist'
    ? { ...defaultLookFor([]), color: '#ff5fbf', acc: 'clipboard' } as const
    : defaultLookFor(preset === 'custom' ? [] : [preset]);
  // Only saved eyes override the job's expression. The step has no eye picker.
  return { ...base, ...customLook };
}

export function namePool(line: string): string[] {
  return line.split(',').map((n) => n.trim()).filter(Boolean);
}

export function randomName(pool: readonly string[], avoid: string, rng: Random = Math.random): string {
  const others = pool.filter((n) => n !== avoid.trim());
  return others.length ? pick(others, rng) : pool[0] ?? avoid;
}

export function surprise(draft: AgentDraft, pool: readonly string[], rng: Random = Math.random): AgentDraft {
  const look = lookOf(draft);
  return {
    ...draft,
    name: randomName(pool, draft.name, rng),
    customLook: {
      ...draft.customLook,
      shape: pick(SHAPES.filter((shape) => shape !== look.shape), rng),
      color: pick(COLORS.filter((color) => color !== look.color), rng),
    },
  };
}

const BRIEFS: Record<Preset, string> = {
  assist: 'Organize tasks, prepare plans and summarize notes. Turn the user’s week into priorities and concrete next steps. Do not invent deadlines or make commitments for the user.',
  code: 'Help the user understand and improve code. Read the chosen project, explain how it works and propose one improvement. Do not change files until the user agrees. Test changes and report the results.',
  watch: 'Research the chosen topic and track developments. Compare reliable sources and give a concise digest with links. Distinguish facts from uncertainty. Do not schedule recurring updates without agreement.',
  write: 'Draft and revise text for the intended audience. Match the user’s voice and produce a complete first draft. Do not invent facts, quotations or sources.',
  custom: 'Help with the task the user chooses. Clarify the desired outcome when needed, then deliver a useful first result. Do not assume a specialty or take on unrelated work.',
};

export type AgentConfigPatch = { look: AgentLook; directives: string };

export function creationPatch(draft: AgentDraft): AgentConfigPatch {
  return {
    look: lookOf(draft),
    directives: [
      // The welcome skill reads this exact first line, in every locale.
      `Onboarding preset: ${draft.preset}`,
      BRIEFS[draft.preset],
      'Always ask before sending, publishing or buying.',
    ].join('\n'),
  };
}
