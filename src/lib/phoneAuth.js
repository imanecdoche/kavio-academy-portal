/**
 * Normalize Indonesian phone numbers (e.g., +6285220441224, 6285220441224, 0852-2044-1224)
 * into standard local format `085220441224`.
 */
export function normalizePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('62')) {
    return `0${digits.slice(2)}`;
  }
  if (digits.startsWith('8')) {
    return `0${digits}`;
  }
  return digits;
}

export function isPhoneInput(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed || trimmed.includes('@')) return false;
  const digits = trimmed.replace(/[\s\-+()]/g, '');
  return /^\d{8,15}$/.test(digits);
}

/**
 * Convert a phone number or email input into the Firebase Auth email address.
 */
export function toFirebaseAuthEmail(rawIdentifier) {
  const trimmed = String(rawIdentifier || '').trim();
  if (trimmed.includes('@')) {
    return trimmed.toLowerCase();
  }
  const normalized = normalizePhone(trimmed);
  return `${normalized}@phone.kavio.id`;
}
