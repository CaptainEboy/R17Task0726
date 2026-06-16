/**
 * Service: retrieve a creator card by slug (public endpoint).
 * Access rules applied in order: NF01 → NF02 → AC03 → AC04.
 */
const { throwAppError } = require('@app-core/errors');
const { CreatorCardMessages } = require('@app/messages');
const CreatorCard = require('@app/repository/creator-card');
const { appLogger } = require('@app-core/logger');
const serializeCreatorCard = require('./utils/serialize-creator-card');

async function getCreatorCard(serviceData) {
  const { slug, access_code: accessCode } = serviceData;
  let result;

  try {
    const card = await CreatorCard.findOne({
      query: { slug },
    });

    // Rule 1: card must exist (includes soft-deleted → NF01).
    if (!card) {
      throwAppError(CreatorCardMessages.CARD_NOT_FOUND, 'NF01');
    }

    // Rule 2: drafts are not publicly retrievable.
    if (card.status === 'draft') {
      throwAppError(CreatorCardMessages.CARD_NOT_FOUND, 'NF02');
    }

    // Rules 3 & 4: private cards require a matching access_code query param.
    if (card.access_type === 'private') {
      if (!accessCode) {
        throwAppError(CreatorCardMessages.PRIVATE_CARD_ACCESS_REQUIRED, 'AC03');
      }

      if (accessCode !== card.access_code) {
        throwAppError(CreatorCardMessages.INVALID_ACCESS_CODE, 'AC04');
      }
    }

    // Never include access_code in retrieval responses.
    result = serializeCreatorCard(card);
  } catch (error) {
    appLogger.error(error, 'get-creator-card-error');
    throw error;
  }

  return result;
}

module.exports = getCreatorCard;
