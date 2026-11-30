import type { Knex } from 'knex';
import { INCIDENTS_TABLE_NAME } from '../constants';

export async function migrateIncidentDatabase(db: Knex): Promise<void> {
  await up(db);
}

export async function up(db: Knex): Promise<void> {
  if (await db.schema.hasTable(INCIDENTS_TABLE_NAME)) {
    return;
  }

  await db.schema.createTable(INCIDENTS_TABLE_NAME, table => {
    table.string('id', 36).primary();
    table.text('component_ref').notNullable();
    table.text('assignee_ref').nullable();
    table.string('status', 32).notNullable();
    table.text('reporter_ref').notNullable();
    table.text('title').notNullable();
    table.text('description').notNullable();
    table.string('severity', 32).notNullable();
    table.text('created_at').notNullable();
    table.text('updated_at').notNullable();

    table.index(['status'], 'incidents_status_idx');
    table.index(['severity'], 'incidents_severity_idx');
    table.index(['component_ref'], 'incidents_component_ref_idx');
    table.index(['assignee_ref'], 'incidents_assignee_ref_idx');
  });
}

export async function down(db: Knex): Promise<void> {
  await db.schema.dropTableIfExists(INCIDENTS_TABLE_NAME);
}
