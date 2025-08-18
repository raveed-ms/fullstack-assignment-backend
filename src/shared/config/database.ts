import { Knex } from 'knex';
import { requireEnv } from '../utils/env';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

interface DbConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password?: string;
  // Optional SSL for managed Postgres providers like Neon
  ssl?: boolean | {
    rejectUnauthorized?: boolean;
  };
  // SCRAM channel binding (require/prefer/disable)
  channelBinding?: 'require' | 'prefer' | 'disable';
}

export function createKnexConfig(config: DbConfig): Knex.Config {
  return {
    client: 'pg',
    connection: config,
    pool: { min: 2, max: 10 }
  };
}

// CMS Database Config
export const cmsDbConfig: DbConfig = {
  host: requireEnv('CMS_DB_HOST'),
  port: Number(requireEnv('CMS_DB_PORT')),
  database: requireEnv('CMS_DB_NAME'),
  user: requireEnv('CMS_DB_USER'),
  password: process.env.CMS_DB_PASSWORD,
  // If CMS_DB_SSL is set to 'require', enable SSL with relaxed cert check (typical for Neon pooler)
  ssl: process.env.CMS_DB_SSL === 'require' ? { rejectUnauthorized: false } : undefined,
  channelBinding: (process.env.CMS_DB_CHANNEL_BINDING as any) || undefined
};

// Player Database Config
export const playerDbConfig: DbConfig = {
  host: requireEnv('PLAYER_DB_HOST'),
  port: Number(requireEnv('PLAYER_DB_PORT')),
  database: requireEnv('PLAYER_DB_NAME'),
  user: requireEnv('PLAYER_DB_USER'),
  password: process.env.PLAYER_DB_PASSWORD,
  // If PLAYER_DB_SSL is set to 'require', enable SSL with relaxed cert check (typical for Neon pooler)
  ssl: process.env.PLAYER_DB_SSL === 'require' ? { rejectUnauthorized: false } : undefined,
  channelBinding: (process.env.PLAYER_DB_CHANNEL_BINDING as any) || undefined
};

// Create Knex instances
export const cmsDb = require('knex')(createKnexConfig(cmsDbConfig));
export const playerDb = require('knex')(createKnexConfig(playerDbConfig));

// Factory functions for repositories
export function createCmsDb() {
  return cmsDb;
}

export function createPlayerDb() {
  return playerDb;
}