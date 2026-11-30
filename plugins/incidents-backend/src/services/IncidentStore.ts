import crypto from 'node:crypto';
import type { Knex } from 'knex';
import { ConflictError, NotFoundError } from '@backstage/errors';
import {
  coreServices,
  createServiceFactory,
  createServiceRef,
} from '@backstage/backend-plugin-api';
import { Expand } from '@backstage/types';
import { migrateIncidentDatabase } from '../migrations/20261130000000_create_incidents';
import type {
  CreateIncidentRequest,
  Incident,
  IncidentListResponse,
  IncidentSeverity,
  IncidentStatus,
  UpdateIncidentRequest,
} from '../types';

interface IncidentRow {
  id: string;
  component_ref: string;
  assignee_ref: string | null;
  status: IncidentStatus;
  reporter_ref: string;
  title: string;
  description: string;
  severity: IncidentSeverity;
  created_at: string;
  updated_at: string;
}

// Only these forward transitions are valid; all others are rejected.
const validStatusTransitions: Record<
  IncidentStatus,
  readonly IncidentStatus[]
> = {
  Open: ['Acknowledged'],
  Acknowledged: ['Resolved'],
  Resolved: [],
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
  constructor(private readonly db: Knex) {}

  async create(
    input: CreateIncidentRequest,
    reporterRef: string,
  ): Promise<Incident> {
    const now = new Date().toISOString();
    const incident: Incident = {
      id: crypto.randomUUID(),
      componentRef: input.componentRef,
      assigneeRef: null,
      status: 'Open',
      reporterRef,
      title: input.title,
      description: input.description,
      severity: input.severity,
      createdAt: now,
      updatedAt: now,
    };

    await this.db<IncidentRow>('incidents').insert({
      id: incident.id,
      component_ref: incident.componentRef,
      assignee_ref: incident.assigneeRef,
      status: incident.status,
      reporter_ref: incident.reporterRef,
      title: incident.title,
      description: incident.description,
      severity: incident.severity,
      created_at: incident.createdAt,
      updated_at: incident.updatedAt,
    });

    return incident;
  }

  async list(filters: IncidentListFilters): Promise<IncidentListResponse> {
    const limit = Math.min(Math.max(filters.limit ?? 50, 1), 100);
    const offset = Math.max(filters.offset ?? 0, 0);
    let query = this.db<IncidentRow>('incidents');

    if (filters.status) {
      query = query.where('status', filters.status);
    }
    if (filters.severity) {
      query = query.where('severity', filters.severity);
    }
    if (filters.componentRef) {
      query = query.where('component_ref', filters.componentRef);
    }
    if (filters.assigneeRef) {
      query = query.where('assignee_ref', filters.assigneeRef);
    }

    const countRow = await query.clone().clearSelect().count<{ count: number }>(
      '* as count',
    ).first();
    const rows = await query
      .orderBy('updated_at', 'desc')
      .orderBy('id', 'desc')
      .limit(limit)
      .offset(offset);

    return {
      items: rows.map(row => this.mapRow(row)),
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
      const row = await transaction<IncidentRow>('incidents')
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
        input.assigneeRef !== undefined &&
        input.assigneeRef !== row.assignee_ref;
      const statusChanged = input.status !== undefined && input.status !== row.status;
      if (!assigneeChanged && !statusChanged) {
        return this.mapRow(row);
      }

      const updatedAt = new Date().toISOString();
      const updatedCount = await transaction<IncidentRow>('incidents')
        .where({ id, status: row.status })
        .update({
          assignee_ref:
            input.assigneeRef === undefined
              ? row.assignee_ref
              : input.assigneeRef,
          status: nextStatus,
          updated_at: updatedAt,
        });

      if (updatedCount !== 1) {
        throw new ConflictError(`Incident '${id}' changed during update`);
      }

      const updated = await transaction<IncidentRow>('incidents')
        .where({ id })
        .first();
      return this.mapRow(updated!);
    });
  }

  private isValidTransition(
    current: IncidentStatus,
    next: IncidentStatus,
  ): boolean {
    return validStatusTransitions[current].includes(next);
  }

  private mapRow(row: IncidentRow): Incident {
    return {
      id: row.id,
      componentRef: row.component_ref,
      assigneeRef: row.assignee_ref,
      status: row.status,
      reporterRef: row.reporter_ref,
      title: row.title,
      description: row.description,
      severity: row.severity,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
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
