import { Request, Response } from 'express';
import { BucketService } from '../services/bucket.service';
import { BucketCreate, BucketUpdate, BucketQuery } from '../types/bucket';
import { AuthenticatedRequest } from '../../../shared/types/auth';
import { ErrorHandler } from '../../../shared';

export class BucketController {
  constructor(private bucketService: BucketService) {}

  /**
   * List buckets with filtering and pagination
   */
  async list(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const query: BucketQuery = req.query;
      const buckets = await this.bucketService.listBuckets(query);
      
      res.status(200).json({
        success: true,
        data: buckets,
        count: buckets.length
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Get bucket by ID
   */
  async get(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        ErrorHandler.handleValidationError('Invalid bucket ID');
      }

      const bucket = await this.bucketService.getBucket(id);
      
      res.status(200).json({
        success: true,
        data: bucket
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Create a new bucket (admins only)
   */
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const bucketData: BucketCreate = req.body;
      const createdBy = req.user.id;

      const bucket = await this.bucketService.createBucket(bucketData, createdBy);
      
      res.status(201).json({
        success: true,
        data: bucket,
        message: 'Bucket created successfully'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Update an existing bucket (admins only)
   */
  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        ErrorHandler.handleValidationError('Invalid bucket ID');
      }

      const updateData: BucketUpdate = req.body;
      const updatedBy = req.user.id;

      const bucket = await this.bucketService.updateBucket(id, updateData, updatedBy);
      
      res.status(200).json({
        success: true,
        data: bucket,
        message: 'Bucket updated successfully'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Delete a bucket (admins only)
   */
  async remove(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        ErrorHandler.handleValidationError('Invalid bucket ID');
      }

      const deletedBy = req.user.id;
      await this.bucketService.deleteBucket(id, deletedBy);
      
      res.status(204).json({
        success: true,
        message: 'Bucket deleted successfully'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Get buckets by season
   */
  async getBySeason(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const seasonId = parseInt(req.params.seasonId);
      if (isNaN(seasonId)) {
        ErrorHandler.handleValidationError('Invalid season ID');
      }

      const buckets = await this.bucketService.getBucketsBySeason(seasonId);
      
      res.status(200).json({
        success: true,
        data: buckets,
        count: buckets.length
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Get buckets by week
   */
  async getByWeek(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const weekId = parseInt(req.params.weekId);
      if (isNaN(weekId)) {
        ErrorHandler.handleValidationError('Invalid week ID');
      }

      const buckets = await this.bucketService.getBucketsByWeek(weekId);
      
      res.status(200).json({
        success: true,
        data: buckets,
        count: buckets.length
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Get buckets by event
   */
  async getByEvent(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const eventId = parseInt(req.params.eventId);
      if (isNaN(eventId)) {
        ErrorHandler.handleValidationError('Invalid event ID');
      }

      const buckets = await this.bucketService.getBucketsByEvent(eventId);
      
      res.status(200).json({
        success: true,
        data: buckets,
        count: buckets.length
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Get buckets by season and week
   */
  async getBySeasonAndWeek(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const seasonId = parseInt(req.params.seasonId);
      const weekId = parseInt(req.params.weekId);
      
      if (isNaN(seasonId) || isNaN(weekId)) {
        ErrorHandler.handleValidationError('Invalid season ID or week ID');
      }

      const buckets = await this.bucketService.getBucketsBySeasonAndWeek(seasonId, weekId);
      
      res.status(200).json({
        success: true,
        data: buckets,
        count: buckets.length
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Count buckets with optional filtering
   */
  async count(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const query: BucketQuery = req.query;
      const count = await this.bucketService.countBuckets(query);
      
      res.status(200).json({
        success: true,
        data: { count }
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }
} 