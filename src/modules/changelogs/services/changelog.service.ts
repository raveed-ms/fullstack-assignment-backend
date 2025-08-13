import { ChangelogRepo } from '../repos/changelog.repo';
import { Changelog, ChangelogCreate, ChangelogUpdate, ChangelogQuery, EntityType, ChangesSummary } from '../types/changelog';
import { ErrorHandler } from '../../../shared';

export class ChangelogService {
  constructor(private repo: ChangelogRepo) {}

  /**
   * Create a changelog entry for an entity update
   */
  async createChangelog(
    changelog: ChangelogCreate
  ): Promise<Changelog> {
    try {
      if (!changelog.changeReason?.trim()) {
        ErrorHandler.handleValidationError('Change reason is required');
      }

      // For creation and deletion, we don't need to compute changes
      if (changelog.previousState === null || changelog.newState === null) {
        // Create changelog without change summary for creation/deletion
        return await this.repo.create({
          ...changelog,
          changeSummary: {
            added: changelog.newState ? Object.keys(changelog.newState).reduce((acc, key) => {
              if (!['id', 'createdAt', 'updatedAt', 'createdBy', 'updatedBy'].includes(key)) {
                acc[key] = (changelog.newState as any)[key];
              }
              return acc;
            }, {} as Record<string, any>) : {},
            removed: changelog.previousState ? Object.keys(changelog.previousState).reduce((acc, key) => {
              if (!['id', 'createdAt', 'updatedAt', 'createdBy', 'updatedBy'].includes(key)) {
                acc[key] = (changelog.previousState as any)[key];
              }
              return acc;
            }, {} as Record<string, any>) : {},
            modified: {}
          }
        });
      }

      // Compute changes between previous and new state for updates
      const changes = this.computeChanges(changelog.previousState, changelog.newState);
      
      // Check if there are actual changes
      if (Object.keys(changes.added).length === 0 && 
          Object.keys(changes.removed).length === 0 && 
          Object.keys(changes.modified).length === 0) {
        ErrorHandler.handleValidationError('No changes detected between states');
      }

      // Create changelog with computed changes
      return await this.repo.create({
        ...changelog,
        changeSummary: changes
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Get a changelog by ID
   */
  async getChangelog(id: number): Promise<Changelog | undefined> {
    try {
      if (!id || id <= 0) {
        ErrorHandler.handleValidationError('Valid changelog ID is required');
      }

      return await this.repo.get(id);
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Update a changelog entry
   */
  async updateChangelog(id: number, updates: ChangelogUpdate): Promise<Changelog> {
    try {
      if (!id || id <= 0) {
        ErrorHandler.handleValidationError('Valid changelog ID is required');
      }

      const existingChangelog = await this.repo.get(id);
      if (!existingChangelog) {
        ErrorHandler.handleNotFound(`Changelog with id ${id} not found`);
      }

      return await this.repo.update(id, updates);
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Delete a changelog entry
   */
  async deleteChangelog(id: number): Promise<boolean> {
    try {
      if (!id || id <= 0) {
        ErrorHandler.handleValidationError('Valid changelog ID is required');
      }

      const existingChangelog = await this.repo.get(id);
      if (!existingChangelog) {
        ErrorHandler.handleNotFound(`Changelog with id ${id} not found`);
      }

      return await this.repo.delete(id);
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Find changelogs with filtering and pagination
   */
  async findChangelogs(query: ChangelogQuery): Promise<{ changelogs: Changelog[]; total: number }> {
    try {
      const [changelogs, total] = await Promise.all([
        this.repo.find(query),
        this.repo.count(query)
      ]);

      return { changelogs, total };
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Get changelog history for a specific entity
   */
  async getEntityHistory(
    entityId: number, 
    entityType: EntityType,
    query?: ChangelogQuery
  ): Promise<{ changelogs: Changelog[]; total: number }> {
    try {
      if (!entityId || entityId <= 0) {
        ErrorHandler.handleValidationError('Valid entity ID is required');
      }

      if (!entityType) {
        ErrorHandler.handleValidationError('Entity type is required');
      }

      const changelogs = await this.repo.findByEntity(entityId, entityType);
      const total = changelogs.length;

      return { changelogs, total };
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Get changelog history for a specific user
   */
  async getUserHistory(
    userId: number,
    query?: ChangelogQuery
  ): Promise<{ changelogs: Changelog[]; total: number }> {
    try {
      if (!userId || userId <= 0) {
        ErrorHandler.handleValidationError('Valid user ID is required');
      }

      const changelogs = await this.repo.findByUser(userId);
      const total = changelogs.length;

      return { changelogs, total };
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Get changelogs within a date range
   */
  async getChangelogsByDateRange(
    startDate: string,
    endDate: string,
    query?: ChangelogQuery
  ): Promise<{ changelogs: Changelog[]; total: number }> {
    try {
      if (!startDate || !endDate) {
        ErrorHandler.handleValidationError('Start date and end date are required');
      }

      const changelogs = await this.repo.findByDateRange(startDate, endDate);
      const total = changelogs.length;

      return { changelogs, total };
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Compute the differences between two entity states
   */
  private computeChanges(
    previous: any, 
    current: any
  ): ChangesSummary {
    const changes: ChangesSummary = {
      added: {},
      removed: {},
      modified: {}
    };

    // Get all unique keys from both objects
    const allKeys = new Set([
      ...Object.keys(previous || {}),
      ...Object.keys(current || {})
    ]);

    for (const key of allKeys) {
      // Skip internal fields that shouldn't be tracked
      if (['id', 'createdAt', 'updatedAt', 'createdBy', 'updatedBy'].includes(key)) {
        continue;
      }

      if (!(key in (previous || {}))) {
        changes.added[key] = (current as Record<string, any>)[key];
      } else if (!(key in (current || {}))) {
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