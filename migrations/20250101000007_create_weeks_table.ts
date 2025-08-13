import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('weeks', (table) => {
    // Primary key
    table.increments('id').primary();
    
    // Week identification
    table.integer('season_id').notNullable();
    table.integer('week_number').notNullable();
    
    // Week dates
    table.timestamp('start_date').notNullable();
    table.timestamp('end_date').notNullable();
    
    // Audit fields
    table.integer('created_by').notNullable();
    table.integer('updated_by').notNullable();
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
    
    // Constraints
    table.check('week_number >= 1 AND week_number <= 4', { name: 'week_number_range_check' });
    table.check('start_date < end_date', { name: 'date_order_check' });
    
    // Indexes for performance
    table.index(['season_id', 'week_number']);
    table.index(['start_date']);
    table.index(['end_date']);
    
    // Unique constraint: season_id + week_number combination must be unique
    table.unique(['season_id', 'week_number']);
    
    // Foreign key constraint to seasons table
    table.foreign('season_id')
      .references('id')
      .inTable('seasons')
      .onDelete('CASCADE')
      .onUpdate('CASCADE');
      
    // Foreign key constraints to users table
    table.foreign('created_by')
      .references('id')
      .inTable('users')
      .onDelete('RESTRICT')
      .onUpdate('CASCADE');
      
    table.foreign('updated_by')
      .references('id')
      .inTable('users')
      .onDelete('RESTRICT')
      .onUpdate('CASCADE');
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('weeks');
} 