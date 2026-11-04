/**
 * Rwandan Phone Number Validation and Normalization Utility
 * Supports MTN Rwanda (078, 079) and Airtel Rwanda (072, 073).
 * Standardized to E.164 international format: +2507XXXXXXXX (13 characters)
 */

// Regex matches +2507XXXXXXXX, 2507XXXXXXXX, or 07XXXXXXXX
export const RW_PHONE_REGEX = /^(?:\+?250|0)?(7[2389]\d{7})$/;

/**
 * Normalizes any valid Rwandan mobile phone number into +2507XXXXXXXX
 * @param {string} phone
 * @returns {string|null} normalized phone number or null if invalid
 */
export const normalizeRwandaPhone = (phone) => {
  if (!phone || typeof phone !== 'string') return null;
  const cleaned = phone.replace(/[\s\-()]/g, '');
  const match = cleaned.match(RW_PHONE_REGEX);
  if (!match) return null;
  const subscriberNumber = match[1]; // e.g. 788123456
  return `+250${subscriberNumber}`;
};

/**
 * Check if the given string is a valid Rwandan mobile phone number
 * @param {string} phone
 * @returns {boolean}
 */
export const isValidRwandaPhone = (phone) => {
  return normalizeRwandaPhone(phone) !== null;
};

/**
 * Returns carrier for valid Rwandan phone number: 'MTN', 'AIRTEL', or null
 * MTN: 078, 079
 * Airtel: 072, 073
 * @param {string} phone
 * @returns {'MTN'|'AIRTEL'|null}
 */
export const getRwandaPhoneCarrier = (phone) => {
  const normalized = normalizeRwandaPhone(phone);
  if (!normalized) return null;
  const prefix = normalized.slice(4, 6); // +250[78]... -> '78'
  if (prefix === '78' || prefix === '79') return 'MTN';
  if (prefix === '72' || prefix === '73') return 'AIRTEL';
  return null;
};

export const isValidMtnPhone = (phone) => {
  return getRwandaPhoneCarrier(phone) === 'MTN';
};

export const isValidAirtelPhone = (phone) => {
  return getRwandaPhoneCarrier(phone) === 'AIRTEL';
};
