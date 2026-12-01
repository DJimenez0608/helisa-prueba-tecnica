import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventRepository } from '../domain/ports/event.repository.js';
import { EventDataEntity } from './persistence/event.data-entity.js';
import { EventRepositoryImpl } from './persistence/event.repository.impl.js';

@Module({
  imports: [TypeOrmModule.forFeature([EventDataEntity])],
  providers: [{ provide: EventRepository, useClass: EventRepositoryImpl }],
  exports: [EventRepository],
})
export class EventsModule {}
