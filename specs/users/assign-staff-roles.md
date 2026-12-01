# Asignar un rol a cada miembro del personal

- **Historia:** HU-01 · Roles del personal
- **Estado:** Implementada
- **Endpoint:** ninguno nuevo. Modifica `POST /auth/register` y `GET /auth/me`.
- **Permiso requerido:** no aplica
- **Depende de:** —
- **La usa:** [authorize-staff-action.md](authorize-staff-action.md)

## Requisitos

- **R-1.** Existen exactamente tres roles: `ADMIN`, `MANAGER` y `VIEWER`.
- **R-2.** Cada usuario tiene **exactamente un** rol, siempre. No existen usuarios sin rol.
- **R-3.** Al aplicar las migraciones:
  - `admin@helisa.com` → `ADMIN`
  - `manager@helisa.com` → `MANAGER`
  - `viewer@helisa.com` → `VIEWER`
- **R-4.** Un usuario que se registra con `POST /auth/register` recibe el rol `VIEWER`, el de menos privilegios. El cliente **no** puede elegir su rol.
- **R-5.** `GET /auth/me` y la respuesta de `POST /auth/register` incluyen el campo `role`, para que el front-end sepa qué acciones mostrar.
- **R-6.** El rol se lee de la base de datos en cada petición (el `JwtBearerAuthProvider` ya carga al usuario), **nunca** de un claim del token. Así, un cambio de rol se aplica de inmediato.
- **R-7.** Fuera de alcance: no hay endpoint para cambiar el rol de un usuario. Los cambios de rol se hacen con migraciones.

### Contrato

`GET /auth/me` → `200`

```json
{
  "id": "6f1c…",
  "email": "manager@helisa.com",
  "fullName": "Coordinador de eventos",
  "role": "MANAGER",
  "createdAt": "2026-12-01T13:00:00.000Z"
}
```

`POST /auth/register` con un campo `role` en el cuerpo → `400 VALIDATION_FAILED` (el `ValidationPipe` global tiene `forbidNonWhitelisted: true`).

## Comportamiento

1. **Migración `AddRoleToUsers`** (nueva, posterior a `SeedUsersAndEvents`):
   1. Agrega la columna `users.role varchar(20) NOT NULL DEFAULT 'VIEWER'`, con `CONSTRAINT "CHK_users_role" CHECK ("role" IN ('ADMIN', 'MANAGER', 'VIEWER'))`. Los usuarios que ya existan quedan como `VIEWER`.
   2. `UPDATE "users" SET "role" = 'ADMIN' WHERE "email" = 'admin@helisa.com'`.
   3. `UPDATE "users" SET "role" = 'MANAGER' WHERE "email" = 'manager@helisa.com'`.
   4. `viewer@helisa.com` queda con el valor por defecto `VIEWER`.
   5. `down`: elimina la restricción y la columna.
2. **Lectura:** el mapper `toUserDomainEntity` convierte `row.role` (string) en `StaffRole`. Si llega un valor desconocido, lanza un error: los datos están corruptos y no se debe adivinar un rol.
3. **Registro:** `RegisterUserUseCase` crea al usuario con `role: StaffRole.VIEWER`. `NewUserData` incluye `role`, y el valor lo decide el caso de uso, no el DTO.
4. **Respuesta:** `UserResponseDto.fromUser` agrega `role`.

| Situación | Error de dominio (`code`) | `DomainErrorType` | HTTP |
|---|---|---|---|
| El cuerpo de `POST /auth/register` trae `role` | — (lo rechaza el `ValidationPipe`) | — | 400 `VALIDATION_FAILED` |
| La base de datos devuelve un rol desconocido | error interno (no es un error de negocio) | — | 500 |

## Invariantes

- **INV-1.** `users.role` nunca es `NULL` y solo contiene `ADMIN`, `MANAGER` o `VIEWER`. Lo garantizan la columna `NOT NULL` y la restricción `CHECK`, no solo el código.
- **INV-2.** Un usuario tiene un único rol en todo momento.
- **INV-3.** Ningún camino de la API permite que un usuario se asigne o eleve su propio rol.
- **INV-4.** La entidad de dominio `User` siempre tiene un `role` válido de tipo `StaffRole`.

## Criterios de aceptación

- **CA-1:** Dado que se aplicaron todas las migraciones, cuando consulto `users`, entonces `admin@` tiene `ADMIN`, `manager@` tiene `MANAGER` y `viewer@` tiene `VIEWER`.
- **CA-2:** Dado `manager@helisa.com` autenticado, cuando llama `GET /auth/me`, entonces recibe `200` con `"role": "MANAGER"`.
- **CA-3:** Dado un correo nuevo, cuando se registra con `POST /auth/register`, entonces la respuesta trae `"role": "VIEWER"`.
- **CA-4:** Dado un cuerpo de registro con `"role": "ADMIN"`, cuando se llama `POST /auth/register`, entonces la respuesta es `400 VALIDATION_FAILED` y no se crea el usuario.
- **CA-5:** Dado un intento de `UPDATE users SET role = 'SUPERADMIN'`, cuando se ejecuta en PostgreSQL, entonces falla por la restricción `CHK_users_role`.
- **CA-6 (unitario):** Dado `RegisterUserUseCase` con un `UserRepository` falso, cuando se ejecuta, entonces llama a `create` con `role: StaffRole.VIEWER`.
- **CA-7 (unitario):** Dada una fila con `role = 'MANAGER'`, cuando se mapea, entonces el `User` resultante tiene `StaffRole.MANAGER`. Con un rol desconocido, el mapper lanza un error.

## Diseño

**Dominio** (`back-end/src/users/domain/`)

- `enums/staff-role.enum.ts`: `export enum StaffRole { ADMIN = 'ADMIN', MANAGER = 'MANAGER', VIEWER = 'VIEWER' }`.
- `entities/user.entity.ts`: `UserProps` y `User` agregan `readonly role: StaffRole`.
- `ports/user.repository.ts`: `NewUserData` agrega `role: StaffRole`.

**Aplicación**

- `use-cases/register-user.use-case.ts`: pasa `role: StaffRole.VIEWER` al repositorio.

**Infraestructura**

- `persistence/user.data-entity.ts`: columna `role` (`varchar(20)`, con el `@Check` correspondiente).
- `persistence/user.mapper.ts`: convierte y valida el rol.
- `dtos/user-response.dto.ts`: agrega `@ApiProperty({ enum: StaffRole }) role`.
- `shared/infrastructure/database/migrations/<timestamp>-AddRoleToUsers.ts`.

## Decisiones

- **Columna `role` en `users` en lugar de tablas `roles` / `user_roles`.** El enunciado pide un rol por usuario y un catálogo fijo de tres roles. Una tabla intermedia permitiría varios roles por usuario, algo que el negocio no pide y que complica la matriz de permisos. Si en el futuro se necesitan roles configurables, se migra a tabla.
- **Los permisos no se guardan en la base de datos.** La matriz rol → acción es una regla de negocio, así que vive en el dominio ([authorize-staff-action.md](authorize-staff-action.md)), es versionada y tiene pruebas.
- **`VIEWER` por defecto** sigue el principio de mínimo privilegio: `POST /auth/register` es público, y cualquier otro valor por defecto le daría permisos de escritura a quien se registre.
- **El rol se asigna con una migración nueva** y no editando `SeedUsersAndEvents`, que ya pudo aplicarse en otros entornos.
