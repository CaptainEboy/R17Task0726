/**
 * Service: create a creator card.
 * Validates with VSL, enforces business rules (slug, access_code), persists to MongoDB.
 */
const validator = require('@app-core/validator');
const { throwAppError } = require('@app-core/errors');
const { CreatorCardMessages } = require('@app/messages');
const CreatorCard = require('@app/repository/creator-card');
const { appLogger } = require('@app-core/logger');
const {
  isAlphanumeric,
  isValidSlug,
  isValidHttpUrl,
  isPositiveInteger,
} = require('./utils/helpers');
const { isSlugTaken, resolveSlug } = require('./utils/resolve-slug');
const serializeCreatorCard = require('./utils/serialize-creator-card');

// VSL spec for field-level validation (types, lengths, enums, required fields).
const createCreatorCardSpec = `root {
  title string<trim|minLength:3|maxLength:100>
  description? string<trim|maxLength:500>
  slug? string<trim|minLength:5|maxLength:50>
  creator_reference string<length:20>
  links[]? {
    title string<trim|minLength:1|maxLength:100>
    url string<trim|maxLength:200>
  }
  service_rates? {
    currency string(NGN|USD|GBP|GHS)
    rates[] {
      name string<trim|minLength:3|maxLength:100>
      description string<trim|maxLength:250>
      amount number<min:1>
    }
  }
  status string(draft|published)
  access_type? string(public|private)
  access_code? string<length:6>
}`;

const parsedCreateCreatorCardSpec = validator.parse(createCreatorCardSpec);

/** AC01 / AC05: access_code is required for private cards and forbidden on public cards. */
function validateAccessRules(data) {
  const accessType = data.access_type || 'public';

  if (accessType === 'private') {
    if (!data.access_code) {
      throwAppError(CreatorCardMessages.ACCESS_CODE_REQUIRED, 'AC01');
    }

    if (!isAlphanumeric(data.access_code)) {
      throwAppError('access_code must be alphanumeric', 'SPCL_VALIDATION');
    }
  } else if (data.access_code) {
    throwAppError(CreatorCardMessages.ACCESS_CODE_NOT_ALLOWED, 'AC05');
  }
}

/** Each link url must start with http:// or https://. */
function validateLinks(links) {
  if (!links?.length) {
    return;
  }

  links.forEach((link, index) => {
    if (!isValidHttpUrl(link.url)) {
      throwAppError(`links[${index}].url must start with http:// or https://`, 'SPCL_VALIDATION');
    }
  });
}

/** When service_rates is present, rates must be non-empty with positive integer amounts. */
function validateServiceRates(serviceRates) {
  if (!serviceRates) {
    return;
  }

  if (!serviceRates.rates?.length) {
    throwAppError('service_rates.rates must be a non-empty array', 'SPCL_VALIDATION');
  }

  serviceRates.rates.forEach((rate, index) => {
    if (!isPositiveInteger(rate.amount)) {
      throwAppError(
        `service_rates.rates[${index}].amount must be a positive integer`,
        'SPCL_VALIDATION'
      );
    }
  });
}

/** Slug must only contain letters, numbers, hyphens, and underscores. */
function validateSlug(slug) {
  if (slug && !isValidSlug(slug)) {
    throwAppError(
      'slug must contain only letters, numbers, hyphens, and underscores',
      'SPCL_VALIDATION'
    );
  }
}

async function createCreatorCard(serviceData, options = {}) {
  const data = validator.validate(serviceData, parsedCreateCreatorCardSpec);
  let result;

  try {
    const isClientProvidedSlug = Object.hasOwn(serviceData, 'slug') && serviceData.slug;
    const accessType = data.access_type || 'public';

    validateAccessRules(data);
    validateLinks(data.links);
    validateServiceRates(data.service_rates);

    if (isClientProvidedSlug) {
      validateSlug(data.slug);

      // SL02: client-provided slug must be unique — never silently modified.
      if (await isSlugTaken(data.slug)) {
        throwAppError(CreatorCardMessages.SLUG_ALREADY_TAKEN, 'SL02');
      }
    } else if (data.slug) {
      validateSlug(data.slug);
    }

    const slug = await resolveSlug(data.title, data.slug, isClientProvidedSlug);

    const cardPayload = {
      title: data.title,
      description: data.description,
      slug,
      creator_reference: data.creator_reference,
      links: data.links || [],
      service_rates: data.service_rates,
      status: data.status,
      access_type: accessType,
      access_code: accessType === 'private' ? data.access_code : null,
    };

    const createdCard = await CreatorCard.create(cardPayload, options);

    result = serializeCreatorCard(createdCard, { includeAccessCode: true });
  } catch (error) {
    appLogger.error(error, 'create-creator-card-error');
    throw error;
  }

  return result;
}

module.exports = createCreatorCard;
