/**
 * Application-wide role definitions
 */
export const ROLES = {
  USER: 'user',
  MODERATOR: 'mod',
  ADMIN: 'admin'
} as const;

export type Role = typeof ROLES[keyof typeof ROLES];