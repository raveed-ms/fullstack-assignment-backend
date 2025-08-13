import { Knex } from 'knex';
import bcrypt from 'bcryptjs';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('users', (table: Knex.CreateTableBuilder) => {
    table.increments('id').primary();
    table.string('email').unique().notNullable();
    table.string('password').notNullable();
    table.string('name').notNullable();
    table.string('role').defaultTo('user');
    table.boolean('blacklisted').defaultTo(false);
    table.timestamps(true, true);
  });

  const hashedPassword = await bcrypt.hash('password123', 10);
  const testUsers = [
    { email: 'admin@example.com', password: hashedPassword, name: 'Admin User', role: 'admin', blacklisted: false, created_at: new Date(), updated_at: new Date() },
    { email: 'mod1@example.com', password: hashedPassword, name: 'Moderator One', role: 'mod', blacklisted: false, created_at: new Date(), updated_at: new Date() },
    { email: 'user1@example.com', password: hashedPassword, name: 'Regular User One', role: 'user', blacklisted: false, created_at: new Date(), updated_at: new Date() }
  ];

  return knex('users').insert(testUsers);
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTableIfExists('users');
}
