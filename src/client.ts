import {
  APIConnectionError,
  APITimeoutError,
  errorFromResponse,
  SolidPingError,
} from './errors.ts';
import { OPERATIONS, type OperationId } from './generated/operations.ts';
import { Channels } from './resources/channels.ts';
import { Checks } from './resources/checks.ts';
import { Incidents } from './resources/incidents.ts';
import { MaintenanceWindows } from './resources/maintenance-windows.ts';
import { StatusPages } from './resources/status-pages.ts';
import { sendWithRetries } from './retry.ts';
import { VERSION } from './version.ts';

export const DEFAULT_URL = 'https://solidping.io';

export interface SolidPingOptions {
  /** Server URL. Defaults to `SOLIDPING_URL`, then `https://solidping.io`. */
  url?: string;
  /** Organization slug. Defaults to `SOLIDPING_ORG`. */
  org?: string;
  /** Personal access token. Defaults to `SOLIDPING_TOKEN`. */
  token?: string;
  /** Timeout of each attempt, in milliseconds (default 30 000). */
  timeout?: number;
  /** Retries after the first attempt (default 2, 0 disables them). */
  maxRetries?: number;
}

/** Query parameters: `undefined` and `null` are skipped, arrays are comma-separated. */
export type Query = { [key: string]: unknown } | object;

/** What the resources need from the client. */
export interface Transport {
  call<T>(
    operationId: OperationId,
    pathArgs?: Record<string, string>,
    query?: Query,
    body?: unknown,
  ): Promise<T>;
}

/** Read an environment variable on Node, Bun and Deno. */
function env(name: string): string | undefined {
  const g = globalThis as {
    process?: { env?: Record<string, string | undefined> };
    Deno?: { env: { get(name: string): string | undefined } };
  };
  if (g.process?.env) return g.process.env[name] || undefined;
  try {
    return g.Deno?.env.get(name) || undefined;
  } catch {
    return undefined; // Deno without --allow-env
  }
}

function queryString(query: Query | undefined): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === null) continue;
    params.set(key, Array.isArray(value) ? value.join(',') : String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : '';
}

function decode(text: string): unknown {
  if (text === '') return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/** Client of the SolidPing API for one organization. */
export default class SolidPing implements Transport {
  readonly url: string;
  readonly org: string;
  readonly timeout: number;
  readonly maxRetries: number;
  readonly checks: Checks;
  readonly incidents: Incidents;
  readonly statusPages: StatusPages;
  readonly maintenanceWindows: MaintenanceWindows;
  readonly channels: Channels;
  #token: string;
  #debug: boolean;

  constructor(options: SolidPingOptions = {}) {
    this.url = (options.url || env('SOLIDPING_URL') || DEFAULT_URL).replace(/\/+$/, '');
    const org = options.org || env('SOLIDPING_ORG');
    const token = options.token || env('SOLIDPING_TOKEN');
    if (!org) throw new SolidPingError('org is required: pass org or set SOLIDPING_ORG');
    if (!token) throw new SolidPingError('token is required: pass token or set SOLIDPING_TOKEN');
    this.org = org;
    this.#token = token;
    this.timeout = options.timeout ?? 30_000;
    this.maxRetries = Math.max(0, options.maxRetries ?? 2);
    this.#debug = env('SOLIDPING_LOG')?.toLowerCase() === 'debug';
    this.checks = new Checks(this);
    this.incidents = new Incidents(this);
    this.statusPages = new StatusPages(this);
    this.maintenanceWindows = new MaintenanceWindows(this);
    this.channels = new Channels(this);
  }

  /**
   * Call any endpoint with the same auth, retries and errors; return the decoded JSON.
   * `path` is relative to the server URL (`/api/v1/orgs/acme/regions`). The result is
   * `undefined` when the response has no body.
   */
  async request<T = unknown>(
    method: string,
    path: string,
    body?: unknown,
    query?: Query,
  ): Promise<T> {
    method = method.toUpperCase();
    const url = this.url + (path.startsWith('/') ? path : `/${path}`) + queryString(query);
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.#token}`,
      'User-Agent': `solidping-typescript/${VERSION}`,
      Accept: 'application/json',
    };
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    const send = async (): Promise<Response> => {
      const started = performance.now();
      const response = await fetch(url, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(this.timeout),
      });
      this.#log(
        `${method} ${path} -> ${response.status} (${Math.round(performance.now() - started)} ms)`,
      );
      return response;
    };

    let response: Response;
    try {
      response = await sendWithRetries(send, method, this.maxRetries, (attempt, reason) =>
        this.#log(`${method} ${path}: ${reason}, retry ${attempt + 1}/${this.maxRetries}`),
      );
    } catch (e) {
      if (e instanceof Error && e.name === 'TimeoutError') {
        this.#log(`${method} ${path}: timeout`);
        throw new APITimeoutError(`${method} ${path}: timed out after ${this.timeout} ms`, {
          cause: e,
        });
      }
      this.#log(`${method} ${path}: connection error`);
      throw new APIConnectionError(
        `${method} ${path}: ${e instanceof Error ? e.message : String(e)}`,
        {
          cause: e,
        },
      );
    }

    const data = decode(await response.text());
    if (response.status >= 400) throw errorFromResponse(response.status, data);
    return data as T;
  }

  /** Call an operation of the generated table, injecting the organization. @internal */
  call<T>(
    operationId: OperationId,
    pathArgs: Record<string, string> = {},
    query?: Query,
    body?: unknown,
  ): Promise<T> {
    const op = OPERATIONS[operationId];
    const args: Record<string, string> = { org: this.org, ...pathArgs };
    const path = op.path.replace(/\{(\w+)\}/g, (_, name: string) => encodeURIComponent(args[name]));
    return this.request<T>(op.method, path, body, query);
  }

  #log(message: string): void {
    if (this.#debug) console.error(`solidping ${message}`);
  }
}
