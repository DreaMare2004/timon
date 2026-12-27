/**
 * Every entry of the connectors' catalogue has a logo that reads on its tile
 * and a banner that is seen, in light and dark, as the interface paints them.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { bannerProblems, catalogViews, connectorVisuals } from '../../../../scripts/connector-visuals';

test('every entry of the catalogue reads, on its tile and on its banner', () => {
  const visuals = connectorVisuals(catalogViews());
  assert.ok(visuals.length >= 15);
  assert.deepEqual(visuals.flatMap((visual) => visual.problems.map((problem) => `${visual.slug}: ${problem}`)), []);
});

test('the check refuses what does not read', () => {
  const sample = catalogViews()[0]!;
  const problemsOf = (icon: typeof sample.icon, palette?: string[]): string => connectorVisuals([
    { ...sample, icon, ...(palette ? { palette } : {}) },
  ])[0]!.problems.join('; ');
  const mark = (fill?: string) => ({ viewBox: '0 0 24 24', source: 'https://example.com', paths: [{ d: 'M0 0h24v24z', ...(fill ? { fill } : {}) }] });
  assert.match(problemsOf({ monogram: 'Ac', color: '#FFFFFF' }), /no logo/);
  assert.match(problemsOf({ monogram: 'Ac', color: '#FFFFFF', logo: mark('#FFF7CC') }), /card tile: #FFF7CC on #FFFFFF/);
  // White, which the interface picks on this mid-tone, is too faint for a mark without its own fill.
  assert.match(problemsOf({ monogram: 'Ac', color: '#00B8A0', logo: mark() }), /under 3/);
  assert.match(problemsOf(sample.icon, ['#000000', '#000000']), /flat/);
});

test('a banner close to the page is named with its theme', () => {
  const halos = (color: string) => `radial-gradient(60% 140% at 1% 1%, ${color}, transparent 68%), radial-gradient(55% 130% at 2% 2%, ${color}, transparent 70%)`;
  const banner = (color: string) => `${halos(color)}, linear-gradient(100deg, ${color}, ${color} 55%, ${color})`;
  assert.match(bannerProblems(banner('#1b1a20'), '#ffffff').join('; '), /near-identical to the page in the dark theme/);
  assert.match(bannerProblems(banner('#f3efea'), '#000000').join('; '), /near-identical to the page in the light theme/);
});
