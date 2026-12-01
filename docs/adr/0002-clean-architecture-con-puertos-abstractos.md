# ADR-0002 · Clean Architecture con puertos como clases abstractas

- **Estado:** Aceptada
- **Fecha:** 2026-12-01
- **Historias:** todas
- **Fuentes:** [Architecture.md](../../Architecture.md), [AGENTS.md](../../AGENTS.md) §2 y §3

## Contexto

`Architecture.md` exige Clean Architecture en el back-end y penaliza los nombres vagos. NestJS necesita un token para inyectar dependencias, y el dominio no puede importar NestJS, TypeORM ni class-validator.

## Decisión

Las dependencias apuntan hacia adentro: Infraestructura → Aplicación → Dominio. Todo colaborador externo al dominio (repositorios, reloj, transacciones, hashing, emisión de tokens) es un **puerto**: una clase abstracta en `domain/ports/` que es a la vez contrato y token de inyección. Los casos de uso la reciben por constructor y solo `infrastructure/*.module.ts` la enlaza con su implementación (`{ provide: Puerto, useClass: Impl }`). Cada capa usa sus propios modelos (mappers en `persistence/`), un caso de uso expone un único método `execute`, y los errores HTTP se resuelven en el `GlobalExceptionFilter`, nunca en dominio o aplicación.

## Alternativas descartadas

- **`interface` + `Symbol` como token:** lo prohíbe `Architecture.md` y duplica el contrato y el token.
- **Casos de uso que devuelven entidades de TypeORM o reciben DTOs:** acopla la aplicación a la infraestructura.

## Consecuencias

- Los casos de uso se prueban con dobles `vi.fn()` sin base de datos ni HTTP.
- Más archivos por feature (entidad de datos, mapper, DTOs), a cambio de que cada capa se pueda cambiar sin tocar las demás.
