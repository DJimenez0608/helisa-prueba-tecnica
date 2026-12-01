# ADR-0009 · Semántica HTTP de cancelar y eliminar, y códigos 409/422

- **Estado:** Aceptada
- **Fecha:** 2026-12-01
- **Historias:** HU-03, HU-05, HU-06
- **Fuentes:** [create-reservation.md](../../specs/reservations/create-reservation.md), [cancel-reservation.md](../../specs/reservations/cancel-reservation.md), [delete-reservation.md](../../specs/reservations/delete-reservation.md)

## Contexto

El enunciado pide que, cuando una acción no se pueda realizar, la respuesta explique qué pasó con un código HTTP acorde. Además, con conexiones inestables cualquier acción puede reintentarse.

## Decisión

- **Cancelar es idempotente:** cancelar una reserva ya cancelada responde `200` con la reserva tal como está (mismo `cancelledAt`) y no cambia la disponibilidad. Se permite cancelar reservas de eventos ya ocurridos.
- **Eliminar responde `204`**; eliminar algo que ya no existe responde `404 RESERVATION_NOT_FOUND`, porque el recurso desapareció y "no existe" es exacto.
- **`409 Conflict`** para lo que depende del estado actual y puede cambiar (evento lleno, correo con reserva a otro nombre). **`422`** para reglas de negocio que no cambiarán (el evento ya empezó).
- Un id de ruta que no es UUID responde `400 VALIDATION_FAILED` con `ReservationIdParamDto`, no con `ParseUUIDPipe`, para mantener el mismo formato de error que el resto de la API.

## Alternativas descartadas

- **`409` al cancelar dos veces:** convertiría un reintento legítimo en un error confuso.
- **`204` al eliminar dos veces:** ocultaría que la reserva ya no existía.

## Consecuencias

- Reintentar cancelar o eliminar es seguro; el cuerpo y el código dejan claro el estado final.
- El historial ([ADR-0010](0010-historial-en-tabla-propia-sin-fk.md)) solo registra la primera cancelación, no las repetidas.
