import { Router } from 'express';
import { WeekController, WeekService, knexWeekRepo, weekCreateValidator, weekUpdateValidator, weekQueryValidator, weekRangeQueryValidator } from '../modules/weeks';
import { authenticateJWT, requireAdmin, asyncHandler, validate, validateQuery } from '../shared';
import { createCmsDb } from '../shared/config/database';

const cmsDb = createCmsDb();
const weekRepo = knexWeekRepo(cmsDb);
const weekService = new WeekService(weekRepo);
const weekController = new WeekController(weekService);

export default function registerWeekRoutes(): Router {
  const router = Router();

  // List all weeks with filtering and pagination
  router.get('/weeks', 
    authenticateJWT(), 
    validateQuery(weekQueryValidator),
    asyncHandler((req: any, res: any) => weekController.list(req, res))
  );

  // Get week count - MUST come before /weeks/:id
  router.get('/weeks/count', 
    authenticateJWT(), 
    asyncHandler((req: any, res: any) => weekController.count(req, res))
  );

  // Get weeks within date range - MUST come before /weeks/:id
  router.get('/weeks/range', 
    authenticateJWT(), 
    validateQuery(weekRangeQueryValidator),
    asyncHandler((req: any, res: any) => weekController.getWeeksInRange(req, res))
  );

  // Get week by ID - MUST come after specific routes
  router.get('/weeks/:id', 
    authenticateJWT(), 
    asyncHandler((req: any, res: any) => weekController.get(req, res))
  );

  // Create new week (admin only)
  router.post('/weeks', 
    authenticateJWT(),
    requireAdmin(),
    validate(weekCreateValidator),
    asyncHandler((req: any, res: any) => weekController.create(req, res))
  );

  // Update week (admin only)
  router.patch('/weeks/:id', 
    authenticateJWT(),
    requireAdmin(),
    validate(weekUpdateValidator),
    asyncHandler((req: any, res: any) => weekController.update(req, res))
  );

  // Delete week (admin only)
  router.delete('/weeks/:id', 
    authenticateJWT(),
    requireAdmin(),
    asyncHandler((req: any, res: any) => weekController.delete(req, res))
  );

  // Get weeks by season ID
  router.get('/seasons/:seasonId/weeks', 
    authenticateJWT(), 
    asyncHandler((req: any, res: any) => weekController.getWeeksBySeason(req, res))
  );

  // Get week by season ID and week number
  router.get('/seasons/:seasonId/weeks/:weekNumber', 
    authenticateJWT(), 
    asyncHandler((req: any, res: any) => weekController.getWeekBySeasonAndNumber(req, res))
  );

  return router;
} 