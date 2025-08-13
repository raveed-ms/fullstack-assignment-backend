import { Season, SeasonCreate, SeasonUpdate, SeasonQuery } from '../types/season';

export interface SeasonRepo {
  // CRUD operations
  find(query?: SeasonQuery): Promise<Season[]>;
  get(id: number): Promise<Season>;
  create(data: SeasonCreate, createdBy: number): Promise<Season>;
  update(id: number, data: SeasonUpdate, updatedBy: number): Promise<Season>;
  delete(id: number): Promise<void>;
  count(query?: SeasonQuery): Promise<number>;
  
  // Basic business logic methods
  getActiveSeason(): Promise<Season | null>;
  getPublishedSeasons(): Promise<Season[]>;
  
  // Data access methods for validation
  findOverlappingPublishedSeasons(startDate: string, endDate: string, excludeId?: number): Promise<Season[]>;
}