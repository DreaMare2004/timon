/**
 * `project.signal` (client API 23): the state lines of a project. Nothing is
 * painted while no plugin holds a line; a line reads its project and its mode
 * from `useProjectSignal()`; a plugin that does not name the slot is refused.
 * What a line reports is filed under its plugin, sorted, kept while one of its
 * mounts stays, and published only when a reader would see a change.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { resetSlotsForTests, slotKind } from '../../lib/plugin-host/slots';
import { clientContext } from '../../lib/plugin-host/loader';
import { ProjectSignalReporters, ProjectSignalSlot, useProjectSignal, type ProjectSignalProblem } from './project-signal';
import {
  compareProblems, problemsVersion, readProblems, releaseProblems, reportProblems, resetProblemsForTests, toProjectProblem,
} from './problems';

function Line() {
  const signal = useProjectSignal();
  return React.createElement('span', { 'data-line': `${signal?.project ?? 'none'}:${signal?.mode ?? 'none'}:${String(signal?.asleep)}` });
}

const paint = (project: string, mode: 'card' | 'panel') => renderToStaticMarkup(React.createElement(ProjectSignalSlot, { project, mode }));

const problem = (patch: Partial<ProjectSignalProblem> = {}): ProjectSignalProblem => ({ kind: 'red', tone: 'broken', label: 'CI is red', ...patch });

test('a list slot declared at boot, empty: the card and the panel keep their markup', () => {
  resetSlotsForTests();
  assert.equal(slotKind('project.signal'), 'list');
  assert.equal(paint('acme', 'card'), '');
  assert.equal(renderToStaticMarkup(React.createElement(ProjectSignalReporters, { projects: [{ slug: 'acme', asleep: false }] })), '');
});

test('a plugin naming the slot paints its line for the project, in the mode of the surface', () => {
  resetSlotsForTests();
  const plugin = clientContext('acme-ci', ['project.signal']);
  const dispose = plugin.slots.register({ slot: 'project.signal' }, Line);
  assert.match(paint('acme', 'card'), /data-project-signals="card"/);
  assert.match(paint('acme', 'card'), /data-line="acme:card:false"/);
  assert.match(paint('globex', 'panel'), /data-line="globex:panel:false"/);
  const hidden = renderToStaticMarkup(React.createElement(ProjectSignalReporters, { projects: [{ slug: 'a', asleep: true }, { slug: 'b', asleep: false }] }));
  assert.match(hidden, /^<div hidden="" aria-hidden="true"/);
  assert.match(hidden, /data-line="a:card:true"/);
  assert.match(hidden, /data-line="b:card:false"/);
  dispose();
  assert.equal(paint('acme', 'card'), '');
});

test('a plugin that does not name the slot is refused, a widget included', () => {
  resetSlotsForTests();
  for (const declared of [[], ['cockpit.widget'], ['project.settings']]) {
    const plugin = clientContext('intruder', declared);
    assert.throws(() => plugin.slots.register({ slot: 'project.signal' }, Line), /project\.signal/, declared.join(','));
  }
});

test('a reported problem is normalised, and one a reader cannot show is dropped', () => {
  const p = toProjectProblem('acme-ci', problem({ count: 2.7 }));
  assert.equal(p?.key, 'acme-ci:red');
  assert.equal(p?.count, 2);
  assert.equal(p?.order, 100);
  assert.equal(toProjectProblem('acme-ci', problem({ count: -1 }))?.count, 1);
  assert.equal(toProjectProblem('acme-ci', { ...problem(), tone: 'loud' as never }), null);
  assert.equal(toProjectProblem('acme-ci', { ...problem(), kind: '' }), null);
});

test('problems sort by priority, then the broken first', () => {
  const list = [
    toProjectProblem('b', problem({ kind: 'late', tone: 'broken', order: 50 })),
    toProjectProblem('a', problem({ kind: 'wait', tone: 'attention', order: 10 })),
    toProjectProblem('a', problem({ kind: 'now', tone: 'broken', order: 10 })),
  ].filter((p) => p !== null).sort(compareProblems);
  assert.deepEqual(list.map((p) => p.key), ['a:now', 'a:wait', 'b:late']);
});

test('a line\'s report stays while one of its mounts holds it, and publishes only a visible change', async () => {
  resetProblemsForTests();
  const card = Symbol('card');
  const hidden = Symbol('hidden');
  reportProblems('Acme', 'ci:1', 'acme-ci', card, [problem()]);
  reportProblems('acme', 'ci:1', 'acme-ci', hidden, [problem()]);
  assert.deepEqual(readProblems('ACME').map((p) => p.key), ['acme-ci:red'], 'one list per line, whatever the case of the slug');
  const at = problemsVersion();
  let calls = 0;
  reportProblems('acme', 'ci:1', 'acme-ci', card, [problem({ action: { label: 'Rerun', run: () => { calls += 1; } } })]);
  assert.equal(problemsVersion(), at + 1, 'a new gesture is a visible change');
  const kept = readProblems('acme');
  // Same visible state, a new closure: no publication, yet the gesture calls the newest one.
  reportProblems('acme', 'ci:1', 'acme-ci', card, [problem({ action: { label: 'Rerun', run: () => { calls += 10; } } })]);
  assert.equal(problemsVersion(), at + 1);
  kept[0]?.action?.run?.();
  assert.equal(calls, 10);
  releaseProblems('acme', 'ci:1', card);
  assert.equal(readProblems('acme').length, 1, 'the hidden mount still holds the line');
  releaseProblems('acme', 'ci:1', hidden);
  assert.deepEqual(readProblems('acme'), []);
});

test('a line mounted in the DOM reports from its effect and takes its problems away when it leaves', async () => {
  resetSlotsForTests();
  resetProblemsForTests();
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/' });
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const install = (key: string, value: unknown) => {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  };
  install('window', dom.window);
  install('document', dom.window.document);
  install('IS_REACT_ACT_ENVIRONMENT', true);
  try {
    const { createRoot } = await import('react-dom/client');
    function Reporting() {
      const signal = useProjectSignal();
      React.useEffect(() => { signal?.report([problem({ label: `red on ${signal.project}` })]); }, [signal]);
      return React.createElement('span', null, 'ci');
    }
    const plugin = clientContext('acme-ci', ['project.signal']);
    plugin.slots.register({ slot: 'project.signal' }, Reporting);
    const host = dom.window.document.getElementById('root');
    assert.ok(host);
    const root = createRoot(host);
    await React.act(async () => {
      root.render(React.createElement(ProjectSignalSlot, { project: 'acme', mode: 'card' }));
    });
    assert.deepEqual(readProblems('acme').map((p) => [p.source, p.label]), [['acme-ci', 'red on acme']]);
    await React.act(async () => { root.unmount(); });
    assert.deepEqual(readProblems('acme'), []);
  } finally {
    dom.window.close();
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete (globalThis as Record<string, unknown>)[key];
    }
  }
});
