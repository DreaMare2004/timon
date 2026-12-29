/** What enters the top layer without an event the page can hear, from inside a shadow root for one, is found by looking. */
const LOOK_MS = 500;

/** An engine that does not know the selector has no such thing on the page. */
function is(node: Element, selector: string): boolean {
  try { return node.matches(selector); } catch { return false; }
}

/** The top layer is ordered by entry: entering again puts the host back over what came since. */
function raise(host: HTMLElement): void {
  if (typeof host.showPopover !== 'function') return;
  try {
    if (is(host, ':popover-open')) host.hidePopover();
    host.showPopover();
  } catch { /* An older engine: the z-index is what is left. */ }
}

/** What takes the pointer at the centre of `mark` in place of `host`; `null` when nothing does, or when nobody can tell. */
function blocker(host: HTMLElement, mark: Element | null): Element | null {
  if (!mark || typeof document.elementFromPoint !== 'function') return null;
  const { left, top, width, height } = mark.getBoundingClientRect();
  if (width === 0 || height === 0) return null;
  const x = left + width / 2;
  const y = top + height / 2;
  let found = document.elementFromPoint(x, y);
  while (found && found !== host && found.shadowRoot) {
    const deeper = found.shadowRoot.elementFromPoint(x, y);
    if (!deeper || deeper === found) break;
    found = deeper;
  }
  return found === host ? null : found;
}

function modalAround(node: Element): HTMLElement | null {
  for (let at: Element | null = node; at;) {
    if (is(at, 'dialog:modal')) return at as HTMLElement;
    const root: Node = at.getRootNode();
    at = at.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
  }
  // A backdrop that lets the pointer through leaves only the page's root to be found.
  try { return Array.from(document.querySelectorAll<HTMLElement>('dialog:modal')).at(-1) ?? null; } catch { return null; }
}

/**
 * Keeps `host`, a manual popover, above whatever enters the browser's top layer
 * after it, and usable there. Over a native modal dialog the order is not
 * enough: the browser makes all that is outside the dialog inert, so the host
 * lives inside it for as long as it is open.
 *
 * `mark`: the part of the host that always takes the pointer.
 */
export function stayOnTop(host: HTMLElement, mark: () => Element | null): () => void {
  let home: HTMLElement = document.body;
  /** What was still in the way after the last try: trying again for it would only blink. */
  let stuck: Element | null = null;

  const observer = new MutationObserver((records) => {
    if (lost() || records.some(({ type, target }) => type === 'attributes' && (target as Element).localName === 'dialog')) rise();
  });
  const lost = () => !host.isConnected || (home !== document.body && !is(home, 'dialog:modal'));
  const settleIn = (next: HTMLElement) => {
    home = next;
    if (host.parentNode !== next) next.append(host);
    observer.disconnect();
    // A dialog taken out of the page takes the host along: only then are the nodes watched too.
    const watched = { subtree: true, attributes: true, attributeFilter: ['open'], childList: next !== document.body };
    observer.observe(document, watched);
    const root = next.getRootNode();
    if (root !== document) observer.observe(root, watched);
  };
  const rise = () => {
    if (lost()) settleIn(document.body);
    raise(host);
    const over = blocker(host, mark());
    const dialog = over && modalAround(over);
    if (dialog && dialog !== home) {
      settleIn(dialog);
      raise(host);
    }
    stuck = over && blocker(host, mark());
  };
  const look = () => {
    const over = blocker(host, mark());
    if (lost() || (over && over !== stuck)) rise();
    else if (!over) stuck = null;
  };
  const onToggle = (event: Event) => {
    const { target } = event;
    if (target instanceof Element && target !== host && is(target, ':popover-open')) rise();
  };

  settleIn(document.body);
  raise(host);
  // Neither bubbles. The host's own is left out, or rising would call for rising.
  document.addEventListener('toggle', onToggle, true);
  document.addEventListener('fullscreenchange', rise);
  const timer = setInterval(look, LOOK_MS);
  return () => {
    clearInterval(timer);
    observer.disconnect();
    document.removeEventListener('toggle', onToggle, true);
    document.removeEventListener('fullscreenchange', rise);
  };
}
