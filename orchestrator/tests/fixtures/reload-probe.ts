/** A module with one route, for the tests that switch modules: none of the product's is sure to stay one. */
import type { Context } from '@deepseek-ai/cordis';

export const name = 'reload-probe';
export const inject = ['http'];

export function apply(ctx: Context): void {
  ctx.http.router().get('/api/reload-probe', (_req, res) => { res.status(204).end(); });
}
