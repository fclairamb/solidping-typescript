import type {
  CreateMaintenanceWindowBody,
  CreateMaintenanceWindowResponse,
  GetMaintenanceWindowResponse,
  ListMaintenanceWindowsItem,
  ListMaintenanceWindowsQuery,
  UpdateMaintenanceWindowBody,
  UpdateMaintenanceWindowResponse,
} from '../generated/operations.ts';
import { Resource } from './base.ts';

export class MaintenanceWindows extends Resource {
  /** Iterate the maintenance windows, following the pagination cursor. */
  list(query?: ListMaintenanceWindowsQuery): AsyncIterable<ListMaintenanceWindowsItem> {
    return this.iterate('listMaintenanceWindows', query);
  }

  get(id: string): Promise<GetMaintenanceWindowResponse> {
    return this.call('getMaintenanceWindow', id);
  }

  create(body: CreateMaintenanceWindowBody): Promise<CreateMaintenanceWindowResponse> {
    return this.call('createMaintenanceWindow', undefined, undefined, body);
  }

  update(id: string, body: UpdateMaintenanceWindowBody): Promise<UpdateMaintenanceWindowResponse> {
    return this.call('updateMaintenanceWindow', id, undefined, body);
  }

  async delete(id: string): Promise<void> {
    await this.call('deleteMaintenanceWindow', id);
  }
}
