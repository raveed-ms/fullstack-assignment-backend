import { SeasonRepo } from '../repos/season.repo';
import { WeekRepo } from '../../weeks/repos/week.repo';
import { BucketRepo } from '../../buckets/repos/bucket.repo';
import { Season, SeasonCreate, SeasonUpdate, SeasonQuery, SeasonStatus } from '../types/season';
import { Week } from '../../weeks/types/week';
import { ErrorHandler } from '../../../shared';
import { ChangelogService, EntityType } from '../../changelogs';

export interface SeasonPublishValidation {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  season: Season;
  validationDate: string;
}

export class SeasonService {
  constructor(
    private seasonRepo: SeasonRepo,
    private weekRepo: WeekRepo,
    private bucketRepo: BucketRepo,
    private changelogService: ChangelogService,
    private bucketService: any  // Will be BucketService type
  ) {}

  /**
   * List seasons with filtering and pagination
   */
  async listSeasons(query: SeasonQuery = {}): Promise<Season[]> {
    return this.seasonRepo.find(query);
  }

  /**
   * Get season by ID
   */
  async getSeason(id: number): Promise<Season> {
    return this.seasonRepo.get(id);
  }

  /**
   * Create a new season
   */
  async createSeason(data: SeasonCreate, createdBy: number): Promise<Season> {
    // Validate business rules
    await this.validateSeasonCreation(data, createdBy);
    
    // Create the season (end date auto-generated in repository)
    const createdSeason = await this.seasonRepo.create(data, createdBy);

    // Auto-create 4 weeks for the season
    await this.createWeeksForSeason(createdSeason);

    // Create changelog entry for season creation
    try {
      await this.changelogService.createChangelog({
        entityId: createdSeason.id,
        entityType: EntityType.SEASON,
        modifiedBy: createdBy,
        changeReason: 'Season created',
        previousState: null,
        newState: createdSeason
      });
    } catch (error) {
      // Log error but don't fail the creation
      console.error('Failed to create changelog for season creation:', error);
    }

    return createdSeason;
  }

  /**
   * Update an existing season
   */
  async updateSeason(id: number, data: SeasonUpdate, updatedBy: number): Promise<Season> {
    // Get current season to check permissions and status
    const currentSeason = await this.seasonRepo.get(id);
    
    // Validate business rules
    await this.validateSeasonUpdate(id, data, updatedBy);
    
    // Update the season
    const updatedSeason = await this.seasonRepo.update(id, data, updatedBy);

    // If start date changed, regenerate weeks
    if (data.startDate && data.startDate !== currentSeason.startDate) {
      await this.updateWeeksForSeason(updatedSeason);
    }

    // Create changelog entry for the update
    try {
      await this.changelogService.createChangelog({
        entityId: updatedSeason.id,
        entityType: EntityType.SEASON,
        modifiedBy: updatedBy,
        changeReason: 'Season details updated',
        previousState: currentSeason,
        newState: updatedSeason
      });
    } catch (error) {
      // Log error but don't fail the update
      console.error('Failed to create changelog for season update:', error);
    }

    return updatedSeason;
  }

  /**
   * Delete a season
   */
  async deleteSeason(id: number, deletedBy: number): Promise<void> {
    // Validate business rules
    await this.validateSeasonDeletion(id);
    
    // Get season for changelog
    const season = await this.seasonRepo.get(id);
    
    // Delete the season (weeks and buckets will be cascade deleted)
    await this.seasonRepo.delete(id);

    // Create changelog entry for deletion
    try {
      await this.changelogService.createChangelog({
        entityId: id,
        entityType: EntityType.SEASON,
        modifiedBy: deletedBy,
        changeReason: 'Season deleted',
        previousState: season,
        newState: null
      });
    } catch (error) {
      // Log error but don't fail the deletion
      console.error('Failed to create changelog for season deletion:', error);
    }
  }

  /**
   * Count seasons with filtering
   */
  async countSeasons(query: SeasonQuery = {}): Promise<number> {
    return this.seasonRepo.count(query);
  }

  /**
   * Validate season for publishing
   */
  async validateOnPublish(seasonId: number): Promise<SeasonPublishValidation> {
    const season = await this.getSeason(seasonId);
    
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      // 1. Validate season dates are in future
      this.validateFutureStartDate(season.startDate);
    } catch (error: any) {
      errors.push(error.message);
    }

    try {
      // 2. Validate no season overlap
      await this.validateSeasonOverlap(season.startDate, season.endDate, seasonId);
    } catch (error: any) {
      errors.push(error.message);
    }

    try {
      // 3. Validate week coverage
      await this.validateWeekCoverage(seasonId);
    } catch (error: any) {
      errors.push(error.message);
    }

    // 4. Validate each week has at least one bucket (and aggregate bucket-level errors)
    try {
      const weeks = await this.weekRepo.findWeeksBySeason(seasonId);
      for (const week of weeks) {
        try {
          const bucketValidation = await this.bucketService.validateOnPublish(seasonId, week.id);
          // Hard requirement: at least one bucket per week
          if (!bucketValidation || bucketValidation.bucketCount === 0) {
            errors.push(`Week ${week.weekNumber} has no buckets configured`);
          }
          // Bubble up bucket-level errors and warnings to provide full context
          if (bucketValidation) {
            if (Array.isArray(bucketValidation.errors)) {
              for (const e of bucketValidation.errors) {
                if (typeof e === 'string' && !errors.includes(e)) {
                  errors.push(e);
                }
              }
            }
            if (Array.isArray(bucketValidation.warnings)) {
              for (const w of bucketValidation.warnings) {
                if (typeof w === 'string' && !warnings.includes(w)) {
                  warnings.push(w);
                }
              }
            }
          }
        } catch (err: any) {
          errors.push(`Validation failed for week ${week.weekNumber}: ${err?.message || 'Unknown error'}`);
        }
      }
    } catch (err: any) {
      errors.push(err?.message || 'Failed to validate week buckets');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      season,
      validationDate: new Date().toISOString()
    };
  }

  /**
   * Publish a season
   */
  async publishSeason(seasonId: number, publishedBy: number): Promise<Season> {
    // 1. Validate before publishing
    const validation = await this.validateOnPublish(seasonId);
    
    if (!validation.isValid) {
      ErrorHandler.handleValidationError(
        `Cannot publish season: ${validation.errors.join(', ')}`
      );
    }

    // 2. Update status to PUBLISHED
    const updatedSeason = await this.updateSeason(seasonId, { status: 'PUBLISHED' }, publishedBy);
    
    // 3. Create changelog entry for publishing
    try {
      await this.changelogService.createChangelog({
        entityId: seasonId,
        entityType: EntityType.SEASON,
        modifiedBy: publishedBy,
        changeReason: 'Season published',
        previousState: { ...updatedSeason, status: 'DRAFT' },
        newState: updatedSeason
      });
    } catch (error) {
      // Log error but don't fail the publishing
      console.error('Failed to create changelog for season publishing:', error);
    }

    return updatedSeason;
  }

  /**
   * Create 4 weeks for a season
   * Each week is exactly 7 days, with no gaps between weeks
   */
  private async createWeeksForSeason(season: Season): Promise<Week[]> {
    const weeks: Week[] = [];
    const startDate = new Date(season.startDate);
    
    for (let weekNumber = 1; weekNumber <= 4; weekNumber++) {
      let weekStartDate: Date;
      
      if (weekNumber === 1) {
        // First week starts exactly at season start date
        weekStartDate = new Date(startDate);
      } else {
        // Subsequent weeks start immediately after the previous week ends
        const previousWeek = weeks[weekNumber - 2];
        weekStartDate = new Date(previousWeek.endDate);
        // Add 1 millisecond to ensure no gap
        weekStartDate.setMilliseconds(weekStartDate.getMilliseconds() + 1);
      }
      
      const weekEndDate = new Date(weekStartDate);
      weekEndDate.setDate(weekStartDate.getDate() + 6);
      weekEndDate.setHours(23, 59, 59, 999);
      
      const week = await this.weekRepo.create({
        seasonId: season.id,
        weekNumber,
        startDate: weekStartDate.toISOString(),
        endDate: weekEndDate.toISOString()
      }, season.createdBy);
      
      weeks.push(week);
    }
    
    return weeks;
  }

  /**
   * Update weeks for a season when start date changes
   * Uses update instead of delete to maintain foreign key integrity
   * Ensures weeks are continuous with no gaps
   */
  private async updateWeeksForSeason(season: Season): Promise<Week[]> {
    const existingWeeks = await this.weekRepo.findWeeksBySeason(season.id);
    const updatedWeeks: Week[] = [];
    
    // Calculate new dates based on new season start date
    const startDate = new Date(season.startDate);
    
    for (let i = 0; i < existingWeeks.length; i++) {
      const week = existingWeeks[i];
      const weekNumber = i + 1;
      
      let weekStartDate: Date;
      
      if (weekNumber === 1) {
        // First week starts exactly at season start date
        weekStartDate = new Date(startDate);
      } else {
        // Subsequent weeks start immediately after the previous week ends
        const previousWeek = updatedWeeks[weekNumber - 2];
        weekStartDate = new Date(previousWeek.endDate);
        // Add 1 millisecond to ensure no gap
        weekStartDate.setMilliseconds(weekStartDate.getMilliseconds() + 1);
      }
      
      const weekEndDate = new Date(weekStartDate);
      weekEndDate.setDate(weekStartDate.getDate() + 6);
      weekEndDate.setHours(23, 59, 59, 999);
      
      // Update existing week instead of deleting (maintains foreign key relationships)
      const updatedWeek = await this.weekRepo.update(week.id, {
        startDate: weekStartDate.toISOString(),
        endDate: weekEndDate.toISOString()
      }, season.updatedBy);
      
      updatedWeeks.push(updatedWeek);
    }
    
    return updatedWeeks;
  }

  /**
   * Validate season creation business rules
   */
  private async validateSeasonCreation(data: SeasonCreate, createdBy: number): Promise<void> {
    // Validate future start date
    this.validateFutureStartDate(data.startDate);
    
    // Validate no season overlap
    const startDate = new Date(data.startDate);
    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + 28); // 4 weeks
    
    await this.validateSeasonOverlap(startDate.toISOString(), endDate.toISOString());
  }

  /**
   * Validate season update business rules
   */
  private async validateSeasonUpdate(id: number, data: SeasonUpdate, updatedBy: number): Promise<void> {
    const currentSeason = await this.seasonRepo.get(id);
    
    // Cannot modify published or archived seasons
    if (currentSeason.status === 'PUBLISHED') {
      ErrorHandler.handleValidationError('Cannot modify published seasons');
    }
    
    if (currentSeason.status === 'ARCHIVED') {
      ErrorHandler.handleValidationError('Cannot modify archived seasons');
    }

    // If updating start date, validate future date and no overlap
    if (data.startDate) {
      this.validateFutureStartDate(data.startDate);
      
      const startDate = new Date(data.startDate);
      const endDate = new Date(startDate);
      endDate.setDate(startDate.getDate() + 28);
      
      await this.validateSeasonOverlap(startDate.toISOString(), endDate.toISOString(), id);
    }
  }

  /**
   * Validate season deletion business rules
   */
  private async validateSeasonDeletion(id: number): Promise<void> {
    const season = await this.seasonRepo.get(id);
    
    // Cannot delete published seasons
    if (season.status === 'PUBLISHED') {
      ErrorHandler.handleValidationError('Cannot delete published seasons');
    }
  }

  /**
   * Validate future start date
   */
  private validateFutureStartDate(startDate: string): void {
    const start = new Date(startDate);
    const now = new Date();
    
    if (start <= now) {
      ErrorHandler.handleValidationError('Season start date must be in the future');
    }
  }

  /**
   * Validate no season overlap
   */
  private async validateSeasonOverlap(startDate: string, endDate: string, excludeSeasonId?: number): Promise<void> {
    const overlappingSeasons = await this.seasonRepo.findOverlappingPublishedSeasons(startDate, endDate, excludeSeasonId);
    
    if (overlappingSeasons.length > 0) {
      const seasonNames = overlappingSeasons.map((s: Season) => s.title).join(', ');
      ErrorHandler.handleValidationError(
        `Season dates overlap with existing seasons: ${seasonNames}`
      );
    }
  }

  /**
   * Validate week coverage (placeholder for future functionality)
   */
  private async validateWeekCoverage(seasonId: number): Promise<void> {
    // TODO: Implement week coverage validation logic
    // This is a placeholder for future functionality
    // Will validate week-specific business rules
    
    // For now, just ensure weeks exist and have proper structure
    const weeks = await this.weekRepo.findWeeksBySeason(seasonId);
    
    if (weeks.length !== 4) {
      ErrorHandler.handleValidationError(`Season must have exactly 4 weeks, found ${weeks.length}`);
    }

    // Check for date gaps between weeks
    for (let i = 0; i < weeks.length - 1; i++) {
      const currentWeek = weeks[i];
      const nextWeek = weeks[i + 1];
      
      const currentWeekEnd = new Date(currentWeek.endDate);
      const nextWeekStart = new Date(nextWeek.startDate);
      
      // Allow for very small time differences (less than 1 second) due to timezone handling
      const timeDifference = nextWeekStart.getTime() - currentWeekEnd.getTime();
      const maxAllowedGap = 1000; // 1 second in milliseconds
      
      if (timeDifference > maxAllowedGap) {
        ErrorHandler.handleValidationError(`Gap detected between week ${i + 1} and week ${i + 2}. Gap: ${timeDifference}ms`);
      }
    }
  }

  /**
   * Check if persona rules are valid using BucketService validation
   */
  private hasValidPersonaRules(personaRules: any): boolean {
    return this.bucketService.hasValidPersonaRules(personaRules);
  }
} 