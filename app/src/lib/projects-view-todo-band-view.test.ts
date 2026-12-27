import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ComponentType } from 'react';
import { external } from '@/components/project-signal/external-href';
import { toProjectProblem, type ProjectProblem } from '@/components/project-signal/problems';
import { packagePart } from '@/lib/package-client-test-dom';

// Sources are compiled with the classic JSX runtime, which reads a global `React`.
(globalThis as { React?: typeof React }).React = React;

type BandBox = { key: string; slugs: string[]; total: number; problem: ProjectProblem };
type View = {
  buildTodoBand(entries: { slug: string; problems: ProjectProblem[] }[]): BandBox[];
  FilterBar: ComponentType<{ box: BandBox | null; shown: number; pending: number; progress: null; nameOf: (slug: string) => string; onRun: () => void; onClear: () => void }>;
};
let buildTodoBand: View['buildTodoBand'], FilterBar: View['FilterBar'];
before(async () => { ({ buildTodoBand, FilterBar } = await packagePart<View>('agents-projects', ['todo-band.ts', 'todo-band-view.tsx'])); });

function boxWith(href: string): BandBox {
  const problem = toProjectProblem('acme-ci', { kind: 'red', tone: 'broken', label: 'CI red', bulk: { label: () => 'Open the runs', href } });
  assert.ok(problem);
  const [box] = buildTodoBand([{ slug: 'acme', problems: [problem] }]);
  assert.ok(box);
  return box;
}

function bar(href: string): string {
  return renderToStaticMarkup(React.createElement(FilterBar, {
    box: boxWith(href), shown: 1, pending: 1, progress: null,
    nameOf: (slug: string) => slug, onRun: () => undefined, onClear: () => undefined,
  }));
}

/** The `<a>` that carries the grouped action's label. */
function actionLink(html: string): string {
  const link = html.match(/<a\b[^>]*>Open the runs<\/a>/)?.[0];
  assert.ok(link, html);
  return link;
}

test('only an http(s) address counts as outside the app', () => {
  assert.equal(external('https://ci.example.com/runs'), true);
  assert.equal(external('HTTP://ci.example.com'), true);
  assert.equal(external('/projects/acme'), false);
  assert.equal(external('/notifications'), false);
  assert.equal(external('javascript:alert(1)'), false);
  assert.equal(external('//ci.example.com'), false);
});

test("the filter bar opens a box's outside page in a new tab, without a referrer", () => {
  const link = actionLink(bar('https://ci.example.com/runs'));
  assert.match(link, /href="https:\/\/ci\.example\.com\/runs"/);
  assert.match(link, /target="_blank"/);
  assert.match(link, /rel="noreferrer"/);
});

test("the filter bar opens a page of the app in place", () => {
  const link = actionLink(bar('/notifications'));
  assert.match(link, /href="\/notifications"/);
  assert.doesNotMatch(link, /target=/);
});
