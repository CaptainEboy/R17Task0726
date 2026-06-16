/**
 * Human-readable messages for creator card business rule errors.
 * Custom error codes (SL02, AC01, etc.) are passed separately via throwAppError.
 */
module.exports = {
  SLUG_ALREADY_TAKEN: 'Slug is already taken',
  ACCESS_CODE_REQUIRED: 'access_code is required when access_type is private',
  ACCESS_CODE_NOT_ALLOWED: 'access_code can only be set on private cards',
  CARD_NOT_FOUND: 'Creator card not found',
  PRIVATE_CARD_ACCESS_REQUIRED: 'This card is private. An access code is required',
  INVALID_ACCESS_CODE: 'Invalid access code',
};
