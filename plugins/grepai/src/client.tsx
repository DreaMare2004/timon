/** Browser half of grepai: the line a project shows of its code index, on its card and in its panel. */
import type { ClientContext } from '@timon/system';
import { GrepaiSignalLine } from './line.js';

export function apply(ctx: ClientContext): void {
  // Unscoped: it is made of `@timon/ui` pieces only, and a wrapper would keep the list open around a line with nothing to say.
  ctx.slots.register({ slot: 'project.signal', key: 'index', order: 30 }, GrepaiSignalLine);
}
