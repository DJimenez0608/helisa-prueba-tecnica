# ADR-0003 · Rol como columna de `users` y permisos en el dominio

- **Estado:** Aceptada
- **Fecha:** 2026-12-01
- **Historias:** HU-01
- **Fuentes:** [assign-staff-roles.md](../../specs/users/assign-staff-roles.md), [authorize-staff-action.md](../../specs/users/authorize-staff-action.md)

## Contexto

El enunciado pide que cada usuario tenga **un** rol entre tres (`ADMIN`, `MANAGER`, `VIEWER`) y deja libre cómo guardarlo. `admin@`, `manager@` y `viewer@` ya existen sin rol, y `POST /auth/register` es público.

## Decisión

El rol es una columna `role` de `users`, con `CHECK` sobre los tres valores y `VIEWER` por defecto (mínimo privilegio). Los usuarios existentes reciben su rol con una **migración nueva** (no se edita la semilla ya aplicada). La matriz rol → permiso **no se guarda en la base de datos**: es una regla de negocio y vive en el dominio (`StaffRolePermissions`), versionada y con pruebas.

## Alternativas descartadas

- **Tablas `roles` y `user_roles`:** permitirían varios roles por usuario, algo que el negocio no pide, y complicarían la matriz.
- **Permisos en tablas:** la matriz dejaría de estar bajo control de versiones y de tests.

## Consecuencias

- Cambiar qué rol puede qué se hace en un solo archivo de dominio.
- Si en el futuro se necesitan roles configurables, hay que migrar a tabla.
