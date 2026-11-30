import { TestDatabases } from '@backstage/backend-test-utils';
import { ConflictError, NotFoundError } from '@backstage/errors';
import { IncidentStore } from './IncidentStore';
import { migrateIncidentDatabase } from '../migrations/20261130000000_create_incidents';

describe('IncidentStore', () => {
  const databases = TestDatabases.create({
    ids: ['SQLITE_3'],
    disableDocker: true,
  });

  it('migrates and creates a stable incident record', async () => {
    const knex = await databases.init('SQLITE_3');
    await migrateIncidentDatabase(knex);
    const store = new IncidentStore(knex);

    const created = await store.create(
      {
        componentRef: 'component:default/payments',
        title: 'Payment requests failing',
        description: 'Checkout requests return 500 responses.',
        severity: 'High',
      },
      'user:default/alice',
    );

    expect(created).toMatchObject({
      componentRef: 'component:default/payments',
      assigneeRef: null,
      status: 'Open',
      reporterRef: 'user:default/alice',
      title: 'Payment requests failing',
      description: 'Checkout requests return 500 responses.',
      severity: 'High',
    });
    expect(created.id).toEqual(expect.any(String));
    expect(created.createdAt).toEqual(expect.any(String));
    expect(created.updatedAt).toEqual(created.createdAt);

    await expect(store.list({})).resolves.toEqual({
      items: [created],
      total: 1,
      limit: 50,
      offset: 0,
    });
  });

  it('updates assignment and status in the allowed lifecycle', async () => {
    const knex = await databases.init('SQLITE_3');
    await migrateIncidentDatabase(knex);
    const store = new IncidentStore(knex);
    const created = await store.create(
      {
        componentRef: 'component:default/payments',
        title: 'Payment requests failing',
        description: 'Checkout requests return 500 responses.',
        severity: 'High',
      },
      'user:default/alice',
    );

    const assigned = await store.update(created.id, {
      assigneeRef: 'user:default/bob',
    });
    expect(assigned.assigneeRef).toBe('user:default/bob');
    expect(assigned.status).toBe('Open');

    const unchanged = await store.update(created.id, {
      assigneeRef: 'user:default/bob',
    });
    expect(unchanged.updatedAt).toBe(assigned.updatedAt);

    await expect(
      store.update(created.id, { status: 'Resolved' }),
    ).rejects.toBeInstanceOf(ConflictError);

    const acknowledged = await store.update(created.id, {
      status: 'Acknowledged',
    });
    expect(acknowledged.status).toBe('Acknowledged');
    expect(acknowledged.assigneeRef).toBe('user:default/bob');

    await expect(
      store.update(created.id, { status: 'Open' }),
    ).rejects.toBeInstanceOf(ConflictError);

    const resolved = await store.update(created.id, {
      status: 'Resolved',
    });
    expect(resolved.status).toBe('Resolved');

    await expect(
      store.update(created.id, { status: 'Open' }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('rejects a stale status update', async () => {
    const knex = await databases.init('SQLITE_3');
    await migrateIncidentDatabase(knex);
    const store = new IncidentStore(knex);
    const created = await store.create(
      {
        componentRef: 'component:default/payments',
        title: 'Payment requests failing',
        description: 'Checkout requests return 500 responses.',
        severity: 'High',
      },
      'user:default/alice',
    );

    await store.update(created.id, {
      status: 'Acknowledged',
      expectedStatus: 'Open',
    });

    await expect(
      store.update(created.id, {
        status: 'Resolved',
        expectedStatus: 'Open',
      }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('returns a not-found error for an unknown incident', async () => {
    const knex = await databases.init('SQLITE_3');
    await migrateIncidentDatabase(knex);
    const store = new IncidentStore(knex);

    await expect(
      store.update('missing-id', { status: 'Acknowledged' }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
