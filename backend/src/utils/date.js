/**
 * Timezone and Date Utility for Umurava
 * Database stores all dates in UTC.
 * Local Rwandan business operations run in Central Africa Time (CAT / UTC+2).
 */

export const RWANDA_TIMEZONE = 'Africa/Kigali';

/**
 * Format a UTC Date object or ISO string into a human-readable Rwandan local time string
 * @param {Date|string} date
 * @param {Intl.DateTimeFormatOptions} [options]
 * @returns {string}
 */
export const formatToKigaliTime = (date, options = {}) => {
  if (!date) return '';
  const d = typeof date === 'string' ? new Date(date) : date;
  const defaultOptions = {
    timeZone: RWANDA_TIMEZONE,
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    ...options,
  };
  return new Intl.DateTimeFormat('en-RW', defaultOptions).format(d);
};

/**
 * Validates if an input string is in HH:mm 24-hour time format (e.g. "08:30")
 * @param {string} timeStr
 * @returns {boolean}
 */
export const isValidTimeFormat = (timeStr) => {
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(timeStr);
};

/**
 * Compare two "HH:mm" time strings
 * @param {string} timeA
 * @param {string} timeB
 * @returns {number} -1 if timeA < timeB, 0 if equal, 1 if timeA > timeB
 */
export const compareTimeStrings = (timeA, timeB) => {
  return timeA.localeCompare(timeB);
};

/**
 * Checks if two time windows [startA, endA] and [startB, endB] overlap
 * Overlap condition: startA < endB AND endA > startB
 * @param {string} startA
 * @param {string} endA
 * @param {string} startB
 * @param {string} endB
 * @returns {boolean}
 */
export const timesOverlap = (startA, endA, startB, endB) => {
  return startA < endB && endA > startB;
};
