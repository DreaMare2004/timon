import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listComparableTabs, captureTabs, extractTables, tableToCsv, tableToMarkdown } from '../src/compare.js';
import { PAGES_TOTAL_MAX_BYTES, PAGE_MAX_BYTES } from '../src/page.js';

const tab = (id, url, extra = {}) => ({ id, url, title: `T${id}`, ...extra });

function fakeChrome({ tabs, pages = {}, refuseOrigins = [], grant = true }) {
  const calls = { requested: [], injected: [] };
  const granted = new Set();
  return {
    calls,
    tabs: { query: async () => tabs },
    scripting: {
      executeScript: async ({ target }) => {
        const t = tabs.find((x) => x.id === target.tabId);
        calls.injected.push(target.tabId);
        if (refuseOrigins.includes(new URL(t.url).origin) && !granted.has(new URL(t.url).origin)) throw new Error('Cannot access contents of the page');
        return [{ result: { url: t.url, title: t.title, selection: '', text: pages[t.id] ?? `body of ${t.id}` } }];
      },
    },
    permissions: { request: async ({ origins }) => { calls.requested.push(origins); if (grant) for (const o of origins) granted.add(o.replace('/*', '')); return grant; } },
  };
}

test('lists the shareable tabs only, and takes the highlighted ones as the choice from two up', async () => {
  const c = fakeChrome({ tabs: [tab(1, 'https://a.example/x', { highlighted: true }), tab(2, 'chrome://settings'), tab(3, 'https://b.example/', { highlighted: true }), tab(4, 'https://c.example/')] });
  const out = await listComparableTabs(c);
  assert.deepEqual(out.tabs.map((x) => x.id), [1, 3, 4]);
  assert.deepEqual(out.selected, [1, 3]);
  // A single highlighted tab (the active one) is not a choice.
  const one = await listComparableTabs(fakeChrome({ tabs: [tab(1, 'https://a.example/', { highlighted: true }), tab(2, 'https://b.example/')] }));
  assert.deepEqual(one.selected, []);
});

test('reads every chosen tab with its share of one budget', async () => {
  const big = 'x'.repeat(PAGE_MAX_BYTES);
  const c = fakeChrome({ tabs: [tab(1, 'https://a.example/'), tab(2, 'https://b.example/'), tab(3, 'https://c.example/')], pages: { 1: big, 2: 'short', 3: big } });
  const out = await captureTabs([tab(1, 'https://a.example/'), tab(2, 'https://b.example/'), tab(3, 'https://c.example/')], c);
  assert.equal(out.pages.length, 3);
  assert.deepEqual(out.pages.map((p) => p.truncated), [true, false, true]);
  const total = out.pages.reduce((n, p) => n + new TextEncoder().encode(p.text).length, 0);
  assert.ok(total <= PAGES_TOTAL_MAX_BYTES);
  assert.equal(out.truncated, true);
  assert.deepEqual(c.calls.requested, [], 'nothing asked when the access is already there');
});

test('a refused access is asked once for all the sites, then retried', async () => {
  const tabs = [tab(1, 'https://a.example/'), tab(2, 'https://b.example/'), tab(3, 'https://b.example/other')];
  const c = fakeChrome({ tabs, refuseOrigins: ['https://b.example'] });
  const out = await captureTabs(tabs, c);
  assert.equal(out.pages.length, 3);
  assert.deepEqual(c.calls.requested, [['https://b.example/*']]);
});

test('a refusal leaves the tab out and says why, the others are kept', async () => {
  const tabs = [tab(1, 'https://a.example/'), tab(2, 'https://b.example/'), tab(3, 'chrome://x')];
  const out = await captureTabs(tabs, fakeChrome({ tabs, refuseOrigins: ['https://b.example'], grant: false }));
  assert.equal(out.pages.length, 1);
  assert.deepEqual(out.skipped.map((s) => [s.tab.id, s.reason]), [[2, 'denied'], [3, 'forbidden']]);
});

test('at most ten tabs are read', async () => {
  const tabs = Array.from({ length: 14 }, (_, i) => tab(i + 1, `https://s${i}.example/`));
  const c = fakeChrome({ tabs });
  assert.equal((await captureTabs(tabs, c)).pages.length, 10);
  assert.equal(c.calls.injected.length, 10);
});

const ANSWER = 'Here:\n\n| Criterion | **Offer A** | Offer B |\n|---|---|---|\n| Price | 10 € | 12,50 € |\n| Notes | says "hi", yes | a \\| b<br>line two |\n| Trap | =HYPERLINK("http://evil") | -5 |\n\nPick A.';

test('extracts the tables of an answer as plain text', () => {
  const [table] = extractTables(ANSWER);
  assert.deepEqual(table.head, ['Criterion', 'Offer A', 'Offer B']);
  assert.deepEqual(table.rows[1], ['Notes', 'says "hi", yes', 'a | b\nline two']);
  assert.deepEqual(extractTables('no table | here\n\njust text'), []);
});

test('exports CSV with quoting, a byte-order mark, and no live formula', () => {
  const csv = tableToCsv(extractTables(ANSWER)[0]);
  assert.ok(csv.startsWith('﻿Criterion,Offer A,Offer B\r\n'));
  assert.match(csv, /Notes,"says ""hi"", yes","a \| b\r?\nline two"/);
  assert.match(csv, /Trap,"'=HYPERLINK\(""http:\/\/evil""\)",-5\r\n/, 'a formula is defused, a plain negative number is kept');
});

test('exports Markdown that reads back as the same table', () => {
  const table = extractTables(ANSWER)[0];
  const again = extractTables(tableToMarkdown(table))[0];
  assert.deepEqual(again, table);
});
