import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.alterTable('events', (table) => {
    table.integer('number_of_participants').notNullable().defaultTo(1);
    table.decimal('entry_fees', 8, 2).notNullable().defaultTo(0);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.alterTable('events', (table) => {
    table.dropColumn('number_of_participants');
    table.dropColumn('entry_fees');
  });
} 