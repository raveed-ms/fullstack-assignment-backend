import { Knex } from 'knex';

export function buildPaginationQuery(queryBuilder: Knex.QueryBuilder, page = 1, limit = 10) {
  const offset = (page - 1) * limit;
  return queryBuilder.limit(limit).offset(offset);
}

export function buildSortQuery(queryBuilder: Knex.QueryBuilder, sort?: string, order: 'asc' | 'desc' = 'asc') {
  if (sort) {
    return queryBuilder.orderBy(sort, order);
  }
  return queryBuilder;
}

export function calculatePagination(total: number, page: number, limit: number) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit)
  };
} 