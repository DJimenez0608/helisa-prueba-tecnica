# ADR-0008 · `TransactionRunner` con `AsyncLocalStorage`

- **Estado:** Aceptada
- **Fecha:** 2026-12-01
- **Historias:** HU-03, HU-05, HU-06, HU-07
- **Fuentes:** [create-reservation.md](../../specs/reservations/create-reservation.md) (Diseño), [AGENTS.md](../../AGENTS.md) §4

## Contexto

Toda acción que modifica reservas y su registro en el historial deben ocurrir en la misma transacción. Pero los casos de uso no pueden conocer TypeORM (ADR-0002), y pasar un `EntityManager` por cada método de repositorio ensucia los puertos.

## Decisión

El puerto `TransactionRunner.runInTransaction(work)` envuelve el trabajo de un caso de uso. Su implementación (`TypeOrmTransactionRunner`) abre la transacción y guarda el `EntityManager` en un `AsyncLocalStorage` (`TransactionalEntityManager`). Los repositorios toman de ahí el `EntityManager` en curso, así que participan de la transacción sin recibirla como parámetro.

## Alternativas descartadas

- **Pasar el `EntityManager` o un `QueryRunner` a cada repositorio:** filtra TypeORM a los puertos y a los casos de uso.
- **Un decorador `@Transactional()` sobre el caso de uso:** oculta el límite de la transacción y es más difícil de probar con dobles.

## Consecuencias

- HU-05, HU-06 y HU-07 reutilizan la misma transacción; el historial se anexa dentro de ella y se revierte con la acción.
- Si un repositorio se usa fuera de `runInTransaction`, abre su propia conexión y no participa de ninguna transacción: hay que tenerlo presente al añadir casos de uso.
