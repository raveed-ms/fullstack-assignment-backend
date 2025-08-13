import { Router, Request, Response } from 'express';
import { PlayersController, changelogQueryValidator } from '../modules/players';
import { authenticateJWT, asyncHandler, validateQuery, requireAdmin } from '../shared';

export default function registerChangelogRoutes(playersController: PlayersController): Router {
  const router = Router();

  // Get all player changelogs with pagination
  router.get('/player-changelogs',
    authenticateJWT(),
    requireAdmin(),
    validateQuery(changelogQueryValidator),
    asyncHandler((req: Request<{}, {}, {}, {}>, res: Response) => playersController.getChangelogs(req, res))
  );

  // Get player's changelog history
  router.get('/players/:id/history',
    authenticateJWT(),
    requireAdmin(),
    validateQuery(changelogQueryValidator),
    asyncHandler((req: Request<{ id: string }, {}, {}, {}>, res: Response) => playersController.getPlayerHistory(req, res))
  );

  // Get CMS user's changelog history
  router.get('/cms-users/:id/changes',
    authenticateJWT(),
    requireAdmin(),
    validateQuery(changelogQueryValidator),
    asyncHandler((req: Request<{ id: string }, {}, {}, {}>, res: Response) => playersController.getCmsUserChanges(req, res))
  );

  return router;
}