# Especificaciones

Una spec por acción del sistema. Antes de crear una, leer `Enunciado.md` y `Architecture.md`.
Nombre del archivo: `specs/<módulo>/<accion-en-kebab-case>.md`, donde `<módulo>` es la carpeta de `back-end/src/` donde vive el código.

## Índice

| Spec | Historia | Estado |
|---|---|---|
| [users/assign-staff-roles.md](users/assign-staff-roles.md) | HU-01 | Implementada |
| [users/authorize-staff-action.md](users/authorize-staff-action.md) | HU-01 | Implementada |
| [events/list-events-with-availability.md](events/list-events-with-availability.md) | HU-02 | Implementada |
| [reservations/create-reservation.md](reservations/create-reservation.md) | HU-03 | Implementada |
| [reservations/list-reservations.md](reservations/list-reservations.md) | HU-04 | Implementada |
| [reservations/cancel-reservation.md](reservations/cancel-reservation.md) | HU-05 | Implementada |
| [reservations/delete-reservation.md](reservations/delete-reservation.md) | HU-06 | Implementada |
| [reservations/record-reservation-history.md](reservations/record-reservation-history.md) | HU-07 | Lista |

Estados: `Borrador` → `Lista` → `Implementada`.

---

## Plantilla

```markdown
# <Nombre de la acción>

- **Historia:** HU-XX
- **Estado:** Borrador
- **Endpoint:** `MÉTODO /ruta`
- **Permiso requerido:** <StaffPermission> (ver users/authorize-staff-action.md)
- **Depende de:** otras specs

## Requisitos
- Entrada: campos, tipos y validaciones de formato (DTO).
- Salida: forma de la respuesta y código HTTP de éxito.
- Puertos involucrados: repositorios y servicios (clases abstractas).

## Comportamiento
1. Flujo principal, paso a paso.

Flujos alternos y errores:

| Situación | Error de dominio (`code`) | `DomainErrorType` | HTTP |
|---|---|---|---|

## Invariantes
- Condiciones que siempre se cumplen, incluso bajo concurrencia o reintentos.

## Criterios de aceptación
- **CA-1:** Dado …, cuando …, entonces …

## Diseño
- Archivos por capa (dominio, aplicación, infraestructura).

## Decisiones
- Decisiones de diseño y por qué.
```
