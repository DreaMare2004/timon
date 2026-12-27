/**
 * The way back the Pipelines page offers, from its `?return=`: only a page of
 * the workflows, on this origin. Anything else (another site, `//host`, a
 * scheme) is no way back.
 */
export function workflowReturnOf(search: string): string | null {
  const raw = new URLSearchParams(search).get('return');
  if (!raw || !raw.startsWith('/workflows/') || raw.includes('//') || raw.includes('\\')) return null;
  return raw;
}
