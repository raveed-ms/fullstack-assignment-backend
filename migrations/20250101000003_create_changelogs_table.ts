import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('changelogs', (table) => {
    table.increments('id').primary();
    table.integer('entity_id').notNullable().comment('ID of the changed entity');
    table.enum('entity_type', ['EVENT', 'SEASON']).notNullable().comment('Type of entity');
    table.integer('modified_by').notNullable().comment('CMS user ID who made the change');
    table.timestamp('modified_at').notNullable().comment('When the change was made');
    table.text('change_reason').notNullable().comment('Why the change was made');
    table.jsonb('previous_state').comment('Previous state of the entity');
    table.jsonb('new_state').comment('New state of the entity');
    table.text('change_summary').notNullable().comment('Human-readable change summary');
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());

    // Indexes for efficient querying
    table.index(['entity_id', 'entity_type'], 'idx_changelogs_entity');
    table.index(['modified_by'], 'idx_changelogs_user');
    table.index(['modified_at'], 'idx_changelogs_date');
    table.index(['entity_type', 'modified_at'], 'idx_changelogs_type_date');

    // Foreign key constraints
    table.foreign('modified_by').references('id').inTable('users').onDelete('CASCADE');
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('changelogs');
} 