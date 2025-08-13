import { Knex } from 'knex';
import { Week, WeekCreate, WeekUpdate, WeekQuery } from '../types/week';
import { WeekRepo } from './week.repo';
import { ErrorHandler } from '../../../shared/utils/errors';
import { getCurrentUTC } from '../../../shared/utils/dateUtils';
import { ensureUTC } from '../../../shared/utils/dateUtils';

/**
 * Knex implementation of Week repository
 */
export function knexWeekRepo(weekDb: Knex): WeekRepo {
  const table = 'weeks';

  // Helper function to map database row to Week entity
  function mapRowToWeek(row: any): Week {
    return {
      id: row.id,
      seasonId: row.season_id,
      weekNumber: row.week_number,
      startDate: row.start_date,
      endDate: row.end_date,
      createdBy: row.created_by,
      updatedBy: row.updated_by,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  return {
    async find(query?: any): Promise<Week[]> {
      if (!query) {
        const rows = await weekDb(table).select('*').orderBy(['season_id', 'week_number']);
        return rows.map(mapRowToWeek);
      }

      const { 
        seasonId, 
        weekNumber, 
        startDate, 
        endDate,
        limit,
        skip,
        sort,
        select,
        ...whereClause 
      } = query;
      
      let queryBuilder = weekDb(table);
      
      // Apply filters (only for simple values, not range queries)
      if (seasonId !== undefined && typeof seasonId === 'number') {
        queryBuilder = queryBuilder.where({ season_id: seasonId });
      }
      if (weekNumber !== undefined && typeof weekNumber === 'number') {
        queryBuilder = queryBuilder.where({ week_number: weekNumber });
      }
      if (startDate !== undefined && typeof startDate === 'string') {
        queryBuilder = queryBuilder.where({ start_date: startDate });
      }
      if (endDate !== undefined && typeof endDate === 'string') {
        queryBuilder = queryBuilder.where({ end_date: endDate });
      }
      
      // Apply additional where conditions with range query support (including range queries for extracted fields)
      const allWhereConditions = {
        ...whereClause,
        ...(typeof seasonId === 'object' ? { seasonId } : {}),
        ...(typeof weekNumber === 'object' ? { weekNumber } : {}),
        ...(typeof startDate === 'object' ? { startDate } : {}),
        ...(typeof endDate === 'object' ? { endDate } : {})
      };
      applyWhereConditions(queryBuilder, allWhereConditions);
      
      // Apply sorting
      if (sort) {
        Object.entries(sort).forEach(([field, order]) => {
          queryBuilder = queryBuilder.orderBy(field, order as 'asc' | 'desc');
        });
      } else {
        queryBuilder = queryBuilder.orderBy(['season_id', 'week_number']);
      }
      
      // Apply pagination
      if (limit) queryBuilder = queryBuilder.limit(limit);
      if (skip) queryBuilder = queryBuilder.offset(skip);
      
      const rows = await queryBuilder.select('*');
      return rows.map(mapRowToWeek);
    },

    async get(id: number) {
      const row = await weekDb(table).where({ id }).first();
      if (!row) {
        ErrorHandler.handleNotFound(`Week with ID ${id} not found`);
      }
      return mapRowToWeek(row);
    },

    async create(data: WeekCreate, createdBy: number): Promise<Week> {
      const now = getCurrentUTC();
      
      const result = await weekDb(table).insert({
        season_id: data.seasonId,
        week_number: data.weekNumber,
        start_date: ensureUTC(data.startDate),
        end_date: ensureUTC(data.endDate),
        created_by: createdBy,
        updated_by: createdBy,
        created_at: now,
        updated_at: now
      }).returning('id');
      
      // Extract the actual ID value from the result
      const id = Array.isArray(result) ? (result[0] as any)?.id : (result as any)?.id;
      if (!id) {
        ErrorHandler.handleValidationError('Failed to get created week ID');
      }
      
      return this.get(id);
    },

    async update(id: number, data: WeekUpdate, updatedBy: number): Promise<Week> {
      const now = getCurrentUTC();
      
      const updateData: any = {
        updated_by: updatedBy,
        updated_at: now
      };
      
      if (data.seasonId !== undefined) updateData.season_id = data.seasonId;
      if (data.weekNumber !== undefined) updateData.week_number = data.weekNumber;
      if (data.startDate !== undefined) updateData.start_date = ensureUTC(data.startDate);
      if (data.endDate !== undefined) updateData.end_date = ensureUTC(data.endDate);
      
      const updatedCount = await weekDb(table)
        .where({ id })
        .update(updateData);
      
      if (updatedCount === 0) {
        ErrorHandler.handleNotFound(`Week with ID ${id} not found`);
      }
      
      return this.get(id);
    },

    async delete(id: number) {
      const deletedCount = await weekDb(table).where({ id }).delete();
      if (deletedCount === 0) {
        ErrorHandler.handleNotFound(`Week with ID ${id} not found`);
      }
    },

    async count(query: WeekQuery = {}) {
      const { 
        seasonId, 
        weekNumber, 
        startDate, 
        endDate,
        ...whereClause 
      } = query;
      
      let queryBuilder = weekDb(table).count('* as count');
      
      // Apply filters (only for simple values, not range queries)
      if (seasonId !== undefined && typeof seasonId === 'number') {
        queryBuilder = queryBuilder.where({ season_id: seasonId });
      }
      if (weekNumber !== undefined && typeof weekNumber === 'number') {
        queryBuilder = queryBuilder.where({ week_number: weekNumber });
      }
      if (startDate !== undefined && typeof startDate === 'string') {
        queryBuilder = queryBuilder.where({ start_date: startDate });
      }
      if (endDate !== undefined && typeof endDate === 'string') {
        queryBuilder = queryBuilder.where({ end_date: endDate });
      }
      
      // Apply additional where conditions with range query support (including range queries for extracted fields)
      const allWhereConditions = {
        ...whereClause,
        ...(typeof seasonId === 'object' ? { seasonId } : {}),
        ...(typeof weekNumber === 'object' ? { weekNumber } : {}),
        ...(typeof startDate === 'object' ? { startDate } : {}),
        ...(typeof endDate === 'object' ? { endDate } : {})
      };
      if (Object.keys(allWhereConditions).length > 0) {
        applyWhereConditions(queryBuilder, allWhereConditions);
      }
      
      const result = await queryBuilder.first();
      return parseInt((result?.count as string) || '0');
    },

    async findWeeksBySeason(seasonId: number): Promise<Week[]> {
      const rows = await weekDb(table)
        .where({ season_id: seasonId })
        .orderBy('week_number');
      return rows.map(mapRowToWeek);
    },

    async findWeekBySeasonAndNumber(seasonId: number, weekNumber: number): Promise<Week | null> {
      const row = await weekDb(table)
        .where({ season_id: seasonId, week_number: weekNumber })
        .first();
      return row ? mapRowToWeek(row) : null;
    },

    async validateWeekNumberUnique(seasonId: number, weekNumber: number, excludeId?: number): Promise<boolean> {
      let queryBuilder = weekDb(table)
        .where({ season_id: seasonId, week_number: weekNumber });
      
      if (excludeId) {
        queryBuilder = queryBuilder.whereNot({ id: excludeId });
      }
      
      const existing = await queryBuilder.first();
      return !existing;
    }
  };
}

// Helper functions for applying where conditions with range query support
function applyWhereConditions(queryBuilder: Knex.QueryBuilder, whereClause: any): void {
  const validColumns = {
    // Integer columns that support range queries
    integer: ['id', 'season_id', 'week_number', 'created_by', 'updated_by'],
    // String columns (exact match only)
    string: [] as string[],
    // Date columns that support range queries
    date: ['start_date', 'end_date', 'created_at', 'updated_at']
  };

  Object.keys(whereClause).forEach(key => {
    if (validColumns.integer.includes(key) || validColumns.string.includes(key) || validColumns.date.includes(key)) {
      const value = whereClause[key];
      
      if (validColumns.integer.includes(key)) {
        applyIntegerCondition(queryBuilder, key, value);
      } else if (validColumns.string.includes(key)) {
        applyStringCondition(queryBuilder, key, value);
      } else if (validColumns.date.includes(key)) {
        applyDateCondition(queryBuilder, key, value);
      }
    } else {
      // Log invalid columns for debugging and monitoring
      console.warn(`[WeekRepo] Invalid where clause field ignored: "${key}". Valid fields: ${Object.values(validColumns).flat().join(', ')}`);
    }
  });
}

function applyIntegerCondition(queryBuilder: Knex.QueryBuilder, column: string, value: any): void {
  if (typeof value === 'object' && value !== null) {
    // Range query operators
    if (value.$gt !== undefined) {
      const numValue = parseInt(value.$gt);
      if (!isNaN(numValue)) {
        queryBuilder.where(column, '>', numValue);
      } else {
        console.warn(`[WeekRepo] Invalid $gt value for column "${column}": "${value.$gt}". Expected a valid number.`);
      }
    }
    if (value.$gte !== undefined) {
      const numValue = parseInt(value.$gte);
      if (!isNaN(numValue)) {
        queryBuilder.where(column, '>=', numValue);
      } else {
        console.warn(`[WeekRepo] Invalid $gte value for column "${column}": "${value.$gte}". Expected a valid number.`);
      }
    }
    if (value.$lt !== undefined) {
      const numValue = parseInt(value.$lt);
      if (!isNaN(numValue)) {
        queryBuilder.where(column, '<', numValue);
      } else {
        console.warn(`[WeekRepo] Invalid $lt value for column "${column}": "${value.$lt}". Expected a valid number.`);
      }
    }
    if (value.$lte !== undefined) {
      const numValue = parseInt(value.$lte);
      if (!isNaN(numValue)) {
        queryBuilder.where(column, '<=', numValue);
      } else {
        console.warn(`[WeekRepo] Invalid $lte value for column "${column}": "${value.$lte}". Expected a valid number.`);
      }
    }
    if (value.$between !== undefined && Array.isArray(value.$between) && value.$between.length === 2) {
      const [min, max] = value.$between.map((v: any) => parseInt(v)).filter((v: number) => !isNaN(v));
      if (min !== undefined && max !== undefined && min <= max) {
        queryBuilder.whereBetween(column, [min, max]);
      } else {
        console.warn(`[WeekRepo] Invalid $between values for column "${column}": [${value.$between.join(', ')}]. Expected [min, max] where min <= max and both are valid numbers.`);
      }
    }
    if (value.$in !== undefined && Array.isArray(value.$in)) {
      const validValues = value.$in.map((v: any) => parseInt(v)).filter((v: number) => !isNaN(v));
      if (validValues.length > 0) {
        queryBuilder.whereIn(column, validValues);
      } else {
        console.warn(`[WeekRepo] Invalid $in values for column "${column}": [${value.$in.join(', ')}]. No valid numbers found.`);
      }
    }
    
    // Log unknown operators
    const validOperators = ['$gt', '$gte', '$lt', '$lte', '$between', '$in'];
    const unknownOperators = Object.keys(value).filter(key => !validOperators.includes(key));
    if (unknownOperators.length > 0) {
      console.warn(`[WeekRepo] Unknown operators for integer column "${column}": [${unknownOperators.join(', ')}]. Valid operators: [${validOperators.join(', ')}]`);
    }
  } else {
    // Simple exact match
    const numValue = parseInt(value);
    if (!isNaN(numValue)) {
      queryBuilder.where(column, numValue);
    } else {
      console.warn(`[WeekRepo] Invalid value for integer column "${column}": "${value}". Expected a valid number.`);
    }
  }
}

function applyStringCondition(queryBuilder: Knex.QueryBuilder, column: string, value: any): void {
  if (typeof value === 'object' && value !== null) {
    // String query operators
    if (value.$like !== undefined && typeof value.$like === 'string') {
      queryBuilder.where(column, 'ilike', `%${value.$like}%`);
    } else if (value.$in !== undefined && Array.isArray(value.$in)) {
      const validValues = value.$in.filter((v: any) => typeof v === 'string');
      if (validValues.length > 0) {
        queryBuilder.whereIn(column, validValues);
      } else {
        console.warn(`[WeekRepo] Invalid $in values for string column "${column}": [${value.$in.join(', ')}]. No valid strings found.`);
      }
    } else {
      console.warn(`[WeekRepo] Unknown operators for string column "${column}": [${Object.keys(value).join(', ')}]. Valid operators: $like, $in`);
    }
  } else {
    // Simple exact match
    if (typeof value === 'string') {
      queryBuilder.where(column, value);
    } else {
      console.warn(`[WeekRepo] Invalid value for string column "${column}": "${value}". Expected a string.`);
    }
  }
}

function applyDateCondition(queryBuilder: Knex.QueryBuilder, column: string, value: any): void {
  if (typeof value === 'object' && value !== null) {
    // Date range query operators
    if (value.$gt !== undefined) {
      queryBuilder.where(column, '>', value.$gt);
    }
    if (value.$gte !== undefined) {
      queryBuilder.where(column, '>=', value.$gte);
    }
    if (value.$lt !== undefined) {
      queryBuilder.where(column, '<', value.$lt);
    }
    if (value.$lte !== undefined) {
      queryBuilder.where(column, '<=', value.$lte);
    }
    if (value.$between !== undefined && Array.isArray(value.$between) && value.$between.length === 2) {
      queryBuilder.whereBetween(column, value.$between);
    }
    if (value.$in !== undefined && Array.isArray(value.$in)) {
      queryBuilder.whereIn(column, value.$in);
    }
  } else {
    // Simple exact match
    if (typeof value === 'string') {
      queryBuilder.where(column, value);
    } else {
      console.warn(`[WeekRepo] Invalid value for date column "${column}": "${value}". Expected a date string.`);
    }
  }
} 