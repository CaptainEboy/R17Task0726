/**
 * Service: soft-delete a creator card by slug.
 * Returns the deleted card in the same format as creation (with deleted timestamp set).
 */
const validator = require('@app-core/validator');
const { throwAppError } = require('@app-core/errors');
const { CreatorCardMessages } = require('@app/messages');
const CreatorCard = require('@app/repository/creator-card');
const { appLogger } = require('@app-core/logger');
const serializeCreatorCard = require('./utils/serialize-creator-card');

const deleteCreatorCardSpec = `root {
  slug string<trim|minLength:5|maxLength:50>
  creator_reference string<length:20>
}`;

const parsedDeleteCreatorCardSpec = validator.parse(deleteCreatorCardSpec);

async function deleteCreatorCard(serviceData, options = {}) {
  const data = validator.validate(serviceData, parsedDeleteCreatorCardSpec);
  let result;

  try {
    const card = await CreatorCard.findOne({
      query: { slug: data.slug },
    });

    if (!card) {
      throwAppError(CreatorCardMessages.CARD_NOT_FOUND, 'NF01');
    }

    const deletedAt = Date.now();

    await CreatorCard.deleteOne({
      query: { slug: data.slug },
      options,
    });

    result = serializeCreatorCard(
      {
        ...card,
        deleted: deletedAt,
        updated: deletedAt,
      },
      { includeAccessCode: true }
    );
  } catch (error) {
    appLogger.error(error, 'delete-creator-card-error');
    throw error;
  }

  return result;
}

module.exports = deleteCreatorCard;
