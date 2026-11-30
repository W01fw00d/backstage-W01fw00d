import knex, { type Knex } from 'knex';
import { installNameMappers } from './knexUtils';

describe('installNameMappers', () => {
  let db: Knex;

  beforeEach(() => {
    db = knex({
      client: 'better-sqlite3',
      connection: { filename: ':memory:' },
      useNullAsDefault: true,
    });
  });

  afterEach(async () => {
    if (db) {
      await db.destroy();
    }
  });

  it('converts identifiers and response property names using Knex hooks', () => {
    installNameMappers(db);

    const { wrapIdentifier, postProcessResponse } = db.client.config;
    expect(wrapIdentifier).toBeDefined();
    expect(postProcessResponse).toBeDefined();
    if (!wrapIdentifier || !postProcessResponse) {
      throw new Error('Knex name-mapping hooks were not installed');
    }

    expect(
      wrapIdentifier('componentRef', (value: string) => value, undefined),
    ).toBe('component_ref');
    expect(
      postProcessResponse(
        [{ created_at: 'timestamp' }],
        undefined,
      ),
    ).toEqual([{ createdAt: 'timestamp' }]);
  });

  it('installs hooks only once per Knex client', () => {
    installNameMappers(db);
    const installedWrapIdentifier = db.client.config.wrapIdentifier;

    installNameMappers(db);

    expect(db.client.config.wrapIdentifier).toBe(installedWrapIdentifier);
  });
});
