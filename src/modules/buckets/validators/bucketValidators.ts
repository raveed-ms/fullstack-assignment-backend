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

// Range Schema for persona rule ranges (min, max)
export const rangeSchema = Type.Object({
  min: Type.Optional(Type.Number({ 
    minimum: 0,
    errorMessage: 'Range min value must be a non-negative number'
  })),
  max: Type.Optional(Type.Number({ 
    minimum: 0,
    errorMessage: 'Range max value must be a non-negative number'
  }))
}, {
  additionalProperties: false,
  errorMessage: {
    additionalProperties: 'Range only allows: min and max fields'
  }
});

export type Range = Static<typeof rangeSchema>;

// Persona Rules Schema for bucket persona configuration
export const personaRulesSchema = Type.Object({
  level: Type.Optional(rangeSchema),
  mmr: Type.Optional(rangeSchema),
  spending: Type.Optional(rangeSchema)
}, {
  additionalProperties: false,
  errorMessage: {
    additionalProperties: 'Persona rules only allows: level, mmr, and spending fields'
  }
});

export type PersonaRules = Static<typeof personaRulesSchema>;

// Bucket Create Schema for POST /buckets
export const bucketCreateSchema = Type.Object({
  seasonId: Type.Number({ 
    minimum: 1,
    errorMessage: 'Season ID must be a positive number'
  }),
  weekId: Type.Number({ 
    minimum: 1,
    errorMessage: 'Week ID must be a positive number'
  }),
  name: Type.String({ 
    minLength: 1, 
    maxLength: 100,
    errorMessage: 'Bucket name must be 1-100 characters'
  }),
  description: Type.Optional(Type.String({ 
    maxLength: 500,
    errorMessage: 'Description must be 500 characters or less'
  })),
  personaRules: personaRulesSchema,
  priority: Type.Number({ 
    minimum: 1,
    maximum: 100,
    errorMessage: 'Priority must be between 1 and 100'
  }),
  eventId: Type.Optional(Type.Number({ 
    minimum: 1,
    errorMessage: 'Event ID must be a positive number'
  }))
}, {
  additionalProperties: false,
  errorMessage: {
    additionalProperties: 'Bucket creation only allows: seasonId, weekId, name, description, personaRules, priority, and eventId fields'
  }
});

export type BucketCreate = Static<typeof bucketCreateSchema>;

// Bucket Update Schema for PATCH /buckets/:id
export const bucketUpdateSchema = Type.Object({
  seasonId: Type.Optional(Type.Number({ 
    minimum: 1,
    errorMessage: 'Season ID must be a positive number'
  })),
  weekId: Type.Optional(Type.Number({ 
    minimum: 1,
    errorMessage: 'Week ID must be a positive number'
  })),
  name: Type.Optional(Type.String({ 
    minLength: 1, 
    maxLength: 100,
    errorMessage: 'Bucket name must be 1-100 characters'
  })),
  description: Type.Optional(Type.String({ 
    maxLength: 500,
    errorMessage: 'Description must be 500 characters or less'
  })),
  personaRules: Type.Optional(personaRulesSchema),
  priority: Type.Optional(Type.Number({ 
    minimum: 1,
    maximum: 100,
    errorMessage: 'Priority must be between 1 and 100'
  })),
  eventId: Type.Optional(Type.Number({ 
    minimum: 1,
    errorMessage: 'Event ID must be a positive number'
  }))
}, {
  additionalProperties: false,
  errorMessage: {
    additionalProperties: 'Bucket update only allows: seasonId, weekId, name, description, personaRules, priority, and eventId fields'
  }
});

export type BucketUpdate = Static<typeof bucketUpdateSchema>;

// Bucket Query Schema for GET /buckets
export const bucketQuerySchema = Type.Object({
  seasonId: Type.Optional(Type.Union([
    Type.Number({ minimum: 1 }),
    Type.Object({
      $gt: Type.Optional(Type.Number({ minimum: 1 })),
      $gte: Type.Optional(Type.Number({ minimum: 1 })),
      $lt: Type.Optional(Type.Number({ minimum: 1 })),
      $lte: Type.Optional(Type.Number({ minimum: 1 })),
      $between: Type.Optional(Type.Tuple([Type.Number({ minimum: 1 }), Type.Number({ minimum: 1 })])),
      $in: Type.Optional(Type.Array(Type.Number({ minimum: 1 }), { minItems: 1 }))
    }, {
      additionalProperties: false,
      minProperties: 1,
      errorMessage: 'Season ID range query must include at least one operator: $gt, $gte, $lt, $lte, $between, or $in'
    })
  ])),
  weekId: Type.Optional(Type.Union([
    Type.Number({ minimum: 1 }),
    Type.Object({
      $gt: Type.Optional(Type.Number({ minimum: 1 })),
      $gte: Type.Optional(Type.Number({ minimum: 1 })),
      $lt: Type.Optional(Type.Number({ minimum: 1 })),
      $lte: Type.Optional(Type.Number({ minimum: 1 })),
      $between: Type.Optional(Type.Tuple([Type.Number({ minimum: 1 }), Type.Number({ minimum: 1 })])),
      $in: Type.Optional(Type.Array(Type.Number({ minimum: 1 }), { minItems: 1 }))
    }, {
      additionalProperties: false,
      minProperties: 1,
      errorMessage: 'Week ID range query must include at least one operator: $gt, $gte, $lt, $lte, $between, or $in'
    })
  ])),
  eventId: Type.Optional(Type.Union([
    Type.Number({ minimum: 1 }),
    Type.Object({
      $gt: Type.Optional(Type.Number({ minimum: 1 })),
      $gte: Type.Optional(Type.Number({ minimum: 1 })),
      $lt: Type.Optional(Type.Number({ minimum: 1 })),
      $lte: Type.Optional(Type.Number({ minimum: 1 })),
      $between: Type.Optional(Type.Tuple([Type.Number({ minimum: 1 }), Type.Number({ minimum: 1 })])),
      $in: Type.Optional(Type.Array(Type.Number({ minimum: 1 }), { minItems: 1 }))
    }, {
      additionalProperties: false,
      minProperties: 1,
      errorMessage: 'Event ID range query must include at least one operator: $gt, $gte, $lt, $lte, $between, or $in'
    })
  ])),
  priority: Type.Optional(Type.Union([
    Type.Number({ minimum: 1, maximum: 100 }),
    Type.Object({
      $gt: Type.Optional(Type.Number({ minimum: 1, maximum: 100 })),
      $gte: Type.Optional(Type.Number({ minimum: 1, maximum: 100 })),
      $lt: Type.Optional(Type.Number({ minimum: 1, maximum: 100 })),
      $lte: Type.Optional(Type.Number({ minimum: 1, maximum: 100 })),
      $between: Type.Optional(Type.Tuple([Type.Number({ minimum: 1, maximum: 100 }), Type.Number({ minimum: 1, maximum: 100 })])),
      $in: Type.Optional(Type.Array(Type.Number({ minimum: 1, maximum: 100 }), { minItems: 1 }))
    }, {
      additionalProperties: false,
      minProperties: 1,
      errorMessage: 'Priority range query must include at least one operator: $gt, $gte, $lt, $lte, $between, or $in'
    })
  ])),
  searchName: Type.Optional(Type.String({ 
    minLength: 1,
    maxLength: 50,
    errorMessage: 'Search name must be 1-50 characters'
  })),
  searchDescription: Type.Optional(Type.String({ 
    minLength: 1,
    maxLength: 100,
    errorMessage: 'Search description must be 1-100 characters'
  })),
  limit: Type.Optional(Type.Number({ 
    minimum: 1, 
    maximum: 1000,
    errorMessage: 'Limit must be between 1 and 1000'
  })),
  skip: Type.Optional(Type.Number({ 
    minimum: 0,
    errorMessage: 'Skip must be a non-negative number'
  })),
  sort: Type.Optional(Type.Record(Type.String(), Type.Union([
    Type.Literal('asc'),
    Type.Literal('desc')
  ]))),
  select: Type.Optional(Type.Array(Type.String(), { minItems: 1 }))
}, {
  additionalProperties: false,
  errorMessage: {
    additionalProperties: 'Query only allows: seasonId, weekId, eventId, priority, searchName, searchDescription, limit, skip, sort, and select fields'
  }
});

export type BucketQuery = Static<typeof bucketQuerySchema>;

// Create Ajv validators
export const bucketCreateValidator = ajv.compile(bucketCreateSchema);
export const bucketUpdateValidator = ajv.compile(bucketUpdateSchema);
export const bucketQueryValidator = ajv.compile(bucketQuerySchema);

// Custom validation for persona rules (ensures at least one rule is defined)
export function validatePersonaRules(personaRules: any): boolean {
  if (!personaRules || typeof personaRules !== 'object') {
    return false;
  }

  // Check if at least one rule is defined
  const hasLevel = personaRules.level && (personaRules.level.min !== undefined || personaRules.level.max !== undefined);
  const hasMmr = personaRules.mmr && (personaRules.mmr.min !== undefined || personaRules.mmr.max !== undefined);
  const hasSpending = personaRules.spending && (personaRules.spending.min !== undefined || personaRules.spending.max !== undefined);

  return hasLevel || hasMmr || hasSpending;
}

// Custom validation for range values (ensures min <= max if both are provided)
export function validateRange(range: any): boolean {
  if (!range || typeof range !== 'object') {
    return false;
  }

  if (range.min !== undefined && range.max !== undefined) {
    return range.min <= range.max;
  }

  return true;
} 