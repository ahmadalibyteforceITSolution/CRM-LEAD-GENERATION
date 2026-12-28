/**
 * Phone normalization & sanitization utilities for NexLeads CRM.
 * Handles Excel leading apostrophes (e.g. '03479271127), spaces, hyphens,
 * parentheses, and Pakistani 03xx <-> +923xx equivalence.
 */

const PLACEHOLDER_EMAILS = new Set([
  'xyz@gmail.com',
  'test@gmail.com',
  'na@gmail.com',
  'none@gmail.com',
  'noemail@gmail.com'
]);

/** Clean leading Excel apostrophe and trim whitespace for display */
export function sanitizePhoneForDisplay(phone?: string): string {
  if (!phone) return '';
  return String(phone).trim().replace(/^'+/, '').trim();
}

/** Produce a clean href-safe tel: value (preserves optional leading + and digits only) */
export function sanitizePhoneForTel(phone?: string): string {
  if (!phone) return '';
  const trimmed = sanitizePhoneForDisplay(phone);
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';
  return hasPlus ? `+${digits}` : digits;
}

/**
 * Canonical digit-only representation for duplicate detection & search matching.
 * Normalizes Pakistani numbers: 03XXXXXXXXX (11 digits) or 00923XXXXXXXXX -> 923XXXXXXXXX.
 */
export function normalizePhoneForCompare(phone?: string): string {
  if (!phone) return '';
  let digits = String(phone).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('03')) {
    digits = '92' + digits.slice(1);
  } else if (digits.length === 10 && digits.startsWith('3')) {
    digits = '92' + digits;
  }
  return digits;
}

/** Check if a search query matches a phone/WhatsApp number regardless of formatting */
export function phoneMatchesQuery(phone: string | undefined, query: string): boolean {
  if (!phone || !query) return false;
  const rawLower = phone.toLowerCase();
  const qLower = query.toLowerCase().trim();
  if (rawLower.includes(qLower)) return true;

  const qDigits = qLower.replace(/\D/g, '');
  if (qDigits.length < 3) return false;

  const pDigits = phone.replace(/\D/g, '');
  if (!pDigits) return false;
  if (pDigits.includes(qDigits)) return true;

  const pNorm = normalizePhoneForCompare(phone);
  const qNorm = normalizePhoneForCompare(qDigits);
  if (pNorm && qNorm && (pNorm.includes(qNorm) || pNorm.endsWith(qDigits.replace(/^0+/, '')))) {
    return true;
  }
  return false;
}

/** Check if an email is a real non-placeholder email suitable for duplicate checks */
export function isCheckableEmail(email?: string): boolean {
  if (!email) return false;
  const clean = email.trim().toLowerCase();
  if (!clean || !clean.includes('@')) return false;
  return !PLACEHOLDER_EMAILS.has(clean);
}
