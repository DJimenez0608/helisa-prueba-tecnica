# Eliminar una reserva

- **Historia:** HU-06 · Eliminar una reserva
- **Estado:** Implementada
- **Endpoint:** `DELETE /reservations/:id`
- **Permiso requerido:** `DELETE_RESERVATION` (solo ADMIN). Ver [authorize-staff-action.md](../users/authorize-staff-action.md).
- **Depende de:** [create-reservation.md](create-reservation.md) (tabla `reservations`, `TransactionRunner`), [cancel-reservation.md](cancel-reservation.md) (`findByIdLockingIt`, `ReservationNotFoundError`), HU-07 (historial, spec pendiente)

## Requisitos

- **R-1.** Un ADMIN elimina definitivamente una reserva para corregir registros que no deberían existir.
- **R-2.** La reserva desaparece del sistema de forma permanente: no aparece en `GET /reservations` ni se puede cancelar después.
- **R-3.** Si la reserva estaba vigente, su lugar vuelve a estar disponible. Si estaba cancelada, la disponibilidad no cambia (ya no ocupaba lugar).
- **R-4.** Se pueden eliminar reservas vigentes y canceladas.

### Contrato

```http
DELETE /reservations/5c1d…
Authorization: Bearer <token>
```

| Parámetro | Regla |
|---|---|
| `id` (ruta) | UUID; si no lo es, `400 VALIDATION_FAILED` |

Respuesta: `204 No Content`, sin cuerpo.

## Comportamiento

Todo corre en **una transacción** (`TransactionRunner`):

1. Carga la reserva **bloqueando su fila**, para que una eliminación y una cancelación simultáneas no se crucen.
   - Si no existe: `ReservationNotFoundError`.
2. El repositorio elimina la fila.

| Situación | Error de dominio (`code`) | `DomainErrorType` | HTTP |
|---|---|---|---|
| `id` no es un UUID | — (`ValidationPipe`) | — | 400 `VALIDATION_FAILED` |
| Sin token, o con un token inválido | — (guard de autenticación) | — | 401 |
| Rol sin `DELETE_RESERVATION` (MANAGER, VIEWER) | `PERMISSION_DENIED` | `FORBIDDEN` | 403 |
| La reserva no existe o ya fue eliminada | `RESERVATION_NOT_FOUND` | `NOT_FOUND` | 404 |

## Invariantes

- **INV-1. Permanente.** Después de un `204`, ninguna consulta devuelve la reserva.
- **INV-2. Disponibilidad.** Eliminar una reserva vigente baja en 1 las reservas vigentes de su evento; eliminar una cancelada no cambia la disponibilidad.
- **INV-3. Solo ADMIN.** Ningún otro rol puede eliminar; un intento denegado no modifica datos.
- **INV-4. Atomicidad.** Si algo falla, la reserva sigue existiendo.
- **INV-5. Historial (HU-07).** El historial de la reserva se conserva aunque la reserva se elimine: la tabla de historial no podrá tener una FK con `ON DELETE CASCADE` hacia `reservations`.

## Criterios de aceptación

Unitarios, sobre el caso de uso (`delete-reservation.use-case.spec.ts`, con puertos falsos):

- **CA-1:** Dada una reserva existente, cuando se ejecuta, entonces la elimina por su `id` dentro de una transacción.
- **CA-2:** Dado un `id` inexistente, entonces lanza `ReservationNotFoundError` y no elimina nada.

End-to-end (`test/reservations.e2e-spec.ts`):

- **CA-3:** Dado un ADMIN y una reserva vigente, cuando hace `DELETE /reservations/:id`, entonces responde `204`, la reserva ya no aparece en `GET /reservations` y el evento recupera el lugar en `GET /events`.
- **CA-4:** Dada una reserva ya eliminada, cuando se elimina otra vez, entonces responde `404 RESERVATION_NOT_FOUND`.
- **CA-5:** Dado un MANAGER, entonces responde `403 PERMISSION_DENIED` y la reserva sigue existiendo.
- **CA-6:** Dada una reserva cancelada, cuando un ADMIN la elimina, entonces responde `204` y `reservedSeats` del evento no cambia.

## Diseño

**Reservas** (`back-end/src/reservations/`)

- `domain/ports/reservation.repository.ts`: `deleteById(id)`.
- `application/use-cases/delete-reservation.use-case.ts`: `DeleteReservationUseCase.execute({ reservationId })`, que depende de `TransactionRunner` y `ReservationRepository`.
- `infrastructure/persistence/reservation.repository.impl.ts`: `DELETE` por `id`.
- `infrastructure/controllers/reservations.controller.ts`: `@Delete(':id')`, `@HttpCode(204)`, `ReservationIdParamDto` (`@IsUUID()`) y `@RequiresPermission(StaffPermission.DELETE_RESERVATION)`.

No hay migración.

## Decisiones

- **`204 No Content`.** Es la respuesta estándar de un `DELETE` exitoso; no hay nada que devolver porque el recurso ya no existe.
- **Eliminar dos veces responde `404`, no `204`.** A diferencia de cancelar, aquí el recurso desapareció: responder "la reserva no existe" es exacto y no puede confundirse con un error del sistema. El estado final (no existe) es el mismo, así que la operación sigue siendo segura de reintentar.
- **Se busca antes de eliminar** (en lugar de un `DELETE` directo que cuente filas) para distinguir "no existe" con un error de dominio y para que HU-07 registre en el historial los datos de la reserva eliminada dentro de la misma transacción.
