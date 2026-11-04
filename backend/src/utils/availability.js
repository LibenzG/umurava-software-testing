/**
 * Availability & Time Window Calculation Utility
 */

/**
 * Convert "HH:mm" time string to minutes from midnight
 * @param {string} timeStr - "08:30"
 * @returns {number}
 */
export const timeToMinutes = (timeStr) => {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
};

/**
 * Convert minutes from midnight to "HH:mm" string
 * @param {number} minutes
 * @returns {string}
 */
export const minutesToTime = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

/**
 * Subtract booked intervals from working intervals to get free windows.
 * @param {Array<{ startTime: string, endTime: string }>} workingWindows
 * @param {Array<{ startTime: string, endTime: string }>} bookedIntervals
 * @returns {Array<{ startTime: string, endTime: string }>}
 */
export const computeFreeWindows = (workingWindows, bookedIntervals) => {
  let freeIntervals = workingWindows.map((w) => ({
    start: timeToMinutes(w.startTime),
    end: timeToMinutes(w.endTime),
  }));

  const sortedBookings = [...bookedIntervals]
    .map((b) => ({
      start: timeToMinutes(b.startTime),
      end: timeToMinutes(b.endTime),
    }))
    .sort((a, b) => a.start - b.start);

  for (const booking of sortedBookings) {
    const nextIntervals = [];
    for (const interval of freeIntervals) {
      // No overlap: booking is after or before interval
      if (booking.end <= interval.start || booking.start >= interval.end) {
        nextIntervals.push(interval);
      } else {
        // Partial or total overlap: split interval
        if (booking.start > interval.start) {
          nextIntervals.push({ start: interval.start, end: booking.start });
        }
        if (booking.end < interval.end) {
          nextIntervals.push({ start: booking.end, end: interval.end });
        }
      }
    }
    freeIntervals = nextIntervals;
  }

  return freeIntervals
    .filter((iv) => iv.end > iv.start)
    .sort((a, b) => a.start - b.start)
    .map((iv) => ({
      startTime: minutesToTime(iv.start),
      endTime: minutesToTime(iv.end),
    }));
};

/**
 * Generate discrete 1-hour or 30-minute bookable slot starting times from free windows
 * @param {Array<{ startTime: string, endTime: string }>} freeWindows
 * @param {number} slotDurationMinutes - Default 60 mins
 * @returns {Array<string>} - ["08:00", "09:00", ...]
 */
export const generateBookableSlots = (freeWindows, slotDurationMinutes = 60) => {
  const slots = [];
  for (const window of freeWindows) {
    const startMin = timeToMinutes(window.startTime);
    const endMin = timeToMinutes(window.endTime);

    for (let cur = startMin; cur + slotDurationMinutes <= endMin; cur += slotDurationMinutes) {
      slots.push(minutesToTime(cur));
    }
  }
  return slots;
};
