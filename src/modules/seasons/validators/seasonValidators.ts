import { Type, Static } from '@sinclair/typebox';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import ajvErrors from 'ajv-errors';

const ajv = new Ajv({ 
  allErrors: true, 
  removeAdditional: false, 
  useDefaults: false,
  coerceTypes: true // Enable type coercion for query parameters
});
addFormats(ajv);
ajvErrors(ajv);

// Season Create Schema for POST /seasons
export const seasonCreateSchema = Type.Object({
  title: Type.String({ 
    minLength: 3, 
    maxLength: 100,
    errorMessage: 'Season title must be 3-100 characters'
  }),
  startDate: Type.String({ 
    format: 'date-time',
    errorMessage: 'Start date must be a valid ISO date string'
  }),
  // endDate is auto-generated (4 weeks from start date)
  reward: Type.Object({
    cash: Type.Number({ 
      minimum: 0,
      maximum: 999999999,
      errorMessage: 'Reward cash must be between 0 and 999,999,999'
    })
  }, { errorMessage: 'Reward object with cash amount is required' })
});

// Season Update Schema for PATCH /seasons/:id
export const seasonUpdateSchema = Type.Object({
  title: Type.Optional(Type.String({ 
    minLength: 3, 
    maxLength: 100,
    errorMessage: 'Season title must be 3-100 characters'
  })),
  startDate: Type.Optional(Type.String({ 
    format: 'date-time',
    errorMessage: 'Start date must be a valid ISO date string'
  })),
  // endDate is auto-calculated when startDate changes
  status: Type.Optional(Type.Union([
    Type.Literal('DRAFT'),
    Type.Literal('PUBLISHED'),
    Type.Literal('ARCHIVED')
  ], { errorMessage: 'Status must be DRAFT, PUBLISHED, or ARCHIVED' })),
  reward: Type.Optional(Type.Object({
    cash: Type.Number({ 
      minimum: 0,
      maximum: 999999999,
      errorMessage: 'Reward cash must be between 0 and 999,999,999'
    })
  }, { errorMessage: 'Reward must be an object with cash amount' }))
});

// Season Query Schema for GET /seasons
export const seasonQuerySchema = Type.Object({
  // Pagination
  limit: Type.Optional(Type.Union([
    Type.Number({ minimum: 1, maximum: 100 }),
    Type.String({ pattern: '^[1-9][0-9]*$', maxLength: 3 })
  ], { errorMessage: 'Limit must be a number between 1 and 100' })),
  skip: Type.Optional(Type.Union([
    Type.Number({ minimum: 0 }),
    Type.String({ pattern: '^[0-9]+$' })
  ], { errorMessage: 'Skip must be a non-negative number' })),
  
  // Sorting
  sort: Type.Optional(Type.Union([
    Type.String({ 
      maxLength: 200,
      errorMessage: 'Sort parameter must be a valid JSON string'
    }),
    Type.Object({
      field: Type.Union([
        Type.Literal('id'),
        Type.Literal('title'),
        Type.Literal('status'),
        Type.Literal('start_date'),
        Type.Literal('end_date')
      ], { errorMessage: 'Sort field must be a valid column name' }),
      order: Type.Union([
        Type.Literal('asc'),
        Type.Literal('desc')
      ], { errorMessage: 'Sort order must be asc or desc' })
    }, { errorMessage: 'Sort must have field and order properties' })
  ], { errorMessage: 'Sort parameter must be a valid JSON string or object' })),
  
  // Field selection
  select: Type.Optional(Type.Union([
    Type.String({ 
      maxLength: 200,
      errorMessage: 'Select parameter must be a valid JSON string'
    }),
    Type.Array(Type.String(), { 
      minItems: 1,
      maxItems: 20,
      errorMessage: 'Select must be an array of 1-20 field names'
    })
  ], { errorMessage: 'Select parameter must be a valid JSON string or array' })),
  
  // Filters
  status: Type.Optional(Type.Union([
    Type.Literal('DRAFT'),
    Type.Literal('PUBLISHED'),
    Type.Literal('ARCHIVED')
  ], { errorMessage: 'Status must be DRAFT, PUBLISHED, or ARCHIVED' })),
  
  startDateFrom: Type.Optional(Type.String({ 
    format: 'date-time',
    errorMessage: 'Start date from must be a valid ISO date string'
  })),
  startDateTo: Type.Optional(Type.String({ 
    format: 'date-time',
    errorMessage: 'Start date to must be a valid ISO date string'
  })),
  endDateFrom: Type.Optional(Type.String({ 
    format: 'date-time',
    errorMessage: 'End date from must be a valid ISO date string'
  })),
  endDateTo: Type.Optional(Type.String({ 
    format: 'date-time',
    errorMessage: 'End date to must be a valid ISO date string'
  })),
  
  // Search
  search: Type.Optional(Type.String({ 
    minLength: 1,
    maxLength: 100,
    errorMessage: 'Search term must be 1-100 characters'
  }))
});

// Export types (using standard naming convention like other modules)
export type SeasonCreate = Static<typeof seasonCreateSchema>;
export type SeasonUpdate = Static<typeof seasonUpdateSchema>;
export type SeasonQuery = Static<typeof seasonQuerySchema>;

// Export validators
export const seasonCreateValidator = ajv.compile(seasonCreateSchema);
export const seasonUpdateValidator = ajv.compile(seasonUpdateSchema);
export const seasonQueryValidator = ajv.compile(seasonQuerySchema); 