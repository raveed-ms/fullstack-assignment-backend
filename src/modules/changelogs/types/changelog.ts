export enum EntityType {
  EVENT = 'EVENT',
  SEASON = 'SEASON',
  BUCKET = 'BUCKET',
  // Future entities can be added here
}

/**
 * Summary of changes made in an update
 */
export interface ChangesSummary {
  added: Record<string, any>;      // New fields that didn't exist before
  removed: Record<string, any>;    // Fields that were removed
  modified: Record<string, FieldChange>;  // Fields that were changed
}

/**
 * Represents a single field change
 */
export interface FieldChange {
  from: any;  // Previous value
  to: any;    // New value
}

export interface Changelog {
  id: number;
  entityId: number;           // ID of the changed entity
  entityType: EntityType;     // Type of entity (EVENT, SEASON, etc.)
  modifiedBy: number;         // CMS user ID who made the change
  modifiedAt: string;         // UTC ISO string timestamp
  changeReason: string;       // Why the change was made
  previousState: any;         // JSON of previous state
  newState: any;              // JSON of new state
  changeSummary: ChangesSummary; // Computed changes summary
  createdAt: string;          // UTC ISO string
  updatedAt: string;          // UTC ISO string
}

export interface ChangelogCreate {
  entityId: number;
  entityType: EntityType;
  modifiedBy: number;
  changeReason: string;
  previousState: any | null; // Can be null for creation
  newState: any | null;      // Can be null for deletion
  changeSummary?: ChangesSummary; // Optional as service computes it
}

export interface ChangelogUpdate {
  changeReason?: string;
  changeSummary?: ChangesSummary;
}

export interface ChangelogQuery {
  entityId?: number;
  entityType?: EntityType;
  modifiedBy?: number;
  startDate?: string;         // UTC ISO string
  endDate?: string;           // UTC ISO string
  limit?: number;
  offset?: number;
  orderBy?: 'createdAt' | 'modifiedAt';
  order?: 'asc' | 'desc';
} 