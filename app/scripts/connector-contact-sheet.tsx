/**
 * One self-contained HTML page showing connectors of the catalogue as the
 * interface paints them: tile and banner, in light and dark, with what the
 * checks refuse under each.
 *
 *   npm run connectors:sheet                      every entry
 *   npm run connectors:sheet -- linear stripe     these slugs
 *
 * The page lands in a temporary folder; its path is printed. Exit 1 when an
 * entry shown has a problem.
 */
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import { TIMON_THEME_TOKENS_CSS } from '@/plugins-client/theme-timon-floor';
import tailwindConfig from '../tailwind.config';
import { catalogViews, connectorVisuals, type ConnectorVisual } from './connector-visuals';

const escape = (text: string): string => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/** Each theme on its own panel of one page, instead of on the document's root. */
const tokens = TIMON_THEME_TOKENS_CSS
  .replaceAll(':root.light', '.sheet.light')
  .replace(/:root(?=\s*\{)/g, '.sheet.dark');

const panel = (theme: 'light' | 'dark', visual: ConnectorVisual): string => `
  <div class="sheet ${theme} flex min-w-0 flex-col gap-3 rounded-2xl bg-background p-4 text-foreground">
    <div class="flex items-center gap-3 rounded-[20px] bg-card p-4">${visual.card}${visual.tile}<span class="truncate text-[14.5px] font-semibold">${escape(visual.name)}</span></div>
    ${visual.cover}
  </div>`;

const entry = (visual: ConnectorVisual): string => `
  <section class="mb-8">
    <h2 class="mb-2 text-[15px] font-semibold">${escape(visual.name)} <span class="font-normal opacity-60">${escape(visual.slug)}</span></h2>
    ${visual.problems.map((problem) => `<p class="mb-1 text-[13px] font-semibold text-[#c62828]">${escape(problem)}</p>`).join('')}
    <div class="grid grid-cols-2 gap-3">${panel('light', visual)}${panel('dark', visual)}</div>
  </section>`;

async function main(slugs: readonly string[]): Promise<void> {
  const views = catalogViews();
  const unknown = slugs.filter((slug) => !views.some((view) => view.slug === slug));
  if (unknown.length > 0) throw new Error(`no entry of the catalogue is named ${unknown.join(', ')}`);
  const visuals = connectorVisuals(slugs.length > 0 ? views.filter((view) => slugs.includes(view.slug)) : views);
  const body = `<main class="mx-auto max-w-[1100px] p-6 font-sans">${visuals.map(entry).join('')}</main>`;
  // The classes of the markup, compiled by the app's own Tailwind configuration.
  const { css } = await postcss([tailwindcss({ ...tailwindConfig, content: [{ raw: body, extension: 'html' }] })])
    .process('@tailwind base;\n@tailwind components;\n@tailwind utilities;', { from: undefined });
  const file = join(mkdtempSync(join(tmpdir(), 'timon-connectors-sheet-')), 'connectors.html');
  writeFileSync(file, `<!doctype html><html lang="en"><meta charset="utf-8"><title>Connectors</title><style>${css}\n${tokens}</style><body>${body}</body></html>`);
  console.log(file);
  const refused = visuals.filter((visual) => visual.problems.length > 0);
  console.log(`${visuals.length} entries, ${refused.length} with a problem`);
  for (const visual of refused) console.log(`✗ ${visual.slug}: ${visual.problems.join('; ')}`);
  if (refused.length > 0) process.exitCode = 1;
}

main(process.argv.slice(2)).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
