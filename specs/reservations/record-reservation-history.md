# Registrar el historial de acciones sobre reservas

- **Historia:** HU-07 · Historial de acciones
- **Estado:** Lista
- **Endpoint:** ninguno propio. Es una capacidad transversal que usan `POST /reservations`, `PATCH /reservations/:id/cancel` y `DELETE /reservations/:id`.
- **Permiso requerido:** no aplica (hereda el permiso de la acción que se registra). Ver [authorize-staff-action.md](../users/authorize-staff-action.md).
- **Depende de:** [create-reservation.md](create-reservation.md) (`TransactionRunner`, `Clock`, tabla `reservations`)
- **La usan:** [create-reservation.md](create-reservation.md) (HU-03), [cancel-reservation.md](cancel-reservation.md) (HU-05), [delete-reservation.md](delete-reservation.md) (HU-06)

## Requisitos

- **R-1.** Cada creación, cancelación y eliminación de una reserva deja **un** registro en el historial con:
  - **quién:** el `id` del usuario autenticado que hizo la acción (`performedByUserId`);
  - **qué:** la acción (`CREATED`, `CANCELLED`, `DELETED`) y la reserva sobre la que se hizo (`reservationId`);
  - **cuándo:** el momento de la acción (`performedAt`), tomado de `Clock`.
- **R-2.** El registro y la acción ocurren en **la misma transacción**: no existe una acción sin su registro, ni un registro de una acción que no se completó.
- **R-3.** El historial de una reserva **se conserva aunque la reserva se elimine**. Por eso cada registro guarda, además del `reservationId`, una copia de los datos que identifican la reserva: `eventId`, `attendeeName` y `attendeeEmail`.
- **R-4.** Solo se registran acciones que **cambian algo**. No generan registro:
  - una solicitud de creación repetida que devuelve la reserva existente (`created = false`, HU-03);
  - la cancelación de una reserva que ya estaba cancelada (HU-05);
  - cualquier acción que termina en error (validación, `401`, `403`, `404`, `409`, `422`).
- **R-5.** El historial es de **solo anexado**: los registros no se modifican ni se borran desde la aplicación.
- **R-6.** Las respuestas HTTP de las tres acciones **no cambian**: el historial no agrega campos ni códigos nuevos.
- **R-7.** Puertos involucrados: `ReservationHistoryRepository` (nuevo), `TransactionRunner` y `Clock` (existentes).

### Registro de historial

| Campo | Tipo | Origen |
|---|---|---|
| `id` | UUID | generado por la base de datos |
| `reservationId` | UUID | la reserva afectada |
| `eventId` | UUID | copia de la reserva |
| `attendeeName` | string (150) | copia de la reserva |
| `attendeeEmail` | string (255) | copia de la reserva, ya normalizado |
| `action` | `CREATED` \| `CANCELLED` \| `DELETED` | la acción ejecutada |
| `performedByUserId` | UUID | usuario autenticado (`@CurrentUser()`) |
| `performedAt` | fecha y hora con zona | `Clock.now()` |

## Comportamiento

El registro se escribe desde cada caso de uso, **dentro** del `runInTransaction` que ya envuelve la acción y **después** de que la acción se ejecutó con éxito:

1. **Crear (HU-03).** Tras `reservationRepository.create(...)`, si `created = true`, se anexa un registro `CREATED` con los datos de la reserva nueva y `command.actorUserId`.
2. **Cancelar (HU-05).** Tras `reservationRepository.saveCancellation(...)`, se anexa un registro `CANCELLED`. Si la reserva ya estaba cancelada, el caso de uso devuelve sin escribir nada (ni la reserva ni el historial).
3. **Eliminar (HU-06).** Con la reserva ya cargada y bloqueada, se elimina la fila y se anexa un registro `DELETED` con la copia de los datos de la reserva cargada.

En los tres casos, si anexar el registro falla, la transacción se revierte y la acción tampoco queda hecha. El error se propaga como cualquier error no controlado (`500`).

| Situación | Error de dominio (`code`) | `DomainErrorType` | HTTP |
|---|---|---|---|
| La acción falla por cualquier motivo de su propia spec | el de esa spec | el de esa spec | el de esa spec, **sin registro** |
| Falla la escritura del historial | — (error de infraestructura) | — | 500, **sin la acción** |
| Solicitud repetida de creación o cancelación repetida | — | — | 200, **sin registro** |

### Cambios que exige en los casos de uso de HU-05 y HU-06

Para saber **quién** hizo la acción, `CancelReservationCommand` y `DeleteReservationCommand` necesitan `actorUserId` (igual que `CreateReservationCommand`), y sus controladores deben pasarlo con `@CurrentUser() user: User`. Ambos casos de uso reciben además `ReservationHistoryRepository`; el de cancelar ya recibe `Clock`, el de eliminar debe recibirlo para fijar `performedAt`.

## Invariantes

- **INV-1. Atomicidad.** Para toda reserva creada, cancelada o eliminada existe exactamente un registro de historial de esa acción; y todo registro corresponde a una acción confirmada. Lo garantiza escribir ambos dentro de la misma transacción de `TransactionRunner`.
- **INV-2. Sin ruido por reintentos.** N solicitudes repetidas de creación producen un único `CREATED`; N cancelaciones de la misma reserva (secuenciales o simultáneas) producen un único `CANCELLED`. Para la cancelación lo garantiza el bloqueo de la fila de la reserva (HU-05).
- **INV-3. Conservación.** Eliminar una reserva no elimina su historial: la tabla de historial no tiene FK hacia `reservations` (ni `ON DELETE CASCADE`), y los datos que identifican la reserva están copiados en cada registro.
- **INV-4. Inmutabilidad.** El puerto `ReservationHistoryRepository` solo expone `append`; no hay operaciones de actualización ni borrado.
- **INV-5. Autoría válida.** `performedByUserId` siempre referencia a un usuario existente (FK a `users` con `ON DELETE RESTRICT`).
- **INV-6. Orden.** Para una misma reserva, `performedAt` de `CREATED` ≤ `CANCELLED` ≤ `DELETED`.

## Criterios de aceptación

Unitarios, sobre el dominio (`reservation-history-entry.entity.spec.ts`):

- **CA-1:** Dada una reserva, cuando se construye un registro para la acción `CANCELLED`, el usuario `u` y el momento `t`, entonces el registro copia `reservationId`, `eventId`, `attendeeName` y `attendeeEmail` de la reserva, y tiene `action = CANCELLED`, `performedByUserId = u` y `performedAt = t`.

Unitarios, sobre los casos de uso (con puertos falsos; el `TransactionRunner` falso ejecuta el trabajo y permite verificar que todo ocurrió dentro de él):

- **CA-2:** (`create-reservation.use-case.spec.ts`) Dada una reserva nueva, cuando se ejecuta, entonces anexa un registro `CREATED` con `actorUserId` y `Clock.now()`, dentro de la transacción.
- **CA-3:** (`create-reservation.use-case.spec.ts`) Dada una solicitud repetida (`created = false`), entonces no anexa ningún registro.
- **CA-4:** (`create-reservation.use-case.spec.ts`) Dado un error de dominio (evento lleno, ya empezó, inexistente o correo con otra reserva), entonces no anexa ningún registro.
- **CA-5:** (`cancel-reservation.use-case.spec.ts`) Dada una reserva vigente, cuando se cancela, entonces anexa un registro `CANCELLED` con `actorUserId` y `Clock.now()`, dentro de la transacción.
- **CA-6:** (`cancel-reservation.use-case.spec.ts`) Dada una reserva ya cancelada o inexistente, entonces no anexa ningún registro.
- **CA-7:** (`delete-reservation.use-case.spec.ts`) Dada una reserva existente, cuando se elimina, entonces anexa un registro `DELETED` con los datos de la reserva cargada, `actorUserId` y `Clock.now()`, dentro de la transacción.
- **CA-8:** (`delete-reservation.use-case.spec.ts`) Dado un `id` inexistente, entonces no anexa ningún registro.
- **CA-9:** (los tres casos de uso) Dado que `append` del historial falla, entonces el error se propaga desde dentro de `runInTransaction` (lo que provoca el rollback de la acción).

End-to-end (`test/reservations.e2e-spec.ts`, consultando la tabla `reservation_history` directamente):

- **CA-10:** Dado un MANAGER, cuando crea una reserva y luego la cancela, entonces existen dos registros de esa reserva, `CREATED` y `CANCELLED`, ambos con el `id` de `manager@`.
- **CA-11:** Dada la misma petición `POST /reservations` enviada dos veces, entonces existe un único registro `CREATED`.
- **CA-12:** Dada una reserva cancelada dos veces, entonces existe un único registro `CANCELLED`.
- **CA-13:** Dado un ADMIN que elimina una reserva, entonces la reserva ya no existe pero sus registros siguen, incluido uno `DELETED` con el `id` de `admin@` y los datos del asistente.
- **CA-14:** Dado un VIEWER que intenta crear, cancelar o eliminar, entonces responde `403` y no se agrega ningún registro.
- **CA-15:** Dada una creación que falla con `409 EVENT_FULLY_BOOKED`, entonces no se agrega ningún registro.

## Diseño

**Reservas** (`back-end/src/reservations/`)

- `domain/enums/reservation-action.enum.ts`: `ReservationAction` (`CREATED`, `CANCELLED`, `DELETED`).
- `domain/entities/reservation-history-entry.entity.ts`: `ReservationHistoryEntry`, clase pura con un constructor estático `ReservationHistoryEntry.ofAction(reservation, action, performedByUserId, performedAt)` que copia los datos de la reserva.
- `domain/ports/reservation-history.repository.ts`: `abstract class ReservationHistoryRepository { abstract append(entry: ReservationHistoryEntry): Promise<void> }`.
- `application/use-cases/create-reservation.use-case.ts`: recibe `ReservationHistoryRepository` y anexa `CREATED` cuando `created = true`.
- `application/use-cases/cancel-reservation.use-case.ts`: `actorUserId` en el comando; recibe `ReservationHistoryRepository`; anexa `CANCELLED` solo si la reserva estaba vigente.
- `application/use-cases/delete-reservation.use-case.ts`: `actorUserId` en el comando; recibe `ReservationHistoryRepository` y `Clock`; anexa `DELETED`.
- `infrastructure/persistence/reservation-history.data-entity.ts`, `reservation-history.mapper.ts` y `reservation-history.repository.impl.ts`: el `INSERT` usa el `EntityManager` de `TransactionalEntityManager`, igual que `ReservationRepositoryImpl`, para participar de la transacción en curso.
- `infrastructure/controllers/reservations.controller.ts`: `cancelReservation` y `deleteReservation` pasan `user.id` como `actorUserId`.
- `infrastructure/reservations.module.ts`: `{ provide: ReservationHistoryRepository, useClass: ReservationHistoryRepositoryImpl }` y la entidad de datos en `TypeOrmModule.forFeature`.

**Migración** (nueva, no se edita ninguna existente): `<timestamp>-CreateReservationHistoryTable.ts`

```sql
CREATE TABLE "reservation_history" (
  "id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "reservation_id" uuid NOT NULL,            -- sin FK: el historial sobrevive a la reserva
  "event_id" uuid NOT NULL,
  "attendee_name" varchar(150) NOT NULL,
  "attendee_email" varchar(255) NOT NULL,
  "action" varchar(20) NOT NULL,
  "performed_by_user_id" uuid NOT NULL,
  "performed_at" timestamptz NOT NULL,
  CONSTRAINT "PK_reservation_history_id" PRIMARY KEY ("id"),
  CONSTRAINT "FK_reservation_history_event_id" FOREIGN KEY ("event_id")
    REFERENCES "events" ("id") ON DELETE RESTRICT,
  CONSTRAINT "FK_reservation_history_performed_by_user_id" FOREIGN KEY ("performed_by_user_id")
    REFERENCES "users" ("id") ON DELETE RESTRICT,
  CONSTRAINT "CHK_reservation_history_action"
    CHECK ("action" IN ('CREATED', 'CANCELLED', 'DELETED'))
);
CREATE INDEX "IDX_reservation_history_reservation_id_performed_at"
  ON "reservation_history" ("reservation_id", "performed_at");
```

## Decisiones

- **Tabla propia de historial, no columnas en `reservations`.** La reserva puede eliminarse (HU-06) y su historial debe quedar; además, una tabla de eventos permite agregar acciones nuevas sin alterar `reservations`.
- **Sin FK hacia `reservations` y con copia de los datos del asistente.** Una FK obligaría a `ON DELETE SET NULL` o `CASCADE`, y cualquiera de las dos rompe el criterio "el historial se conserva aunque la reserva se elimine". La copia permite saber de quién era una reserva que ya no existe. Sí hay FK a `events` y `users`, que nunca se borran desde la aplicación.
- **Escritura explícita desde cada caso de uso**, no con suscriptores de TypeORM ni eventos de la aplicación. Queda visible en el código de cada acción, es fácil de probar con puertos falsos y no saca la regla de negocio al ORM. Comparte la transacción gracias a `TransactionRunner` + `AsyncLocalStorage` (HU-03).
- **No se registran las repeticiones idempotentes.** No son acciones completadas: no cambian el estado, y registrarlas llenaría el historial con ruido por cada reintento de una conexión inestable.
- **`performedAt` sale de `Clock`**, para probarlo sin depender de la hora real. En la cancelación coincide con `cancelledAt`.
- **Solo anexado a nivel de aplicación.** El puerto no ofrece actualizar ni borrar. Bloquearlo también en la base de datos (permisos o un trigger) queda fuera del alcance y se anota en `HANDOFF.md`.
- **Fuera del alcance: consultar el historial.** El contrato de la API del enunciado no incluye una ruta de historial y la HU-07 solo exige que quede registrado. Si se quiere exponer, se escribe una spec aparte (por ejemplo, `GET /reservations/:id/history` con `VIEW_RESERVATIONS`); el índice por `(reservation_id, performed_at)` ya la soporta.
