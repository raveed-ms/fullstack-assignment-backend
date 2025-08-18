import { Type, Static } from '@sinclair/typebox';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import ajvErrors from 'ajv-errors';
import { TeePosition, Weather, EventStatus } from '../types/event';

const ajv = new Ajv({ 
  allErrors: true, 
  removeAdditional: false, 
  useDefaults: false,
  coerceTypes: true // Enable type coercion for query parameters
});
addFormats(ajv);
ajvErrors(ajv);

// Hole Schema for event holes
export const holeSchema = Type.Object({
  courseId: Type.Number({ 
    minimum: 1,
    errorMessage: 'Course ID must be a positive number'
  }),
  holeNumber: Type.Number({ 
    minimum: 1,
    maximum: 18,
    errorMessage: 'Hole number must be between 1 and 18'
  }),
  windSpeed: Type.Number({ 
    minimum: 0,
    maximum: 100,
    errorMessage: 'Wind speed must be between 0 and 100'
  }),
  teePosition: Type.Enum(TeePosition, { 
    errorMessage: 'Tee position must be FRONT, MIDDLE, or BACK'
  }),
  weather: Type.Enum(Weather, { 
    errorMessage: 'Weather must be one of: SUNNY, CLOUDY, RAINY, WINDY, FOGGY, CLEAR, PARTLY_CLOUDY, OVERCAST'
  }),
  needleSpeed: Type.Number({ 
    minimum: 0,
    maximum: 100,
    errorMessage: 'Needle speed must be between 0 and 100'
  })
}, {
  additionalProperties: false,
  errorMessage: {
    additionalProperties: 'Hole only allows: courseId, holeNumber, windSpeed, teePosition, weather, and needleSpeed fields'
  }
});

export type Hole = Static<typeof holeSchema>;

// Event Create Schema for POST /events
export const eventCreateSchema = Type.Object({
  name: Type.String({ 
    minLength: 1, 
    maxLength: 100,
    errorMessage: 'Event name must be 1-100 characters'
  }),
  description: Type.Optional(Type.String({ 
    maxLength: 500,
    errorMessage: 'Description must be 500 characters or less'
  })),
  holes: Type.Array(holeSchema, { 
    minItems: 1,
    maxItems: 100,
    errorMessage: 'Event must have 1-100 holes'
  }),
  numberOfParticipants: Type.Number({ 
    minimum: 1,
    maximum: 10,
    errorMessage: 'Number of participants must be between 1 and 10'
  }),
  entryFees: Type.Number({ 
    minimum: 0,
    maximum: 10000,
    errorMessage: 'Entry fees must be between 0 and 10000'
  }),
  startDate: Type.Optional(Type.String({ 
    format: 'date-time',
    errorMessage: 'Start date must be a valid date'
  })),
  endDate: Type.Optional(Type.String({ 
    format: 'date-time',
    errorMessage: 'End date must be a valid date'
  }))
}, {
  additionalProperties: false,
  errorMessage: {
    additionalProperties: 'Event creation only allows: name, description, holes, startDate, and endDate fields'
  }
});

export type EventCreate = Static<typeof eventCreateSchema>;

// Event Update Schema for PATCH /events/:id
export const eventUpdateSchema = Type.Object({
  name: Type.Optional(Type.String({ 
    minLength: 1, 
    maxLength: 100,
    errorMessage: 'Event name must be 1-100 characters'
  })),
  description: Type.Optional(Type.String({ 
    maxLength: 500,
    errorMessage: 'Description must be 500 characters or less'
  })),
  holes: Type.Optional(Type.Array(holeSchema, { 
    minItems: 1,
    maxItems: 100,
    errorMessage: 'Event must have 1-100 holes'
  })),
  numberOfParticipants: Type.Optional(Type.Number({ 
    minimum: 1,
    maximum: 10,
    errorMessage: 'Number of participants must be between 1 and 10'
  })),
  entryFees: Type.Optional(Type.Number({ 
    minimum: 0,
    maximum: 10000,
    errorMessage: 'Entry fees must be between 0 and 10000'
  })),
  startDate: Type.Optional(Type.String({ 
    format: 'date-time',
    errorMessage: 'Start date must be a valid date'
  })),
  endDate: Type.Optional(Type.String({ 
    format: 'date-time',
    errorMessage: 'End date must be a valid date'
  })),
  status: Type.Optional(Type.Enum(EventStatus, {
    errorMessage: 'Status must be DRAFT, PUBLISHED, or ARCHIVED'
  }))
}, {
  additionalProperties: false,
  minProperties: 1,
  errorMessage: {
    minProperties: 'At least one field must be provided for update',
    additionalProperties: 'Only name, description, holes, numberOfParticipants, entryFees, startDate, endDate, and status fields are allowed'
  }
});

export type EventUpdate = Static<typeof eventUpdateSchema>;

// Event Query Schema for GET /events
export const eventQuerySchema = Type.Object({
  status: Type.Optional(Type.Enum(EventStatus, {
    errorMessage: 'Status must be DRAFT, PUBLISHED, or ARCHIVED'
  })),
  startDateFrom: Type.Optional(Type.String({ 
    format: 'date-time',
    errorMessage: 'Start date from must be a valid date'
  })),
  startDateTo: Type.Optional(Type.String({ 
    format: 'date-time',
    errorMessage: 'Start date to must be a valid date'
  })),
  endDateFrom: Type.Optional(Type.String({ 
    format: 'date-time',
    errorMessage: 'End date from must be a valid date'
  })),
  endDateTo: Type.Optional(Type.String({ 
    format: 'date-time',
    errorMessage: 'End date to must be a valid date'
  })),
  searchName: Type.Optional(Type.String({ 
    minLength: 1,
    maxLength: 100,
    errorMessage: 'Name search term must be 1-100 characters'
  })),
  searchDescription: Type.Optional(Type.String({ 
    minLength: 1,
    maxLength: 100,
    errorMessage: 'Description search term must be 1-100 characters'
  })),
  limit: Type.Optional(Type.Number({ 
    minimum: 1, 
    maximum: 100,
    default: 20,
    errorMessage: 'Limit must be between 1 and 100'
  })),
  skip: Type.Optional(Type.Number({ 
    minimum: 0,
    errorMessage: 'Skip must be 0 or greater'
  })),
  sort: Type.Optional(Type.Object({
    field: Type.Union([
      Type.Literal('id'),
      Type.Literal('name'),
      Type.Literal('status'),
      Type.Literal('start_date'),
      Type.Literal('end_date'),
      Type.Literal('number_of_participants'),
      Type.Literal('entry_fees'),
      Type.Literal('created_at'),
      Type.Literal('updated_at')
    ], {
      errorMessage: 'Sort field must be one of: id, name, status, start_date, end_date, number_of_participants, entry_fees, created_at, updated_at'
    }),
    order: Type.Union([
      Type.Literal('asc'),
      Type.Literal('desc')
    ], {
      errorMessage: 'Sort order must be asc or desc'
    })
  }, {
    additionalProperties: false
  })),
  select: Type.Optional(Type.Array(Type.String(), { 
    minItems: 1,
    maxItems: 20,
    errorMessage: 'Select must have 1-20 fields'
  }))
}, {
  additionalProperties: false
});

export type EventQuery = Static<typeof eventQuerySchema>;

// Compile all validators
export const eventCreateValidator = ajv.compile(eventCreateSchema);
export const eventUpdateValidator = ajv.compile(eventUpdateSchema);
export const eventQueryValidator = ajv.compile(eventQuerySchema); 