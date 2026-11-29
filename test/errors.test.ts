/** Error mapping, against the server where it can be provoked and offline for the rest. */

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { errorFromResponse } from '../src/errors.ts';
import SolidPing, {
  APIConnectionError,
  APIError,
  APITimeoutError,
  AuthenticationError,
  ConflictError,
  NotFoundError,
  PermissionDeniedError,
  RateLimitError,
  SolidPingError,
  ValidationError,
} from '../src/index.ts';
import { client, collect, fakeFetch, json, needsServer } from './support.ts';

test('a bad token is an AuthenticationError', { skip: needsServer }, async () => {
  const bad = client({ token: 'pat_nope' });
  await assert.rejects(collect(bad.checks.list()), (e: unknown) => {
    assert.ok(e instanceof AuthenticationError);
    assert.equal(e.status, 401);
    assert.equal(e.code, 'INVALID_TOKEN');
    return true;
  });
});

test('a missing check is a NotFoundError', { skip: needsServer }, async () => {
  await assert.rejects(client().checks.get('missing'), (e: unknown) => {
    assert.ok(e instanceof NotFoundError);
    assert.ok(e instanceof APIError);
    assert.ok(e instanceof SolidPingError);
    assert.equal(e.status, 404);
    assert.equal(e.code, 'CHECK_NOT_FOUND');
    assert.equal(e.title, 'Check not found');
    assert.equal(e.name, 'NotFoundError');
    return true;
  });
});

test('an invalid body is a ValidationError with fields', { skip: needsServer }, async () => {
  const sp = client();
  // biome-ignore lint/suspicious/noExplicitAny: a deliberately invalid body.
  await assert.rejects(sp.checks.create({} as any), (e: unknown) => {
    assert.ok(e instanceof ValidationError);
    assert.equal(e.code, 'VALIDATION_ERROR');
    assert.deepEqual(
      e.fields.map((f) => f.name),
      ['config'],
    );
    assert.ok(e.fields[0].message);
    return true;
  });
});

test('an unknown error code still maps by status', () => {
  const err = errorFromResponse(404, { title: 'Gone', code: 'SOMETHING_FROM_THE_FUTURE' });
  assert.ok(err instanceof NotFoundError);
  assert.equal(err.code, 'SOMETHING_FROM_THE_FUTURE');
  assert.equal(errorFromResponse(418, { code: 'TEAPOT' }).constructor, APIError);
});

for (const [status, cls] of [
  [400, ValidationError],
  [401, AuthenticationError],
  [403, PermissionDeniedError],
  [404, NotFoundError],
  [409, ConflictError],
  [422, ValidationError],
  [429, RateLimitError],
  [500, APIError],
] as const) {
  test(`status ${status} maps to ${cls.name}`, () => {
    const err = errorFromResponse(status, { title: 't' });
    assert.equal(err.constructor, cls);
    assert.equal(err.status, status);
    assert.equal(err.name, cls.name);
  });
}

test('a non-JSON error body still maps by status', () => {
  const err = errorFromResponse(502, '<html>Bad gateway</html>');
  assert.equal(err.status, 502);
  assert.match(err.detail ?? '', /Bad gateway/);
});

test('the connection error hierarchy', () => {
  assert.ok(new APITimeoutError('x') instanceof APIConnectionError);
  assert.ok(new APIConnectionError('x') instanceof SolidPingError);
  assert.ok(!(new APIConnectionError('x') instanceof APIError));
});

test('missing org or token names the variable to set', () => {
  const saved = { ...process.env };
  delete process.env.SOLIDPING_ORG;
  delete process.env.SOLIDPING_TOKEN;
  try {
    assert.throws(() => new SolidPing({ token: 't' }), /SOLIDPING_ORG/);
    assert.throws(() => new SolidPing({ org: 'acme' }), /SOLIDPING_TOKEN/);
    assert.ok(new SolidPing({ org: 'acme', token: 't' }));
  } finally {
    Object.assign(process.env, saved);
  }
});

test('an error response through the client carries the API shape', async (t) => {
  const { fetch } = fakeFetch(() =>
    json(409, { title: 'Conflict', code: 'CONFLICT', detail: 'slug taken' }),
  );
  t.mock.method(globalThis, 'fetch', fetch);
  const sp = new SolidPing({ url: 'http://sp.test', org: 'acme', token: 't', maxRetries: 0 });
  await assert.rejects(sp.request('POST', '/x', {}), (e: unknown) => {
    assert.ok(e instanceof ConflictError);
    assert.equal(e.detail, 'slug taken');
    return true;
  });
});
