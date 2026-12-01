# HANDOFF

El detalle de cada feature está en [`specs/`](specs/README.md). Aquí van el estado y lo que conviene saber para continuar.

## Estado

| Historia | Endpoint | Estado | Spec |
|---|---|---|---|
| HU-01 · Roles | — | Implementada | [assign-staff-roles.md](specs/users/assign-staff-roles.md), [authorize-staff-action.md](specs/users/authorize-staff-action.md) |
| HU-02 · Disponibilidad | `GET /events` | Implementada | [list-events-with-availability.md](specs/events/list-events-with-availability.md) |
| HU-03 · Registrar reserva | `POST /reservations` | Implementada | [create-reservation.md](specs/reservations/create-reservation.md) |
| HU-04 · Consultar reservas | `GET /reservations` | Implementada | [list-reservations.md](specs/reservations/list-reservations.md) |
| HU-05 · Cancelar reserva | `PATCH /reservations/:id/cancel` | Implementada (back-end) | [cancel-reservation.md](specs/reservations/cancel-reservation.md) |
| HU-06 · Eliminar reserva | `DELETE /reservations/:id` | Implementada (back-end) | [delete-reservation.md](specs/reservations/delete-reservation.md) |
| HU-07 · Historial | — | Pendiente | — |

## Decisiones

- **HU-03, idempotencia por (evento, correo).** Una solicitud repetida con el mismo evento, correo y nombre devuelve la reserva existente con `200` en lugar de crear otra. Limitación: si la reserva se cancela y después llega una repetición tardía, se crea una nueva; cubrirlo requeriría una `Idempotency-Key` guardada.
- **HU-03, cupo con bloqueo pesimista** de la fila del evento (`SELECT … FOR UPDATE`) dentro de la transacción.
- **HU-04 devuelve vigentes y canceladas**, de la más reciente a la más antigua, con filtro opcional `?eventId=`. Un `eventId` sin reservas responde `200 []`. No hay paginación; agregarla si el volumen crece.
- **HU-05, cancelar es idempotente.** Cancelar una reserva ya cancelada responde `200` con la reserva sin cambios (mismo `cancelledAt`) y la disponibilidad no se mueve. La fila de la reserva se bloquea (`FOR UPDATE`) para que cancelaciones simultáneas no se crucen. Se permite cancelar reservas de eventos pasados.
- **HU-06, eliminar responde `204`**; eliminar una reserva que ya no existe responde `404 RESERVATION_NOT_FOUND`. Solo ADMIN. Liberar el lugar es automático: la disponibilidad se calcula contando reservas vigentes.
- **El `id` de la ruta se valida con `ReservationIdParamDto`** (no `ParseUUIDPipe`), para que un id inválido responda `400 VALIDATION_FAILED` como el resto de la API.

## Front-end (`full-stack/front-end/`)

- Conectado a la API de `back-end/` (raíz) para HU-01 a HU-04; el detalle está en su README.
- Errores: `ApiError` + `describeError` muestran el `message` del back-end; un 401 con token cierra la sesión.
- La matriz de permisos de `src/auth/permissions.js` replica la del back-end y solo decide qué se muestra.
- En el formulario, los eventos sin cupo siguen seleccionables a propósito: así una solicitud repetida llega al back-end (200) y un evento lleno responde con su 409.
- Falta: botones de cancelar y eliminar (HU-05 y HU-06).

## Para continuar

- HU-07: crear, cancelar y eliminar ya corren dentro de `TransactionRunner.runInTransaction`; el registro de historial se escribe ahí mismo para que sea atómico. Cancelar una reserva ya cancelada no debe registrar nada (no es una acción completada). La tabla de historial no puede tener FK con `ON DELETE CASCADE` hacia `reservations`, para conservar el historial de las eliminadas. Los casos de uso de cancelar y eliminar todavía no reciben al usuario que actúa: hay que agregar `actorUserId` a sus comandos.
- Las pruebas e2e (`npm run test:e2e`) necesitan **Node 22.18 o superior**: TypeORM importa las migraciones `.ts` directamente y Node 20 no puede cargarlas (`Unknown file extension ".ts"`).
