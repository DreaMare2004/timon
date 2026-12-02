// The look of an agent's mascot (skull, fur, eyes, accessory) and which head an agent shows. A port of the checks of
// app/src/components/mascot/agent-look.ts and agent-avatar.tsx; a part a mascot pack adds reads as the default.
import { DEFAULT_LOOK, isExpression } from './geometry.js';
import { SKULLS } from './skulls.js';
import { TOOLS } from './accessories.js';

const isShape = (v) => typeof v === 'string' && Object.prototype.hasOwnProperty.call(SKULLS, v);
const isAcc = (v) => v === 'none' || (typeof v === 'string' && Object.prototype.hasOwnProperty.call(TOOLS, v));
const isColor = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

// The roles' own looks (the coder alone gets its skull and colour; the others say their job with eyes and tool).
const ROLE_LOOKS = {
  code: { shape: 'tri', color: '#7ed957', eyes: 'code', acc: 'coffee' },
  research: { eyes: 'big', acc: 'loupe' },
  review: { eyes: 'squint', acc: 'pen' },
  orchestrator: { eyes: 'pill', acc: 'baton' },
  chore: { eyes: 'pill', acc: 'hammer' },
  merge: { eyes: 'happy', acc: 'clipboard' },
  librarian: { eyes: 'pill', acc: 'quill' },
};
const ROLE_ALIASES = { coder: 'code', reviewer: 'review', researcher: 'research', ops: 'chore', main: 'orchestrator', merger: 'merge', doc: 'librarian' };

/** The look an agent gets before anyone styles it, from its role. Unknown: the default look. */
export function defaultLookFor(role) {
  const key = ROLE_LOOKS[role] ? role : ROLE_ALIASES[role];
  return { ...DEFAULT_LOOK, ...(ROLE_LOOKS[key] ?? {}) };
}

/** A look read from the daemon: each field that cannot be drawn falls back to `base`, field by field. */
export function normalizeLook(value, base = DEFAULT_LOOK) {
  const v = value && typeof value === 'object' ? value : {};
  return {
    shape: isShape(v.shape) ? v.shape : base.shape,
    color: isColor(v.color) ? v.color.toLowerCase() : base.color,
    eyes: isExpression(v.eyes) ? v.eyes : base.eyes,
    acc: isAcc(v.acc) ? v.acc : base.acc,
  };
}

/**
 * The look an agent's head draws, or null when it shows its picture, emoji or initial instead. As in the app: a head
 * the agent picked (`avatar`) wins when it can be drawn; with none picked the order is picture, then mascot, then emoji.
 */
export function mascotLookOf(agent) {
  if (!agent || typeof agent.look !== 'object' || agent.look === null) return null;
  const look = normalizeLook(agent.look, defaultLookFor(agent.role ?? ''));
  const hasPicture = typeof agent.iconUrl === 'string' && agent.iconUrl.startsWith('/');
  if (agent.avatar === 'mascot') return look;
  if (agent.avatar === 'emoji' && agent.emoji) return null;
  if (agent.avatar === 'image' && hasPicture) return null;
  return hasPicture ? null : look;
}
