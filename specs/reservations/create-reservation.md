# Registrar una reserva

- **Historia:** HU-03 · Registrar una reserva
- **Estado:** Implementada
- **Endpoint:** `POST /reservations`
- **Permiso requerido:** `CREATE_RESERVATION` (ADMIN, MANAGER). Ver [authorize-staff-action.md](../users/authorize-staff-action.md).
- **Depende de:** [authorize-staff-action.md](../users/authorize-staff-action.md) (permiso), HU-07 (historial, spec pendiente)
- **La usa:** [list-events-with-availability.md](../events/list-events-with-availability.md) (tabla `reservations`)

## Requisitos

- **R-1.** Un miembro del personal autenticado registra una reserva indicando `eventId`, `attendeeName` y `attendeeEmail`.
- **R-2.** Solo se aceptan reservas para eventos que **todavía no han empezado** (`startsAt > ahora`).
- **R-3.** Un evento nunca puede quedar con más reservas vigentes (`ACTIVE`) que su `capacity`.
- **R-4.** El asistente se identifica por su correo, normalizado: sin espacios alrededor y en minúsculas, con el value object `Email`. Un correo no puede tener más de una reserva vigente en el mismo evento.
- **R-5. Idempotencia.** Si la misma solicitud llega dos veces (por una conexión inestable), no se crea una segunda reserva y el usuario **no** ve un error: recibe la reserva que ya existe.
- **R-6.** La reserva guarda quién la registró (`createdByUserId`), para trazabilidad y para el historial de HU-07.
- **R-7.** La reserva nueva queda con estado `ACTIVE`.

### Contrato

Petición:

```http
POST /reservations
Authorization: Bearer <token>
Content-Type: application/json

{ "eventId": "0b9e…", "attendeeName": "Ana Pérez", "attendeeEmail": "ana@correo.com" }
```

Validación del DTO, que responde `400 VALIDATION_FAILED` si falla:

| Campo | Regla |
|---|---|
| `eventId` | UUID |
| `attendeeName` | string no vacío después de `trim`, máximo 150 caracteres |
| `attendeeEmail` | correo válido, máximo 255 caracteres |

Respuestas exitosas:

| Caso | HTTP | Cuerpo |
|---|---|---|
| Se creó la reserva | `201 Created` | la reserva |
| La reserva ya existía (solicitud repetida) | `200 OK` | la reserva existente, la misma de la primera respuesta |

```json
{
  "id": "5c1d…",
  "eventId": "0b9e…",
  "attendeeName": "Ana Pérez",
  "attendeeEmail": "ana@correo.com",
  "status": "ACTIVE",
  "createdByUserId": "6f1c…",
  "createdAt": "2026-12-01T15:00:00.000Z"
}
```

## Comportamiento

Todo el caso de uso corre en **una transacción** (puerto `TransactionRunner`):

1. Normaliza el correo (`Email.create`) y el nombre (`trim`).
2. Carga el evento **bloqueando su fila** (`SELECT … FOR UPDATE`). Las reservas simultáneas del mismo evento se atienden de a una; las de eventos distintos no se bloquean entre sí.
   - Si no existe: `EventNotFoundError`.
3. Busca una reserva `ACTIVE` del mismo evento y el mismo correo.
   - Si existe y el nombre coincide (sin distinguir mayúsculas ni espacios alrededor), es una **solicitud repetida**: devuelve la reserva existente con `created = false`. No se crea nada.
   - Si existe con otro nombre: `AttendeeAlreadyHasReservationError`.
4. Si el evento ya empezó (`startsAt ≤ Clock.now()`): `EventAlreadyStartedError`.
5. Cuenta las reservas `ACTIVE` del evento. Si `count ≥ capacity`: `EventFullyBookedError`.
6. Crea la reserva `ACTIVE` y la devuelve con `created = true`.

La búsqueda de la reserva existente (paso 3) va **antes** de las validaciones de fecha y cupo. Así, si se repite una solicitud que ya ocupó el último lugar, la respuesta es la reserva original y no un "evento lleno" que confundiría al usuario.

| Situación | Error de dominio (`code`) | `DomainErrorType` | HTTP |
|---|---|---|---|
| Cuerpo inválido | — (`ValidationPipe`) | — | 400 `VALIDATION_FAILED` |
| Formato de correo inválido según el dominio | `INVALID_EMAIL` | `INVALID_INPUT` | 400 |
| Sin token, o con un token inválido | — (guard de autenticación) | — | 401 |
| Rol sin `CREATE_RESERVATION` (VIEWER) | `PERMISSION_DENIED` | `FORBIDDEN` | 403 |
| El evento no existe | `EVENT_NOT_FOUND` | `NOT_FOUND` | 404 |
| El correo ya tiene una reserva vigente en el evento, a otro nombre | `ATTENDEE_ALREADY_HAS_RESERVATION` | `CONFLICT` | 409 |
| El evento no tiene lugares libres | `EVENT_FULLY_BOOKED` | `CONFLICT` | 409 |
| El evento ya empezó o ya pasó | `EVENT_ALREADY_STARTED` | `BUSINESS_RULE_VIOLATION` | 422 |

## Invariantes

- **INV-1. Cupo.** Para todo evento, `#reservas ACTIVE ≤ capacity`, también con peticiones simultáneas. Lo garantiza el bloqueo de la fila del evento dentro de la transacción: el conteo y la inserción ocurren sin que otra reserva del mismo evento se intercale.
- **INV-2. Unicidad.** Para todo par (evento, correo) existe como máximo una reserva `ACTIVE`. Lo garantizan el paso 3 y, como última defensa, el índice único parcial `UQ_reservations_event_id_attendee_email_active` (`WHERE status = 'ACTIVE'`).
- **INV-3. Idempotencia.** N solicitudes idénticas producen exactamente una reserva, y todas responden con esa misma reserva (`201` la primera, `200` las demás).
- **INV-4. Eventos futuros.** Ninguna reserva se crea para un evento con `startsAt ≤ ahora`.
- **INV-5. Atomicidad.** Si cualquier paso falla, no queda nada escrito.
- **INV-6.** El correo siempre se guarda normalizado (minúsculas y sin espacios), así que `Ana@Correo.com` y `ana@correo.com` son el mismo asistente.

## Criterios de aceptación

Unitarios, sobre el caso de uso (`create-reservation.use-case.spec.ts`, con puertos falsos):

- **CA-1:** Dado un evento futuro con lugares libres, cuando se ejecuta, entonces crea una reserva `ACTIVE` con el correo normalizado, el nombre recortado y `createdByUserId`, y devuelve `created = true`.
- **CA-2:** Dado un evento inexistente, entonces lanza `EventNotFoundError` y no crea nada.
- **CA-3:** Dado un evento con `startsAt` igual o anterior a `now`, entonces lanza `EventAlreadyStartedError`.
- **CA-4:** Dado un evento con `capacity = 1` y 1 reserva vigente, entonces lanza `EventFullyBookedError`.
- **CA-5:** Dada una reserva vigente con el mismo correo y el mismo nombre, entonces devuelve esa reserva con `created = false` y no crea otra, **aunque el evento esté lleno**.
- **CA-6:** Dada una reserva vigente con el mismo correo y otro nombre, entonces lanza `AttendeeAlreadyHasReservationError`.
- **CA-7:** Siempre ejecuta el trabajo dentro de `TransactionRunner.runInTransaction`.

End-to-end (`test/reservations.e2e-spec.ts`, con la base de datos levantada):

- **CA-8:** Dado un usuario autenticado y un evento futuro, cuando hace `POST /reservations`, entonces recibe `201` con `status = ACTIVE`.
- **CA-9:** Dada la misma petición enviada dos veces, entonces la primera responde `201`, la segunda `200` con el mismo `id`, y existe una sola reserva.
- **CA-10:** Dadas varias peticiones **simultáneas** con correos distintos para el evento "Charla: Seguridad en APIs" (`capacity = 1`), entonces exactamente una responde `201` y las demás `409 EVENT_FULLY_BOOKED`.
- **CA-11:** Dado un evento pasado (por ejemplo, "Hackatón interna"), entonces responde `422 EVENT_ALREADY_STARTED`.
- **CA-12:** Dado un `eventId` que no existe, entonces responde `404 EVENT_NOT_FOUND`.
- **CA-13:** Dado un cuerpo sin `attendeeEmail`, entonces responde `400 VALIDATION_FAILED`.

## Diseño

**Compartido** (`back-end/src/shared/`)

- `domain/ports/clock.ts`: `abstract class Clock { abstract now(): Date }`.
- `domain/ports/transaction-runner.ts`: `abstract class TransactionRunner { abstract runInTransaction<T>(work: () => Promise<T>): Promise<T> }`.
- `infrastructure/time/system-clock.ts`: `SystemClock`.
- `infrastructure/database/transactional-entity-manager.ts`: guarda en `AsyncLocalStorage` el `EntityManager` de la transacción en curso. Los repositorios lo usan, así que participan de la transacción sin recibirla como parámetro.
- `infrastructure/database/typeorm-transaction-runner.ts`: `TypeOrmTransactionRunner` (`dataSource.transaction(...)`).
- `infrastructure/shared-infrastructure.module.ts`: módulo `@Global()` que provee `Clock`, `TransactionRunner` y `TransactionalEntityManager`.

**Eventos** (`back-end/src/events/`)

- `domain/entities/event.entity.ts`: `Event`, con `hasStartedAt(now)` y `hasAvailableSeatsFor(activeReservationCount)`.
- `domain/errors/event-not-found.error.ts`.
- `domain/ports/event.repository.ts`: `EventRepository.findByIdLockingItForReservation(id)`.
- `infrastructure/persistence/event.mapper.ts` y `event.repository.impl.ts` (bloqueo `pessimistic_write`).
- `infrastructure/events.module.ts`: exporta `EventRepository`.

**Reservas** (`back-end/src/reservations/`)

- `domain/enums/reservation-status.enum.ts`: `ACTIVE`, `CANCELLED`.
- `domain/entities/reservation.entity.ts`: `Reservation`, con `isForAttendee(name)`.
- `domain/errors/`: `EventAlreadyStartedError`, `EventFullyBookedError`, `AttendeeAlreadyHasReservationError`.
- `domain/ports/reservation.repository.ts`: `findActiveByEventAndAttendeeEmail`, `countActiveByEvent`, `create`.
- `application/use-cases/create-reservation.use-case.ts`: devuelve `{ reservation, created }`.
- `infrastructure/persistence/`: `reservation.data-entity.ts`, `reservation.mapper.ts`, `reservation.repository.impl.ts`.
- `infrastructure/dtos/`: `create-reservation.dto.ts`, `reservation-response.dto.ts`.
- `infrastructure/controllers/reservations.controller.ts`.
- `infrastructure/reservations.module.ts`.

**Migración**: `<timestamp>-CreateReservationsTable.ts`

```sql
CREATE TABLE "reservations" (
  "id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "event_id" uuid NOT NULL,
  "attendee_name" varchar(150) NOT NULL,
  "attendee_email" varchar(255) NOT NULL,
  "status" varchar(20) NOT NULL DEFAULT 'ACTIVE',
  "created_by_user_id" uuid NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "cancelled_at" timestamptz NULL,
  PK, FK a events y a users,
  CHECK status IN ('ACTIVE','CANCELLED'),
  CHECK (status = 'CANCELLED') = (cancelled_at IS NOT NULL)
);
CREATE UNIQUE INDEX "UQ_reservations_event_id_attendee_email_active"
  ON "reservations" ("event_id", "attendee_email") WHERE "status" = 'ACTIVE';
CREATE INDEX "IDX_reservations_event_id_status" ON "reservations" ("event_id", "status");
```

## Decisiones

- **Bloqueo pesimista de la fila del evento, no un nivel de aislamiento `SERIALIZABLE`.** Garantiza el cupo sin reintentos por fallos de serialización y solo serializa las reservas **del mismo evento**. Es fácil de explicar: "para reservar en un evento, primero lo tomo".
- **Idempotencia natural por (evento, correo), sin cabecera `Idempotency-Key`.** El enunciado ya define que un asistente no puede tener dos reservas vigentes en el mismo evento, así que una segunda solicitud con los mismos datos solo puede ser una repetición. Devolverla con `200` evita duplicados y errores confusos, y no exige nada al cliente. Si el nombre es distinto, no es una repetición sino un conflicto real, y se responde `409` con el `id` de la reserva existente.
- **Limitación conocida:** si la reserva se cancela y después llega una repetición tardía de la solicitud original, se crea una reserva nueva. Para cubrirlo se necesitaría una `Idempotency-Key` guardada; queda anotado para `HANDOFF.md`.
- **`409` para cupo lleno y `422` para evento pasado.** "Lleno" depende del estado actual del recurso y puede cambiar si alguien cancela, así que es un conflicto. "Ya empezó" es una regla de negocio que no va a cambiar.
- **`cancelled_at` se crea ya en esta migración**, con su `CHECK`, para que HU-05 no tenga que alterar la tabla.
- **`TransactionRunner` con `AsyncLocalStorage`.** Los casos de uso no conocen TypeORM, y HU-05, HU-06 y HU-07 reutilizan la misma transacción para escribir la reserva y su historial de forma atómica.
- **`Email` se reutiliza desde `users/domain`** en lugar de duplicarlo: es el mismo concepto de negocio.
