/** Retries and timeouts, offline: a server cannot be made to fail on demand. */

import assert from 'node:assert/strict';
import { type TestContext, test } from 'node:test';
import SolidPing, {
  APIConnectionError,
  APITimeoutError,
  NotFoundError,
  RateLimitError,
} from '../src/index.ts';
import { timers } from '../src/retry.ts';
import { fakeFetch, json } from './support.ts';

function setup(
  t: TestContext,
  handler: Parameters<typeof fakeFetch>[0],
  options: { maxRetries?: number; timeout?: number } = {},
) {
  const waits: number[] = [];
  t.mock.method(timers, 'sleep', async (ms: number) => {
    waits.push(ms);
  });
  const fake = fakeFetch(handler);
  t.mock.method(globalThis, 'fetch', fake.fetch);
  const sp = new SolidPing({ url: 'http://sp.test', org: 'acme', token: 'secret', ...options });
  return { sp, waits, requests: fake.requests };
}

test('a 503 on a GET is retried until it succeeds', async (t) => {
  const { sp, requests, waits } = setup(t, (_r, call) =>
    call < 3 ? json(503, { title: 'down', code: 'INTERNAL_ERROR' }) : json(200, { ok: true }),
  );
  assert.deepEqual(await sp.request('GET', '/x'), { ok: true });
  assert.equal(requests.length, 3);
  assert.equal(waits.length, 2);
});

test('a POST on 503 is not retried', async (t) => {
  const { sp, requests } = setup(t, () => json(503, { title: 'down', code: 'INTERNAL_ERROR' }));
  await assert.rejects(
    sp.request('POST', '/x', {}),
    (e: unknown) => (e as { status: number }).status === 503,
  );
  assert.equal(requests.length, 1);
});

test('a POST on a network error is not retried', async (t) => {
  const { sp, requests } = setup(t, () => {
    throw new TypeError('fetch failed');
  });
  await assert.rejects(sp.request('POST', '/x', {}), APIConnectionError);
  assert.equal(requests.length, 1);
});

test('a 429 waits for Retry-After, even on a POST', async (t) => {
  const { sp, waits, requests } = setup(t, (_r, call) =>
    call === 1
      ? json(429, { title: 'slow down', code: 'RATE_LIMITED' }, { 'Retry-After': '3' })
      : json(200, {}),
  );
  await sp.request('POST', '/x', {});
  assert.equal(requests.length, 2);
  assert.deepEqual(waits, [3000]);
});

test('Retry-After may be an HTTP date', async (t) => {
  const date = new Date(Date.now() + 5000).toUTCString();
  const { sp, waits } = setup(t, (_r, call) =>
    call === 1 ? json(429, {}, { 'Retry-After': date }) : json(200, {}),
  );
  await sp.request('GET', '/x');
  assert.equal(waits.length, 1);
  assert.ok(waits[0] > 2000 && waits[0] <= 5000, `waited ${waits[0]}`);
});

test('a 429 that persists is a RateLimitError after the retries', async (t) => {
  const { sp, requests } = setup(t, () => json(429, { title: 'slow', code: 'RATE_LIMITED' }));
  await assert.rejects(sp.request('GET', '/x'), RateLimitError);
  assert.equal(requests.length, 3); // 1 attempt + 2 retries
});

test('maxRetries: 0 makes one call', async (t) => {
  const { sp, requests, waits } = setup(t, () => json(503, {}), { maxRetries: 0 });
  await assert.rejects(sp.request('GET', '/x'));
  assert.equal(requests.length, 1);
  assert.equal(waits.length, 0);
});

test('a 404 is not retried', async (t) => {
  const { sp, requests } = setup(t, () => json(404, { title: 'nope', code: 'NOT_FOUND' }));
  await assert.rejects(sp.request('GET', '/x'), NotFoundError);
  assert.equal(requests.length, 1);
});

test('a network error becomes APIConnectionError after the retries', async (t) => {
  const { sp, requests } = setup(t, () => {
    throw new TypeError('fetch failed');
  });
  await assert.rejects(sp.request('GET', '/x'), APIConnectionError);
  assert.equal(requests.length, 3);
});

test('a timeout becomes APITimeoutError', async (t) => {
  const { sp } = setup(
    t,
    (request) =>
      new Promise((_resolve, reject) => {
        request.signal.addEventListener('abort', () => reject(request.signal.reason));
      }),
    { maxRetries: 0, timeout: 20 },
  );
  await assert.rejects(sp.request('GET', '/x'), APITimeoutError);
});

test('the request carries auth, user agent and the JSON body', async (t) => {
  const { sp, requests } = setup(t, () => json(200, {}));
  await sp.request('POST', '/x', { a: 1 }, { q: [1, 2], skip: undefined, flag: true });
  const [request] = requests;
  assert.equal(request.headers.get('Authorization'), 'Bearer secret');
  assert.match(request.headers.get('User-Agent') ?? '', /^solidping-typescript\/\d+\.\d+\.\d+/);
  assert.equal(request.url, 'http://sp.test/x?q=1%2C2&flag=true');
  assert.deepEqual(await request.json(), { a: 1 });
});

test('a 204 gives undefined', async (t) => {
  const { sp } = setup(t, () => new Response(null, { status: 204 }));
  assert.equal(await sp.request('DELETE', '/x'), undefined);
});
