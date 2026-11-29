/** SOLIDPING_LOG=debug logs requests and never the token. */

import assert from 'node:assert/strict';
import { test } from 'node:test';
import SolidPing from '../src/index.ts';
import { timers } from '../src/retry.ts';
import { fakeFetch, json } from './support.ts';

async function run(t: import('node:test').TestContext, log: string | undefined): Promise<string> {
  const lines: string[] = [];
  t.mock.method(console, 'error', (...args: unknown[]) => lines.push(args.join(' ')));
  t.mock.method(timers, 'sleep', async () => {});
  t.mock.method(
    globalThis,
    'fetch',
    fakeFetch((_r, call) => (call === 1 ? json(503, {}) : json(200, {}))).fetch,
  );
  if (log === undefined) delete process.env.SOLIDPING_LOG;
  else process.env.SOLIDPING_LOG = log;
  const sp = new SolidPing({ url: 'http://sp.test', org: 'acme', token: 'pat_supersecret' });
  await sp.request('GET', '/api/v1/orgs/acme/checks');
  return lines.join('\n');
}

test('debug logs method, path, status, duration and retries', async (t) => {
  const out = await run(t, 'debug');
  assert.match(out, /GET \/api\/v1\/orgs\/acme\/checks -> 503 \(\d+ ms\)/);
  assert.match(out, /status 503, retry 1\/2/);
  assert.match(out, /-> 200/);
  assert.ok(!out.includes('pat_supersecret'));
  assert.ok(!/authorization|bearer/i.test(out));
});

test('nothing is logged by default', async (t) => {
  assert.equal(await run(t, undefined), '');
});
