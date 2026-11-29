import type {
  CreateChannelBody,
  CreateChannelResponse,
  GetChannelResponse,
  ListChannelsItem,
  ListChannelsQuery,
  UpdateChannelBody,
  UpdateChannelResponse,
} from '../generated/operations.ts';
import { Resource } from './base.ts';

export class Channels extends Resource {
  /** Iterate the channels, following the pagination cursor. */
  list(query?: ListChannelsQuery): AsyncIterable<ListChannelsItem> {
    return this.iterate('listChannels', query);
  }

  get(id: string): Promise<GetChannelResponse> {
    return this.call('getChannel', id);
  }

  create(body: CreateChannelBody): Promise<CreateChannelResponse> {
    return this.call('createChannel', undefined, undefined, body);
  }

  update(id: string, body: UpdateChannelBody): Promise<UpdateChannelResponse> {
    return this.call('updateChannel', id, undefined, body);
  }

  async delete(id: string): Promise<void> {
    await this.call('deleteChannel', id);
  }
}
