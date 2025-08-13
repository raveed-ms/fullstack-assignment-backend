import { requireEnv } from '../utils/env';

export function getAuthConfig() {
  return {
    secret: requireEnv('JWT_SECRET'),
    expiresIn: requireEnv('JWT_EXPIRES_IN')
  };
}
