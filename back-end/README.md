# Back-end: API de reservas

API en NestJS 12 + TypeORM + PostgreSQL. La arquitectura que debes seguir está en `Architecture.md`, que acompaña el enunciado.

## Requisitos

| Herramienta | Versión | Para qué |
|---|---|---|
| Node.js | 20 o superior | Ejecutar la API |
| npm | El que trae Node | Instalar dependencias y correr los scripts |
| Docker con Docker Compose | Cualquier versión reciente | Levantar PostgreSQL |

Los puertos **3000** (API) y **5432** (PostgreSQL) deben estar libres.

## Cómo levantar el proyecto (paso a paso)

Ejecuta los comandos en este orden, desde la carpeta del back-end.

### 1. Instalar las dependencias

```bash
npm install
```

### 2. Crear el archivo de configuración

```bash
cp .env.example .env
```

Los valores de `.env.example` ya sirven para desarrollo local; no necesitas cambiar nada.

| Variable | Valor por defecto | Para qué |
|---|---|---|
| `PORT` | `3000` | Puerto de la API |
| `DB_HOST`, `DB_PORT` | `localhost`, `5432` | Dónde está PostgreSQL |
| `DB_USERNAME`, `DB_PASSWORD`, `DB_NAME` | `reservations` | Credenciales y nombre de la base de datos |
| `JWT_SECRET` | (un valor de desarrollo) | Firma de los tokens. Debe tener al menos 32 bytes |
| `JWT_TTL` | `8h` | Duración de los tokens |

### 3. Levantar la base de datos

```bash
npm run db:up
```

Levanta PostgreSQL en Docker y espera a que esté listo para recibir conexiones. La primera vez descarga la imagen, así que puede tardar un poco.

### 4. Crear las tablas y cargar los datos de prueba (migraciones y seeder)

```bash
npm run migration:run
```

Aplica, en orden, las migraciones de `src/shared/infrastructure/database/migrations/`:

| Migración | Qué hace |
|---|---|
| `CreateUsersAndEventsTables` | Crea las tablas `users` y `events` |
| `SeedUsersAndEvents` | **Seeder**: crea los 3 usuarios de prueba y 6 eventos |

No hay un comando de seeder aparte: los datos de prueba se cargan con una migración, así se aplican una sola vez y en el orden correcto. TypeORM guarda en la tabla `migrations` cuáles ya se aplicaron; si vuelves a correr el comando, no repite ninguna.

> Este paso es opcional: la API también aplica las migraciones pendientes al arrancar. Correrlo aparte te deja ver el resultado antes de levantar la API.

### 5. Arrancar la API

```bash
npm run start:dev
```

Arranca en modo watch: se reinicia sola cada vez que guardas un archivo.

- API: http://localhost:3000
- Swagger: http://localhost:3000/docs

### 6. Comprobar que todo funciona

1. Abre http://localhost:3000/docs.
2. En `POST /auth/login`, pulsa **Try it out** y envía:
   ```json
   { "email": "admin@helisa.com", "password": "Prueba123*" }
   ```
3. Copia el `accessToken` de la respuesta, pulsa **Authorize** (arriba a la derecha) y pégalo.
4. Ejecuta `GET /auth/me`: debe responder con los datos del administrador.

## Usuarios de prueba

Todos tienen la contraseña `Prueba123*`. Todavía no tienen ningún rol.

| Correo |
|---|
| `admin@helisa.com` |
| `manager@helisa.com` |
| `viewer@helisa.com` |

## Datos de prueba de `events`

Las fechas se calculan a partir del momento en que corre el seeder, así que siempre hay eventos futuros y pasados.

| Evento | Fecha | Capacidad |
|---|---|---|
| Conferencia de Arquitectura de Software | En 30 días | 100 |
| Taller de NestJS avanzado | En 10 días | 20 |
| Meetup de Front-end | En 5 días | 3 |
| Charla: Seguridad en APIs | En 2 días | 1 |
| Hackatón interna | Hace 15 días | 50 |
| Webinar de bases de datos | Hace 1 día | 200 |

## Lo que ya está hecho

| Qué | Dónde |
|---|---|
| Registro, login y usuario actual (`POST /auth/register`, `POST /auth/login`, `GET /auth/me`) | `src/users/` |
| Autenticación con JWT: **todas las rutas exigen token**, salvo las marcadas con `@Public()` | `src/app.module.ts`, `src/users/infrastructure/auth/` |
| Tabla `events` con datos | `src/events/infrastructure/persistence/event.data-entity.ts` |
| Manejo de errores | `src/shared/` (ver abajo) |
| Migraciones de TypeORM | `src/shared/infrastructure/database/migrations/` |
| Diagrama de la base de datos | `npm run db:diagram` (ver abajo) |

En un controlador, `@CurrentUser() user: User` te da el usuario autenticado.

## Manejo de errores

Todos los errores de negocio heredan de `DomainError` (`src/shared/domain/errors/domain.error.ts`). Cada error define:

- `type`: la categoría del error (`DomainErrorType`). El filtro global la traduce al código HTTP.
- `code`: un identificador estable para el front-end.

```ts
export class UserNotFoundError extends DomainError {
  readonly type = DomainErrorType.NOT_FOUND;
  readonly code = 'USER_NOT_FOUND';

  constructor(userId: string) {
    super(`No existe un usuario con id ${userId}.`, { userId });
  }
}
```

| `DomainErrorType` | HTTP |
|---|---|
| `INVALID_INPUT` | 400 |
| `UNAUTHENTICATED` | 401 |
| `FORBIDDEN` | 403 |
| `NOT_FOUND` | 404 |
| `CONFLICT` | 409 |
| `BUSINESS_RULE_VIOLATION` | 422 |

El filtro global (`src/shared/infrastructure/http/global-exception.filter.ts`) responde todos los errores con la misma forma, incluidos los de validación de DTOs y los de autenticación:

```json
{
  "statusCode": 409,
  "code": "EMAIL_ALREADY_REGISTERED",
  "message": "Ya existe un usuario registrado con ese correo.",
  "details": { "email": "admin@helisa.com" },
  "path": "/auth/register",
  "timestamp": "2026-11-28T15:00:00.000Z"
}
```

Cualquier error que no sea un `DomainError` ni una `HttpException` se responde como 500, sin exponer detalles internos.

## Crear tus propias migraciones

El esquema solo cambia con migraciones (`synchronize` está desactivado). El flujo para agregar una tabla es:

1. Crea la entidad de datos en `infrastructure/persistence/` de tu módulo. El nombre del archivo debe terminar en `.data-entity.ts`, para que el CLI de migraciones la encuentre.
2. Regístrala en tu módulo con `TypeOrmModule.forFeature([TuEntidad])`.
3. Genera la migración (la base de datos debe estar levantada):
   ```bash
   npm run migration:generate -- src/shared/infrastructure/database/migrations/NombreDeLaMigracion
   ```
   Compara tus entidades con la base de datos y escribe el SQL necesario. Revisa el archivo generado antes de aplicarlo.
4. Aplícala:
   ```bash
   npm run migration:run
   ```

Otros comandos:

```bash
# Crea una migración vacía para escribir el SQL a mano (útil para datos de prueba propios)
npm run migration:create -- src/shared/infrastructure/database/migrations/NombreDeLaMigracion

# Revierte la última migración aplicada
npm run migration:revert
```

## Diagrama de la base de datos

```bash
npm run db:diagram
```

Lee el esquema de la base de datos (que debe estar levantada y migrada) y escribe [`docs/database-schema.md`](docs/database-schema.md) con:

- un diagrama entidad-relación en Mermaid (GitHub, GitLab y VS Code lo dibujan), y
- el detalle de cada tabla: columnas, tipos, valores por defecto, claves, restricciones e índices.

Solo lee: no aplica migraciones ni modifica datos. Vuelve a generarlo después de cada migración.

## Pruebas

```bash
npm test            # pruebas unitarias (*.spec.ts junto al código)
npm run test:e2e    # pruebas e2e (test/). Necesitan la base de datos levantada (paso 3)
```

## Todos los scripts

| Script | Qué hace |
|---|---|
| `npm run start:dev` | Arranca la API en modo watch |
| `npm run build` | Compila a `dist/` |
| `npm run start:prod` | Arranca la versión compilada (`dist/`) |
| `npm test` | Pruebas unitarias |
| `npm run test:e2e` | Pruebas e2e |
| `npm run lint` | Linter |
| `npm run format` | Formatea el código con Prettier |
| `npm run db:up` | Levanta PostgreSQL y espera a que esté listo |
| `npm run db:down` | Detiene PostgreSQL (los datos se conservan) |
| `npm run migration:run` | Aplica las migraciones pendientes |
| `npm run migration:revert` | Revierte la última migración |
| `npm run migration:generate -- <ruta>` | Genera una migración a partir de las entidades |
| `npm run migration:create -- <ruta>` | Crea una migración vacía |
| `npm run db:diagram` | Genera `docs/database-schema.md` con el diagrama de la base de datos |

## Empezar con la base de datos limpia

Borra la base de datos (incluidos los datos) y vuelve a crearla con las migraciones y el seeder:

```bash
docker compose down -v
npm run db:up
npm run migration:run
```

## Problemas frecuentes

| Síntoma | Causa y solución |
|---|---|
| `npm run db:up` falla con `port is already allocated` | Otro PostgreSQL usa el puerto 5432. Detén ese servicio o cambia `DB_PORT` en `.env` (por ejemplo, a `5433`) y vuelve a correr `npm run db:up`. |
| `Cannot connect to the Docker daemon` | Docker no está corriendo. Ábrelo o inícialo y repite el paso 3. |
| La API falla con `ECONNREFUSED 127.0.0.1:5432` | La base de datos no está levantada. Corre `npm run db:up`. |
| La API falla con `EADDRINUSE: address already in use :::3000` | Otro proceso usa el puerto 3000. Detenlo o cambia `PORT` en `.env`. |
| La API no arranca y dice que falta `JWT_SECRET` | No existe el archivo `.env`. Repite el paso 2. |
| El login responde 401 con los usuarios de prueba | Revisa el correo completo (`admin@helisa.com`) y la contraseña (`Prueba123*`, con mayúscula y asterisco). Si la base de datos se creó antes de las migraciones, límpiala (ver arriba). |
