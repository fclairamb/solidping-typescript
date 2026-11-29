/** Forward compatibility: unknown fields and enum values are kept and accepted. */

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { test } from 'node:test';
import SolidPing, { type Check } from '../src/index.ts';
import { fakeFetch, json } from './support.ts';

test('an unknown response field and an unknown enum value are kept at run time', async (t) => {
  const body = { uid: 'u1', name: 'n', type: 'x-gopher', somethingNew: { deep: [1, 2] } };
  t.mock.method(globalThis, 'fetch', fakeFetch(() => json(200, body)).fetch);
  const sp = new SolidPing({ url: 'http://sp.test', org: 'acme', token: 't' });
  const check = await sp.checks.get('n');
  assert.equal(check.type, 'x-gopher');
  assert.deepEqual(check.somethingNew, { deep: [1, 2] });
});

test('an unknown enum value and an unknown field type-check', () => {
  const root = join(import.meta.dirname, '..');
  execFileSync(
    join(root, 'node_modules/.bin/tsc'),
    ['-p', join(root, 'test/tsconfig.fixture.json')],
    {
      stdio: 'pipe',
    },
  );
});

test('the generated types are exported', () => {
  const check: Check = { uid: 'u', config: {} };
  assert.equal(check.uid, 'u');
});
