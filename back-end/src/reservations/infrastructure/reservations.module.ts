import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventsModule } from '../../events/infrastructure/events.module.js';
import { CreateReservationUseCase } from '../application/use-cases/create-reservation.use-case.js';
import { ListReservationsUseCase } from '../application/use-cases/list-reservations.use-case.js';
import { ReservationRepository } from '../domain/ports/reservation.repository.js';
import { ReservationsController } from './controllers/reservations.controller.js';
import { ReservationDataEntity } from './persistence/reservation.data-entity.js';
import { ReservationRepositoryImpl } from './persistence/reservation.repository.impl.js';

@Module({
  imports: [TypeOrmModule.forFeature([ReservationDataEntity]), EventsModule],
  controllers: [ReservationsController],
  providers: [
    CreateReservationUseCase,
    ListReservationsUseCase,
    { provide: ReservationRepository, useClass: ReservationRepositoryImpl },
  ],
})
export class ReservationsModule {}
