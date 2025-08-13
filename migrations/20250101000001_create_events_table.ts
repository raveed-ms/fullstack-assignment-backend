import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('events', (table) => {
    table.increments('id').primary();
    table.string('name').notNullable().unique();
    table.text('description');
    table.jsonb('holes').notNullable().defaultTo('[]');
    table.timestamp('start_date').nullable();
    table.timestamp('end_date').nullable();
    table.enum('status', ['DRAFT', 'PUBLISHED', 'ARCHIVED']).notNullable().defaultTo('DRAFT');
    table.integer('created_by').notNullable().references('id').inTable('users');
    table.integer('updated_by').notNullable().references('id').inTable('users');
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
    
    // Indexes for performance
    table.index('status');
    table.index(['start_date', 'end_date']);
    table.index('name');
    table.index('created_by');
    table.index('updated_by');
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('events');
} 