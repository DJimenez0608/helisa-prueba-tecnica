# ADR-0005 · Disponibilidad calculada al leer, sin contador guardado

- **Estado:** Aceptada
- **Fecha:** 2026-12-01
- **Historias:** HU-02, HU-05, HU-06
- **Fuentes:** [list-events-with-availability.md](../../specs/events/list-events-with-availability.md), [cancel-reservation.md](../../specs/reservations/cancel-reservation.md), [delete-reservation.md](../../specs/reservations/delete-reservation.md)

## Contexto

HU-02 exige que la disponibilidad "refleje las reservas vigentes en ese momento". Crear, cancelar (también repetidas) y eliminar reservas cambian cuántos lugares quedan.

## Decisión

No se guarda ningún contador en `events`. `GET /events` cuenta las reservas `ACTIVE` de cada evento al leer, y el repositorio devuelve conteos mientras el dominio (`EventAvailability`) calcula `availableSeats`, `reservedSeats` y `hasStarted` (la resta, el tope en cero y la comparación con la fecha son reglas de negocio). Liberar un lugar al cancelar o eliminar es automático: no hay nada que actualizar.

## Alternativas descartadas

- **Contador denormalizado en `events`:** puede desincronizarse con cancelaciones repetidas, eliminaciones o fallos parciales, y exigiría mantenerlo dentro de cada transacción.

## Consecuencias

- La disponibilidad siempre es exacta; HU-05 y HU-06 no necesitan lógica extra para "devolver el lugar".
- El costo es una agregación por consulta, aceptable con pocos eventos y el índice `IDX_reservations_event_id_status`.
