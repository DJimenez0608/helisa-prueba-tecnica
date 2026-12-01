# Consultar las reservas

- **Historia:** HU-04 · Consultar las reservas
- **Estado:** Implementada
- **Endpoint:** `GET /reservations`
- **Permiso requerido:** `VIEW_RESERVATIONS` (ADMIN, MANAGER, VIEWER). Ver [authorize-staff-action.md](../users/authorize-staff-action.md).
- **Depende de:** [create-reservation.md](create-reservation.md) (tabla `reservations` y `ReservationResponseDto`)

## Requisitos

- **R-1.** Un miembro del personal autenticado, con cualquier rol, consulta las reservas registradas.
- **R-2.** La lista incluye las reservas vigentes (`ACTIVE`) y las canceladas (`CANCELLED`): una reserva cancelada se conserva (HU-05) y sirve para el seguimiento. Las eliminadas (HU-06) ya no existen y no aparecen.
- **R-3.** Opcionalmente se filtra por evento (`eventId`), para hacer seguimiento a los asistentes de un evento concreto.
- **R-4.** Las reservas se devuelven de la más reciente a la más antigua (`createdAt` descendente; a igual fecha, por `id`), para que el orden sea estable.

### Contrato

Petición:

```http
GET /reservations?eventId=0b9e…
Authorization: Bearer <token>
```

Validación del query, que responde `400 VALIDATION_FAILED` si falla:

| Parámetro | Regla |
|---|---|
| `eventId` | Opcional. UUID |

Respuesta exitosa: `200 OK` con un arreglo de reservas, con la misma forma que la respuesta de `POST /reservations`. Si no hay reservas, el arreglo está vacío.

```json
[
  {
    "id": "5c1d…",
    "eventId": "0b9e…",
    "attendeeName": "Ana Pérez",
    "attendeeEmail": "ana@correo.com",
    "status": "ACTIVE",
    "createdByUserId": "6f1c…",
    "createdAt": "2026-12-01T15:00:00.000Z",
    "cancelledAt": null
  }
]
```

## Comportamiento

1. El controlador valida el query y llama al caso de uso con el filtro.
2. El caso de uso pide al repositorio las reservas que cumplen el filtro, ordenadas de la más reciente a la más antigua, y las devuelve.

| Situación | Error de dominio (`code`) | `DomainErrorType` | HTTP |
|---|---|---|---|
| `eventId` no es un UUID, o se envía un parámetro desconocido | — (`ValidationPipe`) | — | 400 `VALIDATION_FAILED` |
| Sin token, o con un token inválido | — (guard de autenticación) | — | 401 |
| `eventId` válido pero sin reservas (o el evento no existe) | — | — | 200 con `[]` |

## Invariantes

- **INV-1. Solo lectura.** Consultar no modifica ninguna reserva ni el historial.
- **INV-2. Completitud.** Sin filtro, la respuesta contiene todas las reservas que existen, con su estado actual; con filtro, todas las de ese evento y ninguna de otro.
- **INV-3. Orden estable.** Dos consultas seguidas sin cambios en los datos devuelven las reservas en el mismo orden.

## Criterios de aceptación

Unitarios, sobre el caso de uso (`list-reservations.use-case.spec.ts`, con un repositorio falso):

- **CA-1:** Dado que el repositorio tiene reservas, cuando se ejecuta sin filtro, entonces devuelve las reservas que entrega el repositorio, en su orden, y le pasa un filtro sin `eventId`.
- **CA-2:** Dado un `eventId`, cuando se ejecuta, entonces le pasa ese `eventId` al repositorio.
- **CA-3:** Dado que no hay reservas, entonces devuelve una lista vacía.

End-to-end (`test/reservations.e2e-spec.ts`, con la base de datos levantada):

- **CA-4:** Dadas una reserva vigente y otra cancelada en un evento, cuando se hace `GET /reservations?eventId=…`, entonces responde `200` con ambas, la más reciente primero, y ninguna de otros eventos.
- **CA-5:** Dado un usuario VIEWER, cuando hace `GET /reservations`, entonces responde `200`.
- **CA-6:** Dado un `eventId` que no es un UUID, entonces responde `400 VALIDATION_FAILED`.
- **CA-7:** Dada una petición sin token, entonces responde `401`.

## Diseño

**Reservas** (`back-end/src/reservations/`)

- `domain/ports/reservation.repository.ts`: `ReservationListFilter { eventId?: string }` y `findAllNewestFirst(filter)`.
- `application/use-cases/list-reservations.use-case.ts`: `ListReservationsUseCase.execute(query)`, devuelve `Reservation[]`.
- `infrastructure/persistence/reservation.repository.impl.ts`: implementa `findAllNewestFirst` con `ORDER BY created_at DESC, id DESC`.
- `infrastructure/dtos/list-reservations-query.dto.ts`: `eventId` opcional, `@IsUUID()`.
- `infrastructure/controllers/reservations.controller.ts`: `GET /reservations` con `@RequiresPermission(StaffPermission.VIEW_RESERVATIONS)`.
- `infrastructure/reservations.module.ts`: registra `ListReservationsUseCase`.

No hay migración: el índice `IDX_reservations_event_id_status` ya cubre el filtro por evento.

## Decisiones

- **Un `eventId` sin reservas responde `200 []`, no `404`.** Es un filtro sobre una colección: "no hay reservas para ese evento" es una respuesta válida, y evita una consulta extra a `events`.
- **Se devuelven también las canceladas**, con su `status` y `cancelledAt`. El enunciado pide "ver las reservas registradas" y HU-05 exige conservar las canceladas; quien necesite solo las vigentes las filtra por `status`.
- **Sin paginación.** El volumen de la prueba es pequeño; queda anotado en `HANDOFF.md` como mejora si crece.
- **Se reutiliza `ReservationResponseDto`** de HU-03, para que crear y consultar devuelvan la misma forma.
