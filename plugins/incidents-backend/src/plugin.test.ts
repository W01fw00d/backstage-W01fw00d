import { startTestBackend } from '@backstage/backend-test-utils';
import { createServiceFactory } from '@backstage/backend-plugin-api';
import { incidentsPlugin } from './plugin';
import { incidentStoreServiceRef } from './services/IncidentStore';
import request from 'supertest';
import { catalogServiceMock } from '@backstage/plugin-catalog-node/testUtils';
import { mockIncident } from './testing/fixtures';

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
            create: jest.fn().mockResolvedValue(mockIncident),
            list: jest.fn().mockResolvedValue({
              items: [mockIncident],
              total: 1,
              limit: 50,
              offset: 0,
            }),
            update: jest.fn().mockResolvedValue({
              ...mockIncident,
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
    expect(createRes.body).toEqual(mockIncident);

    await request(server)
      .get('/api/incidents/incidents')
      .expect(200, {
        items: [mockIncident],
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
