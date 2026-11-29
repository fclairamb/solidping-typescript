/** The README samples, extracted and run unchanged against the test-mode server. */

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { client, collect, needsServer, server, TEST_ORG } from './support.ts';

const root = join(import.meta.dirname, '..');

export function readmeTsBlocks(): string[] {
  const readme = readFileSync(join(root, 'README.md'), 'utf8');
  return [...readme.matchAll(/```ts\n(.*?)```/gs)].map((m) => m[1]);
}

/**
 * A temp project where `import ... from 'solidping'` resolves to the sources of this repository
 * (Node runs them through type stripping, so nothing needs to be built).
 */
function sampleProject(): string {
  const dir = mkdtempSync(join(tmpdir(), 'solidping-quickstart-'));
  const pkg = join(dir, 'node_modules', 'solidping');
  mkdirSync(pkg, { recursive: true });
  writeFileSync(
    join(pkg, 'package.json'),
    JSON.stringify({ name: 'solidping', type: 'module', exports: './index.js' }),
  );
  const source = pathToFileURL(join(root, 'src', 'index.ts')).href;
  writeFileSync(
    join(pkg, 'index.js'),
    `export * from ${JSON.stringify(source)};\nexport { default } from ${JSON.stringify(source)};\n`,
  );
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ type: 'module' }));
  return dir;
}

test('the README has exactly the three samples of the issue', () => {
  const blocks = readmeTsBlocks();
  assert.equal(blocks.length, 3);
  assert.match(blocks[0], /new SolidPing\(\);/);
  assert.match(blocks[1], /NotFoundError/);
  assert.match(blocks[2], /sp\.request\('GET'/);
});

test('the README samples run unchanged', { skip: needsServer }, async (t) => {
  const { url, token } = server as NonNullable<typeof server>;
  const [first, explicit, regions] = readmeTsBlocks();
  const dir = sampleProject();
  const lines: string[] = [];
  t.mock.method(console, 'log', (...args: unknown[]) => lines.push(args.join(' ')));
  const env = { ...process.env };
  process.env.SOLIDPING_URL = url;
  process.env.SOLIDPING_ORG = TEST_ORG;
  process.env.SOLIDPING_TOKEN = token;
  const realFetch = globalThis.fetch;
  try {
    // Quickstart: the configuration comes from the environment, nothing is redirected.
    writeFileSync(join(dir, 'first.ts'), first);
    await import(pathToFileURL(join(dir, 'first.ts')).href);
    assert.ok(
      lines.some((l) => l.includes('acme')),
      `no check printed: ${lines}`,
    );

    // Explicit configuration and errors, then the escape hatch (which reuses `sp`): both name the
    // host solidping.acme.com, the org acme and the token `...`, which the redirect maps to the
    // test server, its seeded organization and a real token. The sample code is not modified.
    globalThis.fetch = ((input: string | URL | Request, init?: RequestInit) => {
      const target = new URL(typeof input === 'string' || input instanceof URL ? input : input.url);
      assert.equal(target.host, 'solidping.acme.com');
      const real = new URL(url);
      target.protocol = real.protocol;
      target.host = real.host;
      target.pathname = target.pathname.replace('/orgs/acme/', `/orgs/${TEST_ORG}/`);
      const headers = new Headers(init?.headers);
      if (headers.get('Authorization') === 'Bearer ...')
        headers.set('Authorization', `Bearer ${token}`);
      return realFetch(target, { ...init, headers });
    }) as typeof fetch;
    lines.length = 0;
    writeFileSync(join(dir, 'second.ts'), `${explicit}\n${regions}\n`);
    await import(pathToFileURL(join(dir, 'second.ts')).href);
    assert.ok(lines.includes('no such check'), `unexpected output: ${lines}`);
  } finally {
    globalThis.fetch = realFetch;
    Object.assign(process.env, env);
    rmSync(dir, { recursive: true, force: true });
    const sp = client();
    for (const check of await collect(sp.checks.list())) {
      if (check.name === 'Website') await sp.checks.delete(check.uid as string);
    }
  }
});

test('the README samples type-check', () => {
  const dir = mkdtempSync(join(tmpdir(), 'solidping-quickstart-types-'));
  try {
    const [first, explicit, regions] = readmeTsBlocks();
    writeFileSync(join(dir, 'first.ts'), first);
    writeFileSync(join(dir, 'second.ts'), `${explicit}\n${regions}\n`);
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ type: 'module' }));
    writeFileSync(
      join(dir, 'tsconfig.json'),
      JSON.stringify({
        extends: join(root, 'tsconfig.json'),
        compilerOptions: {
          paths: { solidping: [join(root, 'src', 'index.ts')] },
          typeRoots: [join(root, 'node_modules', '@types')],
        },
        include: ['first.ts', 'second.ts'],
      }),
    );
    execFileSync(join(root, 'node_modules', '.bin', 'tsc'), ['-p', join(dir, 'tsconfig.json')], {
      stdio: 'pipe',
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
