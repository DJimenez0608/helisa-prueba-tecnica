# ADR-0010 · Historial en tabla propia, sin FK y escrito desde los casos de uso

- **Estado:** Propuesta (la spec está lista; el código no está implementado)
- **Fecha:** 2026-12-01
- **Historias:** HU-07
- **Fuentes:** [record-reservation-history.md](../../specs/reservations/record-reservation-history.md)

## Contexto

HU-07 pide registrar quién hizo qué y cuándo en cada creación, cancelación y eliminación. Nunca debe haber una acción sin registro ni un registro de una acción incompleta, y el historial debe conservarse aunque la reserva se elimine.

## Decisión

1. **Tabla propia `reservation_history`**, de solo anexado (el puerto `ReservationHistoryRepository` solo expone `append`).
2. **Sin FK hacia `reservations`**, y cada registro copia `eventId`, `attendeeName` y `attendeeEmail`. Hay FK a `events` y `users`, que la aplicación nunca borra.
3. **Escritura explícita desde cada caso de uso**, dentro del `runInTransaction` de la acción y después de que esta tuvo éxito ([ADR-0008](0008-transaccion-implicita-con-async-local-storage.md)).
4. **Solo se registran acciones que cambian algo:** no las solicitudes de creación repetidas ([ADR-0007](0007-idempotencia-natural-en-la-creacion.md)) ni cancelar una reserva ya cancelada ([ADR-0009](0009-semantica-http-de-cancelar-y-eliminar.md)).
5. `performedAt` sale de `Clock`.

## Alternativas descartadas

- **Columnas de auditoría en `reservations`:** se pierden al eliminar la reserva.
- **FK con `ON DELETE CASCADE` o `SET NULL`:** cualquiera rompe "el historial se conserva".
- **Suscriptores de TypeORM o eventos de la aplicación:** sacan una regla de negocio al ORM, y son menos visibles y más difíciles de probar con puertos falsos.

## Consecuencias

- La atomicidad queda garantizada por la transacción: si falla el `append`, la acción tampoco queda hecha (`500`).
- Los casos de uso de cancelar y eliminar deben recibir `actorUserId` y, el de eliminar, también `Clock`.
- Bloquear `UPDATE`/`DELETE` sobre el historial en la base de datos (permisos o trigger) y exponer una consulta (`GET /reservations/:id/history`) quedan fuera de alcance.
- Al implementarse, este ADR pasa a `Aceptada`.
