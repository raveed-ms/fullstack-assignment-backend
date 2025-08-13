import { Bucket, BucketCreate, BucketUpdate, BucketQuery } from '../types/bucket';

export interface BucketRepo {
  // CRUD operations
  find(query?: BucketQuery): Promise<Bucket[]>;
  get(id: number): Promise<Bucket>;
  create(data: BucketCreate, createdBy: number): Promise<Bucket>;
  update(id: number, data: BucketUpdate, updatedBy: number): Promise<Bucket>;
  delete(id: number): Promise<void>;
  count(query?: BucketQuery): Promise<number>;
  
  // Business logic methods
  findBucketsBySeason(seasonId: number): Promise<Bucket[]>;
  findBucketsByWeek(weekId: number): Promise<Bucket[]>;
  findBucketsByEvent(eventId: number): Promise<Bucket[]>;
  findBucketsBySeasonAndWeek(seasonId: number, weekId: number): Promise<Bucket[]>;
  
  // Validation methods
  validatePriorityUnique(seasonId: number, weekId: number, priority: number, excludeId?: number): Promise<boolean>;
} 