import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { UserRepo, AuthorizationService, UserRegistration, UserUpdate, UserQuery, UserResponse } from '../index';
import { ErrorHandler } from '../../../shared';
import { User } from '../types/user';

// Create a proper interface for authenticated requests with generics
interface AuthenticatedRequestWithBody<T> extends Request<{ id: string }, {}, T> {
  user?: UserResponse;
}

export class UsersController {
  constructor(private repo: UserRepo) {}

  async list(req: Request<{}, {}, {}, UserQuery>, res: Response) {
    try {
      // req.query is now properly typed and validated
      const { limit = 20, skip = 0, searchName, searchEmail, searchId, role, blacklisted, sort } = req.query;
      
      // Build query with validated parameters
      const query: any = {};
      if (searchName) query.searchName = searchName;
      if (searchEmail) query.searchEmail = searchEmail;
      if (searchId) query.searchId = searchId;
      if (role) query.role = role;
      if (blacklisted !== undefined) {
        // Convert string 'true'/'false' to boolean if needed
        query.blacklisted = typeof blacklisted === 'string' ? blacklisted === 'true' : blacklisted;
      }
      if (sort) query.$sort = sort;
      
      // Convert string numbers to actual numbers for limit and skip
      const numericLimit = typeof limit === 'string' ? parseInt(limit, 10) : limit;
      const numericSkip = typeof skip === 'string' ? parseInt(skip, 10) : skip;
      
      const users = await this.repo.find({ ...query, $limit: numericLimit, $skip: numericSkip });
      const sanitized = users.map(({ password, ...u }) => u);
      
      // Get total count for pagination
      const total = await this.repo.count(query);
      
      res.status(200).json({
        success: true,
        data: {
          users: sanitized,
          total: total,
          limit: numericLimit,
          skip: numericSkip
        }
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  async get(req: any, res: Response) {
    try {
      const id = Number(req.params.id);
      const user = await this.repo.get(id);
      const { password, ...without } = user as any;
      res.status(200).json({
        success: true,
        data: without
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  async create(req: Request, res: Response) {
    try {
      const data: UserRegistration = req.body as any;
      
      if (!data.password) {
        ErrorHandler.handleValidationError('Password is required');
      }
      
      const hashedPassword = await bcrypt.hash(data.password, 10);
      const created = await this.repo.create({ ...data, password: hashedPassword });
      const { password, ...without } = created as any;
      res.status(201).json({
        success: true,
        data: without,
        message: 'User created successfully'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  async patch(req: AuthenticatedRequestWithBody<UserUpdate>, res: Response) {
    try {
      const id = Number(req.params.id);
      const updateData = req.body; // Now properly typed as UserUpdate

      const targetUser = await this.repo.get(id);
      const authContext = {
        user: req.user,
        targetUser,
        updateData,
        isSelfUpdate: req.user?.id === id
      };
      
      AuthorizationService.canUpdateUser(authContext as any);

      if (updateData.password) {
        if (!updateData.currentPassword) {
          ErrorHandler.handleValidationError('Current password is required when changing password');
        }
        
        const matches = await bcrypt.compare(updateData.currentPassword, targetUser.password || '');
        if (!matches) {
          ErrorHandler.handleUnauthorized('Current password incorrect');
        }
        
        delete updateData.currentPassword;
        updateData.password = await bcrypt.hash(updateData.password, 10);
      }
      const completeUpdateData = { ...updateData, updated_at: new Date().toISOString() };
      const updated = await this.repo.patch(id, completeUpdateData);
      const { password, ...without } = updated as any;
      res.status(200).json({
        success: true,
        data: without,
        message: 'User updated successfully'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  async remove(req: any, res: Response) {
    try {
      const id = Number(req.params.id);
      
      const targetUser = await this.repo.get(id);
      const authContext = {
        user: req.user,
        targetUser,
        isSelfUpdate: req.user?.id === id
      } as any;
      
      AuthorizationService.canDeleteUser(authContext);

      await this.repo.remove(id);
      res.status(204).json({
        success: true,
        message: 'User deleted successfully'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }
}