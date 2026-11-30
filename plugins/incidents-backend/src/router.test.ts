import {
  mockCredentials,
  mockErrorHandler,
  mockServices,
} from '@backstage/backend-test-utils';
import express from 'express';
import request from 'supertest';

import { createRouter } from './router';
import { incidentStoreServiceRef } from './services/IncidentStore';
import type { Incident } from './types';
import { catalogServiceRef } from '@backstage/plugin-catalog-node';

const mockIncident: Incident = {
  id: '123',
  componentRef: 'component:default/payments',
  assigneeRef: null,
  status: 'Open',
  reporterRef: mockCredentials.user().principal.userEntityRef,
  title: 'Payment requests failing',
  description: 'Checkout requests return 500 responses.',
  severity: 'High',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('createRouter', () => {
  let app: express.Express;
  let incidentStore: jest.Mocked<typeof incidentStoreServiceRef.T>;
  let catalog: jest.Mocked<typeof catalogServiceRef.T>;

  beforeEach(async () => {
    incidentStore = {
      create: jest.fn(),
      list: jest.fn(),
      update: jest.fn(),
    };
    catalog = {
      getEntityByRef: jest.fn().mockImplementation(async entityRef => ({
        apiVersion: 'backstage.io/v1alpha1',
        kind: entityRef.startsWith('component:')
          ? 'Component'
          : 'User',
        metadata: { name: 'test' },
      })),
    } as unknown as jest.Mocked<typeof catalogServiceRef.T>;
    const router = await createRouter({
      httpAuth: mockServices.httpAuth(),
      incidentStore,
      catalog,
    });
    app = express();
    app.use(router);
    app.use(mockErrorHandler());
  });

  it('creates an incident for the authenticated reporter', async () => {
    incidentStore.create.mockResolvedValue(mockIncident);

    const response = await request(app).post('/incidents').send({
      componentRef: 'component:default/payments',
      title: 'Payment requests failing',
      description: 'Checkout requests return 500 responses.',
      severity: 'High',
    });

    expect(response.status).toBe(201);
    expect(response.body).toEqual(mockIncident);
    expect(incidentStore.create).toHaveBeenCalledWith(
      {
        componentRef: 'component:default/payments',
        title: 'Payment requests failing',
        description: 'Checkout requests return 500 responses.',
        severity: 'High',
      },
      mockCredentials.user().principal.userEntityRef,
    );
  });

  it('lists incidents with bounded pagination', async () => {
    incidentStore.list.mockResolvedValue({
      items: [mockIncident],
      total: 1,
      limit: 20,
      offset: 0,
    });

    const response = await request(app)
      .get('/incidents')
      .query({ status: 'Open', severity: 'High', limit: '20' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      items: [mockIncident],
      total: 1,
      limit: 20,
      offset: 0,
    });
    expect(incidentStore.list).toHaveBeenCalledWith({
      status: 'Open',
      severity: 'High',
      limit: 20,
      offset: 0,
    });
  });

  it('updates incident assignment', async () => {
    incidentStore.update.mockResolvedValue({
      ...mockIncident,
      assigneeRef: 'user:default/bob',
    });

    const response = await request(app)
      .patch('/incidents/123')
      .send({ assigneeRef: 'user:default/bob' });

    expect(response.status).toBe(200);
    expect(response.body.assigneeRef).toBe('user:default/bob');
    expect(incidentStore.update).toHaveBeenCalledWith('123', {
      assigneeRef: 'user:default/bob',
    });
  });

  it('does not allow unauthenticated incident creation', async () => {
    const response = await request(app)
      .post('/incidents')
      .set('Authorization', mockCredentials.none.header())
      .send({
        componentRef: 'component:default/payments',
        title: 'Payment requests failing',
        description: 'Checkout requests return 500 responses.',
        severity: 'High',
      });

    expect(response.status).toBe(401);
  });

  it('rejects an unknown Component reference', async () => {
    catalog.getEntityByRef.mockResolvedValue(undefined);

    const response = await request(app).post('/incidents').send({
      componentRef: 'component:default/missing',
      title: 'Payment requests failing',
      description: 'Checkout requests return 500 responses.',
      severity: 'High',
    });

    expect(response.status).toBe(404);
  });

  it('rejects immutable fields in an update', async () => {
    const response = await request(app)
      .patch('/incidents/123')
      .send({ title: 'Changed title' });

    expect(response.status).toBe(400);
  });
});
