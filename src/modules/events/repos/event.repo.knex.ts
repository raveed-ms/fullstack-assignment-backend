import { Knex } from 'knex';
import { EventRepo } from './event.repo';
import { Event, EventCreate, EventUpdate, EventQuery, EventStatus } from '../types/event';
import { ErrorHandler } from '../../../shared';
import { ErrorCodes } from '../../../shared/errors/errorCodes';
import { getCurrentUTC, ensureUTC } from '../../../shared/utils/dateUtils';

export function knexEventRepo(eventDb: Knex): EventRepo {
  const table = 'events';

  return {
    async find(query: EventQuery = {}) {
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
        searchName,
        searchDescription,
        ...whereClause 
      } = query;
      
      let queryBuilder = eventDb(table);
      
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
      
      // Apply name search filter (prefix search)
      if (searchName) {
        queryBuilder = queryBuilder.where('name', 'ilike', `${searchName}%`);
      }
      
      // Apply description search filter (prefix search)
      if (searchDescription) {
        queryBuilder = queryBuilder.where('description', 'ilike', `${searchDescription}%`);
      }
      
      // Apply additional where conditions
      if (Object.keys(whereClause).length > 0) {
        queryBuilder = queryBuilder.where(whereClause);
      }
      
      // Apply sorting
      if (sort) {
        Object.entries(sort).forEach(([field, order]) => {
          queryBuilder = queryBuilder.orderBy(field, order);
        });
      } else {
        // Default sorting by created_at descending
        queryBuilder = queryBuilder.orderBy('created_at', 'desc');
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
      
      const rows = await queryBuilder;
      
      // Transform database rows to interface format
      return rows.map(row => ({
        id: row.id,
        name: row.name,
        description: row.description,
        holes: row.holes || [],
        numberOfParticipants: row.number_of_participants,
        entryFees: row.entry_fees,
        startDate: row.start_date,
        endDate: row.end_date,
        status: row.status,
        createdBy: row.created_by,
        updatedBy: row.updated_by,
        createdAt: row.created_at,
        updatedAt: row.updated_at
      }));
    },

    async get(id: number) {
      const row = await eventDb(table).where({ id }).first();
      
      if (!row) {
        ErrorHandler.handleNotFound(`Event with id ${id} not found`);
      }
      
      return {
        id: row.id,
        name: row.name,
        description: row.description,
        holes: row.holes || [],
        numberOfParticipants: row.number_of_participants,
        entryFees: row.entry_fees,
        startDate: row.start_date,
        endDate: row.end_date,
        status: row.status,
        createdBy: row.created_by,
        updatedBy: row.updated_by,
        createdAt: row.created_at,
        updatedAt: row.updated_at
      };
    },

    async create(data: EventCreate, createdBy: number): Promise<Event> {
      try {
        // Ensure dates are in UTC format if provided
        const utcStartDate = data.startDate ? ensureUTC(data.startDate) : null;
        const utcEndDate = data.endDate ? ensureUTC(data.endDate) : null;
        
        const [row] = await eventDb(table)
          .insert({
            name: data.name,
            description: data.description,
            holes: JSON.stringify(data.holes),
            number_of_participants: data.numberOfParticipants,
            entry_fees: data.entryFees,
            start_date: utcStartDate,
            end_date: utcEndDate,
            status: EventStatus.DRAFT,
            created_by: createdBy,
            updated_by: createdBy,
            created_at: getCurrentUTC(),
            updated_at: getCurrentUTC()
          })
          .returning('*');
        
        return {
          id: row.id,
          name: row.name,
          description: row.description,
          holes: row.holes || [],
          numberOfParticipants: row.number_of_participants,
          entryFees: row.entry_fees,
          startDate: row.start_date,
          endDate: row.end_date,
          status: row.status,
          createdBy: row.created_by,
          updatedBy: row.updated_by,
          createdAt: row.created_at,
          updatedAt: row.updated_at
        };
      } catch (error: any) {
        if (error.code === ErrorCodes.UNIQUE_VIOLATION) {
          ErrorHandler.handleUniqueViolation('name', data.name);
        }
        ErrorHandler.handleDatabaseError(error);
      }
    },

    async update(id: number, data: EventUpdate, updatedBy: number): Promise<Event> {
      try {
        // Get current event to check if it can be updated
        const currentEvent = await this.get(id);
        
        // Prepare update data
        const updateData: any = {
          updated_by: updatedBy,
          updated_at: getCurrentUTC()
        };
        
        if (data.name !== undefined) updateData.name = data.name;
        if (data.description !== undefined) updateData.description = data.description;
        if (data.holes !== undefined) updateData.holes = JSON.stringify(data.holes);
        if (data.numberOfParticipants !== undefined) updateData.number_of_participants = data.numberOfParticipants;
        if (data.entryFees !== undefined) updateData.entry_fees = data.entryFees;
        if (data.startDate !== undefined) updateData.start_date = data.startDate ? ensureUTC(data.startDate) : null;
        if (data.endDate !== undefined) updateData.end_date = data.endDate ? ensureUTC(data.endDate) : null;
        if (data.status !== undefined) updateData.status = data.status;
        
        const [row] = await eventDb(table)
          .where({ id })
          .update(updateData)
          .returning('*');
        
        if (!row) {
          ErrorHandler.handleNotFound(`Event with id ${id} not found`);
        }
        
        return {
          id: row.id,
          name: row.name,
          description: row.description,
          holes: row.holes || [],
          numberOfParticipants: row.number_of_participants,
          entryFees: row.entry_fees,
          startDate: row.start_date,
          endDate: row.end_date,
          status: row.status,
          createdBy: row.created_by,
          updatedBy: row.updated_by,
          createdAt: row.created_at,
          updatedAt: row.updated_at
        };
      } catch (error: any) {
        if (error.code === ErrorCodes.UNIQUE_VIOLATION) {
          ErrorHandler.handleUniqueViolation('name', data.name || '');
        }
        ErrorHandler.handleDatabaseError(error);
      }
    },

    async delete(id: number) {
      const deleted = await eventDb(table).where({ id }).del();
      if (deleted === 0) {
        ErrorHandler.handleNotFound(`Event with id ${id} not found`);
      }
    },

    async count(query: EventQuery = {}) {
      const { 
        status, 
        startDateFrom, 
        startDateTo, 
        endDateFrom, 
        endDateTo, 
        searchName,
        searchDescription,
        ...whereClause 
      } = query;
      
      let queryBuilder = eventDb(table).count('* as count');
      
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
      
      // Apply name search filter (prefix search)
      if (searchName) {
        queryBuilder = queryBuilder.where('name', 'ilike', `${searchName}%`);
      }
      
      // Apply description search filter (prefix search)
      if (searchDescription) {
        queryBuilder = queryBuilder.where('description', 'ilike', `${searchDescription}%`);
      }
      
      if (Object.keys(whereClause).length > 0) {
        queryBuilder = queryBuilder.where(whereClause);
      }
      
      const result = await queryBuilder;
      return parseInt(result[0].count as string);
    },

    async getPublishedEvents() {
      const rows = await eventDb(table)
        .where({ status: EventStatus.PUBLISHED })
        .orderBy('created_at', 'desc');
      
      return rows.map(row => ({
        id: row.id,
        name: row.name,
        description: row.description,
        holes: row.holes || [],
        numberOfParticipants: row.number_of_participants,
        entryFees: row.entry_fees,
        startDate: row.start_date,
        endDate: row.end_date,
        status: row.status,
        createdBy: row.created_by,
        updatedBy: row.updated_by,
        createdAt: row.created_at,
        updatedAt: row.updated_at
      }));
    },

    async getDraftEvents() {
      const rows = await eventDb(table)
        .where({ status: EventStatus.DRAFT })
        .orderBy('created_at', 'desc');
      
      return rows.map(row => ({
        id: row.id,
        name: row.name,
        description: row.description,
        holes: row.holes || [],
        numberOfParticipants: row.number_of_participants,
        entryFees: row.entry_fees,
        startDate: row.start_date,
        endDate: row.end_date,
        status: row.status,
        createdBy: row.created_by,
        updatedBy: row.updated_by,
        createdAt: row.created_at,
        updatedAt: row.updated_at
      }));
    },

    async findEventsByStatus(status: string) {
      const rows = await eventDb(table)
        .where({ status })
        .orderBy('created_at', 'desc');
      
      return rows.map(row => ({
        id: row.id,
        name: row.name,
        description: row.description,
        holes: row.holes || [],
        numberOfParticipants: row.number_of_participants,
        entryFees: row.entry_fees,
        startDate: row.start_date,
        endDate: row.end_date,
        status: row.status,
        createdBy: row.created_by,
        updatedBy: row.updated_by,
        createdAt: row.created_at,
        updatedAt: row.updated_at
      }));
    }
  };
} 