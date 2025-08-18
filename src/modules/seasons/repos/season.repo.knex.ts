import { Knex } from 'knex';
import { SeasonRepo } from './season.repo';
import { Season, SeasonCreate, SeasonUpdate, SeasonQuery } from '../types/season';
import { ErrorHandler } from '../../../shared';
import { ErrorCodes } from '../../../shared/errors/errorCodes';
import { getCurrentUTC, ensureUTC, getStartOfDayUTC } from '../../../shared/utils/dateUtils';

export function knexSeasonRepo(seasonDb: Knex): SeasonRepo {
  const table = 'seasons';

  return {
    async find(query: SeasonQuery = {}) {
      try {
        const { 
          limit, 
          skip, 
          sort, 
          select, 
          status, 
          startDateFrom, 
          startDateTo, 
          endDateFrom, 
          endDateTo, 
          search,
          ...whereClause 
        } = query;
        
        let queryBuilder = seasonDb(table);
        
        // Apply status filter
        if (status) {
          queryBuilder = queryBuilder.where({ status });
        }
        
        // Apply date range filters
        if (startDateFrom) {
          queryBuilder = queryBuilder.where('start_date', '>=', ensureUTC(startDateFrom));
        }
        if (startDateTo) {
          queryBuilder = queryBuilder.where('start_date', '<=', ensureUTC(startDateTo));
        }
        if (endDateFrom) {
          queryBuilder = queryBuilder.where('end_date', '>=', ensureUTC(endDateFrom));
        }
        if (endDateTo) {
          queryBuilder = queryBuilder.where('end_date', '<=', ensureUTC(endDateTo));
        }
        
        // Apply search filter
        if (search) {
          queryBuilder = queryBuilder.where(function(this: any) {
            this.where('title', 'ilike', `%${search}%`)
              .orWhere('id', '=', parseInt(search) || 0); // Use simple integer comparison instead of CAST
          });
        }
        
        // Apply additional where conditions
        if (Object.keys(whereClause).length > 0) {
          queryBuilder = queryBuilder.where(whereClause);
        }
        
        // Apply sorting
        if (sort) {
          try {
            if (typeof sort === 'string') {
              // Parse JSON string format
              const sortObj = JSON.parse(sort);
              Object.entries(sortObj).forEach(([field, order]) => {
                if (order === 'asc' || order === 'desc') {
                  queryBuilder = queryBuilder.orderBy(field, order);
                }
              });
            } else if (typeof sort === 'object') {
              // Handle object format from frontend: { field: 'column_name', order: 'asc' }
              if ('field' in sort && 'order' in sort) {
                const field = (sort as any).field;
                const order = (sort as any).order;
                if (field && (order === 'asc' || order === 'desc')) {
                  queryBuilder = queryBuilder.orderBy(field, order);
                }
              } else {
                // Handle direct object format: { column_name: 'asc' }
                Object.entries(sort).forEach(([field, order]) => {
                  if (order === 'asc' || order === 'desc') {
                    queryBuilder = queryBuilder.orderBy(field, order);
                  }
                });
              }
            } else {
              console.warn('Invalid sort parameter format:', sort);
            }
          } catch (error) {
            console.error('Error parsing sort parameter:', error);
            // Continue without sorting if parsing fails
          }
        } else {
          // Default sorting by start_date descending
          queryBuilder = queryBuilder.orderBy('start_date', 'desc');
        }
        
        // Apply pagination
        if (limit) {
          queryBuilder = queryBuilder.limit(limit);
        }
        if (skip) {
          queryBuilder = queryBuilder.offset(skip);
        }
        
        // Apply field selection
        if (select) {
          queryBuilder = queryBuilder.select(select);
        } else {
          queryBuilder = queryBuilder.select('*');
        }
        
        console.log('Season query SQL:', queryBuilder.toString());
        
        const rows = await queryBuilder;
        
        // Transform database rows to interface format
        return rows.map(row => ({
          id: row.id,
          title: row.title,
          startDate: row.start_date,
          endDate: row.end_date,
          status: row.status,
          reward: row.reward,
          createdBy: row.created_by,
          updatedBy: row.updated_by,
          createdAt: row.created_at,
          updatedAt: row.updated_at
        }));
      } catch (error) {
        console.error('Season repository find error:', error);
        throw error;
      }
    },

    async get(id: number) {
      const row = await seasonDb(table).where({ id }).first();
      if (!row) {
        ErrorHandler.handleNotFound(`Season with id ${id} not found`);
      }
      
      return {
        id: row.id,
        title: row.title,
        startDate: row.start_date,
        endDate: row.end_date,
        status: row.status,
        reward: row.reward,
        createdBy: row.created_by,
        updatedBy: row.updated_by,
        createdAt: row.created_at,
        updatedAt: row.updated_at
      };
    },

    async create(data: SeasonCreate, createdBy: number) {
      try {
        // Ensure start date is in UTC format
        const utcStartDate = ensureUTC(data.startDate);
        
        // Auto-generate end date (4 weeks from start date)
        const startDate = new Date(utcStartDate);
        const endDate = new Date(startDate);
        endDate.setDate(startDate.getDate() + 28); // 4 weeks = 28 days
        const utcEndDate = endDate.toISOString();
        
        // Note: Validation is handled in the service layer
        // Repository only handles data persistence
        
        const [row] = await seasonDb(table)
          .insert({
            title: data.title,
            start_date: utcStartDate,
            end_date: utcEndDate,
            reward: data.reward, // Pass object directly for jsonb field
            status: 'DRAFT',
            created_by: createdBy,
            updated_by: createdBy,
            created_at: getCurrentUTC(),
            updated_at: getCurrentUTC()
          })
          .returning('*');
        
        return {
          id: row.id,
          title: row.title,
          startDate: row.start_date,
          endDate: row.end_date,
          status: row.status,
          reward: row.reward,
          createdBy: row.created_by,
          updatedBy: row.updated_by,
          createdAt: row.created_at,
          updatedAt: row.updated_at
        };
      } catch (error: any) {
        if (error.code === ErrorCodes.UNIQUE_VIOLATION) {
          ErrorHandler.handleUniqueViolation('title', data.title);
        }
        ErrorHandler.handleDatabaseError(error);
      }
    },

    async update(id: number, data: SeasonUpdate, updatedBy: number) {
      try {
        // Get current season to check if it's archived or published
        const currentSeason = await this.get(id);
        if (currentSeason.status === 'ARCHIVED') {
          ErrorHandler.handleValidationError('Cannot modify archived seasons');
        }
        if (currentSeason.status === 'PUBLISHED') {
          ErrorHandler.handleValidationError('Cannot modify published seasons');
        }
        
        // Note: Validation is handled in the service layer
        // Repository only handles data persistence and status checks
        
        // Prepare update data
        const updateData: any = {
          updated_by: updatedBy,
          updated_at: getCurrentUTC()
        };
        
        if (data.title !== undefined) updateData.title = data.title;
        if (data.startDate !== undefined) {
          const utcStartDate = ensureUTC(data.startDate);
          updateData.start_date = utcStartDate;
          
          // Auto-recalculate end date when start date changes
          const startDate = new Date(utcStartDate);
          const endDate = new Date(startDate);
          endDate.setDate(startDate.getDate() + 28); // 4 weeks = 28 days
          updateData.end_date = endDate.toISOString();
        }
        if (data.status !== undefined) updateData.status = data.status;
        if (data.reward !== undefined) {
          updateData.reward = data.reward; // Pass object directly for jsonb field
        }
        
        const [row] = await seasonDb(table)
          .where({ id })
          .update(updateData)
          .returning('*');
        
        if (!row) {
          ErrorHandler.handleNotFound(`Season with id ${id} not found`);
        }
        
        return {
          id: row.id,
          title: row.title,
          startDate: row.start_date,
          endDate: row.end_date,
          status: row.status,
          reward: row.reward,
          createdBy: row.created_by,
          updatedBy: row.updated_by,
          createdAt: row.created_at,
          updatedAt: row.updated_at
        };
      } catch (error: any) {
        if (error.code === ErrorCodes.UNIQUE_VIOLATION) {
          ErrorHandler.handleUniqueViolation('title', data.title || '');
        }
        ErrorHandler.handleDatabaseError(error);
      }
    },

    async delete(id: number) {
      const currentSeason = await this.get(id);
      if (currentSeason.status === 'PUBLISHED') {
        ErrorHandler.handleValidationError('Cannot delete published seasons');
      }
      
      const deleted = await seasonDb(table).where({ id }).del();
      if (deleted === 0) {
        ErrorHandler.handleNotFound(`Season with id ${id} not found`);
      }
    },

    async count(query: SeasonQuery = {}) {
      const { 
        status, 
        startDateFrom, 
        startDateTo, 
        endDateFrom, 
        endDateTo, 
        search,
        ...whereClause 
      } = query;
      
      let queryBuilder = seasonDb(table).count('* as count');
      
      // Apply the same filters as find method
      if (status) {
        queryBuilder = queryBuilder.where({ status });
      }
      
      if (startDateFrom) {
        queryBuilder = queryBuilder.where('start_date', '>=', ensureUTC(startDateFrom));
      }
      if (startDateTo) {
        queryBuilder = queryBuilder.where('start_date', '<=', ensureUTC(startDateTo));
      }
      if (endDateFrom) {
        queryBuilder = queryBuilder.where('end_date', '>=', ensureUTC(endDateFrom));
      }
      if (endDateTo) {
        queryBuilder = queryBuilder.where('end_date', '<=', ensureUTC(endDateTo));
      }
      
      if (search) {
        queryBuilder = queryBuilder.where(function(this: any) {
          this.where('title', 'ilike', `%${search}%`)
            .orWhereRaw('CAST(id AS TEXT)', 'ilike', `%${search}%`);
        });
      }
      
      if (Object.keys(whereClause).length > 0) {
        queryBuilder = queryBuilder.where(whereClause);
      }
      
      const result = await queryBuilder;
      return parseInt(result[0].count as string);
    },

    async getActiveSeason() {
      const row = await seasonDb(table)
        .where({ status: 'PUBLISHED' })
        .where('start_date', '<=', getCurrentUTC())
        .where('end_date', '>=', getCurrentUTC())
        .first();
      
      if (!row) return null;
      
      return {
        id: row.id,
        title: row.title,
        startDate: row.start_date,
        endDate: row.end_date,
        status: row.status,
        reward: row.reward,
        createdBy: row.created_by,
        updatedBy: row.updated_by,
        createdAt: row.created_at,
        updatedAt: row.updated_at
      };
    },

    async getPublishedSeasons() {
      const rows = await seasonDb(table)
        .where({ status: 'PUBLISHED' })
        .orderBy('start_date', 'desc');
      
      return rows.map(row => ({
        id: row.id,
        title: row.title,
        startDate: row.start_date,
        endDate: row.end_date,
        status: row.status,
        reward: row.reward,
        createdBy: row.created_by,
        updatedBy: row.updated_by,
        createdAt: row.created_at,
        updatedAt: row.updated_at
      }));
    },

    /**
     * Finds overlapping PUBLISHED seasons for validation purposes
     * This is a data access method - validation logic is in the service layer
     */
    async findOverlappingPublishedSeasons(startDate: string, endDate: string, excludeId?: number): Promise<Season[]> {
      let queryBuilder = seasonDb(table)
        .where({ status: 'PUBLISHED' })
        .where(function(this: any) {
          this.where(function(this: any) {
            this.where('start_date', '<', endDate)
              .andWhere('end_date', '>', startDate);
          });
        });
      
      if (excludeId) {
        queryBuilder = queryBuilder.whereNot({ id: excludeId });
      }
      
      const rows = await queryBuilder;
      return rows.map(row => ({
        id: row.id,
        title: row.title,
        startDate: row.start_date,
        endDate: row.end_date,
        status: row.status,
        reward: row.reward,
        createdBy: row.created_by,
        updatedBy: row.updated_by,
        createdAt: row.created_at,
        updatedAt: row.updated_at
      }));
    }
  };
}