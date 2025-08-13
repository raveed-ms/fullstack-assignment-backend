import { requireEnv } from '../utils/env';

export function validateEnvironment(): void {
  console.log('Validating environment configuration...');
  
  const requiredVars = [
    'NODE_ENV',
    'PORT',
    // CMS Database
    'CMS_DB_HOST',
    'CMS_DB_PORT',
    'CMS_DB_USER',
    'CMS_DB_NAME',
    // Player Database
    'PLAYER_DB_HOST',
    'PLAYER_DB_PORT',
    'PLAYER_DB_USER',
    'PLAYER_DB_NAME',
    // Auth
    'JWT_SECRET',
    'JWT_EXPIRES_IN'
  ];

  const config: Record<string, string> = {};

  for (const varName of requiredVars) {
    try {
      config[varName] = requireEnv(varName);
      console.log(`✓ ${varName}: ${varName.includes('SECRET') ? '***' : config[varName]}`);
    } catch (error) {
      console.error(`✗ ${varName}: Missing or empty`);
      throw error;
    }
  }

  // Check optional passwords
  const cmsDbPassword = process.env.CMS_DB_PASSWORD;
  console.log(`✓ CMS_DB_PASSWORD: ${cmsDbPassword ? '***' : '(not set - using local auth)'}`);

  const playerDbPassword = process.env.PLAYER_DB_PASSWORD;
  console.log(`✓ PLAYER_DB_PASSWORD: ${playerDbPassword ? '***' : '(not set - using local auth)'}`);

  // Validate numeric values
  const port = Number(config.PORT);
  if (isNaN(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT value: ${config.PORT}. Must be a number between 1 and 65535`);
  }

  // Validate CMS DB port
  const cmsDbPort = Number(config.CMS_DB_PORT);
  if (isNaN(cmsDbPort) || cmsDbPort < 1 || cmsDbPort > 65535) {
    throw new Error(`Invalid CMS_DB_PORT value: ${config.CMS_DB_PORT}. Must be a number between 1 and 65535`);
  }

  // Validate Player DB port
  const playerDbPort = Number(config.PLAYER_DB_PORT);
  if (isNaN(playerDbPort) || playerDbPort < 1 || playerDbPort > 65535) {
    throw new Error(`Invalid PLAYER_DB_PORT value: ${config.PLAYER_DB_PORT}. Must be a number between 1 and 65535`);
  }

  console.log('✓ Environment configuration validated successfully');
}