import crypto from 'node:crypto';
import type { Knex } from 'knex';
import { ConflictError, NotFoundError } from '@backstage/errors';
import {
  coreServices,
  createServiceFactory,
  createServiceRef,
} from '@backstage/backend-plugin-api';
import { Expand } from '@backstage/types';
import {
  INCIDENT_STATUS_ACKNOWLEDGED,
  INCIDENT_STATUS_OPEN,
  INCIDENT_STATUS_RESOLVED,
  INCIDENTS_TABLE_NAME,
} from '../constants';
import { migrateIncidentDatabase } from '../migrations/20261130000000_create_incidents';
import { installNameMappers } from './knexUtils';
import {
  type CreateIncidentRequest,
  type Incident,
  type IncidentListResponse,
  type IncidentSeverity,
  type IncidentStatus,
  type UpdateIncidentRequest,
} from '../types';

// Only these forward transitions are valid; all others are rejected.
const validStatusTransitions: Record<
  IncidentStatus,
  readonly IncidentStatus[]
> = {
  [INCIDENT_STATUS_OPEN]: [INCIDENT_STATUS_ACKNOWLEDGED],
  [INCIDENT_STATUS_ACKNOWLEDGED]: [INCIDENT_STATUS_RESOLVED],
  [INCIDENT_STATUS_RESOLVED]: [],
};

export interface IncidentListFilters {
  status?: IncidentStatus;
  severity?: IncidentSeverity;
  componentRef?: string;
  assigneeRef?: string;
  limit?: number;
  offset?: number;
}

export class IncidentStore {
  constructor(private readonly db: Knex) {
    installNameMappers(this.db);
  }

  async create(
    input: CreateIncidentRequest,
    reporterRef: string,
  ): Promise<Incident> {
    const now = new Date().toISOString();
    const incident: Incident = {
      id: crypto.randomUUID(),
      componentRef: input.componentRef,
      assigneeRef: null,
      status: INCIDENT_STATUS_OPEN,
      reporterRef,
      title: input.title,
      description: input.description,
      severity: input.severity,
      createdAt: now,
      updatedAt: now,
    };

    await this.db<Incident>(INCIDENTS_TABLE_NAME).insert(incident);

    return incident;
  }

  async list(filters: IncidentListFilters): Promise<IncidentListResponse> {
    const limit = Math.min(Math.max(filters.limit ?? 50, 1), 100);
    const offset = Math.max(filters.offset ?? 0, 0);
    let query = this.db<Incident>(INCIDENTS_TABLE_NAME);

    if (filters.status) {
      query = query.where('status', filters.status);
    }
    if (filters.severity) {
      query = query.where('severity', filters.severity);
    }
    if (filters.componentRef) {
      query = query.where('componentRef', filters.componentRef);
    }
    if (filters.assigneeRef) {
      query = query.where('assigneeRef', filters.assigneeRef);
    }

    const countRow = await query.clone().clearSelect().count<{ count: number }>(
      '* as count',
    ).first();
    const rows = await query
      .orderBy('updatedAt', 'desc')
      .orderBy('id', 'desc')
      .limit(limit)
      .offset(offset);

    return {
      items: rows,
      total: Number(countRow?.count ?? 0),
      limit,
      offset,
    };
  }

  async update(
    id: string,
    input: UpdateIncidentRequest,
  ): Promise<Incident> {
    return this.db.transaction(async transaction => {
      const row = await transaction<Incident>(INCIDENTS_TABLE_NAME)
        .where({ id })
        .forUpdate()
        .first();
      if (!row) {
        throw new NotFoundError(`Incident '${id}' not found`);
      }

      const nextStatus = input.status ?? row.status;
      if (
        input.status &&
        input.expectedStatus &&
        input.expectedStatus !== row.status
      ) {
        throw new ConflictError(
          `Incident '${id}' changed from '${input.expectedStatus}' to '${row.status}'`,
        );
      }
      if (input.status && !this.isValidTransition(row.status, input.status)) {
        throw new ConflictError(
          `Invalid incident status transition '${row.status} -> ${input.status}'`,
        );
      }

      const assigneeChanged =
        input.assigneeRef !== undefined && input.assigneeRef !== row.assigneeRef;
      const statusChanged = input.status !== undefined && input.status !== row.status;
      if (!assigneeChanged && !statusChanged) {
        return row;
      }

      const updatedAt = new Date().toISOString();
      const updatedCount = await transaction<Incident>(INCIDENTS_TABLE_NAME)
        .where({ id, status: row.status })
        .update({
          assigneeRef:
            input.assigneeRef === undefined ? row.assigneeRef : input.assigneeRef,
          status: nextStatus,
          updatedAt,
        });

      if (updatedCount !== 1) {
        throw new ConflictError(`Incident '${id}' changed during update`);
      }

      const updated = await transaction<Incident>(INCIDENTS_TABLE_NAME)
        .where({ id })
        .first();
      return updated!;
    });
  }

  private isValidTransition(
    current: IncidentStatus,
    next: IncidentStatus,
  ): boolean {
    return validStatusTransitions[current].includes(next);
  }

}

export const incidentStoreServiceRef =
  createServiceRef<Expand<IncidentStore>>({
    id: 'incident.store',
    defaultFactory: async service =>
      createServiceFactory({
        service,
        deps: {
          database: coreServices.database,
        },
        async factory(deps) {
          const db = await deps.database.getClient();
          await migrateIncidentDatabase(db);
          return new IncidentStore(db);
        },
      }),
  });
