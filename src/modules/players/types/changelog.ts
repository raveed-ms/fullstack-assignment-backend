/**
 * Represents a change made to a field
 */
export interface FieldChange {
  from: any;
  to: any;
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
 * Represents a single changelog entry for a player update
 */
export interface PlayerChangelog {
  id: string;
  player_id: string;
  cms_user_id: number;  // Integer ID from CMS users table
  modified_at: Date;
  previous_state: any;  // Full player state before the change
  new_state: any;      // Full player state after the change
  change_reason: string;
  changes_summary: ChangesSummary;
}

/**
 * Query parameters for fetching changelogs
 */
export interface ChangelogQuery {
  limit?: number;
  skip?: number;
  from_date?: Date;
  to_date?: Date;
  sort?: {
    field: 'modified_at';
    order: 'asc' | 'desc';
  };
}

