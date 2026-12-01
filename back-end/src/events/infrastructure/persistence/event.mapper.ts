import { Event } from '../../domain/entities/event.entity.js';
import type { EventDataEntity } from './event.data-entity.js';

export function toEventDomainEntity(row: EventDataEntity): Event {
  return new Event({
    id: row.id,
    name: row.name,
    description: row.description,
    location: row.location,
    startsAt: row.startsAt,
    capacity: row.capacity,
  });
}
