// Users module exports - types only to avoid circular dependencies
export * from './types/user';

// Export specific items from other files
export { AuthorizationService } from './services/authorization.service';
export { AuthController } from './controllers/auth.controller';
export { UsersController } from './controllers/users.controller';
export { UserRepo } from './repos/user.repo';
export { knexUserRepo } from './repos/user.repo.knex';
export { 
  userRegistrationValidator, 
  loginValidator, 
  userUpdateValidator,
  userQueryValidator,
  userRegistrationSchema, 
  loginSchema,
  userUpdateSchema,
  userQuerySchema,
  UserUpdate,
  UserQuery
} from './validators/userValidators'; 