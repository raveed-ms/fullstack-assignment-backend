import { PlayerChangelog, ChangelogQuery } from '../types/changelog';

export interface ChangelogRepo {
  /**
   * Create a new changelog entry
   */
  create(entry: Omit<PlayerChangelog, 'id'>): Promise<PlayerChangelog>;

  /**
   * Find all changelog entries with pagination
   */
  find(query?: ChangelogQuery): Promise<PlayerChangelog[]>;

  /**
   * Find changelog entries for a specific player
   */
  findByPlayerId(playerId: string, query?: ChangelogQuery): Promise<PlayerChangelog[]>;

  /**
   * Find changelog entries made by a specific CMS user
   */
  findByCmsUser(cmsUserId: number, query?: ChangelogQuery): Promise<PlayerChangelog[]>;

  /**
   * Count total changelog entries
   */
  count(): Promise<number>;

  /**
   * Count total changelog entries for a player
   */
  countByPlayerId(playerId: string): Promise<number>;

  /**
   * Count total changelog entries by a CMS user
   */
  countByCmsUser(cmsUserId: number): Promise<number>;
}