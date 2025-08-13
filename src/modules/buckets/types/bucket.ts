export interface Bucket {
  id: number;
  seasonId: number;
  weekId: number;
  name: string;
  description?: string;
  personaRules: PersonaRules;
  priority: number; // Lower number = higher priority
  eventId?: number;
  createdBy: number; // User ID who created the bucket
  updatedBy: number; // User ID who last updated the bucket
  createdAt: string; // UTC ISO string
  updatedAt: string; // UTC ISO string
}

export interface PersonaRules {
  level?: {
    min?: number;
    max?: number;
  };
  mmr?: {
    min?: number;
    max?: number;
  };
  spending?: {
    min?: number;
    max?: number;
  };
}

export interface BucketCreate {
  seasonId: number;
  weekId: number;
  name: string;
  description?: string;
  personaRules: PersonaRules;
  priority: number;
  eventId?: number;
}

export interface BucketUpdate {
  seasonId?: number;
  weekId?: number;
  name?: string;
  description?: string;
  personaRules?: PersonaRules;
  priority?: number;
  eventId?: number;
}

export interface BucketQuery {
  seasonId?: number;
  weekId?: number;
  eventId?: number;
  priority?: number;
  searchName?: string; // Search by name prefix
  searchDescription?: string; // Search by description prefix
  limit?: number;
  skip?: number;
  sort?: Record<string, 'asc' | 'desc'>;
  select?: string[];
} 