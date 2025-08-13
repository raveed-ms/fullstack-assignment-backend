import { ROLES } from '../../../shared';
import { ErrorHandler } from '../../../shared';
import { User } from '../index';

export interface AuthorizationContext {
  user: User;
  targetUser: User;
  updateData?: any;
  isSelfUpdate: boolean;
}

export class AuthorizationService {
  static canDeleteUser(context: AuthorizationContext): boolean {
    const { user, targetUser } = context;

    if (context.isSelfUpdate) {
      ErrorHandler.handleAuthorizationError('Users cannot delete their own account');
    }

    if (user.role === ROLES.USER) {
      ErrorHandler.handleAuthorizationError('Users cannot delete any accounts');
    }

    if (user.role === ROLES.MODERATOR) {
      if (targetUser.role !== ROLES.USER) {
        ErrorHandler.handleAuthorizationError('Moderators can only delete regular user accounts');
      }
    }

    if (user.role === ROLES.ADMIN && targetUser.role === ROLES.ADMIN) {
      ErrorHandler.handleAuthorizationError('Administrators cannot delete other administrator accounts');
    }

    return true;
  }

  static canUpdateUser(context: AuthorizationContext): boolean {
    const { user, targetUser, updateData } = context;

    if (context.isSelfUpdate) {
      return this.canSelfUpdate(user, updateData);
    }

    if (user.role === ROLES.MODERATOR) {
      return this.canModUpdate(user, targetUser, updateData);
    }

    if (user.role === ROLES.ADMIN) {
      return this.canAdminUpdate(user, targetUser, updateData);
    }

    ErrorHandler.handleAuthorizationError('Users can only update their own account');
  }

  private static canSelfUpdate(user: User, updateData: any): boolean {
    const allowedFields = ['name', 'email', 'password', 'currentPassword'];
    const attemptedFields = Object.keys(updateData);
    const unauthorizedFields = attemptedFields.filter(field => !allowedFields.includes(field));

    if (unauthorizedFields.length > 0) {
      ErrorHandler.handleAuthorizationError('Users can only update their own: name, email, password', {
        allowedFields,
        attemptedFields: unauthorizedFields
      });
    }

    return true;
  }

  private static canModUpdate(user: User, targetUser: User, updateData: any): boolean {
    const allowedFields = ['blacklisted'];
    const attemptedFields = Object.keys(updateData);
    const unauthorizedFields = attemptedFields.filter(field => !allowedFields.includes(field));

    if (unauthorizedFields.length > 0) {
      ErrorHandler.handleAuthorizationError('Moderators can only update blacklist status', {
        allowedFields,
        attemptedFields: unauthorizedFields
      });
    }

    if (targetUser.role !== ROLES.USER) {
      ErrorHandler.handleAuthorizationError('Moderators can only blacklist regular users', {
        targetUserRole: targetUser.role
      });
    }

    return true;
  }

  private static canAdminUpdate(user: User, targetUser: User, updateData: any): boolean {
    const allowedFields = ['blacklisted', 'role'];
    const attemptedFields = Object.keys(updateData);
    const unauthorizedFields = attemptedFields.filter(field => !allowedFields.includes(field));

    if (unauthorizedFields.length > 0) {
      ErrorHandler.handleAuthorizationError('Administrators can only update blacklist status and role', {
        allowedFields,
        attemptedFields: unauthorizedFields
      });
    }

    if (targetUser.role === ROLES.ADMIN) {
      ErrorHandler.handleAuthorizationError('Administrators cannot update other administrator accounts');
    }

    if (updateData.role) {
      this.validateRoleChange(targetUser, updateData.role);
    }

    return true;
  }

  private static validateRoleChange(targetUser: User, newRole: string): void {
    if (newRole === ROLES.ADMIN) {
      ErrorHandler.handleAuthorizationError('Administrators cannot promote users to administrator role');
    }

    if (targetUser.role === ROLES.USER && newRole !== ROLES.MODERATOR) {
      ErrorHandler.handleAuthorizationError('Administrators can only promote users to moderator role', {
        currentRole: targetUser.role,
        attemptedRole: newRole
      });
    }

    if (targetUser.role === ROLES.MODERATOR && newRole !== ROLES.USER) {
      ErrorHandler.handleAuthorizationError('Administrators can only demote moderators to user role', {
        currentRole: targetUser.role,
        attemptedRole: newRole
      });
    }
  }
}