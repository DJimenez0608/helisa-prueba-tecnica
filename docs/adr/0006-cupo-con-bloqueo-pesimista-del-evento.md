# ADR-0006 · Cupo garantizado con bloqueo pesimista de la fila del evento

- **Estado:** Aceptada
- **Fecha:** 2026-12-01
- **Historias:** HU-03
- **Fuentes:** [create-reservation.md](../../specs/reservations/create-reservation.md) (INV-1)

## Contexto

"Un evento nunca puede quedar con más reservas vigentes que lugares disponibles", incluso con peticiones simultáneas. Contar y luego insertar sin protección permite que dos peticiones vean el mismo último lugar libre.

## Decisión

El caso de uso corre en una transacción y carga el evento con `SELECT … FOR UPDATE` (`pessimistic_write`) antes de contar las reservas vigentes e insertar. Las reservas simultáneas del **mismo** evento se atienden de a una; las de eventos distintos no se bloquean entre sí. Cancelar y eliminar bloquean la fila de la **reserva**, no la del evento, porque solo liberan lugares y nunca pueden exceder el cupo.

## Alternativas descartadas

- **Nivel de aislamiento `SERIALIZABLE`:** exige reintentos por fallos de serialización y serializa más de lo necesario.
- **Contador con `UPDATE … WHERE reserved < capacity`:** obligaría a mantener un contador (ver [ADR-0005](0005-disponibilidad-calculada-al-leer.md)).

## Consecuencias

- El cupo se cumple sin reintentos y es fácil de explicar: "para reservar en un evento, primero lo tomo".
- Se prueba con peticiones simultáneas contra el evento de `capacity = 1` (CA-10 de la spec).
