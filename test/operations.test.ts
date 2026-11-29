/** The hand-written resources only use operations the generated table knows. */

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { OPERATIONS } from '../src/generated/operations.ts';
import { VERSION } from '../src/version.ts';

const resources = join(import.meta.dirname, '..', 'src', 'resources');

test('every operationId used by src/resources exists in OPERATIONS', () => {
  const used = new Set<string>();
  for (const file of readdirSync(resources)) {
    const source = readFileSync(join(resources, file), 'utf8');
    for (const m of source.matchAll(/(?:this\.(?:call|iterate))\(\s*'(\w+)'/g)) used.add(m[1]);
  }
  assert.ok(used.size >= 25, `found only ${used.size} operation ids`);
  for (const id of used) assert.ok(id in OPERATIONS, `${id} is not in OPERATIONS`);
});

test('two operations may share a path template, keyed by id', () => {
  assert.equal(OPERATIONS.getCheck.path.includes('{checkUid}'), true);
  assert.equal(OPERATIONS.upsertCheck.path.includes('{slug}'), true);
});

test('VERSION equals the version of package.json', () => {
  const pkg = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'package.json'), 'utf8'));
  assert.equal(VERSION, pkg.version);
});
