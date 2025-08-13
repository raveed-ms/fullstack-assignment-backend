import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Drop existing table if it exists (along with its constraints)
  await knex.schema.raw('DROP TABLE IF EXISTS player_changelogs CASCADE;');
  await knex.schema.createTable('player_changelogs', (table) => {
    // Primary key
    table.uuid('id').primary().defaultTo(knex.raw('uuid_generate_v4()'));
    
    // References
    table.uuid('player_id').notNullable();
    table.integer('cms_user_id').notNullable().references('id').inTable('users');
    
    // Metadata
    table.timestamp('modified_at').notNullable().defaultTo(knex.fn.now());
    table.text('change_reason').notNullable();
    
    // State tracking
    table.jsonb('previous_state').notNullable();
    table.jsonb('new_state').notNullable();
    table.jsonb('changes_summary').notNullable();
    
    // Indexes
    table.index('player_id');
    table.index('cms_user_id');
    table.index('modified_at');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('player_changelogs');
}