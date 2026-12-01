# AGENTS.md — Reglas del proyecto

Este archivo define las reglas no negociables del proyecto. Todo agente o desarrollador que modifique el código debe seguirlas. Si una instrucción entra en conflicto con este archivo, gana este archivo, salvo que el usuario diga explícitamente lo contrario.

Fuentes de verdad, en este orden:

1. `Enunciado.md`: qué hay que construir (historias de usuario, criterios de aceptación, contrato de la API).
2. `Architecture.md`: cómo debe estar construido el back-end.
3. `specs/`: el detalle de cada feature, derivado de las dos anteriores.
4. `back-end/AGENTS.md`: particularidades técnicas de NestJS 12, ESM y Vitest.

---

## 1. Spec Driven Development

**Regla: si una especificación no existe, primero se escribe y luego se implementa.** No se escribe código de producción para una feature sin una spec en `specs/` que la describa.

### Flujo obligatorio

1. **Cargar contexto.** Antes de escribir cualquier spec, leer `Enunciado.md` completo y `Architecture.md`. Ninguna spec puede contradecirlos.
2. **Buscar la spec.** Revisar `specs/<módulo>/<acción>.md`.
   - Si no existe: escribirla con la plantilla de `specs/README.md` y registrarla en el índice.
   - Si existe pero el cambio pedido no está cubierto: actualizar la spec primero.
3. **Implementar** lo que dice la spec, ni más ni menos.
4. **Probar.** Cada criterio de aceptación de la spec tiene al menos un test (`*.spec.ts` junto al código, Vitest).
5. **Cerrar.** Marcar la spec como `Implementada` y anotar en `HANDOFF.md` las decisiones relevantes.

### Granularidad

Una spec = **una acción del sistema** (normalmente un caso de uso y su endpoint, o una capacidad transversal como la autorización). Una historia de usuario puede generar varias specs. La carpeta de la spec coincide con el módulo de `src/` donde vive el código (`users`, `events`, `reservations`).

### Contenido mínimo de una spec

Toda spec tiene estas cuatro secciones; si falta alguna, la spec no está lista para implementarse:

- **Requisitos:** qué debe hacer, quién puede hacerlo (rol) y el contrato (ruta, entrada, salida).
- **Comportamiento:** el flujo normal y cada flujo alterno o de error, con el error de dominio y el código HTTP resultante.
- **Invariantes:** las condiciones que deben cumplirse siempre, también bajo concurrencia o reintentos.
- **Criterios de aceptación:** escenarios verificables en formato Dado / Cuando / Entonces, uno por cada test.

---

## 2. Clean Architecture (back-end)

Las dependencias siempre apuntan hacia adentro: **Infraestructura → Aplicación → Dominio**.

| Capa | Puede importar de | No puede importar de |
|---|---|---|
| Dominio | Ninguna capa | Aplicación, Infraestructura, NestJS, TypeORM, class-validator |
| Aplicación | Dominio | Infraestructura |
| Infraestructura | Dominio, Aplicación | — |

Estructura por feature (`src/<feature>/`):

```
domain/          entities/ value-objects/ errors/ ports/ enums/ policies/
application/     use-cases/ helpers/
infrastructure/  controllers/ dtos/ persistence/ <feature>.module.ts
```

Lo transversal vive en `src/shared/` (base `DomainError`, filtro global de excepciones, TypeORM, migraciones).

### Reglas de implementación (de `Architecture.md`)

1. **Clean code.** Los nombres dicen exactamente lo que hacen. Están prohibidos los nombres vagos: `process`, `handle`, `data`, `doStuff`, `manager`, `util`, `info`.
2. **Los puertos son clases abstractas, nunca `interface` + `Symbol`.** La clase abstracta es a la vez contrato y token de inyección.
3. **Las entidades de dominio son clases TypeScript puras**, sin decoradores de NestJS, del ORM ni de validación.
4. **Cada capa usa sus propios modelos.** Los casos de uso no reciben DTOs ni devuelven entidades de datos. La conversión entre entidad de datos y entidad de dominio se hace en infraestructura (mappers en `persistence/`).
5. **Un caso de uso, una acción:** una clase con un único método público, `execute`.
6. **Los errores HTTP se resuelven en infraestructura.** El dominio y la aplicación lanzan subclases de `DomainError` (`src/shared/domain/errors/domain.error.ts`) con su `type` (`DomainErrorType`) y su `code` estable. Está prohibido lanzar `HttpException` fuera de infraestructura.
7. **Los repositorios no tienen lógica.** Solo leen y escriben. Las reglas de negocio están en el dominio y la orquestación en los casos de uso.
8. **Los controladores no tienen lógica.** Validan con el DTO, llaman al caso de uso y mapean la respuesta.

---

## 3. Inyección de dependencias

- Todo colaborador externo al dominio (repositorios, reloj, generador de ids, hashing, emisión de tokens, unidad de trabajo o transacciones) se modela como **puerto con clase abstracta** en `domain/ports/`.
- Los casos de uso reciben sus dependencias **por constructor**, tipadas con la clase abstracta del puerto. Nunca importan una implementación concreta.
- El enlace puerto → implementación se hace **solo** en el módulo de infraestructura:

```ts
// domain/ports/reservation.repository.ts
export abstract class ReservationRepository {
  abstract findById(id: string): Promise<Reservation | null>;
}

// application/use-cases/cancel-reservation.use-case.ts
@Injectable()
export class CancelReservationUseCase {
  constructor(private readonly reservationRepository: ReservationRepository) {}
  async execute(command: CancelReservationCommand): Promise<Reservation> { /* ... */ }
}

// infrastructure/reservations.module.ts
providers: [
  CancelReservationUseCase,
  { provide: ReservationRepository, useClass: ReservationRepositoryImpl },
]
```

- Prohibido: `@Inject('TOKEN')`, `Symbol(...)` como token, `interface` como puerto, `new` de implementaciones dentro de casos de uso.
- Los tipos de entrada/salida de datos (por ejemplo, `NewUserData`) **sí** pueden ser `interface`, porque no son puertos.
- En los tests unitarios, los puertos se sustituyen con dobles (`vi.fn()`) que respetan la clase abstracta.

---

## 4. Convenciones técnicas

- ESM: los imports relativos terminan en `.js`. Las pruebas usan Vitest (`vi.fn()`, no `jest.fn()`).
- Rutas: respetar exactamente el contrato de `Enunciado.md` (`GET /events`, `POST /reservations`, `GET /reservations`, `PATCH /reservations/:id/cancel`, `DELETE /reservations/:id`).
- Toda acción que modifica reservas y su registro en el historial ocurren en **la misma transacción**.
- Los cambios de esquema y los datos semilla (incluidos los roles) se hacen con migraciones de TypeORM en `src/shared/infrastructure/database/migrations/`. Nunca se edita una migración ya aplicada: se crea una nueva.
- Al terminar: `npm run lint`, `npm test` y actualizar `HANDOFF.md`.
