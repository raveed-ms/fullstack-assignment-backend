import { Knex } from 'knex';
import { PlayerChangelog, ChangelogQuery } from '../types/changelog';
import { ChangelogRepo } from './changelog.repo';
import { ErrorHandler } from '../../../shared';

export function knexChangelogRepo(cmsDb: Knex): ChangelogRepo {
  const table = 'player_changelogs';

  return {
    async find(query: ChangelogQuery = {}): Promise<PlayerChangelog[]> {
      try {
        const {
          limit = 50,
          skip = 0,
          from_date,
          to_date,
          sort = { field: 'modified_at', order: 'desc' }
        } = query;

        let queryBuilder = cmsDb(table)
          .orderBy(sort.field, sort.order)
          .limit(limit)
          .offset(skip);

        // Apply date filters if provided
        if (from_date) {
          queryBuilder = queryBuilder.where('modified_at', '>=', from_date);
        }
        if (to_date) {
          queryBuilder = queryBuilder.where('modified_at', '<=', to_date);
        }

        const results = await queryBuilder;

        // Parse JSON fields for each result
        return results.map(result => ({
          ...result,
          previous_state: typeof result.previous_state === 'string' ? JSON.parse(result.previous_state) : result.previous_state,
          new_state: typeof result.new_state === 'string' ? JSON.parse(result.new_state) : result.new_state,
          changes_summary: typeof result.changes_summary === 'string' ? JSON.parse(result.changes_summary) : result.changes_summary
        }));
      } catch (error) {
        ErrorHandler.handleDatabaseError(error);
      }
    },

    async count(): Promise<number> {
      try {
        const [result] = await cmsDb(table).count('* as count');
        return parseInt(result.count as string);
      } catch (error) {
        ErrorHandler.handleDatabaseError(error);
      }
    },

    async create(entry: Omit<PlayerChangelog, 'id'>): Promise<PlayerChangelog> {
      try {
        const [result] = await cmsDb(table)
          .insert({
            player_id: entry.player_id,
            cms_user_id: entry.cms_user_id,
            modified_at: entry.modified_at,
            change_reason: entry.change_reason,
            previous_state: JSON.stringify(entry.previous_state),
            new_state: JSON.stringify(entry.new_state),
            changes_summary: JSON.stringify(entry.changes_summary)
          })
          .returning('*');
          // Parse JSON fields
          // return {
            //   ...result,
            //   previous_state: JSON.parse(result.previous_state),
            //   new_state: JSON.parse(result.new_state),
            //   changes_summary: JSON.parse(result.changes_summary)
            // };
        // const safeParse = (v: any) => (typeof v === 'string' ? JSON.parse(v) : v);
        // return {
        //   ...result,
        //   previous_state: safeParse(result.previous_state),
        //   new_state: safeParse(result.new_state),
        //   changes_summary: safeParse(result.changes_summary)
        // };
        return result;
      } catch (error) {
        ErrorHandler.handleDatabaseError(error);
      }
    },

    async findByPlayerId(playerId: string, query: ChangelogQuery = {}): Promise<PlayerChangelog[]> {
      try {
        const {
          limit = 50,
          skip = 0,
          from_date,
          to_date,
          sort = { field: 'modified_at', order: 'desc' }
        } = query;

        let queryBuilder = cmsDb(table)
          .where({ player_id: playerId })
          .orderBy(sort.field, sort.order)
          .limit(limit)
          .offset(skip);

        // Apply date filters if provided
        if (from_date) {
          queryBuilder = queryBuilder.where('modified_at', '>=', from_date);
        }
        if (to_date) {
          queryBuilder = queryBuilder.where('modified_at', '<=', to_date);
        }

        const results = await queryBuilder;

        // Parse JSON fields for each result
        return results.map(result => ({
          ...result,
          previous_state: typeof result.previous_state === 'string' ? JSON.parse(result.previous_state) : result.previous_state,
          new_state: typeof result.new_state === 'string' ? JSON.parse(result.new_state) : result.new_state,
          changes_summary: typeof result.changes_summary === 'string' ? JSON.parse(result.changes_summary) : result.changes_summary
        }));
      } catch (error) {
        ErrorHandler.handleDatabaseError(error);
      }
    },

    async findByCmsUser(cmsUserId: number, query: ChangelogQuery = {}): Promise<PlayerChangelog[]> {
      try {
        const {
          limit = 50,
          skip = 0,
          from_date,
          to_date,
          sort = { field: 'modified_at', order: 'desc' }
        } = query;

        let queryBuilder = cmsDb(table)
          .where({ cms_user_id: cmsUserId })
          .orderBy(sort.field, sort.order)
          .limit(limit)
          .offset(skip);

        // Apply date filters if provided
        if (from_date) {
          queryBuilder = queryBuilder.where('modified_at', '>=', from_date);
        }
        if (to_date) {
          queryBuilder = queryBuilder.where('modified_at', '<=', to_date);
        }

        const results = await queryBuilder;

        // Parse JSON fields for each result
        return results.map(result => ({
          ...result,
          previous_state: typeof result.previous_state === 'string' ? JSON.parse(result.previous_state) : result.previous_state,
          new_state: typeof result.new_state === 'string' ? JSON.parse(result.new_state) : result.new_state,
          changes_summary: typeof result.changes_summary === 'string' ? JSON.parse(result.changes_summary) : result.changes_summary
        }));
      } catch (error) {
        ErrorHandler.handleDatabaseError(error);
      }
    },

    async countByPlayerId(playerId: string): Promise<number> {
      try {
        const [result] = await cmsDb(table)
          .where({ player_id: playerId })
          .count('* as count');
        
        return parseInt(result.count as string);
      } catch (error) {
        ErrorHandler.handleDatabaseError(error);
      }
    },

    async countByCmsUser(cmsUserId: number): Promise<number> {
      try {
        const [result] = await cmsDb(table)
          .where({ cms_user_id: cmsUserId })
          .count('* as count');
        
        return parseInt(result.count as string);
      } catch (error) {
        ErrorHandler.handleDatabaseError(error);
      }
    }
  };
}