import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ListEventsWithAvailabilityUseCase } from '../application/use-cases/list-events-with-availability.use-case.js';
import { EventRepository } from '../domain/ports/event.repository.js';
import { EventsController } from './controllers/events.controller.js';
import { EventDataEntity } from './persistence/event.data-entity.js';
import { EventRepositoryImpl } from './persistence/event.repository.impl.js';

@Module({
  imports: [TypeOrmModule.forFeature([EventDataEntity])],
  controllers: [EventsController],
  providers: [
    ListEventsWithAvailabilityUseCase,
    { provide: EventRepository, useClass: EventRepositoryImpl },
  ],
  exports: [EventRepository],
})
export class EventsModule {}
