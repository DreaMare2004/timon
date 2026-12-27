import { callControl } from '../plugins/voice-facade.js';
import type { SystemScope } from './index.js';

export function open({ ctx }: SystemScope) {
  const { begin, answer, end, onPage, dispose } = callControl();
  ctx.effect(() => dispose);
  return { begin, answer, end, onPage };
}
