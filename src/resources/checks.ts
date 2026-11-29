import type {
  CreateCheckBody,
  CreateCheckResponse,
  GetCheckQuery,
  GetCheckResponse,
  ListChecksItem,
  ListChecksQuery,
  RunCheckNowResponse,
  UpdateCheckBody,
  UpdateCheckResponse,
  UpsertCheckBody,
  UpsertCheckResponse,
} from '../generated/operations.ts';
import { Resource } from './base.ts';

export class Checks extends Resource {
  /** Iterate the checks, following the pagination cursor. */
  list(query?: ListChecksQuery): AsyncIterable<ListChecksItem> {
    return this.iterate('listChecks', query);
  }

  /** One check, by uid or slug. */
  get(id: string, query?: GetCheckQuery): Promise<GetCheckResponse> {
    return this.call('getCheck', id, query);
  }

  create(body: CreateCheckBody): Promise<CreateCheckResponse> {
    return this.call('createCheck', undefined, undefined, body);
  }

  /** Create the check with this slug, or replace it if it exists. */
  upsert(slug: string, body: UpsertCheckBody): Promise<UpsertCheckResponse> {
    return this.call('upsertCheck', slug, undefined, body);
  }

  update(id: string, body: UpdateCheckBody): Promise<UpdateCheckResponse> {
    return this.call('updateCheck', id, undefined, body);
  }

  async delete(id: string): Promise<void> {
    await this.call('deleteCheck', id);
  }

  /** Ask for an immediate run of the check. */
  runNow(id: string): Promise<RunCheckNowResponse> {
    return this.call('runCheckNow', id);
  }
}
