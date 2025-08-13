import { Router, Request, Response } from 'express';
import { ChangelogController, ChangelogService, KnexChangelogRepo } from '../modules/changelogs';
import { authenticateJWT, asyncHandler, validateQuery, requireAdmin } from '../shared';
import { createCmsDb } from '../shared/config/database';

export default function registerEntityChangelogRoutes(): Router {
  const router = Router();

  // Initialize changelog service and controller
  const cmsDb = createCmsDb();
  const changelogRepo = new KnexChangelogRepo(cmsDb);
  const changelogService = new ChangelogService(changelogRepo);
  const changelogController = new ChangelogController(changelogService);

  // Get all changelogs with filtering and pagination
  router.get('/changelogs',
    authenticateJWT(),
    requireAdmin(),
    asyncHandler((req: Request, res: Response) => changelogController.listChangelogs(req, res))
  );

  // Get changelog by ID
  router.get('/changelogs/:id',
    authenticateJWT(),
    requireAdmin(),
    asyncHandler((req: Request<{ id: string }>, res: Response) => changelogController.getChangelog(req, res))
  );

  // Get changelog history for a specific entity
  router.get('/entities/:entityId/:entityType/history',
    authenticateJWT(),
    requireAdmin(),
    asyncHandler((req: Request<{ entityId: string; entityType: string }>, res: Response) => changelogController.getEntityHistory(req, res))
  );

  // Get changelog history for a specific user
  router.get('/users/:userId/changelog-history',
    authenticateJWT(),
    requireAdmin(),
    asyncHandler((req: Request<{ userId: string }>, res: Response) => changelogController.getUserHistory(req, res))
  );

  // Get changelogs within a date range
  router.get('/changelogs/date-range',
    authenticateJWT(),
    requireAdmin(),
    asyncHandler((req: Request<{}, {}, {}, { startDate: string; endDate: string }>, res: Response) => changelogController.getChangelogsByDateRange(req, res))
  );

  // Count total changelogs
  router.get('/changelogs/count',
    authenticateJWT(),
    requireAdmin(),
    asyncHandler((req: Request, res: Response) => changelogController.countChangelogs(req, res))
  );

  return router;
} 