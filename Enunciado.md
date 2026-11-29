# Prueba técnica: Módulo de reservas

## Contexto

Una organización realiza eventos con cupo limitado. Los asistentes no reservan por su cuenta: es el **personal interno** quien registra las reservas a nombre de cada asistente.

Tu trabajo es construir la parte de **reservas** del sistema.

- **Tiempo:** 90 minutos.
- **Puedes usar IA** durante toda la prueba.

## Lo que ya existe

- El login y el registro de usuarios ya funcionan. Existen los usuarios `admin@`, `manager@` y `viewer@`, todavía **sin ningún rol**.
- La tabla `events` ya existe y tiene datos.
- La arquitectura que debes seguir está en [Architecture.md](./Architecture.md).
- Swagger está montado para que puedas probar tus endpoints.
- El manejo de errores **del back-end** ya está resuelto: en `shared` existe la clase base de errores, de la que deben heredar los errores que crees. En el **front-end** no existe nada de esto, así que el manejo de errores lo debes implementar tú.

---

## Historias de usuario

### HU-01 · Roles del personal

**Como** responsable de la organización, **quiero** que cada miembro del personal tenga un rol, **para** controlar qué puede hacer cada uno dentro del sistema.

**Criterios de aceptación**

- Tú decides cómo se guardan los roles y cómo se relacionan con los usuarios.
- Al terminar, `admin@` debe tener el rol **ADMIN**, `manager@` el rol **MANAGER** y `viewer@` el rol **VIEWER**.
- Cada rol solo puede realizar las acciones que le corresponden:

| Acción | ADMIN | MANAGER | VIEWER |
|---|:---:|:---:|:---:|
| Ver eventos y reservas | Sí | Sí | Sí |
| Crear una reserva | Sí | Sí | No |
| Cancelar una reserva | Sí | Sí | No |
| Eliminar una reserva | Sí | No | No |

### HU-02 · Consultar disponibilidad de los eventos

**Como** miembro del personal, **quiero** ver la lista de eventos con los lugares que aún quedan libres en cada uno, **para** saber dónde puedo ubicar a un asistente.

**Criterios de aceptación**

- La disponibilidad que se muestra refleja las reservas vigentes en ese momento.

### HU-03 · Registrar una reserva

**Como** miembro del personal, **quiero** registrar una reserva para un asistente indicando el evento, su nombre y su correo, **para** asegurarle un lugar.

**Criterios de aceptación**

- Un evento nunca puede quedar con más reservas vigentes que lugares disponibles.
- Solo se aceptan reservas para eventos que todavía no han ocurrido.
- A un asistente lo identificamos por su correo, y no puede tener más de una reserva vigente en el mismo evento.
- Nuestro personal a veces trabaja con una conexión inestable, y ha pasado que la misma solicitud de reserva llega dos veces. Cuando esto ocurra, no debe quedar una reserva duplicada ni debe aparecerle al usuario un error que lo confunda.

### HU-04 · Consultar las reservas

**Como** miembro del personal, **quiero** ver las reservas registradas, **para** hacer seguimiento a los asistentes de cada evento.

### HU-05 · Cancelar una reserva

**Como** miembro del personal, **quiero** cancelar la reserva de un asistente que ya no podrá asistir, **para** que otra persona pueda ocupar su lugar.

**Criterios de aceptación**

- La reserva cancelada **no se borra**: queda guardada, pero ya no está vigente.
- Al cancelar una reserva, su lugar vuelve a estar disponible.
- Si se intenta cancelar una reserva que ya estaba cancelada, la disponibilidad del evento no debe cambiar.

### HU-06 · Eliminar una reserva

**Como** administrador, **quiero** eliminar definitivamente una reserva, **para** corregir registros que no deberían existir.

**Criterios de aceptación**

- La reserva desaparece del sistema de forma permanente.
- Si la reserva estaba vigente, su lugar vuelve a estar disponible.

### HU-07 · Historial de acciones

**Como** responsable de la organización, **quiero** un historial de todo lo que se hace con las reservas, **para** saber en cualquier momento quién hizo qué y cuándo.

**Criterios de aceptación**

- Tú decides cómo se guardan las reservas y el historial.
- Cada creación, cancelación y eliminación de una reserva queda registrada en el historial con: quién la hizo, qué acción fue y cuándo ocurrió.
- Nunca puede existir una acción sobre una reserva sin su registro en el historial, ni un registro en el historial de una acción que no se completó.
- El historial de una reserva se conserva aunque la reserva se elimine.

---

## Requisitos generales

- Cuando una acción no se pueda realizar, la respuesta debe explicarle al usuario qué pasó y usar un código HTTP acorde a lo ocurrido.

## Contrato de la API

Respeta estas rutas:

| Método | Ruta | Qué hace |
|---|---|---|
| `GET` | `/events` | Lista los eventos con sus cupos disponibles. |
| `POST` | `/reservations` | Crea una reserva. Recibe `eventId`, `attendeeName` y `attendeeEmail`. |
| `GET` | `/reservations` | Lista las reservas. |
| `PATCH` | `/reservations/:id/cancel` | Cancela una reserva. Queda guardada, pero inactiva. |
| `DELETE` | `/reservations/:id` | Elimina una reserva definitivamente. |

---

## Entrega

- Trabaja en tu rama y haz commits a medida que avances.
- Incluye un archivo `HANDOFF.md` con la documentación que consideres importante para que otro desarrollador pueda continuar donde tú quedaste.
- Al terminar, tendrás **5 minutos** para explicar tu solución.
- **No se espera que termines todo. Se espera que entiendas lo que entregas.**
