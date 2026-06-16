/**
 * Shared validation and slug-generation helpers for creator card services.
 */
const { randomBytes } = require('@app-core/randomness');

const ALPHANUMERIC_PATTERN = /^[a-zA-Z0-9]+$/;
const SLUG_PATTERN = /^[a-zA-Z0-9_-]+$/;
const HTTP_URL_PREFIXES = ['http://', 'https://'];

/** Returns true when value is letters and numbers only (used for access_code). */
function isAlphanumeric(value) {
  return typeof value === 'string' && ALPHANUMERIC_PATTERN.test(value);
}

/** Returns true when slug contains only allowed characters. */
function isValidSlug(value) {
  return typeof value === 'string' && SLUG_PATTERN.test(value);
}

/** Returns true when url starts with http:// or https://. */
function isValidHttpUrl(value) {
  if (typeof value !== 'string') {
    return false;
  }

  return HTTP_URL_PREFIXES.some((prefix) => value.startsWith(prefix));
}

/** Returns true for whole numbers >= 1 (service rate amounts in minor units). */
function isPositiveInteger(value) {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1;
}

/**
 * Converts a title into a slug candidate: lowercase, hyphenate spaces, strip invalid chars.
 */
function sanitizeSlugFromTitle(title) {
  let slug = title.toLowerCase();

  slug = slug
    .split('')
    .map((char) => (/\s/.test(char) ? '-' : char))
    .join('');

  slug = slug
    .split('')
    .filter((char) => /[a-z0-9_-]/.test(char))
    .join('');

  return slug;
}

/** Generates a random lowercase alphanumeric suffix for auto-generated slugs. */
function generateAlphanumericSuffix(length = 6) {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let suffix = '';

  while (suffix.length < length) {
    const randomValue = randomBytes(8);
    for (let i = 0; i < randomValue.length && suffix.length < length; i += 1) {
      const index = parseInt(randomValue[i], 16) % chars.length;
      suffix += chars[index];
    }
  }

  return suffix;
}

module.exports = {
  isAlphanumeric,
  isValidSlug,
  isValidHttpUrl,
  isPositiveInteger,
  sanitizeSlugFromTitle,
  generateAlphanumericSuffix,
};
