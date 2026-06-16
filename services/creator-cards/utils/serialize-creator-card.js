/**
 * Maps a MongoDB creator card document to the public API shape (_id → id).
 */
function serializeCreatorCard(card, options = {}) {
  const { includeAccessCode = false } = options;

  const serialized = {
    id: card._id,
    title: card.title,
    slug: card.slug,
    creator_reference: card.creator_reference,
    links: card.links || [],
    status: card.status,
    access_type: card.access_type || 'public',
    created: card.created,
    updated: card.updated,
    // API uses null for active cards; paranoid storage uses 0 internally.
    deleted: card.deleted && card.deleted !== 0 ? card.deleted : null,
  };

  if (card.description !== undefined && card.description !== null) {
    serialized.description = card.description;
  }

  if (card.service_rates) {
    serialized.service_rates = card.service_rates;
  }

  // access_code is only exposed on create/delete, never on public GET.
  if (includeAccessCode) {
    serialized.access_code = card.access_code || null;
  }

  return serialized;
}

module.exports = serializeCreatorCard;
