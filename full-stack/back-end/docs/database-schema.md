# Esquema de la base de datos

> Generado automáticamente con `npm run db:diagram` a partir de la base de datos. No lo edites a mano: vuelve a generarlo después de cada migración.

## Diagrama entidad-relación

```mermaid
erDiagram
  events {
    uuid id PK
    varchar name "max 150"
    text description
    varchar location "max 150"
    timestamptz starts_at
    int4 capacity
    timestamptz created_at
  }
  users {
    uuid id PK
    varchar email UK "max 255"
    varchar full_name "max 150"
    varchar password_hash "max 255"
    timestamptz created_at
  }
```

## Tablas

### events

| Columna | Tipo | Nulo | Por defecto | Claves |
|---|---|---|---|---|
| `id` | uuid | No | `gen_random_uuid()` | PK |
| `name` | varchar(150) | No |  |  |
| `description` | text | No |  |  |
| `location` | varchar(150) | No |  |  |
| `starts_at` | timestamptz | No |  |  |
| `capacity` | int4 | No |  |  |
| `created_at` | timestamptz | No | `now()` |  |

**Restricciones**

- `CHK_events_capacity_positive`: `CHECK ((capacity > 0))`

### users

| Columna | Tipo | Nulo | Por defecto | Claves |
|---|---|---|---|---|
| `id` | uuid | No | `gen_random_uuid()` | PK |
| `email` | varchar(255) | No |  | UK |
| `full_name` | varchar(150) | No |  |  |
| `password_hash` | varchar(255) | No |  |  |
| `created_at` | timestamptz | No | `now()` |  |

**Restricciones**

- `UQ_users_email`: `UNIQUE (email)`
