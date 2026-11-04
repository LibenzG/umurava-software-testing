/**
 * Masking and Privacy Utilities for Umurava
 * Protects Personally Identifiable Information (PII) like Rwandan National ID and contact info.
 */

/**
 * Masks a 16-digit Rwandan National ID into format: 1199*********123
 * @param {string|null|undefined} nationalId
 * @returns {string|null}
 */
export const maskNationalId = (nationalId) => {
  if (!nationalId || typeof nationalId !== 'string') return null;
  const trimmed = nationalId.trim();
  if (trimmed.length !== 16) return '****************';
  const prefix = trimmed.slice(0, 4);
  const suffix = trimmed.slice(-3);
  return `${prefix}*********${suffix}`;
};

/**
 * Sanitizes an artisan profile record for PUBLIC viewing (search list or detail page)
 * Strict Privacy Rules:
 * 1. nationalIdNumber is completely REMOVED.
 * 2. phone number is omitted from public view (only accessible after a booking is ACCEPTED).
 * 3. passwordHash and internal audit soft-delete fields are omitted.
 * @param {object} artisan - ArtisanProfile model object with user and category relations
 * @returns {object} safe public object
 */
export const sanitizePublicArtisan = (artisan) => {
  if (!artisan) return null;

  const {
    nationalIdNumber, // Strip out PII
    verificationNotes, // Strip internal admin notes
    user,
    ...artisanData
  } = artisan;

  let safeUser = null;
  if (user) {
    const { passwordHash, phone, deletedAt, nationalIdNumber: _nid, ...userFields } = user;
    safeUser = {
      ...userFields,
      // phone is intentionally omitted for public browsing
    };
  }

  return {
    ...artisanData,
    user: safeUser,
  };
};
