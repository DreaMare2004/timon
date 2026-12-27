/**
 * What the head's controls (filters, search, "+") add in dark. On the page's
 * canvas a card's surface is 1.08:1, which left them all but invisible. They
 * are flat, told by their fill alone: a step above the top of the surface
 * scale, and one more under the cursor. In light the white card already stands
 * out, so nothing changes there.
 */
const RAISED_FILL = [
  'dark:bg-[color-mix(in_srgb,hsl(var(--foreground))_8%,hsl(var(--secondary)))]',
  'dark:hover:bg-[color-mix(in_srgb,hsl(var(--foreground))_16%,hsl(var(--secondary)))]',
].join(' ');

/** A control one presses. Not for the current filter, whose own colours `dark:` would override. */
export const RAISED_CONTROL = RAISED_FILL;

/** The search: its hint is lightened to stay readable on the fill. */
export const RAISED_FIELD = `${RAISED_FILL} dark:placeholder:text-foreground/75`;

/** The search in the narrow head, where nothing has a line, not even with the focus: its fill says it. */
export const FLAT_FIELD_FOCUS = 'focus:bg-secondary dark:focus:bg-[color-mix(in_srgb,hsl(var(--foreground))_16%,hsl(var(--secondary)))]';
