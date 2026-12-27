/** Some of the element is in the page's viewport: a pin on an element scrolled away is not drawn. */
export function inViewport(rect: { x: number; y: number; width: number; height: number }, viewport: { width: number; height: number }): boolean {
  return rect.width >= 0 && rect.height >= 0 && rect.x < viewport.width && rect.y < viewport.height && rect.x + rect.width > 0 && rect.y + rect.height > 0;
}
