import { Router } from 'express';
import { PlayersController, PlayersService, knexPlayerRepo, playerUpdateValidator, playerQueryValidator } from '../modules/players';
import { ChangelogService } from '../modules/players/services/changelog.service';
import { knexChangelogRepo } from '../modules/players/repos/changelog.repo.knex';
import { authenticateJWT, asyncHandler, validate, validateQuery } from '../shared';
import { createPlayerDb, createCmsDb } from '../shared/config/database';

const playerDb = createPlayerDb();
const cmsDb = createCmsDb();

const changelogRepo = knexChangelogRepo(cmsDb);
const changelogService = new ChangelogService(changelogRepo);
const playerRepo = knexPlayerRepo(playerDb, changelogService);

const playerService = new PlayersService(playerRepo);

const playersController = new PlayersController(playerService, changelogService);

export default function registerPlayerRoutes(): Router {
  const router = Router();

  router.get('/players', 
    authenticateJWT(), 
    validateQuery(playerQueryValidator), // Validate query parameters
    asyncHandler((req: any, res: any) => playersController.list(req, res))
  );

  router.get('/players/count', 
    authenticateJWT(), 
    asyncHandler((req: any, res: any) => playersController.count(req, res))
  );

  router.get('/players/:id', 
    authenticateJWT(), 
    asyncHandler((req: any, res: any) => playersController.get(req, res))
  );

  router.patch('/players/:id', 
    authenticateJWT(),
    validate(playerUpdateValidator), // Validate request body
    asyncHandler((req: any, res: any) => playersController.update(req, res))
  );

  // Store controller for changelog routes
  (router as any).controller = playersController;

  return router;
}