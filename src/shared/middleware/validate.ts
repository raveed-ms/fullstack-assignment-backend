import { Request, Response, NextFunction } from 'express';
import { ValidateFunction } from 'ajv';
import { ErrorHandler } from '../utils/errors';

/**
 * Middleware for JSON schema validation using AJV
 * Validates request body against the provided schema
 */
export function validate(schemaValidator: ValidateFunction) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const valid = schemaValidator(req.body);
      
      if (!valid) {
        const errors = schemaValidator.errors?.map(err => ({
          field: err.instancePath.replace('/', '') || 'request body',
          message: err.message,
          keyword: err.keyword,
          params: err.params
        }));

        ErrorHandler.handleValidationError('Validation failed', { errors });
      }
      
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Middleware for JSON schema validation using AJV
 * Validates request query parameters against the provided schema
 */
export function validateQuery(schemaValidator: ValidateFunction) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      // Parse JSON strings in query parameters
      const parsedQuery = { ...req.query };
      
      for (const [key, value] of Object.entries(parsedQuery)) {
        if (typeof value === 'string' && (value.startsWith('{') || value.startsWith('['))) {
          try {
            parsedQuery[key] = JSON.parse(value);
          } catch (parseError) {
            // If JSON parsing fails, keep the original string value
            // The validator will handle the error appropriately
          }
        }
      }
      
      const valid = schemaValidator(parsedQuery);
      
      if (!valid) {
        const errors = schemaValidator.errors?.map(err => ({
          field: err.instancePath.replace('/', '') || 'query parameters',
          message: err.message,
          keyword: err.keyword,
          params: err.params
        }));

        ErrorHandler.handleValidationError('Query validation failed', { errors });
      }
      
      // Update req.query with parsed values for use in controllers
      req.query = parsedQuery;
      
      next();
    } catch (error) {
      next(error);
    }
  };
}