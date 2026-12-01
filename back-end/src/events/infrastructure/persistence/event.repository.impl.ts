import { Injectable } from '@nestjs/common';
import { TransactionalEntityManager } from '../../../shared/infrastructure/database/transactional-entity-manager.js';
import { ReservationStatus } from '../../../reservations/domain/enums/reservation-status.enum.js';
import { ReservationDataEntity } from '../../../reservations/infrastructure/persistence/reservation.data-entity.js';
import type { Event } from '../../domain/entities/event.entity.js';
import {
  EventRepository,
  type EventWithActiveReservationCount,
} from '../../domain/ports/event.repository.js';
import { EventDataEntity } from './event.data-entity.js';
import { toEventDomainEntity } from './event.mapper.js';

interface ActiveReservationCountRow {
  event_id: string;
  active_reservation_count: string;
}

@Injectable()
export class EventRepositoryImpl extends EventRepository {
  constructor(
    private readonly transactionalEntityManager: TransactionalEntityManager,
  ) {
    super();
  }

  async findAllWithActiveReservationCount(): Promise<
    EventWithActiveReservationCount[]
  > {
    const { entities, raw } = await this.transactionalEntityManager
      .current()
      .getRepository(EventDataEntity)
      .createQueryBuilder('event')
      .leftJoin(
        ReservationDataEntity,
        'reservation',
        'reservation.eventId = event.id AND reservation.status = :activeStatus',
        { activeStatus: ReservationStatus.ACTIVE },
      )
      .addSelect('COUNT(reservation.id)', 'active_reservation_count')
      .groupBy('event.id')
      .orderBy('event.startsAt', 'ASC')
      .addOrderBy('event.name', 'ASC')
      .getRawAndEntities<ActiveReservationCountRow>();

    // PostgreSQL devuelve COUNT como bigint (string en el driver).
    const activeReservationCountByEventId = new Map(
      raw.map((row) => [row.event_id, Number(row.active_reservation_count)]),
    );
    return entities.map((row) => ({
      event: toEventDomainEntity(row),
      activeReservationCount: activeReservationCountByEventId.get(row.id) ?? 0,
    }));
  }

  async findByIdLockingItForReservation(id: string): Promise<Event | null> {
    const row = await this.transactionalEntityManager
      .current()
      .getRepository(EventDataEntity)
      .findOne({ where: { id }, lock: { mode: 'pessimistic_write' } });
    return row ? toEventDomainEntity(row) : null;
  }
}
