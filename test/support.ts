/**
 * Helpers: a SolidPing server in test mode (`make test-server`) and a token for it.
 *
 * The server seeds the organization `test` and the user `test@test.com` (password `test`); the
 * tests log in once and create a personal access token, which is what the SDK authenticates with.
 * `SOLIDPING_TEST_URL` (default `http://localhost:4000`) is where the server listens. Without a
 * server, the tests that need one are skipped, unless `SOLIDPING_TEST_REQUIRED` is set (CI does),
 * in which case they fail.
 */

import { randomUUID } from 'node:crypto';
import SolidPing from '../src/index.ts';

export const TEST_ORG = 'test';

export interface Server {
  url: string;
  token: string;
}

async function connect(): Promise<Server | string> {
  const url = (process.env.SOLIDPING_TEST_URL ?? 'http://localhost:4000').replace(/\/+$/, '');
  try {
    const health = await fetch(`${url}/api/mgmt/health`, { signal: AbortSignal.timeout(5000) });
    if (!health.ok) throw new Error(`health answered ${health.status}`);
  } catch (e) {
    return `no SolidPing test server at ${url} (run \`make test-server\`): ${e}`;
  }
  const login = await fetch(`${url}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ org: TEST_ORG, email: 'test@test.com', password: 'test' }),
  });
  if (!login.ok) throw new Error(`login failed: ${login.status}`);
  const { accessToken } = (await login.json()) as { accessToken: string };
  const created = await fetch(`${url}/api/v1/orgs/${TEST_ORG}/tokens`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ name: `sdk-tests-${randomUUID().slice(0, 8)}` }),
  });
  if (!created.ok) throw new Error(`token creation failed: ${created.status}`);
  const { token } = (await created.json()) as { token: string };
  return { url, token };
}

const found = await connect();
if (typeof found === 'string' && process.env.SOLIDPING_TEST_REQUIRED) throw new Error(found);

/** The test server, or `undefined` when there is none. */
export const server: Server | undefined = typeof found === 'string' ? undefined : found;

/** The `skip` option of a test that needs the server. */
export const needsServer = server ? false : 'no SolidPing test server (run `make test-server`)';

export function client(options: ConstructorParameters<typeof SolidPing>[0] = {}): SolidPing {
  if (!server) throw new Error('no test server');
  return new SolidPing({ url: server.url, org: TEST_ORG, token: server.token, ...options });
}

/** A unique name, so tests do not collide on a shared server. */
export function uniqueName(): string {
  return `sdk-test-${randomUUID().replaceAll('-', '').slice(0, 10)}`;
}

/** Collect an async iterable. */
export async function collect<T>(items: AsyncIterable<T>): Promise<T[]> {
  const out: T[] = [];
  for await (const item of items) out.push(item);
  return out;
}

/** A `fetch` that answers from a script, for the offline tests. */
export function fakeFetch(
  handler: (request: Request, call: number) => Response | Promise<Response>,
): { fetch: typeof fetch; requests: Request[] } {
  const requests: Request[] = [];
  const impl = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const request = new Request(input, init);
    requests.push(request);
    return handler(request, requests.length);
  };
  return { fetch: impl as typeof fetch, requests };
}

export function json(
  status: number,
  body: unknown,
  headers: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}
