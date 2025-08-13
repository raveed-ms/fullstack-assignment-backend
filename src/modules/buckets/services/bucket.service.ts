import { BucketRepo } from '../repos/bucket.repo';
import { Bucket, BucketCreate, BucketUpdate, BucketQuery } from '../types/bucket';
import { ErrorHandler } from '../../../shared';
import { getCurrentUTC } from '../../../shared/utils/dateUtils';
import { ChangelogService, EntityType } from '../../changelogs';

export class BucketService {
  constructor(
    private bucketRepo: BucketRepo,
    private changelogService: ChangelogService
  ) {}

  /**
   * List buckets with filtering and pagination
   */
  async listBuckets(query: BucketQuery = {}): Promise<Bucket[]> {
    return this.bucketRepo.find(query);
  }

  /**
   * Get bucket by ID
   */
  async getBucket(id: number): Promise<Bucket> {
    return this.bucketRepo.get(id);
  }

  /**
   * Create a new bucket
   */
  async createBucket(data: BucketCreate, createdBy: number): Promise<Bucket> {
    // Validate persona rules
    this.validatePersonaRules(data.personaRules);
    
    // Validate priority uniqueness
    const isPriorityUnique = await this.bucketRepo.validatePriorityUnique(
      data.seasonId, 
      data.weekId, 
      data.priority
    );
    
    if (!isPriorityUnique) {
      ErrorHandler.handleBadRequest(
        `Priority ${data.priority} already exists for season ${data.seasonId}, week ${data.weekId}. Priority must be unique per week.`
      );
    }

    // Create the bucket
    const createdBucket = await this.bucketRepo.create(data, createdBy);

    // Create changelog entry for bucket creation
    try {
      await this.changelogService.createChangelog({
        entityId: createdBucket.id,
        entityType: EntityType.BUCKET,
        modifiedBy: createdBy,
        changeReason: 'Bucket created',
        previousState: null, // No previous state for creation
        newState: createdBucket
      });
    } catch (error) {
      // Log error but don't fail the creation
      console.error('Failed to create changelog for bucket creation:', error);
    }

    return createdBucket;
  }

  /**
   * Update an existing bucket
   */
  async updateBucket(id: number, data: BucketUpdate, updatedBy: number): Promise<Bucket> {
    // Get current bucket to check permissions
    const currentBucket = await this.bucketRepo.get(id);
    
    // Validate persona rules if updating
    if (data.personaRules) {
      this.validatePersonaRules(data.personaRules);
    }

    // Validate priority uniqueness if updating priority
    if (data.priority !== undefined) {
      const isPriorityUnique = await this.bucketRepo.validatePriorityUnique(
        data.seasonId || currentBucket.seasonId,
        data.weekId || currentBucket.weekId,
        data.priority,
        id // exclude current bucket
      );
      
      if (!isPriorityUnique) {
        ErrorHandler.handleBadRequest(
          `Priority ${data.priority} already exists for season ${data.seasonId || currentBucket.seasonId}, week ${data.weekId || currentBucket.weekId}. Priority must be unique per week.`
        );
      }
    }

    // Update the bucket
    const updatedBucket = await this.bucketRepo.update(id, data, updatedBy);

    // Create changelog entry for the update
    try {
      await this.changelogService.createChangelog({
        entityId: id,
        entityType: EntityType.BUCKET,
        modifiedBy: updatedBy,
        changeReason: 'Bucket details updated',
        previousState: currentBucket,
        newState: updatedBucket
      });
    } catch (error) {
      // Log error but don't fail the update
      console.error('Failed to create changelog for bucket update:', error);
    }

    return updatedBucket;
  }

  /**
   * Delete a bucket
   */
  async deleteBucket(id: number, deletedBy: number): Promise<void> {
    // Get current bucket for changelog
    const currentBucket = await this.bucketRepo.get(id);
    
    // Delete the bucket
    await this.bucketRepo.delete(id);

    // Create changelog entry for bucket deletion
    try {
      await this.changelogService.createChangelog({
        entityId: id,
        entityType: EntityType.BUCKET,
        modifiedBy: deletedBy,
        changeReason: 'Bucket deleted',
        previousState: currentBucket,
        newState: null // No new state for deletion
      });
    } catch (error) {
      // Log error but don't fail the deletion
      console.error('Failed to create changelog for bucket deletion:', error);
    }
  }

  /**
   * Get buckets by season
   */
  async getBucketsBySeason(seasonId: number): Promise<Bucket[]> {
    return this.bucketRepo.findBucketsBySeason(seasonId);
  }

  /**
   * Get buckets by week
   */
  async getBucketsByWeek(weekId: number): Promise<Bucket[]> {
    return this.bucketRepo.findBucketsByWeek(weekId);
  }

  /**
   * Get buckets by event
   */
  async getBucketsByEvent(eventId: number): Promise<Bucket[]> {
    return this.bucketRepo.findBucketsByEvent(eventId);
  }

  /**
   * Get buckets by season and week
   */
  async getBucketsBySeasonAndWeek(seasonId: number, weekId: number): Promise<Bucket[]> {
    return this.bucketRepo.findBucketsBySeasonAndWeek(seasonId, weekId);
  }

  /**
   * Count buckets with optional filtering
   */
  async countBuckets(query: BucketQuery = {}): Promise<number> {
    return this.bucketRepo.count(query);
  }

  /**
   * Validate buckets for season/week publishing
   * This function checks if all buckets are ready for publishing
   */
  async validateOnPublish(seasonId: number, weekId: number): Promise<{
    isValid: boolean;
    errors: string[];
    warnings: string[];
    bucketCount: number;
    bucketsWithoutEvents: number;
    bucketsWithEmptyRules: number;
    priorityGaps: number[];
  }> {
    const buckets = await this.bucketRepo.findBucketsBySeasonAndWeek(seasonId, weekId);
    
    if (buckets.length === 0) {
      return {
        isValid: false,
        errors: ['No buckets found for this season/week combination'],
        warnings: [],
        bucketCount: 0,
        bucketsWithoutEvents: 0,
        bucketsWithEmptyRules: 0,
        priorityGaps: []
      };
    }

    const errors: string[] = [];
    const warnings: string[] = [];
    let bucketsWithoutEvents = 0;
    let bucketsWithEmptyRules = 0;
    const priorities = buckets.map(b => b.priority).sort((a, b) => a - b);
    const priorityGaps: number[] = [];

    // Check each bucket
    for (const bucket of buckets) {
      // Check if bucket has an event attached
      if (!bucket.eventId) {
        bucketsWithoutEvents++;
        errors.push(`Bucket "${bucket.name}" (ID: ${bucket.id}) has no event attached`);
      }

      // Check if bucket has meaningful persona rules
      if (!this.hasValidPersonaRules(bucket.personaRules)) {
        bucketsWithEmptyRules++;
        errors.push(`Bucket "${bucket.name}" (ID: ${bucket.id}) has no valid persona rules defined`);
      }
    }

    // Check for priority gaps (missing priorities)
    const expectedPriorities = Array.from({ length: buckets.length }, (_, i) => i + 1);
    for (const expected of expectedPriorities) {
      if (!priorities.includes(expected)) {
        priorityGaps.push(expected);
        warnings.push(`Priority ${expected} is missing (expected continuous priorities 1-${buckets.length})`);
      }
    }

    // Check if priorities are continuous starting from 1
    if (priorities.length > 0 && priorities[0] !== 1) {
      warnings.push(`Priorities should start from 1, but found starting priority: ${priorities[0]}`);
    }

    // Check if there are duplicate priorities
    const uniquePriorities = new Set(priorities);
    if (uniquePriorities.size !== priorities.length) {
      errors.push('Duplicate priorities found - each bucket must have a unique priority');
    }

    // Check if buckets cover the entire player base (basic validation)
    const hasLevelRules = buckets.some(b => b.personaRules.level);
    const hasMmrRules = buckets.some(b => b.personaRules.mmr);
    const hasSpendingRules = buckets.some(b => b.personaRules.spending);
    
    if (!hasLevelRules && !hasMmrRules && !hasSpendingRules) {
      warnings.push('No buckets have level, MMR, or spending rules - this may not cover all player types');
    }

    // Determine overall validity
    const isValid = errors.length === 0;

    return {
      isValid,
      errors,
      warnings,
      bucketCount: buckets.length,
      bucketsWithoutEvents,
      bucketsWithEmptyRules,
      priorityGaps
    };
  }

  /**
   * Check if persona rules are valid (have at least one meaningful rule)
   */
  private hasValidPersonaRules(personaRules: any): boolean {
    if (!personaRules || typeof personaRules !== 'object') {
      return false;
    }

    // Check if at least one rule has meaningful values
    const hasLevel = personaRules.level && (personaRules.level.min !== undefined || personaRules.level.max !== undefined);
    const hasMmr = personaRules.mmr && (personaRules.mmr.min !== undefined || personaRules.mmr.max !== undefined);
    const hasSpending = personaRules.spending && (personaRules.spending.min !== undefined || personaRules.spending.max !== undefined);

    return hasLevel || hasMmr || hasSpending;
  }

  /**
   * Validate persona rules structure and values
   */
  private validatePersonaRules(personaRules: any): void {
    if (!personaRules || typeof personaRules !== 'object') {
      ErrorHandler.handleBadRequest('Persona rules must be a valid object');
    }

    // Validate level rules if present
    if (personaRules.level) {
      this.validateRange(personaRules.level, 'level');
    }

    // Validate MMR rules if present
    if (personaRules.mmr) {
      this.validateRange(personaRules.mmr, 'mmr');
    }

    // Validate spending rules if present
    if (personaRules.spending) {
      this.validateRange(personaRules.spending, 'spending');
    }

    // Ensure at least one rule is defined
    if (!personaRules.level && !personaRules.mmr && !personaRules.spending) {
      ErrorHandler.handleBadRequest('At least one persona rule (level, mmr, or spending) must be defined');
    }
  }

  /**
   * Validate range values (min, max)
   */
  private validateRange(range: any, fieldName: string): void {
    if (typeof range !== 'object' || !range) {
      ErrorHandler.handleBadRequest(`${fieldName} must be a valid range object`);
    }

    // Check if min or max is provided
    if (range.min === undefined && range.max === undefined) {
      ErrorHandler.handleBadRequest(`${fieldName} must have at least min or max value defined`);
    }

    // Validate min value
    if (range.min !== undefined) {
      if (typeof range.min !== 'number' || range.min < 0) {
        ErrorHandler.handleBadRequest(`${fieldName}.min must be a non-negative number`);
      }
    }

    // Validate max value
    if (range.max !== undefined) {
      if (typeof range.max !== 'number' || range.max < 0) {
        ErrorHandler.handleBadRequest(`${fieldName}.max must be a non-negative number`);
      }
    }

    // Validate min <= max if both are provided
    if (range.min !== undefined && range.max !== undefined && range.min > range.max) {
      ErrorHandler.handleBadRequest(`${fieldName}.min (${range.min}) cannot be greater than ${fieldName}.max (${range.max})`);
    }
  }
} 