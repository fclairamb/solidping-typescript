import type {
  CreateStatusPageBody,
  CreateStatusPageResponse,
  GetStatusPageResponse,
  ListStatusPagesItem,
  UpdateStatusPageBody,
  UpdateStatusPageResponse,
} from '../generated/operations.ts';
import { Resource } from './base.ts';

export class StatusPages extends Resource {
  /** Iterate the status pages, following the pagination cursor. */
  list(): AsyncIterable<ListStatusPagesItem> {
    return this.iterate('listStatusPages');
  }

  get(id: string): Promise<GetStatusPageResponse> {
    return this.call('getStatusPage', id);
  }

  create(body: CreateStatusPageBody): Promise<CreateStatusPageResponse> {
    return this.call('createStatusPage', undefined, undefined, body);
  }

  update(id: string, body: UpdateStatusPageBody): Promise<UpdateStatusPageResponse> {
    return this.call('updateStatusPage', id, undefined, body);
  }

  async delete(id: string): Promise<void> {
    await this.call('deleteStatusPage', id);
  }
}
