import { Router } from 'express';
import registerUserRoutes from './users';
import registerPlayerRoutes from './players';
import registerChangelogRoutes from './changelogs';
import registerEntityChangelogRoutes from './entity-changelogs';
import registerEventRoutes from './events';
import registerBucketRoutes from './buckets';
import registerWeekRoutes from './weeks';
import registerSeasonRoutes from './seasons';

export function registerRoutes(): Router {
  const router = Router();

  // Get player controller instance from player routes
  const playerRoutes = registerPlayerRoutes();
  const playersController = (playerRoutes as any).controller;

  // Register module routes
  router.use('/', registerUserRoutes());
  router.use('/', playerRoutes);
  router.use('/', registerChangelogRoutes(playersController));
  router.use('/', registerEntityChangelogRoutes());
  router.use('/', registerEventRoutes());
  router.use('/', registerBucketRoutes());
  router.use('/', registerWeekRoutes());
  router.use('/', registerSeasonRoutes());

  return router;
} 