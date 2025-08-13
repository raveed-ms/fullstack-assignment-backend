import { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/AppError';
import { ErrorCodes } from '../errors/errorCodes';

interface ErrorResponse {
  status: number;
  code: string;
  message: string;
  details?: Record<string, any>;
  timestamp?: string;
  path?: string;
}

/**
 * Global error handling middleware
 * Formats all errors into a consistent response structure
 */
export function errorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  // Initialize default error response
  const errorResponse: ErrorResponse = {
    status: 500,
    code: ErrorCodes.INTERNAL_ERROR,
    message: 'Internal server error',
    timestamp: new Date().toISOString(),
    path: req.path
  };

  // Development vs Production error details
  const isDevelopment = process.env.NODE_ENV === 'development';

  // Log error with context
  console.error('Error:', {
    timestamp: errorResponse.timestamp,
    path: req.path,
    method: req.method,
    message: err.message,
    code: err.code,
    status: err.status,
    details: err.details,
    stack: isDevelopment ? err.stack : undefined,
    headers: isDevelopment ? req.headers : undefined,
    query: isDevelopment ? req.query : undefined,
    body: isDevelopment ? req.body : undefined
  });

  // Handle AppError instances (our custom errors)
  if (err instanceof AppError) {
    errorResponse.status = err.status;
    errorResponse.code = err.code;
    errorResponse.message = err.message;
    if (err.details) {
      errorResponse.details = err.details;
    }
  }
  // Handle Express Validator errors
  else if (err.array && typeof err.array === 'function') {
    errorResponse.status = 400;
    errorResponse.code = ErrorCodes.VALIDATION_ERROR;
    errorResponse.message = 'Validation failed';
    errorResponse.details = {
      errors: err.array().map((e: any) => ({
        field: e.param,
        message: e.msg,
        value: e.value,
        location: e.location
      }))
    };
  }
  // Handle JWT Errors
  else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    errorResponse.status = 401;
    errorResponse.code = err.name === 'TokenExpiredError' 
      ? ErrorCodes.TOKEN_EXPIRED 
      : ErrorCodes.TOKEN_INVALID;
    errorResponse.message = err.name === 'TokenExpiredError'
      ? 'Token expired'
      : 'Invalid token';
    if (isDevelopment) {
      errorResponse.details = { jwtError: err.message };
    }
  }
  // Handle Database Errors
  else if (err.code && err.code.startsWith('23')) { // PostgreSQL error codes
    errorResponse.status = 400;
    switch (err.code) {
      case '23505': // unique_violation
        errorResponse.code = ErrorCodes.UNIQUE_VIOLATION;
        errorResponse.message = 'Resource already exists';
        break;
      case '23503': // foreign_key_violation
        errorResponse.code = ErrorCodes.FOREIGN_KEY_VIOLATION;
        errorResponse.message = 'Referenced resource does not exist';
        break;
      case '23502': // not_null_violation
        errorResponse.code = ErrorCodes.VALIDATION_ERROR;
        errorResponse.message = `${err.column} is required`;
        break;
      default:
        errorResponse.code = ErrorCodes.DB_ERROR;
        errorResponse.message = 'Database operation failed';
    }
    if (isDevelopment) {
      errorResponse.details = { 
        constraint: err.constraint,
        detail: err.detail,
        table: err.table,
        column: err.column
      };
    }
  }

  // Add stack trace and request details in development
  if (isDevelopment) {
    errorResponse.details = {
      ...errorResponse.details,
      stack: err.stack,
      request: {
        method: req.method,
        path: req.path,
        query: req.query,
        body: req.body,
        headers: req.headers
      }
    };
  }

  // Send response
  res.status(errorResponse.status).json(errorResponse);
}