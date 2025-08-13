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

export const userRegistrationSchema = Type.Object({
  email: Type.String({ format: 'email', errorMessage: 'Please provide a valid email address' }),
  password: Type.String({ minLength: 6, errorMessage: 'Password must be at least 6 characters long' }),
  name: Type.String({ minLength: 2, errorMessage: 'Name must be at least 2 characters long' })
}, {
  additionalProperties: false,
  errorMessage: {
    additionalProperties: 'Registration only allows: email, password, and name fields'
  }
});

export type UserRegistration = Static<typeof userRegistrationSchema>;

export const loginSchema = Type.Object({
  strategy: Type.Literal('local'),
  email: Type.String({ format: 'email', errorMessage: 'Please provide a valid email address' }),
  password: Type.String({ minLength: 1, errorMessage: 'Password is required' })
}, {
  additionalProperties: false,
  errorMessage: { additionalProperties: 'Login only allows: strategy, email, and password fields' }
});

export type LoginData = Static<typeof loginSchema>;

// User Update Schema for PATCH /users/:id
export const userUpdateSchema = Type.Object({
  name: Type.Optional(Type.String({ 
    minLength: 2, 
    maxLength: 100,
    pattern: '^[a-zA-Z\\s]+$',
    errorMessage: 'Name must be 2-100 characters, letters and spaces only'
  })),
  email: Type.Optional(Type.String({ 
    format: 'email',
    errorMessage: 'Please provide a valid email address'
  })),
  password: Type.Optional(Type.String({ 
    minLength: 6,
    maxLength: 128,
    pattern: '^[^\\s]+$',
    errorMessage: 'Password must be 6-128 characters with no spaces'
  })),
  currentPassword: Type.Optional(Type.String({ 
    minLength: 1,
    errorMessage: 'Current password is required when changing password'
  })),
  role: Type.Optional(Type.Union([
    Type.Literal('user'),
    Type.Literal('moderator'),
    Type.Literal('admin')
  ], {
    errorMessage: 'Role must be user, moderator, or admin'
  })),
  blacklisted: Type.Optional(Type.Boolean({
    errorMessage: 'Blacklisted must be true or false'
  }))
}, {
  additionalProperties: false,
  minProperties: 1,
  errorMessage: {
    minProperties: 'At least one field must be provided for update',
    additionalProperties: 'Only name, email, password, currentPassword, role, and blacklisted fields are allowed'
  }
});

export type UserUpdate = Static<typeof userUpdateSchema>;

// User Query Schema for GET /users
export const userQuerySchema = Type.Object({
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
  searchName: Type.Optional(Type.String({ 
    minLength: 1,
    maxLength: 50,
    errorMessage: 'Name search term must be 1-50 characters'
  })),
  searchEmail: Type.Optional(Type.String({ 
    minLength: 1,
    maxLength: 50,
    errorMessage: 'Email search term must be 1-50 characters'
  })),
  searchId: Type.Optional(Type.String({ 
    minLength: 1,
    maxLength: 10,
    errorMessage: 'ID search term must be 1-10 characters'
  })),
  role: Type.Optional(Type.Union([
    Type.Literal('user'),
    Type.Literal('moderator'),
    Type.Literal('admin')
  ], {
    errorMessage: 'Role must be user, moderator, or admin'
  })),
  blacklisted: Type.Optional(Type.Boolean({
    errorMessage: 'Blacklisted must be true or false'
  })),
  sort: Type.Optional(Type.Object({
    field: Type.Union([
      Type.Literal('name'),
      Type.Literal('email'),
      Type.Literal('role'),
      Type.Literal('created_at'),
      Type.Literal('updated_at')
    ]),
    order: Type.Union([
      Type.Literal('asc'),
      Type.Literal('desc')
    ])
  }))
}, {
  additionalProperties: false
});

export type UserQuery = Static<typeof userQuerySchema>;

// Compile all validators
export const userRegistrationValidator = ajv.compile(userRegistrationSchema);
export const loginValidator = ajv.compile(loginSchema);
export const userUpdateValidator = ajv.compile(userUpdateSchema);
export const userQueryValidator = ajv.compile(userQuerySchema);
