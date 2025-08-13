import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('buckets', (table) => {
    // Primary key
    table.increments('id').primary();
    
    // Core bucket fields
    table.integer('season_id').notNullable();
    table.integer('week_id').notNullable();
    table.string('name').notNullable();
    table.text('description');
    table.jsonb('persona_rules').notNullable();
    table.integer('priority').notNullable();
    table.integer('event_id');
    
    // Audit fields
    table.integer('created_by').notNullable();
    table.integer('updated_by').notNullable();
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
    
    // Indexes for performance
    table.index(['season_id', 'week_id', 'priority'], 'idx_buckets_season_week_priority');
    table.index(['season_id', 'week_id'], 'idx_buckets_season_week');
    table.index(['week_id'], 'idx_buckets_week');
    table.index(['event_id'], 'idx_buckets_event');
    table.index(['priority'], 'idx_buckets_priority');
    
    // JSONB index for persona_rules queries
    table.index('persona_rules', 'idx_buckets_persona_rules', 'gin');
    
    // Unique constraint: priority must be unique per season/week combination
    table.unique(['season_id', 'week_id', 'priority']);
    
    // Foreign key constraints
    
    // Reference to seasons table
    table.foreign('season_id')
      .references('id')
      .inTable('seasons')
      .onDelete('CASCADE')
      .onUpdate('CASCADE');
      
    // Reference to weeks table
    table.foreign('week_id')
      .references('id')
      .inTable('weeks')
      .onDelete('CASCADE')
      .onUpdate('CASCADE');
    
    // Reference to events table
    table.foreign('event_id')
      .references('id')
      .inTable('events')
      .onDelete('CASCADE');
    
    // Reference to users table for created_by
    table.foreign('created_by')
      .references('id')
      .inTable('users')
      .onDelete('RESTRICT');
    
    // Reference to users table for updated_by
    table.foreign('updated_by')
      .references('id')
      .inTable('users')
      .onDelete('RESTRICT');
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('buckets');
} 