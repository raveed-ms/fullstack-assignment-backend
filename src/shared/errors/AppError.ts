import { ErrorCode, ErrorCodes } from './errorCodes';

export interface ErrorDetails {
  code: ErrorCode;
  message: string;
  status: number;
  details?: Record<string, any>;
}

export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly status: number;
  public readonly details?: Record<string, any>;

  constructor(details: ErrorDetails) {
    super(details.message);
    this.code = details.code;
    this.status = details.status;
    this.details = details.details;
    this.name = 'AppError';
    Error.captureStackTrace(this, this.constructor);
  }

  static notFound(message: string, details?: Record<string, any>): AppError {
    return new AppError({
      code: ErrorCodes.NOT_FOUND,
      message,
      status: 404,
      details
    });
  }

  static badRequest(message: string, details?: Record<string, any>): AppError {
    return new AppError({
      code: ErrorCodes.INVALID_INPUT,
      message,
      status: 400,
      details
    });
  }

  static unauthorized(message: string = 'Unauthorized', details?: Record<string, any>): AppError {
    return new AppError({
      code: ErrorCodes.UNAUTHORIZED,
      message,
      status: 401,
      details
    });
  }

  static forbidden(message: string, details?: Record<string, any>): AppError {
    return new AppError({
      code: ErrorCodes.FORBIDDEN,
      message,
      status: 403,
      details
    });
  }

  static uniqueViolation(field: string, value: string): AppError {
    return new AppError({
      code: ErrorCodes.ALREADY_EXISTS,
      message: `A ${field} with value '${value}' already exists`,
      status: 400,
      details: { field, value }
    });
  }

  static databaseError(originalError: any): AppError {
    return new AppError({
      code: ErrorCodes.DB_ERROR,
      message: 'Database operation failed',
      status: 500,
      details: { originalError }
    });
  }

  static validationError(message: string, details?: Record<string, any>): AppError {
    return new AppError({
      code: ErrorCodes.VALIDATION_ERROR,
      message,
      status: 400,
      details
    });
  }
}