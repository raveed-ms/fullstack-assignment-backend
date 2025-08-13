import { Changelog, ChangelogCreate, ChangelogUpdate, ChangelogQuery } from '../types/changelog';

export interface ChangelogRepo {
  create(changelog: ChangelogCreate): Promise<Changelog>;
  get(id: number): Promise<Changelog | undefined>;
  update(id: number, changelog: ChangelogUpdate): Promise<Changelog>;
  delete(id: number): Promise<boolean>;
  find(query: ChangelogQuery): Promise<Changelog[]>;
  count(query: ChangelogQuery): Promise<number>;
  
  // Specialized methods for entity-specific queries
  findByEntity(entityId: number, entityType: string): Promise<Changelog[]>;
  findByUser(userId: number): Promise<Changelog[]>;
  findByDateRange(startDate: string, endDate: string): Promise<Changelog[]>;
} 