import type { Event, EventFavorite } from '../../../generated/prisma/client';

export function toFavoriteView(favorite: EventFavorite & { event: Event }) {
  return {
    id: favorite.id,
    eventId: favorite.eventId,
    createdAt: favorite.createdAt,
    event: favorite.event,
  };
}
