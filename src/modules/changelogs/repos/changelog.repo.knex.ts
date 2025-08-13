import { Knex } from 'knex';
import { ChangelogRepo } from './changelog.repo';
import { Changelog, ChangelogCreate, ChangelogUpdate, ChangelogQuery, EntityType } from '../types/changelog';
import { ErrorHandler } from '../../../shared';
import { getCurrentUTC } from '../../../shared/utils/dateUtils';

export class KnexChangelogRepo implements ChangelogRepo {
  constructor(private readonly knex: Knex) {}

  async create(changelog: ChangelogCreate): Promise<Changelog> {
    try {
      const now = getCurrentUTC();
      
      const [row] = await this.knex('changelogs')
        .insert({
          entity_id: changelog.entityId,
          entity_type: changelog.entityType,
          modified_by: changelog.modifiedBy,
          modified_at: now,
          change_reason: changelog.changeReason,
          previous_state: changelog.previousState,
          new_state: changelog.newState,
          change_summary: changelog.changeSummary,
          created_at: now,
          updated_at: now
        })
        .returning('*');

      if (!row) {
        throw new Error('Failed to create changelog');
      }

      return this.mapRowToChangelog(row);
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  async get(id: number): Promise<Changelog | undefined> {
    try {
      const row = await this.knex('changelogs')
        .where('id', id)
        .first();

      return row ? this.mapRowToChangelog(row) : undefined;
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  async update(id: number, changelog: ChangelogUpdate): Promise<Changelog> {
    try {
      const updateData: any = {
        updated_at: getCurrentUTC()
      };

      if (changelog.changeReason !== undefined) {
        updateData.change_reason = changelog.changeReason;
      }
      if (changelog.changeSummary !== undefined) {
        updateData.change_summary = changelog.changeSummary;
      }

      const [row] = await this.knex('changelogs')
        .where('id', id)
        .update(updateData)
        .returning('*');

      if (!row) {
        throw new Error('Changelog not found');
      }

      return this.mapRowToChangelog(row);
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  async delete(id: number): Promise<boolean> {
    try {
      const deletedCount = await this.knex('changelogs')
        .where('id', id)
        .del();

      return deletedCount > 0;
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  async find(query: ChangelogQuery): Promise<Changelog[]> {
    try {
      let queryBuilder = this.knex('changelogs');

      // Apply filters
      if (query.entityId) {
        queryBuilder = queryBuilder.where('entity_id', query.entityId);
      }

      if (query.entityType) {
        queryBuilder = queryBuilder.where('entity_type', query.entityType);
      }

      if (query.modifiedBy) {
        queryBuilder = queryBuilder.where('modified_by', query.modifiedBy);
      }

      if (query.startDate) {
        queryBuilder = queryBuilder.where('modified_at', '>=', query.startDate);
      }

      if (query.endDate) {
        queryBuilder = queryBuilder.where('modified_at', '<=', query.endDate);
      }

      // Apply ordering
      const orderBy = query.orderBy || 'createdAt';
      const order = query.order || 'desc';
      const orderColumn = orderBy === 'createdAt' ? 'created_at' : 'modified_at';
      
      queryBuilder = queryBuilder.orderBy(orderColumn, order);

      // Apply pagination
      if (query.limit) {
        queryBuilder = queryBuilder.limit(query.limit);
      }

      if (query.offset) {
        queryBuilder = queryBuilder.offset(query.offset);
      }

      const rows = await queryBuilder;
      return rows.map(row => this.mapRowToChangelog(row));
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  async count(query: ChangelogQuery): Promise<number> {
    try {
      let queryBuilder = this.knex('changelogs').count('* as count').first();

      // Apply filters (same as find method)
      if (query.entityId) {
        queryBuilder = queryBuilder.where('entity_id', query.entityId);
      }

      if (query.entityType) {
        queryBuilder = queryBuilder.where('entity_type', query.entityType);
      }

      if (query.modifiedBy) {
        queryBuilder = queryBuilder.where('modified_by', query.modifiedBy);
      }

      if (query.startDate) {
        queryBuilder = queryBuilder.where('modified_at', '>=', query.startDate);
      }

      if (query.endDate) {
        queryBuilder = queryBuilder.where('modified_at', '<=', query.endDate);
      }

      const result = await queryBuilder;
      return result ? parseInt(result.count as string) : 0;
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  async findByEntity(entityId: number, entityType: string): Promise<Changelog[]> {
    try {
      const rows = await this.knex('changelogs')
        .where({
          entity_id: entityId,
          entity_type: entityType
        })
        .orderBy('modified_at', 'desc');

      return rows.map(row => this.mapRowToChangelog(row));
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  async findByUser(userId: number): Promise<Changelog[]> {
    try {
      const rows = await this.knex('changelogs')
        .where('modified_by', userId)
        .orderBy('modified_at', 'desc');

      return rows.map(row => this.mapRowToChangelog(row));
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  async findByDateRange(startDate: string, endDate: string): Promise<Changelog[]> {
    try {
      const rows = await this.knex('changelogs')
        .whereBetween('modified_at', [startDate, endDate])
        .orderBy('modified_at', 'desc');

      return rows.map(row => this.mapRowToChangelog(row));
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  private mapRowToChangelog(row: any): Changelog {
    return {
      id: row.id,
      entityId: row.entity_id,
      entityType: row.entity_type as EntityType,
      modifiedBy: row.modified_by,
      modifiedAt: row.modified_at,
      changeReason: row.change_reason,
      previousState: row.previous_state,
      newState: row.new_state,
      changeSummary: row.change_summary,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
} 