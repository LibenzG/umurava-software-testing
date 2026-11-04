/**
 * Unique Human-Readable Booking Number Generator
 * Example: UMR-2026-A1B2
 */

export const generateBookingNumber = () => {
  const year = new Date().getFullYear();
  const randomChars = Math.random().toString(36).substring(2, 6).toUpperCase();
  const timestampPart = Date.now().toString(36).substring(4, 7).toUpperCase();
  return `UMR-${year}-${randomChars}${timestampPart}`;
};
