import { Injectable } from '@nestjs/common';
import type { Repository } from 'typeorm';
import {
  isPostgresError,
  PostgresErrorCode,
} from '../../../shared/infrastructure/database/postgres-error-codes.js';
import { TransactionalEntityManager } from '../../../shared/infrastructure/database/transactional-entity-manager.js';
import type { Email } from '../../../users/domain/value-objects/email.js';
import type { Reservation } from '../../domain/entities/reservation.entity.js';
import { ReservationStatus } from '../../domain/enums/reservation-status.enum.js';
import { AttendeeAlreadyHasReservationError } from '../../domain/errors/attendee-already-has-reservation.error.js';
import {
  NewReservationData,
  ReservationListFilter,
  ReservationRepository,
} from '../../domain/ports/reservation.repository.js';
import { ReservationDataEntity } from './reservation.data-entity.js';
import { toReservationDomainEntity } from './reservation.mapper.js';

@Injectable()
export class ReservationRepositoryImpl extends ReservationRepository {
  constructor(
    private readonly transactionalEntityManager: TransactionalEntityManager,
  ) {
    super();
  }

  private reservations(): Repository<ReservationDataEntity> {
    return this.transactionalEntityManager
      .current()
      .getRepository(ReservationDataEntity);
  }

  async findAllNewestFirst(
    filter: ReservationListFilter,
  ): Promise<Reservation[]> {
    const rows = await this.reservations().find({
      where: filter.eventId ? { eventId: filter.eventId } : {},
      order: { createdAt: 'DESC', id: 'DESC' },
    });
    return rows.map(toReservationDomainEntity);
  }

  async findActiveByEventAndAttendeeEmail(
    eventId: string,
    attendeeEmail: Email,
  ): Promise<Reservation | null> {
    const row = await this.reservations().findOneBy({
      eventId,
      attendeeEmail: attendeeEmail.value,
      status: ReservationStatus.ACTIVE,
    });
    return row ? toReservationDomainEntity(row) : null;
  }

  countActiveByEvent(eventId: string): Promise<number> {
    return this.reservations().countBy({
      eventId,
      status: ReservationStatus.ACTIVE,
    });
  }

  async create(data: NewReservationData): Promise<Reservation> {
    try {
      const row = await this.reservations().save(
        this.reservations().create({
          eventId: data.eventId,
          attendeeName: data.attendeeName,
          attendeeEmail: data.attendeeEmail.value,
          status: ReservationStatus.ACTIVE,
          createdByUserId: data.createdByUserId,
          cancelledAt: null,
        }),
      );
      return toReservationDomainEntity(row);
    } catch (error) {
      if (isPostgresError(error, PostgresErrorCode.UNIQUE_VIOLATION)) {
        throw new AttendeeAlreadyHasReservationError(
          data.eventId,
          data.attendeeEmail,
        );
      }
      throw error;
    }
  }

  async findByIdLockingIt(id: string): Promise<Reservation | null> {
    const row = await this.reservations().findOne({
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    return row ? toReservationDomainEntity(row) : null;
  }

  async saveCancellation(reservation: Reservation): Promise<void> {
    await this.reservations().update(
      { id: reservation.id },
      { status: reservation.status, cancelledAt: reservation.cancelledAt },
    );
  }

  async deleteById(id: string): Promise<void> {
    await this.reservations().delete({ id });
  }
}
