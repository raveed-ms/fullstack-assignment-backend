import { Router } from 'express';
import { BucketController, BucketService, knexBucketRepo, bucketCreateValidator, bucketUpdateValidator, bucketQueryValidator } from '../modules/buckets';
import { ChangelogService, KnexChangelogRepo } from '../modules/changelogs';
import { authenticateJWT, requireAdmin, validate, validateQuery, asyncHandler } from '../shared';
import { createCmsDb } from '../shared/config/database';

const knex = createCmsDb();
const bucketRepo = knexBucketRepo(knex);
const changelogRepo = new KnexChangelogRepo(knex);
const changelogService = new ChangelogService(changelogRepo);
const bucketService = new BucketService(bucketRepo, changelogService);
const bucketController = new BucketController(bucketService);

export default function registerBucketRoutes(): Router {
  const router = Router();

  // List buckets with filtering and pagination
  router.get('/buckets', 
    authenticateJWT(),
    validateQuery(bucketQueryValidator),
    asyncHandler((req: any, res: any) => bucketController.list(req, res))
  );

  // Get buckets count
  router.get('/buckets/count', 
    authenticateJWT(),
    validateQuery(bucketQueryValidator),
    asyncHandler((req: any, res: any) => bucketController.count(req, res))
  );

  // Get buckets by season
  router.get('/buckets/season/:seasonId', 
    authenticateJWT(), 
    asyncHandler((req: any, res: any) => bucketController.getBySeason(req, res))
  );

  // Get buckets by week
  router.get('/buckets/week/:weekId', 
    authenticateJWT(), 
    asyncHandler((req: any, res: any) => bucketController.getByWeek(req, res))
  );

  // Get buckets by event
  router.get('/buckets/event/:eventId', 
    authenticateJWT(), 
    asyncHandler((req: any, res: any) => bucketController.getByEvent(req, res))
  );

  // Get buckets by season and week
  router.get('/buckets/season/:seasonId/week/:weekId', 
    authenticateJWT(), 
    asyncHandler((req: any, res: any) => bucketController.getBySeasonAndWeek(req, res))
  );

  // Get single bucket by ID
  router.get('/buckets/:id', 
    authenticateJWT(), 
    asyncHandler((req: any, res: any) => bucketController.get(req, res))
  );

  // Create new bucket (admin only)
  router.post('/buckets', 
    authenticateJWT(),
    requireAdmin(),
    validate(bucketCreateValidator),
    asyncHandler((req: any, res: any) => bucketController.create(req, res))
  );

  // Update bucket (admin only)
  router.patch('/buckets/:id', 
    authenticateJWT(),
    requireAdmin(),
    validate(bucketUpdateValidator),
    asyncHandler((req: any, res: any) => bucketController.update(req, res))
  );

  // Delete bucket (admin only)
  router.delete('/buckets/:id', 
    authenticateJWT(),
    requireAdmin(),
    asyncHandler((req: any, res: any) => bucketController.remove(req, res))
  );

  return router;
} 