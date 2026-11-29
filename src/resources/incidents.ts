import type {
  AcknowledgeIncidentBody,
  AcknowledgeIncidentResponse,
  GetIncidentQuery,
  GetIncidentResponse,
  ListIncidentsItem,
  ListIncidentsQuery,
  ResolveIncidentBody,
  ResolveIncidentResponse,
  SnoozeIncidentBody,
  SnoozeIncidentResponse,
  UnacknowledgeIncidentResponse,
  UnsnoozeIncidentResponse,
} from '../generated/operations.ts';
import { Resource } from './base.ts';

export class Incidents extends Resource {
  /** Iterate the incidents, following the pagination cursor. */
  list(query?: ListIncidentsQuery): AsyncIterable<ListIncidentsItem> {
    return this.iterate('listIncidents', query);
  }

  get(id: string, query?: GetIncidentQuery): Promise<GetIncidentResponse> {
    return this.call('getIncident', id, query);
  }

  acknowledge(id: string, body?: AcknowledgeIncidentBody): Promise<AcknowledgeIncidentResponse> {
    return this.call('acknowledgeIncident', id, undefined, body);
  }

  unacknowledge(id: string): Promise<UnacknowledgeIncidentResponse> {
    return this.call('unacknowledgeIncident', id);
  }

  snooze(id: string, body: SnoozeIncidentBody): Promise<SnoozeIncidentResponse> {
    return this.call('snoozeIncident', id, undefined, body);
  }

  unsnooze(id: string): Promise<UnsnoozeIncidentResponse> {
    return this.call('unsnoozeIncident', id);
  }

  resolve(id: string, body?: ResolveIncidentBody): Promise<ResolveIncidentResponse> {
    return this.call('resolveIncident', id, undefined, body);
  }
}
