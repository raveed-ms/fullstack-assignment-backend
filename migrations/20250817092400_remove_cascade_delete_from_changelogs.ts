import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Remove the existing foreign key constraint with CASCADE
  await knex.schema.alterTable('changelogs', (table) => {
    // Drop the existing foreign key constraint
    table.dropForeign(['modified_by']);
  });

  // Recreate the foreign key constraint without CASCADE
  await knex.schema.alterTable('changelogs', (table) => {
    table.foreign('modified_by').references('id').inTable('users');
  });
}

export async function down(knex: Knex): Promise<void> {
  // Revert: Remove the foreign key constraint without CASCADE
  await knex.schema.alterTable('changelogs', (table) => {
    table.dropForeign(['modified_by']);
  });

  // Revert: Recreate the foreign key constraint with CASCADE
  await knex.schema.alterTable('changelogs', (table) => {
    table.foreign('modified_by').references('id').inTable('users').onDelete('CASCADE');
  });
}
