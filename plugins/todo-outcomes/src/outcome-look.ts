/** Colour of each outcome's chip. */
import type { TodoResolution } from './vocabulary.js';

export const RESOLUTION_CLASS: Record<TodoResolution, string> = {
  fixed: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500',
  declined: 'border-zinc-500/40 bg-zinc-500/10 text-zinc-400',
  duplicate: 'border-slate-500/40 bg-slate-500/10 text-slate-400',
  needs_info: 'border-warning/40 bg-warning/10 text-warning',
  in_progress: 'border-blue-500/40 bg-blue-500/10 text-blue-400',
  planned: 'border-sky-500/40 bg-sky-500/10 text-sky-500',
};
