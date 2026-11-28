/**
 * What one message from the side panel becomes for an agent: the person's words, the page as fenced untrusted data,
 * the picture, and the guidance of a Chrome turn. Shared by the single-agent route and the group route, so a
 * group member reads exactly what a lone agent would.
 */
import { backendCapabilities } from '../backends/capabilities.js';
import { composePrompt, type PromptPresentation } from '../prompt-presentation.js';
import { apiError } from '../api-error.js';
import { composeExtensionInput, formatPageContexts, withChromeTurnGuidance, type PageContext } from './page-context.js';
import { checkImage, prepareImage, type PreparedImage } from './image-attachment.js';

export type Turn = { input: string; shown: { text: string; presentation: PromptPresentation }; images?: PreparedImage['inline'] };

export type TurnPlan =
  | { ok: false; status: number; body: ReturnType<typeof apiError> }
  | {
    ok: true;
    /** A page or a picture rides with the message. */
    attached: boolean;
    pagesAttached: number;
    truncated: boolean;
    /** The turn for one mission once its backend is known (it decides what the agent can read). `extra` is appended after the guidance. */
    turnFor: (missionId: string, backend: string, extra?: string) => Turn;
  };

export function planTurn(message: string, page: PageContext | PageContext[] | undefined, imageBody: Parameters<typeof checkImage>[0] | undefined, marked: string | null = null): TurnPlan {
  // What the agent reads (the person's words, then the page as fenced, untrusted data) and what the thread draws.
  const image = imageBody ? checkImage(imageBody) : null;
  if (image && !image.ok) {
    return { ok: false, status: image.reason === 'too_large' ? 413 : 400, body: apiError('image_refused', `The picture is refused: ${image.reason.replace(/_/g, ' ')}.`, { reason: image.reason }) };
  }
  const composed = composeExtensionInput(message, page);
  const bounded = composed.pages.length ? composed.pages : null;
  // The marked points follow the page, in their own fenced block (the person's comments, then what the page said).
  const composedInput = marked ? `${composed.input}\n\n${marked}` : composed.input;
  // The picture goes inline and, for a backend that reads Timon's disk, as a file too; its mention is an instruction part, like the page.
  const turnFor = (missionId: string, backend: string, extra = ''): Turn => {
    const picture = image?.ok && imageBody ? prepareImage(missionId, imageBody, image.bytes, backendCapabilities(backend).attachments) : null;
    // The guidance is an instruction part: sent to the agent, not drawn in the thread.
    const input = withChromeTurnGuidance(picture ? `${composedInput}${picture.part.text}` : composedInput) + extra;
    const prompt = composePrompt([
      { kind: 'text', text: message },
      ...(bounded ? [{ kind: 'instruction' as const, text: `\n\n${formatPageContexts(bounded)}` }] : []),
      ...(marked ? [{ kind: 'instruction' as const, text: `\n\n${marked}` }] : []),
      ...(picture ? [picture.part] : []),
      { kind: 'instruction' as const, text: input.slice(composedInput.length + (picture?.part.text.length ?? 0)) },
    ]);
    return { input, shown: { text: input, presentation: prompt.presentation }, images: picture?.inline };
  };
  return { ok: true, attached: bounded !== null || image !== null || marked !== null, pagesAttached: bounded?.length ?? 0, truncated: bounded?.some((p) => p.truncated) ?? false, turnFor };
}
