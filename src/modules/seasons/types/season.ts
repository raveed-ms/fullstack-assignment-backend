export interface Season {
    id: number;
    title: string;
    startDate: string; // UTC ISO string
    endDate: string;   // UTC ISO string (auto-generated, read-only)
    status: SeasonStatus;
    reward: { cash: number };
    createdBy: number; // User ID who created the season
    updatedBy: number; // User ID who last updated the season
    createdAt: string;
    updatedAt: string;
}

export type SeasonStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export interface SeasonCreate {
    title: string;
    startDate: string; // Only start date required, end date auto-generated
    reward: { cash: number };
}

export interface SeasonUpdate {
    title?: string;
    startDate?: string; // If provided, end date will be auto-recalculated
    // endDate?: string; // Removed - auto-calculated based on start date
    status?: SeasonStatus;
    reward?: { cash: number };
}

export interface SeasonQuery {
    status?: SeasonStatus;
    startDateFrom?: string;
    startDateTo?: string;
    endDateFrom?: string;
    endDateTo?: string;
    search?: string;
    limit?: number;
    skip?: number;
    sort?: Record<string, 'asc' | 'desc'>;
    select?: string[];
}