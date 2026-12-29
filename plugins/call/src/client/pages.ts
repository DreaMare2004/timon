/**
 * The pages of Timon a call goes to without a click. One the person asked for
 * opens as soon as the daemon says so; one the agent thought of is asked aloud,
 * and a yes follows its card. That yes opens a page and nothing else: every other
 * card still waits for a hand on the screen.
 */
import { fold, saysOnly, type Lexicon } from './form-words.js';
import type { t as translate } from './strings.js';

export type PageEvent = {
  /** The card to follow once the person said yes; `null`: they already asked for this page. */
  readonly ask: string | null;
  readonly path: string;
  readonly params: Readonly<Record<string, string>>;
};

export type PagesDeps = {
  words: Lexicon;
  t: typeof translate;
  /** `false`: not an address of Timon. */
  open(page: PageEvent): boolean;
  /** What the menu calls a page, in the person's language. */
  nameOf(path: string): string | null;
  /** The person's decision on the card, which the daemon checks. `gone`: it was decided on screen meanwhile. */
  settle(id: string, decision: 'applied' | 'dismissed'): Promise<'done' | 'gone' | 'failed'>;
  /** `answerable`: what the person says next is an answer to it. */
  say(text: string, answerable: boolean): void;
  after(ms: number, run: () => void): void;
  over(): boolean;
};

/** A "yes" said later than this is about something else. The card stays in the thread. */
const LAPSE_MS = 30_000;

export function createPages({ words, t, open, nameOf, settle, say, after, over }: PagesDeps) {
  let asked: (PageEvent & { ask: string }) | null = null;

  const leave = (): void => { asked = null; };
  /** Any language and any way to agree: nothing is allowed by it but a page. */
  const read = (text: string): 'yes' | 'no' | null => {
    if (!asked) return null;
    if (saysOnly(fold(text), words.any.agrees, words.any)) return 'yes';
    return saysOnly(fold(text), words.any.refuses, words.any) ? 'no' : null;
  };

  return {
    /** The daemon's word. `busy`: a form is being gone through, and a "yes" is for it. */
    arrived({ ask, path, params }: PageEvent, busy: boolean): void {
      if (ask === null) {
        leave();
        open({ ask, path, params });
        return;
      }
      if (busy) return;
      const page = { ask, path, params };
      asked = page;
      after(LAPSE_MS, () => { if (asked === page) leave(); });
      say(params.mission ? t('page.askConversation') : t('page.ask', { page: nameOf(path) ?? path.slice(1).replace(/[/_-]+/g, ' ') }), true);
    },
    active: (): boolean => asked !== null,
    certain: (text: string): 'yes' | 'no' => (read(text) ? 'yes' : 'no'),
    /** Whether it was an answer to the question. */
    hear(text: string): boolean {
      const answer = read(text);
      const page = asked;
      if (!answer || !page) return false;
      leave();
      void settle(page.ask, answer === 'yes' ? 'applied' : 'dismissed').then((outcome) => {
        if (over() || answer === 'no') return;
        if (outcome === 'failed' || (outcome === 'done' && !open(page))) say(t('page.failed'), false);
      });
      return true;
    },
    leave,
  };
}
