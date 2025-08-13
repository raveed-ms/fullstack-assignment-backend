import { Request, Response } from 'express';
import { WeekService } from '../services/week.service';
import { WeekCreate, WeekUpdate, WeekQuery } from '../types/week';
import { ErrorHandler } from '../../../shared';
import { AuthenticatedRequest } from '../../../shared/types/auth';

export class WeekController {
  constructor(private service: WeekService) {}

  async list(req: Request<{}, {}, {}, WeekQuery>, res: Response) {
    try {
      // req.query is now properly typed and validated
      const { limit = 20, skip = 0, seasonId, weekNumber, startDate, endDate, sort } = req.query;
      
      // Build query with validated parameters
      const query: WeekQuery = {
        limit: typeof limit === 'string' ? parseInt(limit, 10) : limit,
        skip: typeof skip === 'string' ? parseInt(skip, 10) : skip
      };
      
      // Add filter parameters
      if (seasonId) query.seasonId = seasonId;
      if (weekNumber) query.weekNumber = weekNumber;
      if (startDate) query.startDate = startDate;
      if (endDate) query.endDate = endDate;
      if (sort) query.sort = sort;
      
      const weeks = await this.service.find(query);
      const total = await this.service.count(query);

      res.status(200).json({
        success: true,
        data: {
          weeks,
          pagination: {
            page: Math.floor(query.skip! / query.limit!) + 1,
            limit: query.limit,
            total,
            totalPages: Math.ceil(total / query.limit!)
          }
        }
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  async get(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const week = await this.service.get(id);
      
      res.status(200).json({
        success: true,
        data: week
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  async create(req: AuthenticatedRequest, res: Response) {
    try {
      const data: WeekCreate = req.body as any;
      const createdBy = req.user?.id || 1; // Default to 1 if no user context
      
      const week = await this.service.create(data, createdBy);
      
      res.status(201).json({
        success: true,
        data: week,
        message: 'Week created successfully'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  async update(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const updateData: WeekUpdate = req.body as any;
      const updatedBy = req.user?.id || 1; // Default to 1 if no user context
      
      const week = await this.service.update(Number(id), updateData, updatedBy);
      
      res.status(200).json({
        success: true,
        data: week,
        message: 'Week updated successfully'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  async delete(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      
      await this.service.delete(Number(id));
      
      res.status(204).json({
        success: true,
        message: 'Week deleted successfully'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  async count(req: Request, res: Response) {
    try {
      const total = await this.service.count();
      
      res.status(200).json({
        success: true,
        data: { total }
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Get weeks by season ID
   */
  async getWeeksBySeason(req: Request, res: Response) {
    try {
      const { seasonId } = req.params;
      const weeks = await this.service.findWeeksBySeason(Number(seasonId));
      
      res.status(200).json({
        success: true,
        data: weeks
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Get week by season ID and week number
   */
  async getWeekBySeasonAndNumber(req: Request, res: Response) {
    try {
      const { seasonId, weekNumber } = req.params;
      const week = await this.service.findWeekBySeasonAndNumber(
        Number(seasonId), 
        Number(weekNumber)
      );
      
      if (!week) {
        return res.status(404).json({
          success: false,
          error: 'Week not found'
        });
      }
      
      res.status(200).json({
        success: true,
        data: week
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Get weeks within a date range
   */
  async getWeeksInRange(req: Request, res: Response) {
    try {
      const { startDate, endDate } = req.query;
      
      if (!startDate || !endDate) {
        return res.status(400).json({
          success: false,
          error: 'Both startDate and endDate are required'
        });
      }
      
      const weeks = await this.service.find({
        startDate: startDate as string,
        endDate: endDate as string
      });
      
      res.status(200).json({
        success: true,
        data: weeks
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }
} 