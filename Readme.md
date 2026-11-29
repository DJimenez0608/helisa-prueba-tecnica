# Prueba técnica: módulo de reservas

| Documento | Contenido |
|---|---|
| [Enunciado.md](./Enunciado.md) | Qué hay que construir |
| [Architecture.md](./Architecture.md) | Reglas de arquitectura del back-end |

Hay dos variantes de la prueba. Cada una tiene su propia carpeta:

| Prueba | Carpeta | Qué incluye |
|---|---|---|
| Back-end | [`back-end/`](./back-end) | API en NestJS + PostgreSQL |
| Full-stack | [`Full-stack/`](./Full-stack) | La misma API (`Full-stack/back-end/`) y un front-end en React (`Full-stack/front-end/`) |

## Requisitos

- Node.js 20 o superior
- Docker con Docker Compose
- Puertos libres: **5432** (PostgreSQL), **3000** (API) y **5173** (front-end, solo Full-stack)

> Las dos variantes usan los mismos puertos: no levantes `back-end/` y `Full-stack/` al mismo tiempo.

## Prueba de back-end

Desde `back-end/`, en este orden:

```bash
npm install              # 1. Dependencias
cp .env.example .env     # 2. Configuración
npm run db:up            # 3. PostgreSQL en Docker
npm run migration:run    # 4. Tablas + datos de prueba (seeder)
npm run start:dev        # 5. API en http://localhost:3000 (Swagger en /docs)
```

## Prueba full-stack

**Terminal 1**, desde `Full-stack/back-end/`:

```bash
npm install              # 1. Dependencias
cp .env.example .env     # 2. Configuración
npm run db:up            # 3. PostgreSQL en Docker
npm run migration:run    # 4. Tablas + datos de prueba (seeder)
npm run start:dev        # 5. API en http://localhost:3000 (Swagger en /docs)
```

**Terminal 2**, desde `Full-stack/front-end/`, con la API ya corriendo:

```bash
npm install              # 6. Dependencias
npm run dev              # 7. Front-end en http://localhost:5173
```

## Usuarios de prueba

Todos tienen la contraseña `Prueba123*` y todavía no tienen ningún rol.

- `admin@helisa.com`
- `manager@helisa.com`
- `viewer@helisa.com`

## Más detalles

Cada carpeta tiene su propio README: variables de entorno, cómo crear migraciones, el diagrama de la base de datos, pruebas, todos los scripts y problemas frecuentes.

- [`back-end/README.md`](./back-end/README.md)
- [`Full-stack/back-end/README.md`](./Full-stack/back-end/README.md)
- [`Full-stack/front-end/README.md`](./Full-stack/front-end/README.md)

## Apagar todo

```bash
# En cada terminal donde corre la API o el front-end: Ctrl + C

# Desde la carpeta del back-end que usaste:
npm run db:down          # detiene PostgreSQL y conserva los datos
docker compose down -v   # o bien: detiene PostgreSQL y borra los datos
```
