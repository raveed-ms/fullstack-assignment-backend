import { Router } from 'express';
import { EventController, EventService, knexEventRepo, eventCreateValidator, eventUpdateValidator, eventQueryValidator } from '../modules/events';
import { ChangelogService, KnexChangelogRepo } from '../modules/changelogs';
import { authenticateJWT, requireAdmin, validate, validateQuery, asyncHandler } from '../shared';
import { createCmsDb } from '../shared/config/database';

const knex = createCmsDb();
const eventRepo = knexEventRepo(knex);
const changelogRepo = new KnexChangelogRepo(knex);
const changelogService = new ChangelogService(changelogRepo);
const eventService = new EventService(eventRepo, changelogService);
const eventsController = new EventController(eventService);

export default function registerEventRoutes(): Router {
  const router = Router();

  // List events with filtering and pagination
  router.get('/events', 
    authenticateJWT(), 
    validateQuery(eventQueryValidator),
    asyncHandler((req: any, res: any) => eventsController.list(req, res))
  );

  // Get events count
  router.get('/events/count', 
    authenticateJWT(), 
    asyncHandler((req: any, res: any) => eventsController.count(req, res))
  );

  // Get published events (for public viewing)
  router.get('/events/published', 
    authenticateJWT(), 
    asyncHandler((req: any, res: any) => eventsController.getPublished(req, res))
  );

  // Get draft events (for mods and admins)
  router.get('/events/drafts', 
    authenticateJWT(), 
    asyncHandler((req: any, res: any) => eventsController.getDrafts(req, res))
  );

  // Get single event by ID
  router.get('/events/:id', 
    authenticateJWT(), 
    asyncHandler((req: any, res: any) => eventsController.get(req, res))
  );

  // Create new event (mods and admins only)
  router.post('/events', 
    authenticateJWT(),
    validate(eventCreateValidator),
    asyncHandler((req: any, res: any) => eventsController.create(req, res))
  );

  // Update event (mods and admins only)
  router.patch('/events/:id', 
    authenticateJWT(),
    validate(eventUpdateValidator),
    asyncHandler((req: any, res: any) => eventsController.update(req, res))
  );

  // Publish event (admin only)
  router.post('/events/:id/publish', 
    authenticateJWT(),
    requireAdmin(),
    asyncHandler((req: any, res: any) => eventsController.publish(req, res))
  );

  // Archive event (admin only)
  router.post('/events/:id/archive', 
    authenticateJWT(),
    requireAdmin(),
    asyncHandler((req: any, res: any) => eventsController.archive(req, res))
  );

  // Delete event (admin only)
  router.delete('/events/:id', 
    authenticateJWT(),
    requireAdmin(),
    asyncHandler((req: any, res: any) => eventsController.remove(req, res))
  );

  return router;
} 