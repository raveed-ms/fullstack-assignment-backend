import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Add foreign key constraint from weeks to seasons
  await knex.schema.alterTable('weeks', (table) => {
    table.foreign('season_id')
      .references('id')
      .inTable('seasons')
      .onDelete('CASCADE')
      .onUpdate('CASCADE');
  });

  // Add foreign key constraint from buckets to seasons
  await knex.schema.alterTable('buckets', (table) => {
    table.foreign('season_id')
      .references('id')
      .inTable('seasons')
      .onDelete('CASCADE')
      .onUpdate('CASCADE');
  });

  // Add foreign key constraint from buckets to weeks
  await knex.schema.alterTable('buckets', (table) => {
    table.foreign('week_id')
      .references('id')
      .inTable('weeks')
      .onDelete('CASCADE')
      .onUpdate('CASCADE');
  });
}

export async function down(knex: Knex): Promise<void> {
  // Remove foreign key constraints in reverse order
  
  // Remove buckets -> weeks constraint
  await knex.schema.alterTable('buckets', (table) => {
    table.dropForeign(['week_id']);
  });

  // Remove buckets -> seasons constraint
  await knex.schema.alterTable('buckets', (table) => {
    table.dropForeign(['season_id']);
  });

  // Remove weeks -> seasons constraint
  await knex.schema.alterTable('weeks', (table) => {
    table.dropForeign(['season_id']);
  });
} 