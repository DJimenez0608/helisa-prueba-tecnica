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
| HU-07 · Historial | — (transversal a las tres acciones) | Spec lista, **sin implementar** | [record-reservation-history.md](specs/reservations/record-reservation-history.md) |

## Documentación de apoyo

- [`docs/adr/`](docs/adr/README.md): 10 ADR con las decisiones transversales (9 aceptadas y el [ADR-0010](docs/adr/0010-historial-en-tabla-propia-sin-fk.md) de HU-07, propuesto).
- [`docs/traceability/`](docs/traceability/README.md): grafo historia → spec → código → tests → ADR, para que un agente sepa qué tests correr tras un cambio. `node docs/traceability/check-graph.mjs` lo valida y `--impact <archivo>` calcula el impacto. La trazabilidad es a nivel de archivo, no de test individual.

## Decisiones

- **HU-03, idempotencia por (evento, correo).** Una solicitud repetida con el mismo evento, correo y nombre devuelve la reserva existente con `200` en lugar de crear otra. Limitación: si la reserva se cancela y después llega una repetición tardía, se crea una nueva; cubrirlo requeriría una `Idempotency-Key` guardada.
- **HU-03, cupo con bloqueo pesimista** de la fila del evento (`SELECT … FOR UPDATE`) dentro de la transacción.
- **HU-04 devuelve vigentes y canceladas**, de la más reciente a la más antigua, con filtro opcional `?eventId=`. Un `eventId` sin reservas responde `200 []`. No hay paginación; agregarla si el volumen crece.
- **HU-05, cancelar es idempotente.** Cancelar una reserva ya cancelada responde `200` con la reserva sin cambios (mismo `cancelledAt`) y la disponibilidad no se mueve. La fila de la reserva se bloquea (`FOR UPDATE`) para que cancelaciones simultáneas no se crucen. Se permite cancelar reservas de eventos pasados.
- **HU-06, eliminar responde `204`**; eliminar una reserva que ya no existe responde `404 RESERVATION_NOT_FOUND`. Solo ADMIN. Liberar el lugar es automático: la disponibilidad se calcula contando reservas vigentes.
- **El `id` de la ruta se valida con `ReservationIdParamDto`** (no `ParseUUIDPipe`), para que un id inválido responda `400 VALIDATION_FAILED` como el resto de la API.
- **HU-07, historial en tabla propia `reservation_history`** (solo spec por ahora). Sin FK hacia `reservations` y con copia de `eventId`, nombre y correo del asistente en cada registro, para que el historial sobreviva a la eliminación (HU-06). Se escribe explícitamente desde cada caso de uso, dentro de la misma transacción que la acción, y solo cuando la acción cambia algo: ni las solicitudes de creación repetidas ni cancelar una reserva ya cancelada generan registro. El puerto solo expone `append`.
- **HU-07, fuera de alcance: consultar el historial.** El contrato del enunciado no tiene ruta de historial. Si se quiere exponer, escribir otra spec (por ejemplo `GET /reservations/:id/history` con `VIEW_RESERVATIONS`); el índice por `(reservation_id, performed_at)` ya la soporta.
- **HU-07, solo anexado a nivel de aplicación.** Impedir `UPDATE`/`DELETE` sobre `reservation_history` en la base de datos (permisos o trigger) queda sin hacer.

## Front-end (`full-stack/front-end/`)

- Conectado a la API de `back-end/` (raíz) para HU-01 a HU-04; el detalle está en su README.
- Errores: `ApiError` + `describeError` muestran el `message` del back-end; un 401 con token cierra la sesión.
- La matriz de permisos de `src/auth/permissions.js` replica la del back-end y solo decide qué se muestra.
- En el formulario, los eventos sin cupo siguen seleccionables a propósito: así una solicitud repetida llega al back-end (200) y un evento lleno responde con su 409.
- Falta: botones de cancelar y eliminar (HU-05 y HU-06).

## Para continuar

- **Implementar HU-07** siguiendo [record-reservation-history.md](specs/reservations/record-reservation-history.md) (su sección "Diseño" lista los archivos por capa y la migración). Resumen de lo que falta:
  - Migración nueva `CreateReservationHistoryTable` (no editar las existentes), entidad de dominio `ReservationHistoryEntry`, enum `ReservationAction` y puerto `ReservationHistoryRepository` (clase abstracta con `append`).
  - Crear, cancelar y eliminar ya corren dentro de `TransactionRunner.runInTransaction`: el registro se anexa ahí mismo, después de la acción.
  - `CancelReservationCommand` y `DeleteReservationCommand` todavía **no** reciben al usuario que actúa: agregar `actorUserId` y pasarlo desde el controlador con `@CurrentUser()`. `DeleteReservationUseCase` además necesita `Clock`.
  - Tests: los 15 criterios de aceptación de la spec (unitarios y e2e sobre la tabla `reservation_history`). Al terminar, marcar la spec como `Implementada` en la spec y en `specs/README.md`.
- **Estado de las pruebas al cierre de HU-01 a HU-06:** `npm run lint` sin errores y `npm test` con 84 pruebas unitarias en verde. Los e2e (`npm run test:e2e`) requieren la base de datos (`npm run db:up`, necesita Docker) y Node 22.18+ (ver abajo).
- Las pruebas e2e (`npm run test:e2e`) necesitan **Node 22.18 o superior**: TypeORM importa las migraciones `.ts` directamente y Node 20 no puede cargarlas (`Unknown file extension ".ts"`).
