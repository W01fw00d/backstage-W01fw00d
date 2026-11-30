import { HttpAuthService } from '@backstage/backend-plugin-api';
import { InputError, NotFoundError } from '@backstage/errors';
import { catalogServiceRef } from '@backstage/plugin-catalog-node';
import { z } from 'zod/v3';
import express from 'express';
import Router from 'express-promise-router';
import { INCIDENT_SEVERITIES, INCIDENT_STATUSES } from './constants';
import { incidentStoreServiceRef } from './services/IncidentStore';
import {
  type IncidentSeverity,
  type IncidentStatus,
} from './types';

const INCIDENTS_PATH = '/incidents';

export async function createRouter({
  httpAuth,
  incidentStore,
  catalog,
}: {
  httpAuth: HttpAuthService;
  incidentStore: typeof incidentStoreServiceRef.T;
  catalog: typeof catalogServiceRef.T;
}): Promise<express.Router> {
  const router = Router();
  router.use(express.json());

  const createIncidentSchema = z.object({
    componentRef: z.string().min(1),
    title: z.string().min(1),
    description: z.string().min(1),
    severity: z.enum(INCIDENT_SEVERITIES),
  });

  const updateIncidentSchema = z
    .object({
      assigneeRef: z.string().min(1).nullable().optional(),
      status: z.enum(INCIDENT_STATUSES).optional(),
      expectedStatus: z.enum(INCIDENT_STATUSES).optional(),
    })
    .strict();

  const listIncidentSchema = z.object({
    status: z.enum(INCIDENT_STATUSES).optional(),
    severity: z.enum(INCIDENT_SEVERITIES).optional(),
    componentRef: z.string().min(1).optional(),
    assigneeRef: z.string().min(1).optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
    offset: z.coerce.number().int().nonnegative().optional(),
  });

  router.post(INCIDENTS_PATH, async (req, res) => {
    const parsed = createIncidentSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new InputError(parsed.error.toString());
    }

    const credentials = await httpAuth.credentials(req, { allow: ['user'] });
    const component = await catalog.getEntityByRef(
      parsed.data.componentRef,
      { credentials },
    );
    if (!component || component.kind !== 'Component') {
      throw new NotFoundError(
        `Component '${parsed.data.componentRef}' not found`,
      );
    }

    const result = await incidentStore.create(
      parsed.data,
      credentials.principal.userEntityRef,
    );

    res.status(201).json(result);
  });

  router.get(INCIDENTS_PATH, async (req, res) => {
    const parsed = listIncidentSchema.safeParse(req.query);
    if (!parsed.success) {
      throw new InputError(parsed.error.toString());
    }

    const filters = {
      ...(parsed.data.status
        ? { status: parsed.data.status as IncidentStatus }
        : {}),
      ...(parsed.data.severity
        ? { severity: parsed.data.severity as IncidentSeverity }
        : {}),
      ...(parsed.data.componentRef
        ? { componentRef: parsed.data.componentRef }
        : {}),
      ...(parsed.data.assigneeRef
        ? { assigneeRef: parsed.data.assigneeRef }
        : {}),
      ...(parsed.data.limit ? { limit: parsed.data.limit } : {}),
      offset: parsed.data.offset ?? 0,
    };

    res.json(await incidentStore.list(filters));
  });

  router.patch(`${INCIDENTS_PATH}/:id`, async (req, res) => {
    const parsed = updateIncidentSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new InputError(parsed.error.toString());
    }

    const credentials = await httpAuth.credentials(req, { allow: ['user'] });
    if (parsed.data.assigneeRef) {
      const assignee = await catalog.getEntityByRef(
        parsed.data.assigneeRef,
        { credentials },
      );
      if (!assignee || assignee.kind !== 'User') {
        throw new NotFoundError(
          `User '${parsed.data.assigneeRef}' not found`,
        );
      }
    }

    res.json(await incidentStore.update(req.params.id, parsed.data));
  });

  return router;
}
