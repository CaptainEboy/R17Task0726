/**
 * Slug resolution: uniqueness checks and auto-generation from title.
 */
const CreatorCard = require('@app/repository/creator-card');
const { sanitizeSlugFromTitle, generateAlphanumericSuffix } = require('./helpers');

/** Checks whether any active (non-deleted) card already uses this slug. */
async function isSlugTaken(slug) {
  const existingCard = await CreatorCard.findOne({
    query: { slug },
  });

  return !!existingCard;
}

/**
 * Appends a random suffix until a slug is available.
 */
async function appendSuffixUntilAvailable(slug) {
  const candidate = `${slug}-${generateAlphanumericSuffix(6)}`;

  if (await isSlugTaken(candidate)) {
    return appendSuffixUntilAvailable(candidate);
  }

  return candidate;
}

/**
 * Resolves the final slug. Client-provided slugs are returned as-is (caller checks uniqueness).
 * Auto-generated slugs append a random suffix when too short or already taken.
 */
async function resolveSlug(title, providedSlug, isClientProvided) {
  let slug = providedSlug || sanitizeSlugFromTitle(title);

  if (!isClientProvided) {
    const needsSuffix = slug.length < 5 || (await isSlugTaken(slug));

    if (needsSuffix) {
      slug = await appendSuffixUntilAvailable(slug);
    }
  }

  return slug;
}

module.exports = {
  isSlugTaken,
  resolveSlug,
};
