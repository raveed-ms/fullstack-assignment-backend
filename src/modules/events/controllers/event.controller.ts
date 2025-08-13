import { Request, Response } from 'express';
import { EventService } from '../services/event.service';
import { EventCreate, EventUpdate, EventQuery } from '../types/event';
import { AuthenticatedRequest } from '../../../shared/types/auth';
import { ErrorHandler } from '../../../shared';

export class EventController {
  constructor(private eventService: EventService) {}

  /**
   * List events with filtering and pagination
   */
  async list(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const query: EventQuery = req.query;
      const events = await this.eventService.listEvents(query);
      
      res.status(200).json({
        success: true,
        data: events,
        count: events.length
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Get event by ID
   */
  async get(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        ErrorHandler.handleValidationError('Invalid event ID');
      }

      const event = await this.eventService.getEvent(id);
      
      res.status(200).json({
        success: true,
        data: event
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Create a new event (mods and admins only)
   */
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const eventData: EventCreate = req.body;
      const createdBy = req.user.id;

      const event = await this.eventService.createEvent(eventData, createdBy);
      
      res.status(201).json({
        success: true,
        data: event,
        message: 'Event created successfully'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Update an existing event (mods and admins only)
   */
  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        ErrorHandler.handleValidationError('Invalid event ID');
      }

      const updateData: EventUpdate = req.body;
      const updatedBy = req.user.id;

      const event = await this.eventService.updateEvent(id, updateData, updatedBy);
      
      res.status(200).json({
        success: true,
        data: event,
        message: 'Event updated successfully'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Publish an event (admin only)
   */
  async publish(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        ErrorHandler.handleValidationError('Invalid event ID');
      }

      const updatedBy = req.user.id;
      const event = await this.eventService.publishEvent(id, updatedBy);
      
      res.status(200).json({
        success: true,
        data: event,
        message: 'Event published successfully'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Archive an event (admin only)
   */
  async archive(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        ErrorHandler.handleValidationError('Invalid event ID');
      }

      const updatedBy = req.user.id;
      const event = await this.eventService.archiveEvent(id, updatedBy);
      
      res.status(200).json({
        success: true,
        data: event,
        message: 'Event archived successfully'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Delete an event (admin only)
   */
  async remove(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        ErrorHandler.handleValidationError('Invalid event ID');
      }

      await this.eventService.deleteEvent(id);
      
      res.status(204).json({
        success: true,
        message: 'Event deleted successfully'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Get published events (for public viewing)
   */
  async getPublished(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const events = await this.eventService.getPublishedEvents();
      
      res.status(200).json({
        success: true,
        data: events,
        count: events.length
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Get draft events (for mods and admins)
   */
  async getDrafts(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const events = await this.eventService.getDraftEvents();
      
      res.status(200).json({
        success: true,
        data: events,
        count: events.length
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Count events with optional filtering
   */
  async count(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const query: EventQuery = req.query;
      const count = await this.eventService.countEvents(query);
      
      res.status(200).json({
        success: true,
        data: { count }
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }
} 