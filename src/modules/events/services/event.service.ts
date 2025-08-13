import { EventStatus } from '../types/event';
import { EventRepo } from '../repos/event.repo';
import { Event, EventCreate, EventUpdate, EventQuery } from '../types/event';
import { ErrorHandler } from '../../../shared';
import { getCurrentUTC } from '../../../shared/utils/dateUtils';
import { ChangelogService, EntityType } from '../../changelogs';

export class EventService {
  constructor(
    private eventRepo: EventRepo,
    private changelogService: ChangelogService
  ) {}

  /**
   * List events with filtering and pagination
   */
  async listEvents(query: EventQuery = {}): Promise<Event[]> {
    return this.eventRepo.find(query);
  }

  /**
   * Get event by ID
   */
  async getEvent(id: number): Promise<Event> {
    return this.eventRepo.get(id);
  }

  /**
   * Create a new event
   */
  async createEvent(data: EventCreate, createdBy: number): Promise<Event> {
    // Validate holes data
    this.validateHoles(data.holes);
    
    // Validate dates if provided
    if (data.startDate && data.endDate) {
      this.validateEventDates(data.startDate, data.endDate);
    }

    // Create the event
    const createdEvent = await this.eventRepo.create(data, createdBy);

    // Create changelog entry for event creation
    try {
      await this.changelogService.createChangelog({
        entityId: createdEvent.id,
        entityType: EntityType.EVENT,
        modifiedBy: createdBy,
        changeReason: 'Event created',
        previousState: null, // No previous state for creation
        newState: createdEvent
      });
    } catch (error) {
      // Log error but don't fail the creation
      console.error('Failed to create changelog for event creation:', error);
    }

    return createdEvent;
  }

  /**
   * Update an existing event
   */
  async updateEvent(id: number, data: EventUpdate, updatedBy: number): Promise<Event> {
    // Get current event to check permissions and status
    const currentEvent = await this.eventRepo.get(id);
    
    // Only DRAFT events can be updated
    if (currentEvent.status !== EventStatus.DRAFT) {
      ErrorHandler.handleBadRequest('Only DRAFT events can be updated');
    }

    // Remove status from update data - status changes go through dedicated methods
    const { status, ...updateData } = data;
    
    // Validate holes if updating
    if (updateData.holes) {
      this.validateHoles(updateData.holes);
    }

    // Validate dates if updating
    if (updateData.startDate && updateData.endDate) {
      this.validateEventDates(updateData.startDate, updateData.endDate);
    }

    // Update the event
    const updatedEvent = await this.eventRepo.update(id, updateData, updatedBy);

    // Create changelog entry for the update
    try {
      await this.changelogService.createChangelog({
        entityId: id,
        entityType: EntityType.EVENT,
        modifiedBy: updatedBy,
        changeReason: 'Event details updated',
        previousState: currentEvent,
        newState: updatedEvent
      });
    } catch (error) {
      // Log error but don't fail the update
      console.error('Failed to create changelog for event update:', error);
    }

    return updatedEvent;
  }

  /**
   * Publish an event (change status from DRAFT to PUBLISHED)
   */
  async publishEvent(id: number, updatedBy: number): Promise<Event> {
    const currentEvent = await this.eventRepo.get(id);
    
    // Only DRAFT events can be published
    if (currentEvent.status !== EventStatus.DRAFT) {
      ErrorHandler.handleBadRequest('Only DRAFT events can be published');
    }

    // Validate event before publishing
    this.validateEventForPublishing(currentEvent);

    // Update the event status
    const updatedEvent = await this.eventRepo.update(id, { status: EventStatus.PUBLISHED }, updatedBy);

    // Create changelog entry for the status change
    try {
      await this.changelogService.createChangelog({
        entityId: id,
        entityType: EntityType.EVENT,
        modifiedBy: updatedBy,
        changeReason: 'Event published',
        previousState: currentEvent,
        newState: updatedEvent
      });
    } catch (error) {
      // Log error but don't fail the publish
      console.error('Failed to create changelog for event publish:', error);
    }

    return updatedEvent;
  }

  /**
   * Archive an event (change status to ARCHIVED)
   */
  async archiveEvent(id: number, updatedBy: number): Promise<Event> {
    const currentEvent = await this.eventRepo.get(id);
    
    // Only PUBLISHED events can be archived
    if (currentEvent.status !== EventStatus.PUBLISHED) {
      ErrorHandler.handleBadRequest('Only PUBLISHED events can be archived');
    }

    // Update the event status
    const updatedEvent = await this.eventRepo.update(id, { status: EventStatus.ARCHIVED }, updatedBy);

    // Create changelog entry for the status change
    try {
      await this.changelogService.createChangelog({
        entityId: id,
        entityType: EntityType.EVENT,
        modifiedBy: updatedBy,
        changeReason: 'Event archived',
        previousState: currentEvent,
        newState: updatedEvent
      });
    } catch (error) {
      // Log error but don't fail the archive
      console.error('Failed to create changelog for event archive:', error);
    }

    return updatedEvent;
  }

  /**
   * Delete an event
   */
  async deleteEvent(id: number): Promise<void> {
    const currentEvent = await this.eventRepo.get(id);
    
    // Only DRAFT events can be deleted
    if (currentEvent.status !== EventStatus.DRAFT) {
      ErrorHandler.handleBadRequest('Only DRAFT events can be deleted');
    }

    // Create changelog entry for event deletion before deleting
    try {
      await this.changelogService.createChangelog({
        entityId: id,
        entityType: EntityType.EVENT,
        modifiedBy: currentEvent.updatedBy, // Use the last person who updated it
        changeReason: 'Event deleted',
        previousState: currentEvent, // Previous state is the current event
        newState: null // No new state for deletion
      });
    } catch (error) {
      // Log error but don't fail the deletion
      console.error('Failed to create changelog for event deletion:', error);
    }

    return this.eventRepo.delete(id);
  }

  /**
   * Get published events (for public viewing)
   */
  async getPublishedEvents(): Promise<Event[]> {
    return this.eventRepo.getPublishedEvents();
  }

  /**
   * Get draft events (for mods/admins)
   */
  async getDraftEvents(): Promise<Event[]> {
    return this.eventRepo.getDraftEvents();
  }

  /**
   * Count events with optional filtering
   */
  async countEvents(query: EventQuery = {}): Promise<number> {
    return this.eventRepo.count(query);
  }

  /**
   * Validate event dates
   */
  private validateEventDates(startDate: string, endDate: string): void {
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (start >= end) {
      ErrorHandler.handleBadRequest('Start date must be before end date');
    }
  }

  /**
   * Validate holes data
   */
  private validateHoles(holes: any[]): void {
    if (!Array.isArray(holes) || holes.length === 0) {
      ErrorHandler.handleBadRequest('Event must have at least one hole');
    }

    // Validate each hole
    holes.forEach((hole, index) => {
      if (!hole.courseId || typeof hole.courseId !== 'number') {
        ErrorHandler.handleBadRequest(`Hole ${index + 1}: Invalid course ID`);
      }
      
      if (!hole.holeNumber || typeof hole.holeNumber !== 'number' || hole.holeNumber < 1) {
        ErrorHandler.handleBadRequest(`Hole ${index + 1}: Invalid hole number`);
      }
      
      if (typeof hole.windSpeed !== 'number' || hole.windSpeed < 0) {
        ErrorHandler.handleBadRequest(`Hole ${index + 1}: Invalid wind speed`);
      }
      
      if (!hole.teePosition || !['FRONT', 'MIDDLE', 'BACK'].includes(hole.teePosition)) {
        ErrorHandler.handleBadRequest(`Hole ${index + 1}: Tee position must be FRONT, MIDDLE, or BACK`);
      }
      
      if (!hole.weather || !['SUNNY', 'CLOUDY', 'RAINY', 'WINDY', 'FOGGY', 'CLEAR', 'PARTLY_CLOUDY', 'OVERCAST'].includes(hole.weather)) {
        ErrorHandler.handleBadRequest(`Hole ${index + 1}: Weather must be one of: SUNNY, CLOUDY, RAINY, WINDY, FOGGY, CLEAR, PARTLY_CLOUDY, OVERCAST`);
      }
      
      if (typeof hole.needleSpeed !== 'number' || hole.needleSpeed < 0) {
        ErrorHandler.handleBadRequest(`Hole ${index + 1}: Invalid needle speed`);
      }
    });

    // Check for duplicate holes in the same course
    const courseHoles = new Map<number, Set<number>>();
    holes.forEach(hole => {
      if (!courseHoles.has(hole.courseId)) {
        courseHoles.set(hole.courseId, new Set());
      }
      const holesInCourse = courseHoles.get(hole.courseId)!;
      if (holesInCourse.has(hole.holeNumber)) {
        ErrorHandler.handleBadRequest(`Duplicate hole ${hole.holeNumber} in course ${hole.courseId}`);
      }
      holesInCourse.add(hole.holeNumber);
    });
  }

  /**
   * Validate event for publishing
   */
  private validateEventForPublishing(event: Event): void {
    // Check if event has required fields
    if (!event.name || event.name.trim().length === 0) {
      ErrorHandler.handleBadRequest('Event name is required for publishing');
    }

    if (!event.holes || event.holes.length === 0) {
      ErrorHandler.handleBadRequest('Event must have at least one hole for publishing');
    }

    // Validate holes data
    this.validateHoles(event.holes);
  }
} 