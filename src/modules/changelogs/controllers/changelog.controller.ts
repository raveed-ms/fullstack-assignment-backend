import { Request, Response } from 'express';
import { ChangelogService } from '../services/changelog.service';
import { ChangelogCreate, ChangelogUpdate, ChangelogQuery, EntityType } from '../types/changelog';
import { ErrorHandler } from '../../../shared';

export class ChangelogController {
  constructor(private changelogService: ChangelogService) {}

  /**
   * Create a new changelog entry
   */
  async createChangelog(req: Request<{}, {}, ChangelogCreate>, res: Response) {
    try {
      const changelogData = req.body;
      
      const changelog = await this.changelogService.createChangelog(changelogData);
      
      res.status(201).json({
        success: true,
        data: changelog,
        message: 'Changelog created successfully'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Get a changelog by ID
   */
  async getChangelog(req: Request<{ id: string }>, res: Response) {
    try {
      const id = parseInt(req.params.id);
      
      const changelog = await this.changelogService.getChangelog(id);
      
      if (!changelog) {
        ErrorHandler.handleNotFound(`Changelog with id ${id} not found`);
      }
      
      res.status(200).json({
        success: true,
        data: changelog,
        message: 'Changelog retrieved successfully'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Update a changelog entry
   */
  async updateChangelog(req: Request<{ id: string }, {}, ChangelogUpdate>, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const updates = req.body;
      
      const changelog = await this.changelogService.updateChangelog(id, updates);
      
      res.status(200).json({
        success: true,
        data: changelog,
        message: 'Changelog updated successfully'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Delete a changelog entry
   */
  async deleteChangelog(req: Request<{ id: string }>, res: Response) {
    try {
      const id = parseInt(req.params.id);
      
      const deleted = await this.changelogService.deleteChangelog(id);
      
      res.status(204).json({
        success: true,
        data: { deleted },
        message: 'Changelog deleted successfully'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * List changelogs with filtering and pagination
   */
  async listChangelogs(req: Request<{}, {}, {}, ChangelogQuery>, res: Response) {
    try {
      const query = req.query;
      
      const result = await this.changelogService.findChangelogs(query);
      
      res.status(200).json({
        success: true,
        data: {
          changelogs: result.changelogs,
          pagination: {
            total: result.total,
            limit: query.limit || 50,
            offset: query.offset || 0,
            totalPages: Math.ceil(result.total / (query.limit || 50))
          }
        },
        message: 'Changelogs retrieved successfully'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Get changelog history for a specific entity
   */
  async getEntityHistory(req: Request<{ entityId: string; entityType: string }>, res: Response) {
    try {
      const entityId = parseInt(req.params.entityId);
      const entityType = req.params.entityType as EntityType;
      
      if (!Object.values(EntityType).includes(entityType)) {
        ErrorHandler.handleValidationError(`Invalid entity type: ${entityType}`);
      }
      
      const result = await this.changelogService.getEntityHistory(entityId, entityType);
      
      res.status(200).json({
        success: true,
        data: {
          changelogs: result.changelogs,
          entityId,
          entityType,
          total: result.total
        },
        message: 'Entity changelog history retrieved successfully'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Get changelog history for a specific user
   */
  async getUserHistory(req: Request<{ userId: string }>, res: Response) {
    try {
      const userId = parseInt(req.params.userId);
      
      const result = await this.changelogService.getUserHistory(userId);
      
      res.status(200).json({
        success: true,
        data: {
          changelogs: result.changelogs,
          userId,
          total: result.total
        },
        message: 'User changelog history retrieved successfully'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Get changelogs within a date range
   */
  async getChangelogsByDateRange(req: Request<{}, {}, {}, { startDate: string; endDate: string }>, res: Response) {
    try {
      const { startDate, endDate } = req.query;
      
      if (!startDate || !endDate) {
        ErrorHandler.handleValidationError('Start date and end date are required');
      }
      
      const result = await this.changelogService.getChangelogsByDateRange(startDate, endDate);
      
      res.status(200).json({
        success: true,
        data: {
          changelogs: result.changelogs,
          dateRange: { startDate, endDate },
          total: result.total
        },
        message: 'Date range changelogs retrieved successfully'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Count total changelogs
   */
  async countChangelogs(req: Request<{}, {}, {}, ChangelogQuery>, res: Response) {
    try {
      const query = req.query;
      
      const result = await this.changelogService.findChangelogs(query);
      
      res.status(200).json({
        success: true,
        data: {
          total: result.total
        },
        message: 'Changelog count retrieved successfully'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }
} 