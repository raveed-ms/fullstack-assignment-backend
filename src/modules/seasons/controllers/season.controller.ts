import { Request, Response } from 'express';
import { SeasonService } from '../services/season.service';
import { SeasonCreate, SeasonUpdate, SeasonQuery } from '../types/season';
import { AuthenticatedRequest } from '../../../shared/types/auth';
import { ErrorHandler } from '../../../shared';

export class SeasonController {
  constructor(private seasonService: SeasonService) {}

  /**
   * List seasons with filtering and pagination
   */
  async list(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const query: SeasonQuery = req.query;
      const seasons = await this.seasonService.listSeasons(query);
      
      res.status(200).json({
        success: true,
        data: seasons,
        count: seasons.length
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Get season by ID
   */
  async get(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        ErrorHandler.handleValidationError('Invalid season ID');
      }

      const season = await this.seasonService.getSeason(id);
      
      res.status(200).json({
        success: true,
        data: season
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Create a new season (admins only)
   */
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const seasonData: SeasonCreate = req.body;
      const createdBy = req.user.id;
      console.log(createdBy);

      const season = await this.seasonService.createSeason(seasonData, createdBy);
      
      res.status(201).json({
        success: true,
        data: season,
        message: 'Season created successfully with 4 weeks'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Update an existing season (admins only)
   */
  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        ErrorHandler.handleValidationError('Invalid season ID');
      }

      const updateData: SeasonUpdate = req.body;
      const updatedBy = req.user.id;

      const season = await this.seasonService.updateSeason(id, updateData, updatedBy);
      
      res.status(200).json({
        success: true,
        data: season,
        message: 'Season updated successfully'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Delete a season (admins only)
   */
  async remove(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        ErrorHandler.handleValidationError('Invalid season ID');
      }

      const deletedBy = req.user.id;
      await this.seasonService.deleteSeason(id, deletedBy);
      
      res.status(204).json({
        success: true,
        message: 'Season deleted successfully'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Count seasons with filtering
   */
  async count(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const query: SeasonQuery = req.query;
      const count = await this.seasonService.countSeasons(query);
      
      res.status(200).json({
        success: true,
        data: count
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Validate season for publishing
   */
  async validatePublish(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        ErrorHandler.handleValidationError('Invalid season ID');
      }

      const validation = await this.seasonService.validateOnPublish(id);
      
      res.status(200).json({
        success: true,
        data: validation,
        message: validation.isValid 
          ? 'Season is ready for publishing' 
          : 'Season validation failed'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Publish a season (admin only)
   */
  async publish(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        ErrorHandler.handleValidationError('Invalid season ID');
      }

      const publishedBy = req.user.id;
      const season = await this.seasonService.publishSeason(id, publishedBy);
      
      res.status(200).json({
        success: true,
        data: season,
        message: 'Season published successfully'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Get seasons within date range
   */
  async getSeasonsInRange(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { startDate, endDate } = req.query;
      
      if (!startDate || !endDate) {
        ErrorHandler.handleValidationError('Start date and end date are required');
      }

      const query: SeasonQuery = {
        startDateFrom: startDate as string,
        endDateTo: endDate as string
      };

      const seasons = await this.seasonService.listSeasons(query);
      
      res.status(200).json({
        success: true,
        data: seasons,
        count: seasons.length
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Get active seasons
   */
  async getActiveSeasons(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const query: SeasonQuery = {
        status: 'PUBLISHED'
      };

      const seasons = await this.seasonService.listSeasons(query);
      
      res.status(200).json({
        success: true,
        data: seasons,
        count: seasons.length
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Get draft seasons
   */
  async getDraftSeasons(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const query: SeasonQuery = {
        status: 'DRAFT'
      };

      const seasons = await this.seasonService.listSeasons(query);
      
      res.status(200).json({
        success: true,
        data: seasons,
        count: seasons.length
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }
} 