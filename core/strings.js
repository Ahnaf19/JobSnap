export function normalizeWhitespace(text) {
  return String(text ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/,{2,}/g, ',')
    .replace(/\s+,/g, ',')
    .replace(/([a-z0-9])([.!?])([A-Z])/g, '$1$2 $3')
    .trim();
}

export function toKey(label) {
  return String(label ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function sanitizeFilenameSegment(input, { maxLength = 80 } = {}) {
  const safe = String(input ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_+/g, '_');

  if (!safe) return 'unknown';
  if (safe.length <= maxLength) return safe;
  return safe.slice(0, maxLength).replace(/_+$/g, '');
}

/**
 * Normalizes Bangla/Unicode text for consistent processing.
 * Handles Bangla Unicode range (U+0980-U+09FF) and mixed Bangla/English text.
 *
 * @param {string} text
 * @returns {string}
 */
export function normalizeBangla(text) {
  return String(text ?? '')
    .normalize('NFC')
    // Remove zero-width characters
    .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '')
    // Normalize Bangla punctuation (danda to period)
    .replace(/\u0964/g, '.')
    .replace(/\u0965/g, '.')
    // Collapse multiple spaces
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Checks if text contains Bangla characters.
 *
 * @param {string} text
 * @returns {boolean}
 */
export function containsBangla(text) {
  return /[\u0980-\u09FF]/.test(String(text ?? ''));
}
