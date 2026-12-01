# ADR-0007 · Idempotencia natural por (evento, correo) en la creación

- **Estado:** Aceptada
- **Fecha:** 2026-12-01
- **Historias:** HU-03
- **Fuentes:** [create-reservation.md](../../specs/reservations/create-reservation.md) (R-5, INV-3), [HANDOFF.md](../../HANDOFF.md)

## Contexto

Con conexiones inestables la misma solicitud de reserva puede llegar dos veces. No debe quedar una reserva duplicada ni debe verse un error que confunda.

## Decisión

La idempotencia se deriva de la regla de negocio de que un correo no puede tener dos reservas vigentes en un evento. Si llega una solicitud cuyo evento y correo ya tienen una reserva `ACTIVE` **con el mismo nombre**, se responde `200 OK` con esa reserva (la primera vez responde `201`). Con otro nombre es un conflicto real: `409 ATTENDEE_ALREADY_HAS_RESERVATION`. La búsqueda de la reserva existente va **antes** de validar fecha y cupo, para que repetir la solicitud que ocupó el último lugar no devuelva "evento lleno". Como última defensa, un índice único parcial (`WHERE status = 'ACTIVE'`) impide el duplicado.

## Alternativas descartadas

- **Cabecera `Idempotency-Key`:** exige al cliente generar y reenviar la clave, y requiere guardarla.

## Consecuencias

- Sin cambios para el cliente y sin duplicados bajo reintentos.
- **Limitación conocida:** si la reserva se cancela y luego llega una repetición tardía de la solicitud original, se crea una reserva nueva. Cubrirlo exigiría una `Idempotency-Key` guardada.
- Las repeticiones no generan registro de historial ([ADR-0010](0010-historial-en-tabla-propia-sin-fk.md)).
