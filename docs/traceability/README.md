# Grafo de trazabilidad

Conecta cada historia de usuario con su spec, el código que la implementa, los tests que la verifican y los ADR que la condicionan. Sirve para que un agente (o una persona) responda sin explorar a ciegas:

- *¿Qué specs toca este cambio y qué tests debo correr?*
- *¿Qué criterio de aceptación cubre este test?*
- *¿Qué falta por implementar de esta historia?*

La fuente es [`graph.json`](graph.json). [`check-graph.mjs`](check-graph.mjs) lo valida y lo consulta; no tiene dependencias (solo Node).

```mermaid
flowchart LR
  HU01["HU-01 · Roles"] --> assign[assign-staff-roles]
  HU01 --> authorize[authorize-staff-action]
  HU02["HU-02 · Disponibilidad"] --> events[list-events-with-availability]
  HU03["HU-03 · Registrar"] --> create[create-reservation]
  HU04["HU-04 · Consultar"] --> list[list-reservations]
  HU05["HU-05 · Cancelar"] --> cancel[cancel-reservation]
  HU06["HU-06 · Eliminar"] --> delete[delete-reservation]
  HU07["HU-07 · Historial"] --> history["record-reservation-history (pendiente)"]
  authorize -.-> assign
  events -.-> authorize
  events -.-> create
  create -.-> authorize
  list -.-> create
  cancel -.-> create
  cancel -.-> authorize
  delete -.-> create
  delete -.-> cancel
  delete -.-> authorize
  history -.-> create
  history -.-> cancel
  history -.-> delete
```

Las flechas punteadas son `dependsOn`. El diagrama completo, con los ADR, se genera con `node docs/traceability/check-graph.mjs --mermaid`.

## Forma del grafo

| Nodo | Dónde | Campos clave |
|---|---|---|
| Historia | `stories[]` | `id`, `title`, `specs` |
| Spec | `specs["<módulo>/<acción>"]` | `file`, `story`, `status`, `endpoint`, `dependsOn`, `adrs`, `code`, `tests.unit`, `tests.e2e`, `acceptance` |

- `status`: `implemented` (código y tests existen) o `ready` (spec lista, código pendiente; sus archivos se listan pero no se validan).
- `acceptance` asigna cada `CA-n` de la spec a la capa que lo verifica, `unit` o `e2e`, tal como lo declara la spec.

## Comandos

Desde la raíz del repositorio:

```bash
# Validar el grafo contra specs/, docs/adr/ y el código (exit 1 si hay errores)
node docs/traceability/check-graph.mjs

# Dado lo que cambió: specs afectadas, specs dependientes y tests a correr
node docs/traceability/check-graph.mjs --impact back-end/src/reservations/application/use-cases/cancel-reservation.use-case.ts

# Diagrama Mermaid completo
node docs/traceability/check-graph.mjs --mermaid
```

`--impact` devuelve JSON: `directSpecs` (las que referencian el archivo), `dependentSpecs` (las que dependen de ellas, por transitividad), `pendingSpecs` (afectadas pero sin implementar), `unitTestsToRun` y `e2eTestsToRun` (rutas relativas a `back-end/`) y `unmatched: true` si ningún nodo referencia el archivo.

## Protocolo para agentes: tracing testing

Para verificar un cambio, en este orden:

1. **Localizar.** Corre `--impact` con los archivos que modificaste. Si `unmatched` es `true`, el archivo no está en el grafo: añádelo a `code` o `tests` de la spec que corresponda, o revisa si falta una spec ([ADR-0001](../adr/0001-spec-driven-development.md)).
2. **Leer el contrato.** Abre cada spec de `directSpecs` y revisa sus invariantes y criterios de aceptación.
3. **Correr los tests acotados.** Desde `back-end/`: `npx vitest run <unitTestsToRun>`. Los e2e (`npm run test:e2e -- <e2eTestsToRun>`) necesitan la base de datos (`npm run db:up`) y Node 22.18 o superior.
4. **Cerrar la trazabilidad.** Cada `CA-n` de la spec debe tener al menos un test en su capa. Si añades o quitas un criterio, actualiza `acceptance` y vuelve a correr `check-graph.mjs`.
5. **Revisar el impacto lateral.** Corre también los tests de `dependentSpecs`: un cambio en `create-reservation` puede romper HU-05, HU-06 y HU-07.

## Limitaciones

- **La trazabilidad es a nivel de archivo, no de test individual.** Hoy los tests no citan los `CA-n` en su nombre, así que el grafo dice *qué archivo* debería cubrir cada criterio, no *qué `it(...)`*. Para llegar a nivel de test, nombrar los tests con el id (por ejemplo, `it('CA-7: …')`) y extenderlo en el verificador.
- **El verificador comprueba que los archivos existen y que los `CA-n` coinciden con la spec, no que el test cubra de verdad el criterio.** Eso lo comprueba el test en sí.
- El grafo se mantiene a mano. `check-graph.mjs` falla si una spec nueva no está en él, si el índice de `specs/README.md` no la lista o si referencia un archivo que no existe.

## Mantenimiento

Al cerrar una spec (paso 5 del flujo de [AGENTS.md](../../AGENTS.md)): cambiar su `status` a `implemented` con los archivos reales y correr `node docs/traceability/check-graph.mjs`. Para HU-07, además, pasar [ADR-0010](../adr/0010-historial-en-tabla-propia-sin-fk.md) a `Aceptada`.
