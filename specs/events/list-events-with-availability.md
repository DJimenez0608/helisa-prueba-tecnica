# Listar eventos con su disponibilidad

- **Historia:** HU-02 · Consultar disponibilidad de los eventos
- **Estado:** Implementada
- **Endpoint:** `GET /events`
- **Permiso requerido:** `VIEW_EVENTS` (ADMIN, MANAGER y VIEWER). Ver [authorize-staff-action.md](../users/authorize-staff-action.md).
- **Depende de:** [assign-staff-roles.md](../users/assign-staff-roles.md), [authorize-staff-action.md](../users/authorize-staff-action.md) y la tabla `reservations` (spec `reservations/create-reservation.md`, pendiente).

## Requisitos

- **R-1.** Devuelve **todos** los eventos de la tabla `events`, ordenados por `startsAt` ascendente y, si hay empate, por `name`.
- **R-2.** Cada evento incluye:
  - `capacity`: cupo total.
  - `reservedSeats`: número de reservas **vigentes** del evento.
  - `availableSeats`: lugares libres, igual a `capacity − reservedSeats`.
  - `hasStarted`: `true` si `startsAt` es menor o igual que el momento de la consulta. El front-end lo usa para indicar que el evento ya no acepta reservas (regla de HU-03).
- **R-3.** Una reserva es **vigente** si su estado es `ACTIVE`. Las reservas canceladas (`CANCELLED`) y las eliminadas no ocupan lugar.
- **R-4.** La disponibilidad se calcula **en cada petición**, a partir de las reservas vigentes en ese momento. No hay caché ni contador guardado.
- **R-5.** No admite parámetros de consulta (sin paginación ni filtros): el volumen de eventos es pequeño.

### Contrato

`GET /events` con `Authorization: Bearer <token>` → `200`

```json
[
  {
    "id": "0b9e…",
    "name": "Charla: Seguridad en APIs",
    "description": "Sesión privada con el equipo de seguridad.",
    "location": "Sala de juntas",
    "startsAt": "2026-12-03T15:00:00.000Z",
    "capacity": 1,
    "reservedSeats": 1,
    "availableSeats": 0,
    "hasStarted": false
  }
]
```

Sin eventos → `200` con `[]`.

## Comportamiento

1. `EventsController.listEventsWithAvailability` exige `VIEW_EVENTS` con `@RequiresPermission`.
2. Llama a `ListEventsWithAvailabilityUseCase.execute()`, sin argumentos.
3. El caso de uso:
   1. Pide a `EventRepository.findAllWithActiveReservationCount()` la lista de `EventWithActiveReservationCount`.
   2. Obtiene la hora actual de `Clock.now()`.
   3. Construye un `EventAvailability` de dominio por evento: `availableSeats` y `hasStarted` los calcula el dominio, no el repositorio.
4. El controlador mapea cada `EventAvailability` a `EventAvailabilityResponseDto`.

El repositorio resuelve la lectura en **una sola consulta**:

```sql
SELECT e.*, COUNT(r.id) FILTER (WHERE r.status = 'ACTIVE') AS active_reservation_count
FROM events e
LEFT JOIN reservations r ON r.event_id = e.id
GROUP BY e.id
ORDER BY e.starts_at ASC, e.name ASC;
```

| Situación | Error de dominio (`code`) | `DomainErrorType` | HTTP |
|---|---|---|---|
| Sin token, o con un token inválido o expirado | — (guard de autenticación) | — | 401 `MISSING_CREDENTIALS` / `INVALID_TOKEN` |
| No hay eventos | — | — | 200 `[]` |
| Falla la base de datos | — | — | 500 `INTERNAL_SERVER_ERROR` |

No hay `403`: los tres roles tienen `VIEW_EVENTS`.

## Invariantes

- **INV-1.** `0 ≤ availableSeats ≤ capacity` para todo evento de la respuesta.
- **INV-2.** `reservedSeats + availableSeats = capacity`.
- **INV-3.** `reservedSeats` cuenta solo reservas `ACTIVE`. Crear una reserva lo sube en 1; cancelarla o eliminarla estando vigente lo baja en 1; cancelar una ya cancelada no lo cambia (HU-05).
- **INV-4.** El conteo de todos los eventos sale de una sola consulta, que es una foto consistente. No se mezclan conteos de momentos distintos.
- **INV-5.** La consulta es de solo lectura: no modifica datos ni registra historial.
- **INV-6.** `reservedSeats > capacity` nunca debería ocurrir (lo impide HU-03). Si los datos llegan así, el dominio limita `availableSeats` a `0` en lugar de devolver un número negativo.

## Criterios de aceptación

Unitarios, sobre el dominio (`event-availability.spec.ts`):

- **CA-1:** Dado un evento con `capacity = 3` y 1 reserva vigente, entonces `availableSeats = 2` y `reservedSeats = 1`.
- **CA-2:** Dado un evento con `capacity = 1` y 1 reserva vigente, entonces `availableSeats = 0`.
- **CA-3:** Dado un conteo mayor que el cupo (datos inconsistentes), entonces `availableSeats = 0`, nunca negativo.
- **CA-4:** Dado `now` anterior a `startsAt`, entonces `hasStarted = false`; con `now` igual o posterior, entonces `hasStarted = true`.

Unitarios, sobre el caso de uso (`list-events-with-availability.use-case.spec.ts`, con `EventRepository` y `Clock` falsos):

- **CA-5:** Dados dos eventos devueltos por el repositorio, cuando se ejecuta, entonces devuelve dos `EventAvailability` en el mismo orden, con `hasStarted` calculado según `Clock.now()`.
- **CA-6:** Dado un repositorio vacío, cuando se ejecuta, entonces devuelve `[]`.

End-to-end (`test/`):

- **CA-7:** Dado `viewer@` autenticado y los eventos de la semilla, cuando llama `GET /events`, entonces recibe `200` con 6 eventos ordenados por `startsAt`, y cada uno cumple `availableSeats = capacity − reservedSeats`.
- **CA-8:** Dado el evento "Meetup de Front-end" (`capacity = 3`) con 1 reserva `ACTIVE` y 1 `CANCELLED`, cuando se llama `GET /events`, entonces ese evento muestra `reservedSeats = 1` y `availableSeats = 2`.
- **CA-9:** Dada una reserva vigente que se cancela, cuando se vuelve a llamar `GET /events`, entonces `availableSeats` subió en 1, sin reiniciar la API (no hay caché).
- **CA-10:** Dada una petición sin token, cuando se llama `GET /events`, entonces recibe `401 MISSING_CREDENTIALS`.
- **CA-11:** Dados `admin@`, `manager@` y `viewer@`, cuando cada uno llama `GET /events`, entonces los tres reciben `200`.

## Diseño

**Dominio compartido** (`back-end/src/shared/domain/ports/`)

- `clock.ts`: `export abstract class Clock { abstract now(): Date; }`. HU-03 también lo usa, para rechazar reservas de eventos pasados.

**Dominio** (`back-end/src/events/domain/`)

- `entities/event.entity.ts`: `Event` (`id`, `name`, `description`, `location`, `startsAt`, `capacity`). Clase pura.
- `entities/event-availability.ts`: `EventAvailability`, construido con `event`, `activeReservationCount` y `now`. Expone `reservedSeats`, `availableSeats` (`Math.max(0, capacity − activeReservationCount)`) y `hasStarted`.
- `ports/event.repository.ts`:

  ```ts
  export interface EventWithActiveReservationCount {
    event: Event;
    activeReservationCount: number;
  }

  export abstract class EventRepository {
    abstract findAllWithActiveReservationCount(): Promise<EventWithActiveReservationCount[]>;
  }
  ```

**Aplicación** (`back-end/src/events/application/`)

- `use-cases/list-events-with-availability.use-case.ts`: `ListEventsWithAvailabilityUseCase.execute(): Promise<EventAvailability[]>`. Depende de `EventRepository` y `Clock`.

**Infraestructura** (`back-end/src/events/infrastructure/`)

- `persistence/event.repository.impl.ts`: `EventRepositoryImpl extends EventRepository`, con la consulta descrita en *Comportamiento*. Convierte `COUNT` (que PostgreSQL devuelve como `bigint`/string) a `number`.
- `persistence/event.mapper.ts`: `toEventDomainEntity(row)`.
- `dtos/event-availability-response.dto.ts`: `EventAvailabilityResponseDto.fromEventAvailability(...)`, con `@ApiProperty` en cada campo.
- `controllers/events.controller.ts`: `@ApiTags('Eventos')`, `@ApiBearerAuth()`, `@Controller('events')` y `@Get()` con `@RequiresPermission(StaffPermission.VIEW_EVENTS)`.
- `events.module.ts`: registra el controlador, el caso de uso, `{ provide: EventRepository, useClass: EventRepositoryImpl }` y `{ provide: Clock, useClass: SystemClock }`.
- `back-end/src/shared/infrastructure/time/system-clock.ts`: `SystemClock extends Clock`, que devuelve `new Date()`.
- `app.module.ts`: importa `EventsModule`.

## Decisiones

- **La disponibilidad se calcula al leer, no se guarda un contador en `events`.** Un contador denormalizado puede desincronizarse por cancelaciones repetidas o eliminaciones. Contar reservas `ACTIVE` siempre refleja el estado real, que es lo que pide el criterio de aceptación. El costo es aceptable: pocos eventos y un índice sobre `reservations(event_id, status)`, que se crea en la migración de HU-03.
- **El repositorio devuelve conteos, el dominio calcula la disponibilidad.** Contar es leer datos; restar, limitar a cero y decidir si el evento ya empezó son reglas de negocio (Architecture.md: los repositorios no contienen lógica).
- **Se listan también los eventos pasados, con `hasStarted`.** El personal hace seguimiento de eventos ya ocurridos (HU-04), y es el front-end quien decide si los oculta o deshabilita.
- **Dependencia de la tabla `reservations`.** Esta spec se implementa después de la migración de reservas de HU-03 o junto con ella. Si se implementa antes, la consulta no compila contra la base de datos; no se debe simular con un `0` fijo.
- **`Clock` como puerto** permite probar `hasStarted` sin depender de la hora real, y se reutiliza en HU-03.
