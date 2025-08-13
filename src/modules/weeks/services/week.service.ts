import { WeekRepo } from '../repos/week.repo';
import { Week, WeekCreate, WeekUpdate, WeekQuery } from '../types/week';
import { ErrorHandler } from '../../../shared';

export class WeekService {
  constructor(private repo: WeekRepo) {}

  async find(query?: WeekQuery): Promise<Week[]> {
    return this.repo.find(query);
  }

  async get(id: number): Promise<Week> {
    return this.repo.get(id);
  }

  async create(data: WeekCreate, createdBy: number): Promise<Week> {
    // Validate business rules
    await this.validateWeekCreation(data, createdBy);
    
    return this.repo.create(data, createdBy);
  }

  async update(id: number, data: WeekUpdate, updatedBy: number): Promise<Week> {
    // Validate business rules
    await this.validateWeekUpdate(id, data, updatedBy);
    
    return this.repo.update(id, data, updatedBy);
  }

  async delete(id: number): Promise<void> {
    // Validate business rules
    await this.validateWeekDeletion(id);
    
    return this.repo.delete(id);
  }

  async count(query?: WeekQuery): Promise<number> {
    return this.repo.count(query);
  }

  async findWeeksBySeason(seasonId: number): Promise<Week[]> {
    return this.repo.findWeeksBySeason(seasonId);
  }

  async findWeekBySeasonAndNumber(seasonId: number, weekNumber: number): Promise<Week | null> {
    return this.repo.findWeekBySeasonAndNumber(seasonId, weekNumber);
  }

  /**
   * Validate week creation business rules
   */
  private async validateWeekCreation(data: WeekCreate, createdBy: number): Promise<void> {
    // Check if season already has 4 weeks
    const existingWeeks = await this.repo.findWeeksBySeason(data.seasonId);
    if (existingWeeks.length >= 4) {
      ErrorHandler.handleValidationError('Maximum 4 weeks allowed per season');
    }

    // Check if week number is unique within the season
    const isUnique = await this.repo.validateWeekNumberUnique(data.seasonId, data.weekNumber);
    if (!isUnique) {
      ErrorHandler.handleValidationError(`Week number ${data.weekNumber} already exists in season ${data.seasonId}`);
    }

    // Validate date ranges
    this.validateDateRanges(data.startDate, data.endDate);

    // Validate week number is within allowed range
    if (data.weekNumber < 1 || data.weekNumber > 4) {
      ErrorHandler.handleValidationError('Week number must be between 1 and 4');
    }
  }

  /**
   * Validate week update business rules
   */
  private async validateWeekUpdate(id: number, data: WeekUpdate, updatedBy: number): Promise<void> {
    const existingWeek = await this.repo.get(id);

    // If updating seasonId, check if new season can accommodate
    if (data.seasonId && data.seasonId !== existingWeek.seasonId) {
      const newSeasonWeeks = await this.repo.findWeeksBySeason(data.seasonId);
      if (newSeasonWeeks.length >= 4) {
        ErrorHandler.handleValidationError('Target season already has maximum 4 weeks');
      }
    }

    // If updating weekNumber, check uniqueness
    if (data.weekNumber && data.weekNumber !== existingWeek.weekNumber) {
      const isUnique = await this.repo.validateWeekNumberUnique(
        data.seasonId || existingWeek.seasonId, 
        data.weekNumber, 
        id
      );
      if (!isUnique) {
        ErrorHandler.handleValidationError(`Week number ${data.weekNumber} already exists in the season`);
      }
    }

    // Validate date ranges if updating dates
    if (data.startDate || data.endDate) {
      const startDate = data.startDate || existingWeek.startDate;
      const endDate = data.endDate || existingWeek.endDate;
      this.validateDateRanges(startDate, endDate);
    }

    // Validate week number range
    if (data.weekNumber && (data.weekNumber < 1 || data.weekNumber > 4)) {
      ErrorHandler.handleValidationError('Week number must be between 1 and 4');
    }
  }

  /**
   * Validate week deletion business rules
   */
  private async validateWeekDeletion(id: number): Promise<void> {
    // Check if week is referenced by buckets (future validation)
    // For now, just check if week exists
    await this.repo.get(id);
  }

  /**
   * Validate date ranges for weeks
   */
  private validateDateRanges(startDate: string, endDate: string): void {
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      ErrorHandler.handleValidationError('Invalid date format');
    }

    if (start >= end) {
      ErrorHandler.handleValidationError('Start date must be before end date');
    }

    // Check if week duration is reasonable (e.g., 7 days ± 1 day)
    const diffTime = end.getTime() - start.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 6 || diffDays > 8) {
      ErrorHandler.handleValidationError('Week duration should be approximately 7 days');
    }
  }
} 