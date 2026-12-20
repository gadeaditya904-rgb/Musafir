/**
 * ID & Key Helpers mirroring backend/app/database/keys.py
 */

const CROCKFORD_BASE32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

export function generateUlid() {
  let timestampMs = Date.now();
  const tsChars = new Array(10);
  for (let i = 9; i >= 0; i -= 1) {
    tsChars[i] = CROCKFORD_BASE32[timestampMs & 0x1f];
    timestampMs = Math.floor(timestampMs / 32);
  }

  const randChars = new Array(16);
  const randBytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(randBytes);
  } else {
    for (let i = 0; i < 16; i += 1) {
      randBytes[i] = Math.floor(Math.random() * 256);
    }
  }
  for (let i = 0; i < 16; i += 1) {
    randChars[i] = CROCKFORD_BASE32[randBytes[i] & 0x1f];
  }
  return `${tsChars.join('')}${randChars.join('')}`;
}

export function normaliseSlug(value = '') {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const newTripId = () => `trip_${generateUlid()}`;
export const newGroupId = () => `grp_${generateUlid()}`;
export const newGroupTripId = () => `gtrip_${generateUlid()}`;
export const newItineraryId = () => `itn_${generateUlid()}`;
export const newActivityId = () => `act_${generateUlid()}`;
export const newWeatherId = () => `wx_${generateUlid()}`;
export const newBudgetId = () => `bud_${generateUlid()}`;
export const newSimulationId = () => `sim_${generateUlid()}`;
export const newPackingItemId = (itemName) => `itm_${normaliseSlug(itemName)}`;

export function utcNowIso() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

export function zeroPadDay(dayNumber) {
  return `D${String(dayNumber).padStart(2, '0')}`;
}

export function zeroPadVersion(version) {
  return String(version).padStart(4, '0');
}
