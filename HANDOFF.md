# HANDOFF

El detalle de cada feature está en [`specs/`](specs/README.md). Aquí van el estado y lo que conviene saber para continuar.

## Estado

| Historia | Endpoint | Estado | Spec |
|---|---|---|---|
| HU-01 · Roles | — | Implementada | [assign-staff-roles.md](specs/users/assign-staff-roles.md), [authorize-staff-action.md](specs/users/authorize-staff-action.md) |
| HU-02 · Disponibilidad | `GET /events` | Implementada | [list-events-with-availability.md](specs/events/list-events-with-availability.md) |
| HU-03 · Registrar reserva | `POST /reservations` | Implementada | [create-reservation.md](specs/reservations/create-reservation.md) |
| HU-04 · Consultar reservas | `GET /reservations` | Implementada | [list-reservations.md](specs/reservations/list-reservations.md) |
| HU-05 · Cancelar reserva | `PATCH /reservations/:id/cancel` | Pendiente | — |
| HU-06 · Eliminar reserva | `DELETE /reservations/:id` | Pendiente | — |
| HU-07 · Historial | — | Pendiente | — |

## Decisiones

- **HU-03, idempotencia por (evento, correo).** Una solicitud repetida con el mismo evento, correo y nombre devuelve la reserva existente con `200` en lugar de crear otra. Limitación: si la reserva se cancela y después llega una repetición tardía, se crea una nueva; cubrirlo requeriría una `Idempotency-Key` guardada.
- **HU-03, cupo con bloqueo pesimista** de la fila del evento (`SELECT … FOR UPDATE`) dentro de la transacción.
- **HU-04 devuelve vigentes y canceladas**, de la más reciente a la más antigua, con filtro opcional `?eventId=`. Un `eventId` sin reservas responde `200 []`. No hay paginación; agregarla si el volumen crece.

## Para continuar

- HU-05 y HU-06 pueden reutilizar `TransactionRunner` para escribir la reserva y su registro de historial (HU-07) en la misma transacción. La columna `cancelled_at` ya existe.
- Las pruebas e2e (`npm run test:e2e`) necesitan **Node 22.18 o superior**: TypeORM importa las migraciones `.ts` directamente y Node 20 no puede cargarlas (`Unknown file extension ".ts"`).
