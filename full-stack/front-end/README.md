# Front-end: reservas de eventos

React 19 + Vite, en JavaScript. Puedes organizarlo con la arquitectura que mejor conozcas.

## Requisitos

- Node.js 20 o superior
- El back-end corriendo en http://localhost:3000 (ver `../back-end/README.md`)
- El puerto **5173** libre

## Cómo levantar el proyecto (paso a paso)

### 1. Levantar el back-end

En otra terminal, desde `../back-end`, sigue los pasos de su README. En resumen:

```bash
npm install
cp .env.example .env
npm run db:up
npm run migration:run
npm run start:dev
```

### 2. Instalar las dependencias del front-end

Desde esta carpeta:

```bash
npm install
```

### 3. Arrancar el front-end

```bash
npm run dev
```

Abre http://localhost:5173 e ingresa con uno de los usuarios de prueba, por ejemplo `admin@helisa.com` / `Prueba123*`.

| Correo | Contraseña |
|---|---|
| `admin@helisa.com` | `Prueba123*` |
| `manager@helisa.com` | `Prueba123*` |
| `viewer@helisa.com` | `Prueba123*` |

## Conexión con la API

En desarrollo, Vite reenvía todo lo que empieza por `/api` al back-end en `http://localhost:3000` (ver `vite.config.js`), así que no hay problemas de CORS:

```
/api/auth/login  ->  http://localhost:3000/auth/login
```

> La API con HU-01 a HU-04 implementadas está en `back-end/`, en la raíz del repositorio. Levanta esa en el puerto 3000.

## Lo que ya está hecho

| Historia | Qué | Dónde |
|---|---|---|
| — | Cliente HTTP: envía JSON, adjunta el token y lanza `ApiError` con el cuerpo de error del back-end | `src/api/http-client.js`, `src/api/api-error.js` |
| — | Login, sesión guardada al recargar, cierre de sesión y aviso si el token expiró | `src/auth/`, `src/pages/LoginPage.jsx` |
| HU-01 | Rol en el encabezado; el formulario de reserva solo aparece para ADMIN y MANAGER | `src/auth/permissions.js` |
| HU-02 | Eventos con `availableSeats`, `reservedSeats` y `hasStarted` (`GET /events`) | `src/api/events-api.js`, `src/components/EventList.jsx` |
| HU-03 | Formulario de reserva (`POST /reservations`); distingue 201 de 200 (solicitud repetida) | `src/api/reservations-api.js`, `src/components/ReservationForm.jsx` |
| HU-04 | Tabla de reservas vigentes y canceladas con filtro por evento (`GET /reservations?eventId=`) | `src/components/ReservationsTable.jsx` |

`useAuth()` (`src/auth/auth-context.js`) da acceso al usuario autenticado, `signIn` y `signOut`. `useApiResource()` (`src/hooks/use-api-resource.js`) carga un recurso con estados de carga, error y recarga.

### Manejo de errores

Si la respuesta no es exitosa, el cliente lanza un `ApiError` con `status`, `code`, `message` y `details` del cuerpo que envía el back-end; si no hay conexión, `status` es `0`. `describeError(error)` lo convierte en un mensaje para el usuario: el `message` del back-end para errores 4xx, y mensajes genéricos para validación, 5xx y falta de conexión. Si el back-end rechaza el token guardado (401), la sesión se cierra y el login avisa que expiró.

## Lo que falta

- Cancelar (HU-05) y eliminar (HU-06) reservas: dependen de endpoints que el back-end todavía no tiene.

## Scripts

| Script | Qué hace |
|---|---|
| `npm run dev` | Arranca el front-end en http://localhost:5173 |
| `npm run build` | Genera la versión de producción en `dist/` |
| `npm run preview` | Sirve la versión de `dist/` |
| `npm run lint` | Linter |

## Problemas frecuentes

| Síntoma | Causa y solución |
|---|---|
| "No fue posible iniciar sesión" con los usuarios de prueba | Revisa que el back-end esté corriendo (http://localhost:3000/docs debe abrir) y que el correo y la contraseña sean exactos. |
| Las peticiones a `/api/...` responden 500 o 502 en la consola de Vite | El back-end no está corriendo en el puerto 3000. Levántalo (paso 1). |
| `Port 5173 is already in use` | Otro proceso usa el puerto. Detenlo o corre `npm run dev -- --port 5174`. |
