/**
 * Official Administrative Districts of the Republic of Rwanda (30 Districts across 5 Provinces)
 * Useful for validation, filtering, and dropdown selects across Umurava.
 */

export const RWANDA_PROVINCES = {
  KIGALI: 'Kigali City',
  NORTHERN: 'Northern Province',
  SOUTHERN: 'Southern Province',
  EASTERN: 'Eastern Province',
  WESTERN: 'Western Province',
};

export const RWANDA_DISTRICTS_BY_PROVINCE = {
  [RWANDA_PROVINCES.KIGALI]: [
    'Gasabo',
    'Kicukiro',
    'Nyarugenge',
  ],
  [RWANDA_PROVINCES.NORTHERN]: [
    'Burera',
    'Gakenke',
    'Gicumbi',
    'Musanze',
    'Rulindo',
  ],
  [RWANDA_PROVINCES.SOUTHERN]: [
    'Gisagara',
    'Huye',
    'Kamonyi',
    'Muhanga',
    'Nyamagabe',
    'Nyanza',
    'Nyaruguru',
    'Ruhango',
  ],
  [RWANDA_PROVINCES.EASTERN]: [
    'Bugesera',
    'Gatsibo',
    'Kayonza',
    'Kirehe',
    'Ngoma',
    'Nyagatare',
    'Rwamagana',
  ],
  [RWANDA_PROVINCES.WESTERN]: [
    'Karongi',
    'Ngororero',
    'Nyabihu',
    'Nyamasheke',
    'Rubavu',
    'Rusizi',
    'Rutsiro',
  ],
};

// Flat array of all 30 districts for quick validation
export const ALL_RWANDA_DISTRICTS = Object.values(RWANDA_DISTRICTS_BY_PROVINCE).flat();

/**
 * Validates if a district name is one of Rwanda's 30 official districts.
 * Case-insensitive comparison.
 * @param {string} district
 * @returns {boolean}
 */
export const isValidRwandaDistrict = (district) => {
  if (!district || typeof district !== 'string') return false;
  return ALL_RWANDA_DISTRICTS.some(
    (d) => d.toLowerCase() === district.trim().toLowerCase()
  );
};
