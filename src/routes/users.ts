import { Router } from 'express';
import { UsersController, AuthController, knexUserRepo, userRegistrationValidator, loginValidator, userUpdateValidator, userQueryValidator } from '../modules/users';
import { authenticateJWT, requireAdmin, validate, validateQuery, asyncHandler } from '../shared';
import { createCmsDb } from '../shared/config/database';

const knex = createCmsDb();
const repo = knexUserRepo(knex);
const usersController = new UsersController(repo);
const authController = new AuthController(repo);

export default function registerUserRoutes(): Router {
  const router = Router();

  /* Authentication */
  router.post('/authentication', validate(loginValidator), asyncHandler((req: any, res: any) => authController.login(req, res)));
  router.get('/authentication', authenticateJWT(), asyncHandler((req: any, res: any) => authController.getCurrent(req, res)));

  /* Users */
  // Only admin can create users (except first user for setup)
  router.post('/users', 
    async (req, res, next) => {
      // Check if any users exist
      const users = await repo.find({ $limit: 1 });
      if (users.length > 0) {
        // If users exist, require admin role
        return authenticateJWT()(req, res, () => 
          requireAdmin()(req, res, next)
        );
      }
      next(); // Allow first user creation without auth
    },
    validate(userRegistrationValidator), 
    asyncHandler((req: any, res: any) => usersController.create(req, res))
  );

  router.get('/users', 
    authenticateJWT(), 
    validateQuery(userQueryValidator), // Fix: Use validateQuery for query parameters
    asyncHandler((req: any, res: any) => usersController.list(req, res))
  );
  
  router.get('/users/:id', authenticateJWT(), asyncHandler((req: any, res: any) => usersController.get(req, res)));
  
  router.patch('/users/:id', 
    authenticateJWT(),
    validate(userUpdateValidator), // Add request body validation
    asyncHandler((req: any, res: any) => usersController.patch(req, res))
  );
  
  router.delete('/users/:id', authenticateJWT(), asyncHandler((req: any, res: any) => usersController.remove(req, res)));

  return router;
}