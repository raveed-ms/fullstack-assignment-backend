import { Event, EventCreate, EventUpdate, EventQuery } from '../types/event';

export interface EventRepo {
  // CRUD operations
  find(query?: EventQuery): Promise<Event[]>;
  get(id: number): Promise<Event>;
  create(data: EventCreate, createdBy: number): Promise<Event>;
  update(id: number, data: EventUpdate, updatedBy: number): Promise<Event>;
  delete(id: number): Promise<void>;
  count(query?: EventQuery): Promise<number>;
  
  // Business logic methods
  getPublishedEvents(): Promise<Event[]>;
  getDraftEvents(): Promise<Event[]>;
  
  // Data access methods for validation
  findEventsByStatus(status: string): Promise<Event[]>;
} 