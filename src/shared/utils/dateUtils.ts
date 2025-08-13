/**
 * Date utility functions for the application
 * Ensures all dates are handled in UTC
 */

/**
 * Converts a date to UTC ISO string
 * @param date - Date object or string
 * @returns UTC ISO string
 */
export function toUTCISOString(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return dateObj.toISOString();
}

/**
 * Gets current UTC date as ISO string
 * @returns Current UTC date as ISO string
 */
export function getCurrentUTC(): string {
  return new Date().toISOString();
}

/**
 * Validates if a date string is in valid ISO format
 * @param dateString - Date string to validate
 * @returns True if valid ISO format
 */
export function isValidISODate(dateString: string): boolean {
  const date = new Date(dateString);
  return date instanceof Date && !isNaN(date.getTime());
}

/**
 * Ensures a date is in UTC by parsing and re-formatting
 * @param dateString - Date string (can be any format)
 * @returns UTC ISO string
 */
export function ensureUTC(dateString: string): string {
  if (!isValidISODate(dateString)) {
    throw new Error(`Invalid date format: ${dateString}`);
  }
  return toUTCISOString(dateString);
}

/**
 * Gets start of day in UTC for a given date
 * @param date - Date object or string
 * @returns Start of day in UTC
 */
export function getStartOfDayUTC(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const utcDate = new Date(Date.UTC(
    dateObj.getUTCFullYear(),
    dateObj.getUTCMonth(),
    dateObj.getUTCDate(),
    0, 0, 0, 0
  ));
  return utcDate.toISOString();
}

/**
 * Gets end of day in UTC for a given date
 * @param date - Date object or string
 * @returns End of day in UTC
 */
export function getEndOfDayUTC(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const utcDate = new Date(Date.UTC(
    dateObj.getUTCFullYear(),
    dateObj.getUTCMonth(),
    dateObj.getUTCDate(),
    23, 59, 59, 999
  ));
  return utcDate.toISOString();
} 