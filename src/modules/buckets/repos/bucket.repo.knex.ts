import { Knex } from 'knex';
import { BucketRepo } from './bucket.repo';
import { Bucket, BucketCreate, BucketUpdate, BucketQuery } from '../types/bucket';
import { ErrorHandler } from '../../../shared';
import { ErrorCodes } from '../../../shared/errors/errorCodes';
import { getCurrentUTC, ensureUTC } from '../../../shared/utils/dateUtils';

export function knexBucketRepo(bucketDb: Knex): BucketRepo {
  const table = 'buckets';

  return {
    async find(query: BucketQuery = {}) {
      const { 
        limit, 
        skip, 
        sort, 
        seasonId, 
        weekId, 
        eventId, 
        priority,
        searchName,
        searchDescription,
        ...whereClause 
      } = query;
      
      let queryBuilder = bucketDb(table);
      
      // Apply filters (only for simple values, not range queries)
      if (seasonId !== undefined && typeof seasonId === 'number') {
        queryBuilder = queryBuilder.where({ season_id: seasonId });
      }
      if (weekId !== undefined && typeof weekId === 'number') {
        queryBuilder = queryBuilder.where({ week_id: weekId });
      }
      if (eventId !== undefined && typeof eventId === 'number') {
        queryBuilder = queryBuilder.where({ event_id: eventId });
      }
      if (priority !== undefined && typeof priority === 'number') {
        queryBuilder = queryBuilder.where({ priority });
      }
      
      // Apply search filters
      if (searchName) {
        queryBuilder = queryBuilder.where('name', 'ilike', `${searchName}%`); // Prefix match for names
      }
      if (searchDescription) {
        queryBuilder = queryBuilder.where('description', 'ilike', `%${searchDescription}%`); // Substring match for descriptions
      }
      
      // Apply additional where conditions with range query support (including range queries for extracted fields)
      const allWhereConditions = {
        ...whereClause,
        ...(typeof seasonId === 'object' ? { seasonId } : {}),
        ...(typeof weekId === 'object' ? { weekId } : {}),
        ...(typeof eventId === 'object' ? { eventId } : {}),
        ...(typeof priority === 'object' ? { priority } : {})
      };
      applyWhereConditions(queryBuilder, allWhereConditions);
      
      // Apply sorting
      if (sort) {
        Object.entries(sort).forEach(([field, order]) => {
          queryBuilder = queryBuilder.orderBy(field, order);
        });
      } else {
        queryBuilder = queryBuilder.orderBy(['season_id', 'week_id', 'priority']);
      }
      
      // Apply pagination
      if (limit) queryBuilder = queryBuilder.limit(limit);
      if (skip) queryBuilder = queryBuilder.offset(skip);
      
      const rows = await queryBuilder.select('*');
      return rows.map(mapRowToBucket);
    },

    async get(id: number) {
      const row = await bucketDb(table).where({ id }).first();
      if (!row) {
        ErrorHandler.handleNotFound(`Bucket with ID ${id} not found`);
      }
      return mapRowToBucket(row);
    },

    async create(data: BucketCreate, createdBy: number): Promise<Bucket> {
      const now = getCurrentUTC();
      
      const result = await bucketDb(table).insert({
        season_id: data.seasonId,
        week_id: data.weekId,
        name: data.name,
        description: data.description,
        persona_rules: data.personaRules,
        priority: data.priority,
        event_id: data.eventId,
        created_by: createdBy,
        updated_by: createdBy,
        created_at: now,
        updated_at: now
      }).returning('id');
      
      // Extract the actual ID value from the result
      const id = Array.isArray(result) ? (result[0] as any)?.id : (result as any)?.id;
      if (!id) {
        ErrorHandler.handleValidationError('Failed to get created bucket ID');
      }
      
      return this.get(id);
    },

    async update(id: number, data: BucketUpdate, updatedBy: number): Promise<Bucket> {
      const now = getCurrentUTC();
      
      const updateData: any = {
        updated_by: updatedBy,
        updated_at: now
      };
      
      if (data.seasonId !== undefined) updateData.season_id = data.seasonId;
      if (data.weekId !== undefined) updateData.week_id = data.weekId;
      if (data.name !== undefined) updateData.name = data.name;
      if (data.description !== undefined) updateData.description = data.description;
      if (data.personaRules !== undefined) updateData.persona_rules = data.personaRules;
      if (data.priority !== undefined) updateData.priority = data.priority;
      if (data.eventId !== undefined) updateData.event_id = data.eventId;
      
      const updatedCount = await bucketDb(table)
        .where({ id })
        .update(updateData);
      
      if (updatedCount === 0) {
        ErrorHandler.handleNotFound(`Bucket with ID ${id} not found`);
      }
      
      return this.get(id);
    },

    async delete(id: number) {
      const deletedCount = await bucketDb(table).where({ id }).delete();
      if (deletedCount === 0) {
        ErrorHandler.handleNotFound(`Bucket with ID ${id} not found`);
      }
    },

    async count(query: BucketQuery = {}) {
      const { 
        seasonId, 
        weekId, 
        eventId, 
        priority,
        searchName,
        searchDescription,
        ...whereClause 
      } = query;
      
      let queryBuilder = bucketDb(table).count('* as count');
      
      // Apply filters (only for simple values, not range queries)
      if (seasonId !== undefined && typeof seasonId === 'number') {
        queryBuilder = queryBuilder.where({ season_id: seasonId });
      }
      if (weekId !== undefined && typeof weekId === 'number') {
        queryBuilder = queryBuilder.where({ week_id: weekId });
      }
      if (eventId !== undefined && typeof eventId === 'number') {
        queryBuilder = queryBuilder.where({ event_id: eventId });
      }
      if (priority !== undefined && typeof priority === 'number') {
        queryBuilder = queryBuilder.where({ priority });
      }
      if (searchName) queryBuilder = queryBuilder.where('name', 'ilike', `${searchName}%`);
      if (searchDescription) queryBuilder = queryBuilder.where('description', 'ilike', `%${searchDescription}%`);
      
      // Apply additional where conditions with range query support (including range queries for extracted fields)
      const allWhereConditions = {
        ...whereClause,
        ...(typeof seasonId === 'object' ? { seasonId } : {}),
        ...(typeof weekId === 'object' ? { weekId } : {}),
        ...(typeof eventId === 'object' ? { eventId } : {}),
        ...(typeof priority === 'object' ? { priority } : {})
      };
      if (Object.keys(allWhereConditions).length > 0) {
        applyWhereConditions(queryBuilder, allWhereConditions);
      }
      
      const result = await queryBuilder.first();
      return parseInt((result?.count as string) || '0');
    },

    async findBucketsBySeason(seasonId: number): Promise<Bucket[]> {
      const rows = await bucketDb(table)
        .where({ season_id: seasonId })
        .orderBy(['week_id', 'priority']);
      return rows.map(mapRowToBucket);
    },

    async findBucketsByWeek(weekId: number): Promise<Bucket[]> {
      const rows = await bucketDb(table)
        .where({ week_id: weekId })
        .orderBy('priority');
      return rows.map(mapRowToBucket);
    },

    async findBucketsByEvent(eventId: number): Promise<Bucket[]> {
      const rows = await bucketDb(table)
        .where({ event_id: eventId })
        .orderBy(['season_id', 'week_id', 'priority']);
      return rows.map(mapRowToBucket);
    },

    async findBucketsBySeasonAndWeek(seasonId: number, weekId: number): Promise<Bucket[]> {
      const rows = await bucketDb(table)
        .where({ season_id: seasonId, week_id: weekId })
        .orderBy('priority');
      return rows.map(mapRowToBucket);
    },

    async validatePriorityUnique(seasonId: number, weekId: number, priority: number, excludeId?: number): Promise<boolean> {
      let queryBuilder = bucketDb(table)
        .where({ season_id: seasonId, week_id: weekId, priority });
      if (excludeId) queryBuilder = queryBuilder.whereNot({ id: excludeId });
      const existing = await queryBuilder.first();
      return !existing;
    },


  };
}

// Helper functions for applying where conditions with range query support
function applyWhereConditions(queryBuilder: Knex.QueryBuilder, whereClause: any): void {
  const validColumns = {
    // Integer columns that support range queries
    integer: ['id', 'season_id', 'week_id', 'priority', 'event_id', 'created_by', 'updated_by'],
    // String columns (exact match only)
    string: ['name', 'description'],
    // Date columns that support range queries
    date: ['created_at', 'updated_at']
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
      console.warn(`[BucketRepo] Invalid where clause field ignored: "${key}". Valid fields: ${Object.values(validColumns).flat().join(', ')}`);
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
        console.warn(`[BucketRepo] Invalid $gt value for column "${column}": "${value.$gt}". Expected a valid number.`);
      }
    }
    if (value.$gte !== undefined) {
      const numValue = parseInt(value.$gte);
      if (!isNaN(numValue)) {
        queryBuilder.where(column, '>=', numValue);
      } else {
        console.warn(`[BucketRepo] Invalid $gte value for column "${column}": "${value.$gte}". Expected a valid number.`);
      }
    }
    if (value.$lt !== undefined) {
      const numValue = parseInt(value.$lt);
      if (!isNaN(numValue)) {
        queryBuilder.where(column, '<', numValue);
      } else {
        console.warn(`[BucketRepo] Invalid $lt value for column "${column}": "${value.$lt}". Expected a valid number.`);
      }
    }
    if (value.$lte !== undefined) {
      const numValue = parseInt(value.$lte);
      if (!isNaN(numValue)) {
        queryBuilder.where(column, '<=', numValue);
      } else {
        console.warn(`[BucketRepo] Invalid $lte value for column "${column}": "${value.$lte}". Expected a valid number.`);
      }
    }
    if (value.$between !== undefined && Array.isArray(value.$between) && value.$between.length === 2) {
      const [min, max] = value.$between.map((v: any) => parseInt(v)).filter((v: number) => !isNaN(v));
      if (min !== undefined && max !== undefined && min <= max) {
        queryBuilder.whereBetween(column, [min, max]);
      } else {
        console.warn(`[BucketRepo] Invalid $between values for column "${column}": [${value.$between.join(', ')}]. Expected [min, max] where min <= max and both are valid numbers.`);
      }
    }
    if (value.$in !== undefined && Array.isArray(value.$in)) {
      const validValues = value.$in.map((v: any) => parseInt(v)).filter((v: number) => !isNaN(v));
      if (validValues.length > 0) {
        queryBuilder.whereIn(column, validValues);
      } else {
        console.warn(`[BucketRepo] Invalid $in values for column "${column}": [${value.$in.join(', ')}]. No valid numbers found.`);
      }
    }
    
    // Log unknown operators
    const validOperators = ['$gt', '$gte', '$lt', '$lte', '$between', '$in'];
    const unknownOperators = Object.keys(value).filter(key => !validOperators.includes(key));
    if (unknownOperators.length > 0) {
      console.warn(`[BucketRepo] Unknown operators for integer column "${column}": [${unknownOperators.join(', ')}]. Valid operators: [${validOperators.join(', ')}]`);
    }
  } else {
    // Simple exact match
    const numValue = parseInt(value);
    if (!isNaN(numValue)) {
      queryBuilder.where(column, numValue);
    } else {
      console.warn(`[BucketRepo] Invalid value for integer column "${column}": "${value}". Expected a valid number.`);
    }
  }
}

function applyStringCondition(queryBuilder: Knex.QueryBuilder, column: string, value: any): void {
  if (typeof value === 'object' && value !== null) {
    // String query operators
    if (value.$like !== undefined && typeof value.$like === 'string') {
      queryBuilder.where(column, 'ilike', `%${value.$like}%`);
    } else if (value.$like !== undefined) {
      console.warn(`[BucketRepo] Invalid $like value for column "${column}": "${value.$like}". Expected a non-empty string.`);
    }
    
    if (value.$in !== undefined && Array.isArray(value.$in)) {
      const validValues = value.$in.filter((v: any) => typeof v === 'string' && v.trim() !== '');
      if (validValues.length > 0) {
        queryBuilder.whereIn(column, validValues);
      } else {
        console.warn(`[BucketRepo] Invalid $in values for column "${column}": [${value.$in.join(', ')}]. No valid non-empty strings found.`);
      }
    }
    
    // Log unknown operators
    const validOperators = ['$like', '$in'];
    const unknownOperators = Object.keys(value).filter(key => !validOperators.includes(key));
    if (unknownOperators.length > 0) {
      console.warn(`[BucketRepo] Unknown operators for string column "${column}": [${unknownOperators.join(', ')}]. Valid operators: [${validOperators.join(', ')}]`);
    }
  } else {
    // Simple exact match
    if (typeof value === 'string' && value.trim() !== '') {
      queryBuilder.where(column, value);
    } else {
      console.warn(`[BucketRepo] Invalid value for string column "${column}": "${value}". Expected a non-empty string.`);
    }
  }
}

function applyDateCondition(queryBuilder: Knex.QueryBuilder, column: string, value: any): void {
  if (typeof value === 'object' && value !== null) {
    // Date range query operators
    if (value.$gte !== undefined) {
      const dateValue = ensureUTC(value.$gte);
      if (dateValue) {
        queryBuilder.where(column, '>=', dateValue);
      } else {
        console.warn(`[BucketRepo] Invalid $gte date value for column "${column}": "${value.$gte}". Expected a valid date string.`);
      }
    }
    if (value.$lte !== undefined) {
      const dateValue = ensureUTC(value.$lte);
      if (dateValue) {
        queryBuilder.where(column, '<=', dateValue);
      } else {
        console.warn(`[BucketRepo] Invalid $lte date value for column "${column}": "${value.$lte}". Expected a valid date string.`);
      }
    }
    if (value.$gt !== undefined) {
      const dateValue = ensureUTC(value.$gt);
      if (dateValue) {
        queryBuilder.where(column, '>', dateValue);
      } else {
        console.warn(`[BucketRepo] Invalid $gt date value for column "${column}": "${value.$gt}". Expected a valid date string.`);
      }
    }
    if (value.$lt !== undefined) {
      const dateValue = ensureUTC(value.$lt);
      if (dateValue) {
        queryBuilder.where(column, '<', dateValue);
      } else {
        console.warn(`[BucketRepo] Invalid $lt date value for column "${column}": "${value.$lt}". Expected a valid date string.`);
      }
    }
    if (value.$between !== undefined && Array.isArray(value.$between) && value.$between.length === 2) {
      const [start, end] = value.$between.map((v: any) => ensureUTC(v)).filter((v: any) => v !== null);
      if (start && end && start <= end) {
        queryBuilder.whereBetween(column, [start, end]);
      } else {
        console.warn(`[BucketRepo] Invalid $between date values for column "${column}": [${value.$between.join(', ')}]. Expected [start, end] where start <= end and both are valid dates.`);
      }
      
      // Log unknown operators
      const validOperators = ['$gte', '$lte', '$gt', '$lt', '$between'];
      const unknownOperators = Object.keys(value).filter(key => !validOperators.includes(key));
      if (unknownOperators.length > 0) {
        console.warn(`[BucketRepo] Unknown operators for date column "${column}": [${unknownOperators.join(', ')}]. Valid operators: [${validOperators.join(', ')}]`);
      }
    } else {
      // Simple exact date match
      const dateValue = ensureUTC(value);
      if (dateValue) {
        queryBuilder.where(column, dateValue);
      } else {
        console.warn(`[BucketRepo] Invalid date value for column "${column}": "${value}". Expected a valid date string.`);
      }
    }
  }
}

function mapRowToBucket(row: any): Bucket {
  return {
    id: row.id,
    seasonId: row.season_id,
    weekId: row.week_id,
    name: row.name,
    description: row.description,
    personaRules: row.persona_rules || {},
    priority: row.priority,
    eventId: row.event_id,
    createdBy: row.created_by,
    updatedBy: row.updated_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
} 