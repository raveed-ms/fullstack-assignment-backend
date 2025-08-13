export interface Event {
  id: number;
  name: string;
  description?: string;
  holes: Hole[];
  numberOfParticipants: number;
  entryFees: number;
  startDate?: string; // UTC ISO string, nullable
  endDate?: string;   // UTC ISO string, nullable
  status: EventStatus;
  createdBy: number; // User ID who created the event
  updatedBy: number; // User ID who last updated the event
  createdAt: string; // UTC ISO string,
  updatedAt: string; // UTC ISO string,
}

export enum EventStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED'
}

export enum TeePosition {
  FRONT = 'FRONT',
  MIDDLE = 'MIDDLE',
  BACK = 'BACK'
}

export enum Weather {
  SUNNY = 'SUNNY',
  CLOUDY = 'CLOUDY',
  RAINY = 'RAINY',
  WINDY = 'WINDY',
  FOGGY = 'FOGGY',
  CLEAR = 'CLEAR',
  PARTLY_CLOUDY = 'PARTLY_CLOUDY',
  OVERCAST = 'OVERCAST'
}

export interface Hole {
  courseId: number;
  holeNumber: number;
  windSpeed: number;
  teePosition: TeePosition;
  weather: Weather;
  needleSpeed: number;
  createdAt: string;
  createdBy: number;
  updatedAt: string;
  updatedBy: number;
}

export interface EventCreate {
  name: string;
  description?: string;
  holes: Hole[];
  numberOfParticipants: number;
  entryFees: number;
  startDate?: string;
  endDate?: string;
}

export interface EventUpdate {
  name?: string;
  description?: string;
  holes?: Hole[];
  numberOfParticipants?: number;
  entryFees?: number;
  startDate?: string;
  endDate?: string;
  status?: EventStatus;
}

export interface EventQuery {
  status?: EventStatus;
  startDateFrom?: string;
  startDateTo?: string;
  endDateFrom?: string;
  endDateTo?: string;
  searchName?: string;      // Search by name prefix
  searchDescription?: string; // Search by description prefix
  limit?: number;
  skip?: number;
  sort?: Record<string, 'asc' | 'desc'>;
  select?: string[];
} 