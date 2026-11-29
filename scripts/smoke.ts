/**
 * Run the first README sample, unchanged, against a test-mode server with the built package, on
 * the runtime that runs this script (Deno, Bun or Node). CI calls it for Deno and Bun:
 *
 *     deno run --allow-net --allow-env --allow-read --allow-write scripts/smoke.ts
 *     bun scripts/smoke.ts
 *
 * `SOLIDPING_TEST_URL` is the server (default `http://localhost:4000`). Needs `npm run build`.
 */

import { cp, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

const root = join(import.meta.dirname as string, '..');
const url = (process.env.SOLIDPING_TEST_URL ?? 'http://localhost:4000').replace(/\/+$/, '');

async function post(path: string, body: unknown, token?: string): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${url}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return (await response.json()) as Record<string, string>;
}

const { accessToken } = await post('/api/v1/auth/login', {
  org: 'test',
  email: 'test@test.com',
  password: 'test',
});
const { token } = await post(
  '/api/v1/orgs/test/tokens',
  { name: `smoke-${Date.now()}` },
  accessToken,
);

// The first README sample, as is, importing `solidping` from the built package.
const readme = await readFile(join(root, 'README.md'), 'utf8');
const sample = /```ts\n(.*?)```/s.exec(readme)?.[1];
if (!sample) throw new Error('no ts sample in README.md');

const dir = await mkdtemp(join(tmpdir(), 'solidping-smoke-'));
const pkg = join(dir, 'node_modules', 'solidping');
await mkdir(pkg, { recursive: true });
await cp(join(root, 'dist'), join(pkg, 'dist'), { recursive: true });
await writeFile(
  join(pkg, 'package.json'),
  JSON.stringify({ name: 'solidping', type: 'module', exports: { '.': './dist/index.js' } }),
);
await writeFile(join(dir, 'package.json'), JSON.stringify({ type: 'module' }));
await writeFile(join(dir, 'sample.ts'), sample);

process.env.SOLIDPING_URL = url;
process.env.SOLIDPING_ORG = 'test';
process.env.SOLIDPING_TOKEN = token;
await import(pathToFileURL(join(dir, 'sample.ts')).href);

// Clean up the check the sample created.
const { default: SolidPing } = await import(pathToFileURL(join(pkg, 'dist', 'index.js')).href);
const sp = new SolidPing();
for await (const check of sp.checks.list()) {
  if (check.name === 'Website') await sp.checks.delete(check.uid);
}
console.log('smoke test passed');
