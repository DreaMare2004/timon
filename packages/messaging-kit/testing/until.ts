/** Resolves once `condition` holds. A test waits for a fact, never for a duration. */
export async function until(condition: () => unknown, what = 'the condition', timeoutMs = 5_000): Promise<void> {
  const limit = Date.now() + timeoutMs;
  while (!condition()) {
    if (Date.now() > limit) throw new Error(`${what} did not come true in ${timeoutMs} ms`);
    await new Promise((resolve) => { setTimeout(resolve, 5); });
  }
}
