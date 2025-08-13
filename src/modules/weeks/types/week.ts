/**
 * Week entity interface
 */
export interface Week {
  id: number;
  seasonId: number;
  weekNumber: number;
  startDate: string; // ISO format
  endDate: string;   // ISO format
  createdBy: number;
  updatedBy: number;
  createdAt: string; // ISO format
  updatedAt: string; // ISO format
}

/**
 * Week creation interface
 */
export interface WeekCreate {
  seasonId: number;
  weekNumber: number;
  startDate: string;
  endDate: string;
}

/**
 * Week update interface
 */
export interface WeekUpdate {
  seasonId?: number;
  weekNumber?: number;
  startDate?: string;
  endDate?: string;
}

/**
 * Week query interface
 */
export interface WeekQuery {
  limit?: number;
  skip?: number;
  seasonId?: number | string;
  weekNumber?: number | string;
  startDate?: string;
  endDate?: string;
  sort?: string;
}

/**
 * Week range query interface
 */
export interface WeekRangeQuery {
  startDate: string;
  endDate: string;
} 