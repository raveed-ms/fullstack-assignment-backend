import { Router } from 'express';
import { SeasonController, SeasonService, knexSeasonRepo, seasonCreateValidator, seasonUpdateValidator, seasonQueryValidator } from '../modules/seasons';
import { ChangelogService, KnexChangelogRepo } from '../modules/changelogs';
import { authenticateJWT, requireAdmin, validate, validateQuery, asyncHandler } from '../shared';
import { createCmsDb } from '../shared/config/database';
import { knexWeekRepo } from '../modules/weeks';
import { knexBucketRepo, BucketService } from '../modules/buckets';

const knex = createCmsDb();
const seasonRepo = knexSeasonRepo(knex);
const weekRepo = knexWeekRepo(knex);
const bucketRepo = knexBucketRepo(knex);
const changelogRepo = new KnexChangelogRepo(knex);
const changelogService = new ChangelogService(changelogRepo);
const bucketService = new BucketService(bucketRepo, changelogService);
const seasonService = new SeasonService(seasonRepo, weekRepo, bucketRepo, changelogService, bucketService);
const seasonController = new SeasonController(seasonService);

export default function registerSeasonRoutes(): Router {
  const router = Router();

  // List seasons with filtering and pagination
  router.get('/seasons', 
    authenticateJWT(), 
    validateQuery(seasonQueryValidator),
    asyncHandler((req: any, res: any) => seasonController.list(req, res))
  );

  // Get seasons count - MUST come before /seasons/:id
  router.get('/seasons/count', 
    authenticateJWT(), 
    asyncHandler((req: any, res: any) => seasonController.count(req, res))
  );

  // Get seasons within date range - MUST come before /seasons/:id
  router.get('/seasons/range', 
    authenticateJWT(), 
    asyncHandler((req: any, res: any) => seasonController.getSeasonsInRange(req, res))
  );

  // Get active (published) seasons - MUST come before /seasons/:id
  router.get('/seasons/active', 
    authenticateJWT(), 
    asyncHandler((req: any, res: any) => seasonController.getActiveSeasons(req, res))
  );

  // Get draft seasons - MUST come before /seasons/:id
  router.get('/seasons/draft', 
    authenticateJWT(), 
    asyncHandler((req: any, res: any) => seasonController.getDraftSeasons(req, res))
  );

  // Validate season for publishing - MUST come before /seasons/:id
  router.get('/seasons/:id/validate-publish', 
    authenticateJWT(),
    requireAdmin(),
    asyncHandler((req: any, res: any) => seasonController.validatePublish(req, res))
  );

  // Get single season by ID - MUST come after specific routes
  router.get('/seasons/:id', 
    authenticateJWT(), 
    asyncHandler((req: any, res: any) => seasonController.get(req, res))
  );

  // Create new season (admin only)
  router.post('/seasons', 
    authenticateJWT(),
    requireAdmin(),
    validate(seasonCreateValidator),
    asyncHandler((req: any, res: any) => seasonController.create(req, res))
  );

  // Update season (admin only)
  router.patch('/seasons/:id', 
    authenticateJWT(),
    requireAdmin(),
    validate(seasonUpdateValidator),
    asyncHandler((req: any, res: any) => seasonController.update(req, res))
  );

  // Publish season (admin only)
  router.post('/seasons/:id/publish', 
    authenticateJWT(),
    requireAdmin(),
    asyncHandler((req: any, res: any) => seasonController.publish(req, res))
  );

  // Delete season (admin only)
  router.delete('/seasons/:id', 
    authenticateJWT(),
    requireAdmin(),
    asyncHandler((req: any, res: any) => seasonController.remove(req, res))
  );

  return router;
} 