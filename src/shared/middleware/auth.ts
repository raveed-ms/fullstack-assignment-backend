import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { getAuthConfig } from '../config/auth';
import { createCmsDb } from '../config/database';
import { knexUserRepo } from '../../modules/users/repos/user.repo.knex';
import { User } from '../../modules/users/types';
import { ErrorHandler } from '../utils/errors';

const knex = createCmsDb();
const repo = knexUserRepo(knex);

export interface AuthenticatedRequest extends Request {
  user?: Omit<User, 'password'>;
}

export function authenticateJWT() {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const authHeader = req.headers['authorization'];
      const token = authHeader?.split(' ')[1];

      if (!token) {
        ErrorHandler.handleUnauthorized('Missing authentication token');
      }

      const authConfig = getAuthConfig();
      
      try {
        const payload = jwt.verify(token, authConfig.secret) as any;
        const user = await repo.get(payload.sub);
        
        if (user.blacklisted) {
          ErrorHandler.handleAuthorizationError('User is blacklisted');
        }
        
        // Omit password from user object before setting req.user
        const { password, ...userWithoutPassword } = user as any;
        req.user = userWithoutPassword;
        next();
      } catch (jwtError) {
        ErrorHandler.handleAuthError(jwtError);
      }
    } catch (error) {
      // Let the global error handler format the response
      next(error);
    }
  };
}