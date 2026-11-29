/** The stop rules of `list`, offline. */

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paginate } from '../src/pagination.ts';
import { collect } from './support.ts';

type Page = { data?: number[]; pagination?: { cursor?: string } };

function pages(script: Page[]) {
  const queries: Record<string, unknown>[] = [];
  const fetchPage = async (query: Record<string, unknown>): Promise<Page> => {
    queries.push({ ...query });
    return script[queries.length - 1] ?? { data: [] };
  };
  return { fetchPage, queries };
}

test('follows the cursor verbatim and stops on an empty page', async () => {
  const { fetchPage, queries } = pages([
    { data: [1, 2], pagination: { cursor: 'a' } },
    { data: [3, 4], pagination: { cursor: 'b' } },
    { data: [], pagination: { cursor: 'c' } },
  ]);
  assert.deepEqual(await collect(paginate<number>(fetchPage, { size: 2 })), [1, 2, 3, 4]);
  assert.deepEqual(
    queries.map((q) => q.cursor),
    [undefined, 'a', 'b'],
  );
});

test('stops on a page shorter than size, although a cursor is returned', async () => {
  const { fetchPage, queries } = pages([
    { data: [1, 2], pagination: { cursor: 'a' } },
    { data: [3], pagination: { cursor: 'b' } },
  ]);
  assert.deepEqual(await collect(paginate<number>(fetchPage, { size: 2 })), [1, 2, 3]);
  assert.equal(queries.length, 2);
});

test('stops when there is no cursor (unpaginated list)', async () => {
  const { fetchPage, queries } = pages([{ data: [1, 2, 3] }]);
  assert.deepEqual(await collect(paginate<number>(fetchPage)), [1, 2, 3]);
  assert.equal(queries.length, 1);
});

test('stops when the cursor does not move', async () => {
  const { fetchPage, queries } = pages([
    { data: [1], pagination: { cursor: 'a' } },
    { data: [2], pagination: { cursor: 'a' } },
    { data: [3], pagination: { cursor: 'a' } },
  ]);
  assert.deepEqual(await collect(paginate<number>(fetchPage)), [1, 2]);
  assert.equal(queries.length, 2);
});

test('the query of the caller is not modified', async () => {
  const { fetchPage } = pages([{ data: [1], pagination: { cursor: 'a' } }, { data: [] }]);
  const query = { size: 5 };
  await collect(paginate<number>(fetchPage, query));
  assert.deepEqual(query, { size: 5 });
});
