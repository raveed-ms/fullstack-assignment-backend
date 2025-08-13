import { Response } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { UserRepo, LoginData } from '../index';
import { getAuthConfig, ErrorHandler } from '../../../shared';

export class AuthController {
  constructor(private repo: UserRepo) {}

  async login(req: any, res: Response) {
    try {
      const data: LoginData = req.body;

      if (data.strategy !== 'local') {
        ErrorHandler.handleBadRequest('Unsupported auth strategy');
      }

      if (!data.email || !data.password) {
        ErrorHandler.handleValidationError('Email and password are required');
      }

      const users = await this.repo.find({ email: data.email, $limit: 1 });
      const user = users[0];

      if (!user) {
        ErrorHandler.handleUnauthorized('Invalid credentials');
      }

      const passwordMatch = await bcrypt.compare(data.password, user.password || '');
      if (!passwordMatch) {
        ErrorHandler.handleUnauthorized('Invalid credentials');
      }

      if (user.blacklisted) {
        ErrorHandler.handleAuthorizationError('User is blacklisted');
      }

      const authConfig = getAuthConfig();
      
      try {
        const token = jwt.sign(
          { sub: user.id }, 
          authConfig.secret, 
          { expiresIn: authConfig.expiresIn as any }
        );

        // Omit password from response
        const { password, ...userWithoutPassword } = user as any;

        return res.status(200).json({
          success: true,
          data: {
            accessToken: token,
            authentication: { strategy: 'jwt' },
            user: userWithoutPassword
          },
          message: 'Login successful'
        });
      } catch (jwtError) {
        ErrorHandler.handleAuthError(jwtError);
      }
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  async getCurrent(req: any, res: Response) {
    try {
      if (!req.user) {
        ErrorHandler.handleUnauthorized('Not authenticated');
      }
      return res.status(200).json({
        success: true,
        data: req.user
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }
}