import { Controller, Get } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../../../shared/infrastructure/http/error-response.dto.js';
import { StaffPermission } from '../../../users/domain/enums/staff-permission.enum.js';
import { RequiresPermission } from '../../../users/infrastructure/auth/requires-permission.decorator.js';
import { ListEventsWithAvailabilityUseCase } from '../../application/use-cases/list-events-with-availability.use-case.js';
import { EventAvailabilityResponseDto } from '../dtos/event-availability-response.dto.js';

@ApiTags('Eventos')
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  type: ErrorResponseDto,
  description: 'Token ausente, inválido o expirado.',
})
@Controller('events')
export class EventsController {
  constructor(
    private readonly listEventsWithAvailabilityUseCase: ListEventsWithAvailabilityUseCase,
  ) {}

  @Get()
  @RequiresPermission(StaffPermission.VIEW_EVENTS)
  @ApiOkResponse({
    type: [EventAvailabilityResponseDto],
    description: 'Eventos con sus lugares disponibles en este momento.',
  })
  async listEventsWithAvailability(): Promise<EventAvailabilityResponseDto[]> {
    const availabilities =
      await this.listEventsWithAvailabilityUseCase.execute();
    return availabilities.map((availability) =>
      EventAvailabilityResponseDto.fromEventAvailability(availability),
    );
  }
}
