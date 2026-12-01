import { Injectable } from '@nestjs/common';
import { TransactionalEntityManager } from '../../../shared/infrastructure/database/transactional-entity-manager.js';
import type { Event } from '../../domain/entities/event.entity.js';
import { EventRepository } from '../../domain/ports/event.repository.js';
import { EventDataEntity } from './event.data-entity.js';
import { toEventDomainEntity } from './event.mapper.js';

@Injectable()
export class EventRepositoryImpl extends EventRepository {
  constructor(
    private readonly transactionalEntityManager: TransactionalEntityManager,
  ) {
    super();
  }

  async findByIdLockingItForReservation(id: string): Promise<Event | null> {
    const row = await this.transactionalEntityManager
      .current()
      .getRepository(EventDataEntity)
      .findOne({ where: { id }, lock: { mode: 'pessimistic_write' } });
    return row ? toEventDomainEntity(row) : null;
  }
}
