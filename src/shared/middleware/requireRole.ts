import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './auth';
import { ErrorHandler } from '../utils/errors';
import { ROLES } from '../constants';

export function requireRole(role: string) {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      // User should be attached by authenticateJWT middleware
      const user = req.user;
      
      if (!user) {
        ErrorHandler.handleUnauthorized('Not authenticated');
      }

      if (user.role !== role) {
        ErrorHandler.handleAuthorizationError(`This action requires ${role} role`);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

// Convenience middleware for common roles
export const requireAdmin = () => requireRole(ROLES.ADMIN);
export const requireModerator = () => requireRole(ROLES.MODERATOR);