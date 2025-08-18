import { ChangelogRepo } from '../repos/changelog.repo';
import { PlayerChangelog, ChangelogQuery } from '../types/changelog';
import { FlattenedPlayer } from '../types/player';
import { ErrorHandler } from '../../../shared';
import { getCurrentUTC } from '../../../shared/utils/dateUtils';

export class ChangelogService {
  constructor(private repo: ChangelogRepo) {}

  /**
   * Get all changelog entries with pagination
   */
  async getChangelogs(query?: ChangelogQuery): Promise<{
    changes: PlayerChangelog[];
    total: number;
  }> {
    try {
      const [changes, total] = await Promise.all([
        this.repo.find(query),
        this.repo.count()
      ]);

      return { changes, total };
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Create a changelog entry for a player update
   */
  async createChangelogEntry(
    playerId: string,
    cmsUserId: number,
    previousState: FlattenedPlayer,
    newState: FlattenedPlayer,
    reason: string
  ): Promise<PlayerChangelog> {
    try {
      if (!reason.trim()) {
        ErrorHandler.handleValidationError('Change reason is required');
      }

      const changes = this.computeChanges(previousState, newState);
      if (Object.keys(changes.added).length === 0 && 
          Object.keys(changes.removed).length === 0 && 
          Object.keys(changes.modified).length === 0) {
        ErrorHandler.handleValidationError('No changes detected between states');
      }

      return await this.repo.create({
        player_id: playerId,
        cms_user_id: cmsUserId,
        modified_at: new Date(getCurrentUTC()),
        previous_state: previousState,
        new_state: newState,
        change_reason: reason,
        changes_summary: changes
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Get changelog entries for a specific player
   */
  async getPlayerHistory(
    playerId: string, 
    query?: ChangelogQuery
  ): Promise<{ changes: PlayerChangelog[]; total: number }> {
    try {
      if (!playerId) {
        ErrorHandler.handleValidationError('Player ID is required');
      }

      const [changes, total] = await Promise.all([
        this.repo.findByPlayerId(playerId, query),
        this.repo.countByPlayerId(playerId)
      ]);

      return { changes, total };
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Get changelog entries made by a specific CMS user
   */
  async getCmsUserChanges(
    cmsUserId: number, 
    query?: ChangelogQuery
  ): Promise<{ changes: PlayerChangelog[]; total: number }> {
    try {
      if (!cmsUserId) {
        ErrorHandler.handleValidationError('CMS User ID is required');
      }

      const [changes, total] = await Promise.all([
        this.repo.findByCmsUser(cmsUserId, query),
        this.repo.countByCmsUser(cmsUserId)
      ]);

      return { changes, total };
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Compute the differences between two player states
   */
  private computeChanges(
    previous: FlattenedPlayer, 
    current: FlattenedPlayer
  ): {
    added: Record<string, any>;
    removed: Record<string, any>;
    modified: Record<string, { from: any; to: any }>;
  } {
    const changes: {
      added: Record<string, any>;
      removed: Record<string, any>;
      modified: Record<string, { from: any; to: any }>;
    } = {
      added: {},
      removed: {},
      modified: {}
    };

    // Get all unique keys from both objects
    const allKeys = new Set([
      ...Object.keys(previous),
      ...Object.keys(current)
    ]);

    for (const key of allKeys) {
      // Skip internal fields that shouldn't be tracked
      if (['id', 'create_time', 'update_time'].includes(key)) {
        continue;
      }

      if (!(key in previous)) {
        changes.added[key] = (current as Record<string, any>)[key];
      } else if (!(key in current)) {
        changes.removed[key] = (previous as Record<string, any>)[key];
      } else if (JSON.stringify((previous as Record<string, any>)[key]) !== JSON.stringify((current as Record<string, any>)[key])) {
        changes.modified[key] = {
          from: (previous as Record<string, any>)[key],
          to: (current as Record<string, any>)[key]
        };
      }
    }

    return changes;
  }
}