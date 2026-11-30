'use client';

/**
 * The agents of a team pack, as overlapping initials: what the sheet, the
 * card and the detail show in place of a cover the pack does not ship.
 */
import { paletteFor } from '@/components/chat/chat-format';
import { cn } from '@/lib/utils';

/** Past this, the stack stops saying who is in the team and only gets wider. */
const MAX_FACES = 5;

export function TeamAvatars({ names, size = 'lg' }: { names: readonly string[]; size?: 'sm' | 'md' | 'lg' }): React.ReactElement | null {
  if (names.length === 0) return null;
  const box = size === 'lg' ? 'size-16 text-2xl -ml-3 first:ml-0' : size === 'md' ? 'size-10 text-base -ml-2 first:ml-0' : 'size-6 text-[11px]';
  return (
    <div className="flex items-center" aria-hidden>
      {names.slice(0, MAX_FACES).map((name, index) => (
        <span
          key={`${name}-${index}`}
          className={cn('grid shrink-0 place-items-center rounded-full font-semibold text-white ring-2 ring-background', box)}
          style={{ background: paletteFor(name) }}
        >
          {name.trim().charAt(0).toUpperCase() || '?'}
        </span>
      ))}
    </div>
  );
}
