import { AppError } from '../errors/AppError';
import { ErrorCodes } from '../errors/errorCodes';

/**
 * Central error handling utility
 * Creates standardized errors for consistent error handling across the application
 */
export class ErrorHandler {
  /**
   * Handles database-related errors
   * Extracts relevant information from database error objects
   */
  static handleDatabaseError(error: any): never {
    // Log the original error for debugging
    console.error('Database error:', error);

    if (error.code === ErrorCodes.UNIQUE_VIOLATION) {
      const matches = error.detail?.match(/\((.*?)\).*?\((.*?)\)/);
      const field = matches?.[1] || 'field';
      const value = matches?.[2] || 'value';
      
      // Use handleUniqueViolation for consistency
      return ErrorHandler.handleUniqueViolation(field, value);
    }

    if (error.code === ErrorCodes.FOREIGN_KEY_VIOLATION) {
      throw AppError.badRequest('Referenced resource does not exist', {
        code: ErrorCodes.FOREIGN_KEY_VIOLATION,
        constraint: error.constraint
      });
    }

    if (error.code === ErrorCodes.NOT_NULL_VIOLATION) {
      const field = error.column || 'field';
      throw AppError.badRequest(`${field} is required`, {
        code: ErrorCodes.NOT_NULL_VIOLATION,
        field
      });
    }

    // Unknown database error
    throw AppError.badRequest('Database operation failed', {
      code: error.code,
      detail: error.detail
    });
  }

  /**
   * Handles authentication-related errors
   * Specifically handles JWT errors
   */
  static handleAuthError(error: any): never {
    if (error.name === 'JsonWebTokenError') {
      throw AppError.unauthorized('Invalid token', {
        code: ErrorCodes.TOKEN_INVALID
      });
    }
    if (error.name === 'TokenExpiredError') {
      throw AppError.unauthorized('Token expired', {
        code: ErrorCodes.TOKEN_EXPIRED
      });
    }
    throw AppError.unauthorized('Authentication failed', {
      code: ErrorCodes.UNAUTHORIZED
    });
  }

  /**
   * Handles validation errors
   * Used for request payload validation
   */
  static handleValidationError(message: string, details?: Record<string, any>): never {
    throw AppError.badRequest(message, {
      code: ErrorCodes.VALIDATION_ERROR,
      ...details
    });
  }

  /**
   * Handles authorization errors
   * Used for permission and access control
   */
  static handleAuthorizationError(message: string, details?: Record<string, any>): never {
    throw AppError.forbidden(message, {
      code: ErrorCodes.FORBIDDEN,
      ...details
    });
  }

  /**
   * Handles bad request errors
   * Used for invalid input or request format
   */
  static handleBadRequest(message: string, details?: Record<string, any>): never {
    throw AppError.badRequest(message, {
      code: ErrorCodes.INVALID_INPUT,
      ...details
    });
  }

  /**
   * Handles unauthorized errors
   * Used for authentication failures
   */
  static handleUnauthorized(message: string, details?: Record<string, any>): never {
    throw AppError.unauthorized(message, {
      code: ErrorCodes.UNAUTHORIZED,
      ...details
    });
  }

  /**
   * Handles not found errors
   * Used when requested resource doesn't exist
   */
  static handleNotFound(message: string, details?: Record<string, any>): never {
    throw AppError.notFound(message, {
      code: ErrorCodes.NOT_FOUND,
      ...details
    });
  }

  /**
   * Handles unique constraint violations
   * Used for any unique field violations
   */
  static handleUniqueViolation(field: string, value: string): never {
    throw AppError.badRequest(`A ${field} with value '${value}' already exists`, {
      code: ErrorCodes.UNIQUE_VIOLATION,
      field,
      value
    });
  }
}