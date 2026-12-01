# ADR-0001 · Spec Driven Development

- **Estado:** Aceptada
- **Fecha:** 2026-12-01
- **Historias:** todas
- **Fuentes:** [AGENTS.md](../../AGENTS.md) §1, [specs/README.md](../../specs/README.md)

## Contexto

La prueba dura 90 minutos, se apoya en IA y varios agentes pueden tocar el mismo repositorio a la vez. Sin un contrato escrito previo, cada agente interpreta el enunciado a su manera y los criterios de aceptación no quedan trazados a ningún test.

## Decisión

No se escribe código de producción para una feature sin una spec en `specs/<módulo>/<acción>.md`. Una spec describe **una acción del sistema** y tiene cuatro secciones obligatorias: Requisitos, Comportamiento, Invariantes y Criterios de aceptación (Dado / Cuando / Entonces, uno por test). El flujo es: cargar contexto, buscar o escribir la spec, implementar, probar, cerrar (marcar `Implementada` y anotar en `HANDOFF.md`).

## Alternativas descartadas

- **Documentar al terminar:** se pierde el contrato que permite repartir trabajo entre agentes sin pisarse.
- **Una spec por historia de usuario:** una historia puede abarcar varias acciones (HU-07 afecta a tres endpoints); una spec por acción mantiene cada una probable y revisable.

## Consecuencias

- Cada criterio de aceptación tiene al menos un test, y la spec es el punto de partida para trazar requisito → código → test (ver [docs/traceability](../traceability/README.md)).
- Escribir la spec cuesta tiempo al inicio, pero permite que un agente escriba la spec mientras otro implementa otra historia.
