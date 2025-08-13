import { Week, WeekCreate, WeekUpdate, WeekQuery } from '../types/week';

/**
 * Week repository interface
 */
export interface WeekRepo {
  /**
   * Find weeks with optional filtering and pagination
   */
  find(query?: WeekQuery): Promise<Week[]>;

  /**
   * Get a week by ID
   */
  get(id: number): Promise<Week>;

  /**
   * Create a new week
   */
  create(data: WeekCreate, createdBy: number): Promise<Week>;

  /**
   * Update an existing week
   */
  update(id: number, data: WeekUpdate, updatedBy: number): Promise<Week>;

  /**
   * Delete a week
   */
  delete(id: number): Promise<void>;

  /**
   * Count weeks with optional filtering
   */
  count(query?: WeekQuery): Promise<number>;

  /**
   * Find weeks by season
   */
  findWeeksBySeason(seasonId: number): Promise<Week[]>;

  /**
   * Find week by season and week number
   */
  findWeekBySeasonAndNumber(seasonId: number, weekNumber: number): Promise<Week | null>;

  /**
   * Validate week number uniqueness within a season
   */
  validateWeekNumberUnique(seasonId: number, weekNumber: number, excludeId?: number): Promise<boolean>;
} 