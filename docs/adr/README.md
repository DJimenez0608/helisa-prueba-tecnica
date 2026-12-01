# Registro de decisiones de arquitectura (ADR)

Cada ADR recoge **una** decisión que afecta a más de una feature, el contexto que la motivó y sus consecuencias. Las decisiones propias de una sola acción siguen en la sección `Decisiones` de su spec; los ADR enlazan a ella como fuente.

Nombre del archivo: `NNNN-titulo-en-kebab-case.md`. Un ADR aceptado no se reescribe: si la decisión cambia, se crea un ADR nuevo que lo reemplaza y el anterior pasa a `Reemplazada por ADR-XXXX`.

Estados: `Propuesta` → `Aceptada` → `Reemplazada`.

## Índice

| ADR | Decisión | Estado | Historias |
|---|---|---|---|
| [0001](0001-spec-driven-development.md) | Spec Driven Development | Aceptada | todas |
| [0002](0002-clean-architecture-con-puertos-abstractos.md) | Clean Architecture con puertos como clases abstractas | Aceptada | todas |
| [0003](0003-rol-como-columna-y-permisos-en-el-dominio.md) | Rol como columna de `users` y permisos en el dominio | Aceptada | HU-01 |
| [0004](0004-autorizacion-por-permiso-con-guard-por-ruta.md) | Autorización por permiso con un guard por ruta | Aceptada | HU-01 |
| [0005](0005-disponibilidad-calculada-al-leer.md) | Disponibilidad calculada al leer, sin contador guardado | Aceptada | HU-02, HU-05, HU-06 |
| [0006](0006-cupo-con-bloqueo-pesimista-del-evento.md) | Cupo garantizado con bloqueo pesimista de la fila del evento | Aceptada | HU-03 |
| [0007](0007-idempotencia-natural-en-la-creacion.md) | Idempotencia natural por (evento, correo) en la creación | Aceptada | HU-03 |
| [0008](0008-transaccion-implicita-con-async-local-storage.md) | `TransactionRunner` con `AsyncLocalStorage` | Aceptada | HU-03, HU-05, HU-06, HU-07 |
| [0009](0009-semantica-http-de-cancelar-y-eliminar.md) | Semántica HTTP de cancelar y eliminar, y códigos 409/422 | Aceptada | HU-03, HU-05, HU-06 |
| [0010](0010-historial-en-tabla-propia-sin-fk.md) | Historial en tabla propia, sin FK y escrito desde los casos de uso | Propuesta | HU-07 |

## Plantilla

```markdown
# ADR-NNNN · Título

- **Estado:** Propuesta | Aceptada | Reemplazada por ADR-XXXX
- **Fecha:** AAAA-MM-DD
- **Historias:** HU-XX
- **Fuentes:** enlaces a specs, `Architecture.md`, etc.

## Contexto
Qué problema hay y qué restricciones lo condicionan.

## Decisión
Qué se decide, en una o dos frases, y cómo se aplica.

## Alternativas descartadas
Qué otras opciones se consideraron y por qué no.

## Consecuencias
Qué se gana, qué se paga y qué queda pendiente.
```
