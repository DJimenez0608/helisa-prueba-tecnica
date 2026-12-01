# ADR-0004 · Autorización por permiso con un guard por ruta

- **Estado:** Aceptada
- **Fecha:** 2026-12-01
- **Historias:** HU-01
- **Fuentes:** [authorize-staff-action.md](../../specs/users/authorize-staff-action.md)

## Contexto

Cada endpoint de `events` y `reservations` debe aplicar la matriz de permisos de HU-01. La autorización tiene que evaluarse después de la autenticación (sin token, `401`, nunca `403`) y antes de ejecutar el caso de uso.

## Decisión

Las acciones se modelan como permisos (`StaffPermission`), no como comprobaciones de rol por endpoint. Cada ruta declara `@RequiresPermission(StaffPermission.X)`, que aplica un `StaffPermissionGuard` propio a nivel de handler. El guard solo es el adaptador HTTP: llama a `user.assertHasPermission(...)` sobre la entidad de dominio, que lanza `PermissionDeniedError` (`403`, `PERMISSION_DENIED`).

## Alternativas descartadas

- **`APP_GUARD` global:** el orden entre guards globales no es explícito; un guard de handler siempre corre después de los globales, lo que garantiza que el usuario ya está autenticado.
- **`@nestjs/authorization`:** no está instalado y, para una matriz fija de 3×5, un guard de unas 20 líneas es más simple de explicar y probar.
- **`@Roles('ADMIN', 'MANAGER')` en cada endpoint:** repartiría la regla por todos los controladores.

## Consecuencias

- Una petición denegada no tiene efectos secundarios: ni lee ni escribe datos (ni, con HU-07, historial).
- Si aparecen reglas por recurso (por ejemplo, "solo quien creó la reserva puede cancelarla"), se reevalúa.
