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

## Lo que ya está hecho

| Qué | Dónde |
|---|---|
| Cliente HTTP: envía JSON y adjunta el token en `Authorization: Bearer <token>` | `src/api/http-client.js` |
| Login, sesión guardada al recargar y cierre de sesión | `src/auth/`, `src/pages/LoginPage.jsx` |
| Lista de eventos | `src/components/EventList.jsx` |
| Formulario de reserva | `src/components/ReservationForm.jsx` |
| Tabla de reservas | `src/components/ReservationsTable.jsx` |

`useAuth()` (`src/auth/auth-context.js`) da acceso al usuario autenticado, `signIn` y `signOut`.

```js
import { httpClient } from '../api/http-client.js'

const events = await httpClient.get('/events')
await httpClient.post('/reservations', { eventId, attendeeName, attendeeEmail })
```

Cuando la respuesta no es exitosa, el cliente lanza un `Error` con la propiedad `status`. Todavía no lee el cuerpo del error que envía el back-end.

## Lo que falta

Los tres componentes muestran **datos de ejemplo** (`src/mocks/sample-data.js`) y sus acciones solo escriben en la consola (`src/pages/DashboardPage.jsx`). Todavía no están conectados a la API.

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
