import { Knex } from 'knex';
import { UserRepo, User, UserRegistration } from '../index';
import { ErrorHandler } from '../../../shared';

export function knexUserRepo(knex: Knex): UserRepo {
  const table = 'users';

  return {
    async find(query = {}) {
      const { $limit, $skip, $sort, $select, searchName, searchEmail, searchId, role, blacklisted, ...otherWhereClause } = query;
      let queryBuilder = knex<User>(table);

      // Handle search parameters - search across specific fields
      if (searchName) {
        queryBuilder = queryBuilder.where('name', 'ilike', `%${searchName}%`);
      }
      
      if (searchEmail) {
        queryBuilder = queryBuilder.where('email', 'ilike', `%${searchEmail}%`);
      }
      
      if (searchId) {
        queryBuilder = queryBuilder.where(knex.raw('CAST(id AS TEXT)'), 'ilike', `%${searchId}%`);
      }

      // Handle role parameter
      if (role) {
        queryBuilder = queryBuilder.where({ role });
      }

      // Handle blacklisted parameter
      if (blacklisted !== undefined) {
        queryBuilder = queryBuilder.where({ blacklisted });
      }

      // Handle other where clauses
      if (Object.keys(otherWhereClause).length > 0) {
        queryBuilder = queryBuilder.where(otherWhereClause);
      }

      if ($sort) {
        // Handle sort object with field and order properties
        if (typeof $sort === 'object' && $sort.field && $sort.order) {
          queryBuilder = queryBuilder.orderBy($sort.field, $sort.order as 'asc' | 'desc');
        } else if (typeof $sort === 'object') {
          // Fallback for other sort formats
          Object.entries($sort).forEach(([field, order]) => {
            queryBuilder = queryBuilder.orderBy(field, order as 'asc' | 'desc');
          });
        }
      }

      if ($limit) {
        queryBuilder = queryBuilder.limit($limit);
      }
      if ($skip) {
        queryBuilder = queryBuilder.offset($skip);
      }

      if ($select) {
        queryBuilder = queryBuilder.select($select);
      } else {
        queryBuilder = queryBuilder.select('*');
      }

      const rows = await queryBuilder;
      return rows as User[];
    },

    async count(query = {}) {
      const { $limit, $skip, $sort, $select, searchName, searchEmail, searchId, role, blacklisted, ...otherWhereClause } = query;
      let queryBuilder = knex<User>(table);

      // Handle search parameters - search across specific fields
      if (searchName) {
        queryBuilder = queryBuilder.where('name', 'ilike', `%${searchName}%`);
      }
      
      if (searchEmail) {
        queryBuilder = queryBuilder.where('email', 'ilike', `%${searchEmail}%`);
      }
      
      if (searchId) {
        queryBuilder = queryBuilder.where(knex.raw('CAST(id AS TEXT)'), 'ilike', `%${searchId}%`);
      }

      // Handle role parameter
      if (role) {
        queryBuilder = queryBuilder.where({ role });
      }

      // Handle blacklisted parameter
      if (blacklisted !== undefined) {
        queryBuilder = queryBuilder.where({ blacklisted });
      }

      // Handle other where clauses
      if (Object.keys(otherWhereClause).length > 0) {
        queryBuilder = queryBuilder.where(otherWhereClause);
      }

      const result = await queryBuilder.count('* as count').first();
      return result ? (result as any).count : 0;
    },

    async get(id: number) {
      const row = await knex<User>(table).where({ id }).first();
      if (!row) {
        ErrorHandler.handleNotFound(`User with id ${id} not found`);
      }
      return row as User;
    },

    async create(data: UserRegistration): Promise<User> {
      try {
        const [row] = await knex<User>(table).insert(data).returning('*');
        return row as User;
      } catch (error: any) {
        ErrorHandler.handleUniqueViolation('email', data.email);
      }
    },

    async patch(id: number, data: Partial<User>): Promise<User> {
      try {
        if (!data || Object.keys(data).length === 0) {
          return await this.get(id);
        }

        const cleanData = Object.entries(data).reduce((acc, [key, value]) => {
          if (value !== undefined && value !== null) {
            (acc as any)[key] = value;
          }
          return acc;
        }, {} as Partial<User>);

        if (Object.keys(cleanData).length === 0) {
          return await this.get(id);
        }

        const [row] = await knex<User>(table).where({ id }).update(cleanData).returning('*');
        if (!row) {
          ErrorHandler.handleNotFound(`User with id ${id} not found`);
        }
        return row as User;
      } catch (error: any) {
        if (data.email) {
          ErrorHandler.handleUniqueViolation('email', data.email);
        }
        ErrorHandler.handleDatabaseError(error);
      }
    },

    async remove(id: number) {
      await knex<User>(table).where({ id }).del();
    }
  };
}