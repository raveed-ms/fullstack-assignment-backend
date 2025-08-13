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

// Week Creation Schema for POST /weeks
export const weekCreateSchema = Type.Object({
  seasonId: Type.Number({ 
    minimum: 1,
    errorMessage: 'Season ID must be a positive number'
  }),
  weekNumber: Type.Number({ 
    minimum: 1,
    maximum: 4,
    errorMessage: 'Week number must be between 1 and 4'
  }),
  startDate: Type.String({ 
    format: 'date-time',
    errorMessage: 'Start date must be a valid ISO date string'
  }),
  endDate: Type.String({ 
    format: 'date-time',
    errorMessage: 'End date must be a valid ISO date string'
  })
}, {
  additionalProperties: false,
  errorMessage: {
    additionalProperties: 'Week creation only allows: seasonId, weekNumber, startDate, and endDate fields'
  }
});

export type WeekCreate = Static<typeof weekCreateSchema>;

// Week Update Schema for PATCH /weeks/:id
export const weekUpdateSchema = Type.Object({
  seasonId: Type.Optional(Type.Number({ 
    minimum: 1,
    errorMessage: 'Season ID must be a positive number'
  })),
  weekNumber: Type.Optional(Type.Number({ 
    minimum: 1,
    maximum: 4,
    errorMessage: 'Week number must be between 1 and 4'
  })),
  startDate: Type.Optional(Type.String({ 
    format: 'date-time',
    errorMessage: 'Start date must be a valid ISO date string'
  })),
  endDate: Type.Optional(Type.String({ 
    format: 'date-time',
    errorMessage: 'End date must be a valid ISO date string'
  }))
}, {
  additionalProperties: false,
  minProperties: 1,
  errorMessage: {
    minProperties: 'At least one field must be provided for update',
    additionalProperties: 'Only seasonId, weekNumber, startDate, and endDate fields are allowed'
  }
});

export type WeekUpdate = Static<typeof weekUpdateSchema>;

// Week Query Schema for GET /weeks
export const weekQuerySchema = Type.Object({
  limit: Type.Optional(Type.Number({ 
    minimum: 1, 
    maximum: 1000,
    default: 20,
    errorMessage: 'Limit must be between 1 and 1000'
  })),
  skip: Type.Optional(Type.Number({ 
    minimum: 0,
    errorMessage: 'Skip must be 0 or greater'
  })),
  seasonId: Type.Optional(Type.Union([
    Type.Number({ minimum: 1 }),
    Type.String({ pattern: '^\\d+$', errorMessage: 'Season ID must be a number' })
  ], {
    errorMessage: 'Season ID must be a positive number'
  })),
  weekNumber: Type.Optional(Type.Union([
    Type.Number({ minimum: 1, maximum: 4 }),
    Type.String({ pattern: '^[1-4]$', errorMessage: 'Week number must be 1, 2, 3, or 4' })
  ], {
    errorMessage: 'Week number must be between 1 and 4'
  })),
  startDate: Type.Optional(Type.String({ 
    format: 'date-time',
    errorMessage: 'Start date must be a valid date'
  })),
  endDate: Type.Optional(Type.String({ 
    format: 'date-time',
    errorMessage: 'End date must be a valid date'
  })),
  sort: Type.Optional(Type.String({ 
    maxLength: 100,
    errorMessage: 'Sort parameter must be 100 characters or less'
  }))
}, {
  additionalProperties: false,
  errorMessage: {
    additionalProperties: 'Query only allows: limit, skip, seasonId, weekNumber, startDate, endDate, and sort fields'
  }
});

export type WeekQuery = Static<typeof weekQuerySchema>;

// Week Range Query Schema for GET /weeks/range
export const weekRangeQuerySchema = Type.Object({
  startDate: Type.String({ 
    format: 'date-time',
    errorMessage: 'Start date is required and must be a valid date'
  }),
  endDate: Type.String({ 
    format: 'date-time',
    errorMessage: 'End date is required and must be a valid date'
  })
}, {
  additionalProperties: false,
  errorMessage: {
    additionalProperties: 'Range query only allows: startDate and endDate fields'
  }
});

export type WeekRangeQuery = Static<typeof weekRangeQuerySchema>;

// Compile all validators
export const weekCreateValidator = ajv.compile(weekCreateSchema);
export const weekUpdateValidator = ajv.compile(weekUpdateSchema);
export const weekQueryValidator = ajv.compile(weekQuerySchema);
export const weekRangeQueryValidator = ajv.compile(weekRangeQuerySchema); 