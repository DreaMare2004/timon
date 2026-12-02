/**
 * An image the user sent, in their own bubble. The bubble is an HTML string
 * (`dangerouslySetInnerHTML`): this builds the part that shows the image.
 */

/** Anything else falls back to png. */
const MIME = /^image\/(png|jpeg|jpg|gif|webp|svg\+xml)$/;

/** The `data:` address of an image block, built from whitelisted parts only. */
export function userImageSrc(mediaType: unknown, data: unknown): string {
  const raw = String(mediaType || 'image/png');
  const mime = MIME.test(raw) ? raw : 'image/png';
  // The base64 alphabet has no HTML-significant character: what is left is
  // safe to interpolate in an attribute.
  return `data:${mime};base64,${String(data).replace(/[^A-Za-z0-9+/=]/g, '')}`;
}

/** The thumbnail in the bubble. `src` comes from `userImageSrc`. */
export function userImageHtml(src: string): string {
  return `<a href="${src}" target="_blank" rel="noopener noreferrer">`
    + `<img src="${src}" alt="user image" style="max-width:280px;max-height:280px;border-radius:8px;border:1px solid hsl(var(--border));margin:.2em 0;display:inline-block;" />`
    + `</a>`;
}
