import type { Transport } from '../client.ts';
import { OPERATIONS, type OperationId } from '../generated/operations.ts';
import { paginate } from '../pagination.ts';

/**
 * Shared plumbing of the resources: one attribute of the client per API resource. Operation ids
 * come from the generated table (a test checks that every id used by `src/resources/` exists, so
 * a spec bump that renames one fails loudly).
 */
export class Resource {
  #client: Transport;

  constructor(client: Transport) {
    this.#client = client;
  }

  /** Call one operation; `id` fills the path parameter that follows the org. */
  protected call<T>(
    operationId: OperationId,
    id?: string,
    query?: object,
    body?: unknown,
  ): Promise<T> {
    const pathArgs: Record<string, string> = {};
    if (id !== undefined) {
      const name = OPERATIONS[operationId].pathParams.find((p) => p !== 'org');
      if (name) pathArgs[name] = id;
    }
    return this.#client.call<T>(operationId, pathArgs, query, body);
  }

  /** Iterate a list operation, following the pagination cursor. */
  protected iterate<T>(operationId: OperationId, query: object = {}): AsyncIterable<T> {
    return paginate<T>(
      (q) => this.#client.call(operationId, {}, q),
      query as Record<string, unknown>,
    );
  }
}
