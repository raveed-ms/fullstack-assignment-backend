import { Type, Static } from '@sinclair/typebox';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import ajvErrors from 'ajv-errors';
import { EntityType } from '../types/changelog';

const ajv = new Ajv({ 
  allErrors: true, 
  removeAdditional: false, 
  useDefaults: false,
  coerceTypes: true // Enable type coercion for query parameters
});
addFormats(ajv);
ajvErrors(ajv);

// Field Change Schema for change summary
export const fieldChangeSchema = Type.Object({
  from: Type.Any({ 
    errorMessage: 'Previous value is required'
  }),
  to: Type.Any({ 
    errorMessage: 'New value is required'
  })
}, {
  additionalProperties: false,
  errorMessage: {
    additionalProperties: 'Field change only allows: from and to fields'
  }
});

export type FieldChange = Static<typeof fieldChangeSchema>;

// Changes Summary Schema for change summary
export const changesSummarySchema = Type.Object({
  added: Type.Record(Type.String(), Type.Any(), { 
    errorMessage: 'Added fields must be a valid object'
  }),
  removed: Type.Record(Type.String(), Type.Any(), { 
    errorMessage: 'Removed fields must be a valid object'
  }),
  modified: Type.Record(Type.String(), fieldChangeSchema, { 
    errorMessage: 'Modified fields must be a valid object with field changes'
  })
}, {
  additionalProperties: false,
  errorMessage: {
    additionalProperties: 'Changes summary only allows: added, removed, and modified fields'
  }
});

export type ChangesSummary = Static<typeof changesSummarySchema>;

// Changelog Create Schema for POST /changelogs
export const changelogCreateSchema = Type.Object({
  entityId: Type.Number({ 
    minimum: 1,
    errorMessage: 'Entity ID must be a positive number'
  }),
  entityType: Type.Enum(EntityType, { 
    errorMessage: 'Entity type must be EVENT or SEASON'
  }),
  modifiedBy: Type.Number({ 
    minimum: 1,
    errorMessage: 'Modified by user ID must be a positive number'
  }),
  changeReason: Type.String({ 
    minLength: 1,
    maxLength: 500,
    errorMessage: 'Change reason must be 1-500 characters'
  }),
  previousState: Type.Any({ 
    errorMessage: 'Previous state is required'
  }),
  newState: Type.Any({ 
    errorMessage: 'New state is required'
  }),
  changeSummary: Type.Optional(changesSummarySchema) // Optional as it will be computed by service
}, {
  additionalProperties: false,
  errorMessage: {
    additionalProperties: 'Changelog creation only allows: entityId, entityType, modifiedBy, changeReason, previousState, newState, and changeSummary fields'
  }
});

export type ChangelogCreate = Static<typeof changelogCreateSchema>;

// Changelog Update Schema for PATCH /changelogs/:id
export const changelogUpdateSchema = Type.Object({
  changeReason: Type.Optional(Type.String({ 
    minLength: 1,
    maxLength: 500,
    errorMessage: 'Change reason must be 1-500 characters'
  })),
  changeSummary: Type.Optional(changesSummarySchema)
}, {
  additionalProperties: false,
  errorMessage: {
    additionalProperties: 'Changelog update only allows: changeReason and changeSummary fields'
  }
});

export type ChangelogUpdate = Static<typeof changelogUpdateSchema>;

// Changelog Query Schema for GET /changelogs
export const changelogQuerySchema = Type.Object({
  entityId: Type.Optional(Type.Number({ 
    minimum: 1,
    errorMessage: 'Entity ID must be a positive number'
  })),
  entityType: Type.Optional(Type.Enum(EntityType, { 
    errorMessage: 'Entity type must be EVENT or SEASON'
  })),
  modifiedBy: Type.Optional(Type.Number({ 
    minimum: 1,
    errorMessage: 'Modified by user ID must be a positive number'
  })),
  startDate: Type.Optional(Type.String({ 
    format: 'date-time',
    errorMessage: 'Start date must be a valid date'
  })),
  endDate: Type.Optional(Type.String({ 
    format: 'date-time',
    errorMessage: 'End date must be a valid date'
  })),
  limit: Type.Optional(Type.Number({ 
    minimum: 1,
    maximum: 100,
    errorMessage: 'Limit must be between 1 and 100'
  })),
  offset: Type.Optional(Type.Number({ 
    minimum: 0,
    errorMessage: 'Offset must be 0 or greater'
  })),
  orderBy: Type.Optional(Type.Union([
    Type.Literal('createdAt'),
    Type.Literal('modifiedAt')
  ], { 
    errorMessage: 'Order by must be createdAt or modifiedAt'
  })),
  order: Type.Optional(Type.Union([
    Type.Literal('asc'),
    Type.Literal('desc')
  ], { 
    errorMessage: 'Order must be asc or desc'
  }))
}, {
  additionalProperties: false,
  errorMessage: {
    additionalProperties: 'Changelog query only allows: entityId, entityType, modifiedBy, startDate, endDate, limit, offset, orderBy, and order fields'
  }
});

export type ChangelogQuery = Static<typeof changelogQuerySchema>;

// Entity History Query Schema for GET /entities/:entityId/:entityType/history
export const entityHistoryQuerySchema = Type.Object({
  limit: Type.Optional(Type.Number({ 
    minimum: 1,
    maximum: 100,
    errorMessage: 'Limit must be between 1 and 100'
  })),
  offset: Type.Optional(Type.Number({ 
    minimum: 0,
    errorMessage: 'Offset must be 0 or greater'
  })),
  orderBy: Type.Optional(Type.Union([
    Type.Literal('createdAt'),
    Type.Literal('modifiedAt')
  ], { 
    errorMessage: 'Order by must be createdAt or modifiedAt'
  })),
  order: Type.Optional(Type.Union([
    Type.Literal('asc'),
    Type.Literal('desc')
  ], { 
    errorMessage: 'Order must be asc or desc'
  }))
}, {
  additionalProperties: false,
  errorMessage: {
    additionalProperties: 'Entity history query only allows: limit, offset, orderBy, and order fields'
  }
});

export type EntityHistoryQuery = Static<typeof entityHistoryQuerySchema>;

// User History Query Schema for GET /users/:userId/history
export const userHistoryQuerySchema = Type.Object({
  limit: Type.Optional(Type.Number({ 
    minimum: 1,
    maximum: 100,
    errorMessage: 'Limit must be between 1 and 100'
  })),
  offset: Type.Optional(Type.Number({ 
    minimum: 0,
    errorMessage: 'Offset must be 0 or greater'
  })),
  orderBy: Type.Optional(Type.Union([
    Type.Literal('createdAt'),
    Type.Literal('modifiedAt')
  ], { 
    errorMessage: 'Order by must be createdAt or modifiedAt'
  })),
  order: Type.Optional(Type.Union([
    Type.Literal('asc'),
    Type.Literal('desc')
  ], { 
    errorMessage: 'Order must be asc or desc'
  }))
}, {
  additionalProperties: false,
  errorMessage: {
    additionalProperties: 'User history query only allows: limit, offset, orderBy, and order fields'
  }
});

export type UserHistoryQuery = Static<typeof userHistoryQuerySchema>;

// Date Range Query Schema for GET /changelogs/date-range
export const dateRangeQuerySchema = Type.Object({
  startDate: Type.String({ 
    format: 'date-time',
    errorMessage: 'Start date is required and must be a valid date'
  }),
  endDate: Type.String({ 
    format: 'date-time',
    errorMessage: 'End date is required and must be a valid date'
  }),
  entityType: Type.Optional(Type.Enum(EntityType, { 
    errorMessage: 'Entity type must be EVENT or SEASON'
  })),
  modifiedBy: Type.Optional(Type.Number({ 
    minimum: 1,
    errorMessage: 'Modified by user ID must be a positive number'
  })),
  limit: Type.Optional(Type.Number({ 
    minimum: 1,
    maximum: 100,
    errorMessage: 'Limit must be between 1 and 100'
  })),
  offset: Type.Optional(Type.Number({ 
    minimum: 0,
    errorMessage: 'Offset must be 0 or greater'
  })),
  orderBy: Type.Optional(Type.Union([
    Type.Literal('createdAt'),
    Type.Literal('modifiedAt')
  ], { 
    errorMessage: 'Order by must be createdAt or modifiedAt'
  })),
  order: Type.Optional(Type.Union([
    Type.Literal('asc'),
    Type.Literal('desc')
  ], { 
    errorMessage: 'Order must be asc or desc'
  }))
}, {
  additionalProperties: false,
  errorMessage: {
    additionalProperties: 'Date range query only allows: startDate, endDate, entityType, modifiedBy, limit, offset, orderBy, and order fields'
  }
});

export type DateRangeQuery = Static<typeof dateRangeQuerySchema>;

// Compile validators
export const changelogCreateValidator = ajv.compile(changelogCreateSchema);
export const changelogUpdateValidator = ajv.compile(changelogUpdateSchema);
export const changelogQueryValidator = ajv.compile(changelogQuerySchema);
export const entityHistoryQueryValidator = ajv.compile(entityHistoryQuerySchema);
export const userHistoryQueryValidator = ajv.compile(userHistoryQuerySchema);
export const dateRangeQueryValidator = ajv.compile(dateRangeQuerySchema); 