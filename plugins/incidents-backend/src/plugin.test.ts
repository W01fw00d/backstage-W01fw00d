import {
  mockCredentials,
  startTestBackend,
} from '@backstage/backend-test-utils';
import { createServiceFactory } from '@backstage/backend-plugin-api';
import { incidentsPlugin } from './plugin';
import { incidentStoreServiceRef } from './services/IncidentStore';
import request from 'supertest';
import type { Incident } from './types';
import { catalogServiceMock } from '@backstage/plugin-catalog-node/testUtils';

const incident: Incident = {
  id: '123',
  componentRef: 'component:default/payments',
  assigneeRef: null,
  status: 'Open',
  reporterRef: mockCredentials.user().principal.userEntityRef,
  title: 'Payment requests failing',
  description: 'Checkout requests return 500 responses.',
  severity: 'High',
  createdAt: '2026-11-30T18:00:00.000Z',
  updatedAt: '2026-11-30T18:00:00.000Z',
};

describe('plugin', () => {
  it('creates, lists, and updates incidents', async () => {
    const { server } = await startTestBackend({
      features: [
        incidentsPlugin,
        catalogServiceMock.factory({
          entities: [
            {
              apiVersion: 'backstage.io/v1alpha1',
              kind: 'Component',
              metadata: {
                name: 'payments',
                namespace: 'default',
              },
              spec: { type: 'service', owner: 'guests' },
            },
            {
              apiVersion: 'backstage.io/v1alpha1',
              kind: 'User',
              metadata: {
                name: 'bob',
                namespace: 'default',
              },
              spec: { profile: { displayName: 'Bob' } },
            },
          ],
        }),
        createServiceFactory({
          service: incidentStoreServiceRef,
          deps: {},
          factory: () => ({
            create: jest.fn().mockResolvedValue(incident),
            list: jest.fn().mockResolvedValue({
              items: [incident],
              total: 1,
              limit: 50,
              offset: 0,
            }),
            update: jest.fn().mockResolvedValue({
              ...incident,
              assigneeRef: 'user:default/bob',
            }),
          }),
        }),
      ],
    });

    const createRes = await request(server).post('/api/incidents/incidents').send({
      componentRef: 'component:default/payments',
      title: 'Payment requests failing',
      description: 'Checkout requests return 500 responses.',
      severity: 'High',
    });
    expect(createRes.status).toBe(201);
    expect(createRes.body).toEqual(incident);

    await request(server)
      .get('/api/incidents/incidents')
      .expect(200, {
        items: [incident],
        total: 1,
        limit: 50,
        offset: 0,
      });

    const updateRes = await request(server)
      .patch('/api/incidents/incidents/123')
      .send({ assigneeRef: 'user:default/bob' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.assigneeRef).toBe('user:default/bob');
  });
});
