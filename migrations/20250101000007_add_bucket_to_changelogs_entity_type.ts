import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Drop the existing check constraint
  await knex.raw(`
    ALTER TABLE changelogs DROP CONSTRAINT changelogs_entity_type_check;
  `);
  
  // Add the new check constraint that includes BUCKET
  await knex.raw(`
    ALTER TABLE changelogs ADD CONSTRAINT changelogs_entity_type_check 
    CHECK (entity_type = ANY (ARRAY['EVENT'::text, 'SEASON'::text, 'BUCKET'::text]));
  `);
}

export async function down(knex: Knex): Promise<void> {
  // Drop the new check constraint
  await knex.raw(`
    ALTER TABLE changelogs DROP CONSTRAINT changelogs_entity_type_check;
  `);
  
  // Restore the original check constraint
  await knex.raw(`
    ALTER TABLE changelogs ADD CONSTRAINT changelogs_entity_type_check 
    CHECK (entity_type = ANY (ARRAY['EVENT'::text, 'SEASON'::text]));
  `);
} 