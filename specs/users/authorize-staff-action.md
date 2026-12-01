# Autorizar una acción según el rol

- **Historia:** HU-01 · Roles del personal
- **Estado:** Implementada
- **Endpoint:** ninguno propio. Es una capacidad transversal que usan los endpoints de `events` y `reservations`.
- **Permiso requerido:** no aplica
- **Depende de:** [assign-staff-roles.md](assign-staff-roles.md)

## Requisitos

- **R-1.** Las acciones del sistema se modelan como permisos (`StaffPermission`):

  | Permiso | Acción del enunciado | Endpoints |
  |---|---|---|
  | `VIEW_EVENTS` | Ver eventos | `GET /events` |
  | `VIEW_RESERVATIONS` | Ver reservas | `GET /reservations` |
  | `CREATE_RESERVATION` | Crear una reserva | `POST /reservations` |
  | `CANCEL_RESERVATION` | Cancelar una reserva | `PATCH /reservations/:id/cancel` |
  | `DELETE_RESERVATION` | Eliminar una reserva | `DELETE /reservations/:id` |

- **R-2.** Matriz de permisos por rol (fuente: `Enunciado.md`, HU-01):

  | Permiso | ADMIN | MANAGER | VIEWER |
  |---|:---:|:---:|:---:|
  | `VIEW_EVENTS` | Sí | Sí | Sí |
  | `VIEW_RESERVATIONS` | Sí | Sí | Sí |
  | `CREATE_RESERVATION` | Sí | Sí | No |
  | `CANCEL_RESERVATION` | Sí | Sí | No |
  | `DELETE_RESERVATION` | Sí | No | No |

- **R-3.** La matriz es una regla de negocio: vive en el **dominio**, en código TypeScript puro y probado.
- **R-4.** Cada endpoint de `events` y `reservations` declara el permiso que exige con el decorador `@RequiresPermission(StaffPermission.X)`. Las rutas de `/auth` no cambian.
- **R-5.** Si el usuario autenticado no tiene el permiso, la API responde `403` con un mensaje que explica qué rol tiene y qué acción no puede hacer.
- **R-6.** La autorización se evalúa **después** de la autenticación. Sin token o con un token inválido la respuesta sigue siendo `401`, nunca `403`.
- **R-7.** La autorización se evalúa **antes** de ejecutar el caso de uso: una acción denegada no lee ni modifica datos.

### Contrato de error

`POST /reservations` con `viewer@helisa.com` → `403`

```json
{
  "statusCode": 403,
  "code": "PERMISSION_DENIED",
  "message": "Tu rol (VIEWER) no permite crear una reserva.",
  "details": { "role": "VIEWER", "permission": "CREATE_RESERVATION" },
  "path": "/reservations",
  "timestamp": "2026-12-01T15:00:00.000Z"
}
```

## Comportamiento

1. El guard global de `AuthenticationModule` autentica la petición y deja el `User` (con su `role`) disponible para `@CurrentUser()`.
2. `StaffPermissionGuard`, que se aplica junto con `@RequiresPermission`, lee de los metadatos del handler el permiso exigido.
3. El guard llama a `user.assertHasPermission(permission)` sobre la entidad de dominio, que consulta `StaffRolePermissions`.
4. Si el rol incluye el permiso, la petición continúa hacia el controlador.
5. Si no, el dominio lanza `PermissionDeniedError` y el `GlobalExceptionFilter` lo traduce a `403`.

| Situación | Error de dominio (`code`) | `DomainErrorType` | HTTP |
|---|---|---|---|
| Sin token, o con un token inválido o expirado | — (guard de autenticación) | — | 401 `MISSING_CREDENTIALS` / `INVALID_TOKEN` |
| El rol no incluye el permiso | `PERMISSION_DENIED` | `FORBIDDEN` | 403 |
| El usuario del token ya no existe | — (guard de autenticación) | — | 401 `INVALID_TOKEN` |

## Invariantes

- **INV-1.** `ADMIN` tiene todos los permisos. `MANAGER` tiene todos excepto `DELETE_RESERVATION`. `VIEWER` solo tiene los permisos `VIEW_*`.
- **INV-2.** La matriz es **total**: cada par (rol, permiso) tiene una respuesta definida. Un permiso nuevo que no esté en la matriz se niega por defecto.
- **INV-3.** El permiso se decide con el rol que está **hoy** en la base de datos, no con el que tenía el usuario cuando se emitió el token.
- **INV-4.** Una petición denegada no tiene efectos secundarios: no crea reservas ni registros de historial.
- **INV-5.** El dominio y la aplicación no conocen HTTP: lanzan `PermissionDeniedError`, nunca `ForbiddenException`.

## Criterios de aceptación

Unitarios, sobre el dominio (`staff-role-permissions.spec.ts`):

- **CA-1:** Para cada una de las 15 combinaciones (rol, permiso), `StaffRolePermissions.allows(role, permission)` devuelve exactamente lo que dice la matriz de R-2. Es una prueba con tabla (`it.each`).
- **CA-2:** Dado un `User` con `VIEWER`, cuando se llama `assertHasPermission(CREATE_RESERVATION)`, entonces lanza `PermissionDeniedError` con `details = { role: 'VIEWER', permission: 'CREATE_RESERVATION' }`.
- **CA-3:** Dado un `User` con `MANAGER`, cuando se llama `assertHasPermission(DELETE_RESERVATION)`, entonces lanza `PermissionDeniedError`.
- **CA-4:** Dado un `User` con `ADMIN`, cuando se llama `assertHasPermission` con cualquier permiso, entonces no lanza.

Unitarios, sobre el guard (`staff-permission.guard.spec.ts`):

- **CA-5:** Dado un handler con `@RequiresPermission(CREATE_RESERVATION)` y un `VIEWER` en la petición, cuando se evalúa el guard, entonces se propaga `PermissionDeniedError`.
- **CA-6:** Dado un handler con `@RequiresPermission(VIEW_EVENTS)` y un `VIEWER`, cuando se evalúa el guard, entonces devuelve `true`.

End-to-end (cuando existan los endpoints):

- **CA-7:** Dado `viewer@` autenticado, cuando llama `POST /reservations`, entonces recibe `403 PERMISSION_DENIED` y no se crea ninguna reserva ni ningún registro de historial.
- **CA-8:** Dado `manager@` autenticado, cuando llama `DELETE /reservations/:id`, entonces recibe `403 PERMISSION_DENIED` y la reserva sigue existiendo.
- **CA-9:** Dado `admin@` autenticado, cuando llama `DELETE /reservations/:id` sobre una reserva existente, entonces no recibe `403`.
- **CA-10:** Dada una petición sin token a `GET /events`, cuando se procesa, entonces recibe `401 MISSING_CREDENTIALS`, no `403`.

## Diseño

**Dominio** (`back-end/src/users/domain/`)

- `enums/staff-permission.enum.ts`: `StaffPermission` con los cinco valores de R-1.
- `policies/staff-role-permissions.ts`: clase pura `StaffRolePermissions`, con la matriz como `Record<StaffRole, ReadonlySet<StaffPermission>>` y el método estático `allows(role, permission): boolean`.
- `entities/user.entity.ts`: métodos `hasPermission(permission): boolean` y `assertHasPermission(permission): void` (este último lanza `PermissionDeniedError`).
- `errors/permission-denied.error.ts`: `PermissionDeniedError extends DomainError`, con `type = FORBIDDEN` y `code = 'PERMISSION_DENIED'`. El mensaje usa una descripción legible del permiso (por ejemplo, `CREATE_RESERVATION` → "crear una reserva").

**Infraestructura** (`back-end/src/users/infrastructure/auth/`)

- `requires-permission.decorator.ts`: `RequiresPermission(permission)` = `applyDecorators(SetMetadata(REQUIRED_PERMISSION_KEY, permission), UseGuards(StaffPermissionGuard), ApiForbiddenResponse({ type: ErrorResponseDto }))`.
- `staff-permission.guard.ts`: `StaffPermissionGuard implements CanActivate`. Lee el permiso con `Reflector`, obtiene el usuario autenticado y delega en `user.assertHasPermission`. No contiene la matriz.
- `users.module.ts`: exporta `StaffPermissionGuard` para que lo usen `EventsModule` y `ReservationsModule`.

Uso en un controlador:

```ts
@Get()
@RequiresPermission(StaffPermission.VIEW_EVENTS)
listEventsWithAvailability(): Promise<EventWithAvailabilityResponseDto[]> { … }
```

## Decisiones

- **Guard por ruta (`UseGuards` dentro del decorador) en lugar de `APP_GUARD`.** Los guards a nivel de controlador o de handler siempre corren después de los globales. Eso garantiza que el usuario ya está autenticado, sin depender del orden de registro de los guards globales.
- **No se usa `@nestjs/authorization`.** No está instalado, y para una matriz fija de 3×5 un guard propio de unas 20 líneas es más simple de explicar y de probar. Si aparecen reglas por recurso (por ejemplo, "solo quien creó la reserva puede cancelarla"), se reevalúa.
- **La matriz vive en el dominio, no en el guard.** El guard es solo el adaptador HTTP. Los casos de uso también pueden llamar `actor.assertHasPermission(...)` si alguna acción se invoca fuera de HTTP.
- **Permisos por acción, no comprobaciones de rol en cada endpoint** (`@Roles('ADMIN', 'MANAGER')`). Así, cambiar qué rol puede qué se hace en un solo lugar.
