# Cancelar una reserva

- **Historia:** HU-05 · Cancelar una reserva
- **Estado:** Implementada
- **Endpoint:** `PATCH /reservations/:id/cancel`
- **Permiso requerido:** `CANCEL_RESERVATION` (ADMIN, MANAGER). Ver [authorize-staff-action.md](../users/authorize-staff-action.md).
- **Depende de:** [create-reservation.md](create-reservation.md) (tabla `reservations`, columna `cancelled_at`, `TransactionRunner`), HU-07 (historial, spec pendiente)

## Requisitos

- **R-1.** Un ADMIN o MANAGER cancela la reserva de un asistente que ya no podrá asistir.
- **R-2.** La reserva cancelada **no se borra**: queda guardada con `status = CANCELLED` y `cancelledAt` con el momento de la cancelación.
- **R-3.** Al cancelar, el lugar vuelve a estar disponible: la reserva deja de contar en `reservedSeats` (`GET /events`) y el correo puede volver a reservar en ese evento.
- **R-4.** Cancelar una reserva **ya cancelada** no cambia nada: ni la disponibilidad ni su `cancelledAt`. Responde `200` con la reserva tal como está (operación idempotente).
- **R-5.** Se puede cancelar una reserva de un evento que ya empezó o pasó: el enunciado no lo prohíbe y sirve para corregir el seguimiento.

### Contrato

```http
PATCH /reservations/5c1d…/cancel
Authorization: Bearer <token>
```

| Parámetro | Regla |
|---|---|
| `id` (ruta) | UUID; si no lo es, `400 VALIDATION_FAILED` |

Respuesta `200 OK` (la primera cancelación y las repetidas):

```json
{
  "id": "5c1d…",
  "eventId": "0b9e…",
  "attendeeName": "Ana Pérez",
  "attendeeEmail": "ana@correo.com",
  "status": "CANCELLED",
  "createdByUserId": "6f1c…",
  "createdAt": "2026-12-01T15:00:00.000Z",
  "cancelledAt": "2026-12-01T16:30:00.000Z"
}
```

## Comportamiento

Todo corre en **una transacción** (`TransactionRunner`):

1. Carga la reserva **bloqueando su fila** (`SELECT … FOR UPDATE`), para que dos cancelaciones simultáneas de la misma reserva se atiendan de a una.
   - Si no existe: `ReservationNotFoundError`.
2. Si ya está cancelada: la devuelve sin modificarla.
3. Si está vigente: el dominio la cancela (`reservation.cancel(Clock.now())`) y el repositorio guarda el nuevo estado.
4. Devuelve la reserva cancelada.

| Situación | Error de dominio (`code`) | `DomainErrorType` | HTTP |
|---|---|---|---|
| `id` no es un UUID | — (`ValidationPipe`) | — | 400 `VALIDATION_FAILED` |
| Sin token, o con un token inválido | — (guard de autenticación) | — | 401 |
| Rol sin `CANCEL_RESERVATION` (VIEWER) | `PERMISSION_DENIED` | `FORBIDDEN` | 403 |
| La reserva no existe (nunca existió o fue eliminada) | `RESERVATION_NOT_FOUND` | `NOT_FOUND` | 404 |
| La reserva ya estaba cancelada | — | — | 200, sin cambios |

## Invariantes

- **INV-1. Se conserva.** Cancelar nunca borra la fila.
- **INV-2. Coherencia de estado.** `status = CANCELLED` si y solo si `cancelledAt` no es nulo (lo refuerza el `CHECK` `CHK_reservations_cancelled_at_matches_status`).
- **INV-3. Disponibilidad.** Cancelar una reserva vigente baja en 1 las reservas vigentes de su evento; cancelar una ya cancelada no cambia nada, aunque llegue muchas veces o en paralelo.
- **INV-4. Irreversible.** Una reserva cancelada no vuelve a `ACTIVE`: si el asistente vuelve, se registra una reserva nueva (HU-03).
- **INV-5. Atomicidad.** Si algo falla, la reserva queda como estaba.

## Criterios de aceptación

Unitarios, sobre el dominio (`reservation.entity.spec.ts`):

- **CA-1:** Dada una reserva vigente, cuando se cancela en un momento `t`, entonces la nueva reserva tiene `status = CANCELLED` y `cancelledAt = t`, y el resto de sus datos no cambia.
- **CA-2:** Dada una reserva cancelada, cuando se cancela otra vez, entonces se devuelve la misma, con su `cancelledAt` original.

Unitarios, sobre el caso de uso (`cancel-reservation.use-case.spec.ts`, con puertos falsos):

- **CA-3:** Dada una reserva vigente, cuando se ejecuta, entonces guarda la cancelación con `Clock.now()` dentro de una transacción y devuelve la reserva cancelada.
- **CA-4:** Dada una reserva ya cancelada, entonces no guarda nada y la devuelve igual.
- **CA-5:** Dado un `id` inexistente, entonces lanza `ReservationNotFoundError`.

End-to-end (`test/reservations.e2e-spec.ts`):

- **CA-6:** Dado un MANAGER y una reserva vigente, cuando hace `PATCH /reservations/:id/cancel`, entonces responde `200` con `status = CANCELLED`, la reserva sigue apareciendo en `GET /reservations` y el evento recupera el lugar en `GET /events`.
- **CA-7:** Dada una reserva ya cancelada, cuando se cancela otra vez, entonces responde `200` con el mismo `cancelledAt` y `reservedSeats` del evento no cambia.
- **CA-8:** Dado un evento lleno (`capacity = 1`) cuya única reserva se cancela, cuando se registra otra persona, entonces responde `201`.
- **CA-9:** Dado un VIEWER, entonces responde `403 PERMISSION_DENIED` y la reserva sigue vigente.
- **CA-10:** Dado un `id` inexistente, entonces responde `404 RESERVATION_NOT_FOUND`; con un `id` que no es UUID, `400`.

## Diseño

**Reservas** (`back-end/src/reservations/`)

- `domain/entities/reservation.entity.ts`: `isActive()` y `cancel(moment): Reservation` (inmutable: devuelve una copia cancelada, o la misma si ya lo estaba).
- `domain/errors/reservation-not-found.error.ts`: `ReservationNotFoundError` (`NOT_FOUND`, `RESERVATION_NOT_FOUND`).
- `domain/ports/reservation.repository.ts`: `findByIdLockingIt(id)` y `saveCancellation(reservation)`.
- `application/use-cases/cancel-reservation.use-case.ts`: `CancelReservationUseCase.execute({ reservationId })`, que depende de `TransactionRunner`, `ReservationRepository` y `Clock`.
- `infrastructure/persistence/reservation.repository.impl.ts`: bloqueo `pessimistic_write` y `UPDATE` de `status` y `cancelled_at`.
- `infrastructure/controllers/reservations.controller.ts`: `@Patch(':id/cancel')` con `ReservationIdParamDto` (`@IsUUID()`) y `@RequiresPermission(StaffPermission.CANCEL_RESERVATION)`.

No hay migración: `cancelled_at` y su `CHECK` existen desde HU-03.

## Decisiones

- **Cancelar dos veces responde `200`, no `409`.** El enunciado solo exige que la disponibilidad no cambie; responder con la reserva tal como está es idempotente (como en HU-03) y no confunde a quien reintenta por una conexión inestable. El cuerpo deja claro el estado (`CANCELLED` y la fecha original).
- **Bloqueo de la fila de la reserva**, no del evento: cancelar solo libera lugares, nunca puede exceder el cupo, así que no necesita serializarse con las reservas nuevas del evento.
- **`cancelledAt` sale de `Clock`**, no de `now()` de la base de datos, para probarlo sin depender de la hora real.
- **Historial (HU-07):** el registro "quién canceló y cuándo" se escribirá dentro de esta misma transacción, solo cuando la cancelación cambie algo (la repetida no es una acción completada).
