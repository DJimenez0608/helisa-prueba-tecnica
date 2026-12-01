import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { ErrorResponseDto } from '../../../shared/infrastructure/http/error-response.dto.js';
import type { User } from '../../../users/domain/entities/user.entity.js';
import { StaffPermission } from '../../../users/domain/enums/staff-permission.enum.js';
import { RequiresPermission } from '../../../users/infrastructure/auth/requires-permission.decorator.js';
import { CreateReservationUseCase } from '../../application/use-cases/create-reservation.use-case.js';
import { ListReservationsUseCase } from '../../application/use-cases/list-reservations.use-case.js';
import { CreateReservationDto } from '../dtos/create-reservation.dto.js';
import { ListReservationsQueryDto } from '../dtos/list-reservations-query.dto.js';
import { ReservationResponseDto } from '../dtos/reservation-response.dto.js';

@ApiTags('Reservas')
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  type: ErrorResponseDto,
  description: 'Token ausente, inválido o expirado.',
})
@Controller('reservations')
export class ReservationsController {
  constructor(
    private readonly createReservationUseCase: CreateReservationUseCase,
    private readonly listReservationsUseCase: ListReservationsUseCase,
  ) {}

  @Get()
  @RequiresPermission(StaffPermission.VIEW_RESERVATIONS)
  @ApiOkResponse({
    type: [ReservationResponseDto],
    description:
      'Reservas vigentes y canceladas, de la más reciente a la más antigua.',
  })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Filtro inválido.',
  })
  async listReservations(
    @Query() query: ListReservationsQueryDto,
  ): Promise<ReservationResponseDto[]> {
    const reservations = await this.listReservationsUseCase.execute({
      eventId: query.eventId,
    });
    return reservations.map((reservation) =>
      ReservationResponseDto.fromReservation(reservation),
    );
  }

  @Post()
  @RequiresPermission(StaffPermission.CREATE_RESERVATION)
  @ApiCreatedResponse({
    type: ReservationResponseDto,
    description: 'Reserva creada.',
  })
  @ApiOkResponse({
    type: ReservationResponseDto,
    description:
      'Solicitud repetida: la reserva ya existía y se devuelve la misma.',
  })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Datos inválidos.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'El evento no existe.',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      'El evento no tiene lugares libres, o el correo ya tiene una reserva vigente a otro nombre.',
  })
  @ApiUnprocessableEntityResponse({
    type: ErrorResponseDto,
    description: 'El evento ya empezó o ya ocurrió.',
  })
  async createReservation(
    @Body() body: CreateReservationDto,
    @CurrentUser() user: User,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ReservationResponseDto> {
    const { reservation, created } =
      await this.createReservationUseCase.execute({
        eventId: body.eventId,
        attendeeName: body.attendeeName,
        attendeeEmail: body.attendeeEmail,
        actorUserId: user.id,
      });
    response.status(created ? HttpStatus.CREATED : HttpStatus.OK);
    return ReservationResponseDto.fromReservation(reservation);
  }
}
