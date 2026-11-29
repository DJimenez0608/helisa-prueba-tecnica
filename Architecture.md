> **Alcance:** estas reglas de arquitectura aplican únicamente al **back-end**. En el front-end puedes usar la arquitectura que mejor conozcas y con la que te sientas más cómodo.

# Clean Architecture (modular o no modular)

En esta prueba es **obligatorio** aplicar Clean Architecture en el back-end. El objetivo es acercarse lo más posible al entorno real de trabajo del proyecto al que estás aplicando.

A continuación se describen las capas de la arquitectura, las dependencias permitidas entre ellas y, al final, un ejemplo de cómo se puede organizar la estructura de carpetas y archivos.

## Dependencias entre capas

Las dependencias siempre apuntan hacia adentro: **Infraestructura → Aplicación → Dominio**.

| Capa | Puede importar de | No puede importar de |
|---|---|---|
| Dominio | Ninguna capa | Aplicación, Infraestructura |
| Aplicación | Dominio | Infraestructura |
| Infraestructura | Dominio, Aplicación | — |

## Dominio

Es el núcleo de la aplicación. Aquí solo vive lo que pertenece al negocio, sin depender de frameworks, base de datos ni HTTP:

- **Entidades:** los objetos principales del negocio, con sus datos y su comportamiento.
- **Reglas de negocio:** validaciones propias de esta aplicación (por lo general, no tienen sentido fuera de ella).
- **Puertos de repositorios:** contratos que definen *qué* operaciones de datos necesita el negocio, sin decir *cómo* se implementan.
- **Errores de dominio:** excepciones que explican, en lenguaje de negocio, por qué una operación no se puede realizar (por ejemplo, `UserNotFoundError`).
- **Value objects:** tipos pequeños que encapsulan un valor junto con su validación (por ejemplo, un correo electrónico).
- **Enums y tipos del negocio:** estados o categorías que forman parte del lenguaje del negocio.
- **Puertos de otros servicios externos** que el negocio necesite, cuando aplique (por ejemplo, envío de correos).

## Aplicación

Esta capa contiene los **casos de uso**. Cada caso de uso representa una acción concreta que el sistema permite realizar (por ejemplo, "crear un usuario"). Su responsabilidad es **orquestar**: recibe los datos de entrada, se apoya en las entidades y reglas del dominio, llama a los repositorios a través de sus puertos y devuelve un resultado. Un caso de uso no sabe si los datos vienen de HTTP ni en qué base de datos se guardan.

En esta capa también pueden existir **helpers**: funciones o clases de apoyo que encapsulan pasos que se repiten en varios casos de uso, para no duplicar código. Un helper sigue las mismas reglas de dependencia que los casos de uso: solo conoce el dominio.

## Infraestructura

Es la capa que conecta la aplicación con el mundo exterior: por aquí entran las peticiones HTTP y salen las consultas a la base de datos. Aquí viven:

- **Controladores:** reciben la petición, se la entregan al caso de uso y devuelven la respuesta. No contienen lógica de negocio.
- **DTOs:** definen y validan la forma de los datos que entran y salen de la API.
- **Entidades de datos:** los modelos que representan las tablas de la base de datos. Son distintas de las entidades de dominio.
- **Implementaciones de repositorios:** implementan los puertos definidos en el dominio. Su única responsabilidad es leer y escribir datos en la base de datos; **no contienen ningún tipo de lógica**.

## Ejemplo de estructura de carpetas

Ejemplo con un módulo de usuarios. Es una guía, no una estructura obligatoria:

```
src/
└── users/
    ├── domain/
    │   ├── entities/
    │   │   └── user.entity.ts
    │   ├── errors/
    │   │   └── user-not-found.error.ts
    │   └── ports/
    │       └── user.repository.ts
    ├── application/
    │   ├── use-cases/
    │   │   └── create-user.use-case.ts
    │   └── helpers/
    └── infrastructure/
        ├── controllers/
        │   └── users.controller.ts
        ├── dtos/
        │   └── create-user.dto.ts
        ├── persistence/
        │   ├── user.data-entity.ts
        │   └── user.repository.impl.ts
        └── users.module.ts
```

### Reglas de implementación

1. **Clean code es fundamental.** Los nombres de funciones, clases y variables deben decir exactamente lo que hacen. Una función con un nombre que no describa lo que hace, o que sea muy vago (`process`, `handle`, `data`, `doStuff`), será penalizada en la evaluación final.
2. **Los puertos se definen con clases abstractas, no con `Symbol`.** La clase abstracta sirve como contrato y, a la vez, como token de inyección de dependencias:

   ```ts
   // domain/ports/user.repository.ts
   export abstract class UserRepository {
     abstract findByEmail(email: string): Promise<User | null>;
   }

   // infrastructure/users.module.ts
   providers: [{ provide: UserRepository, useClass: UserRepositoryImpl }]
   ```

3. **Las entidades de dominio son clases TypeScript puras:** sin decoradores de NestJS, del ORM ni de validación.
4. **Cada capa usa sus propios modelos.** Los casos de uso no reciben DTOs ni devuelven entidades de datos; la conversión entre entidades de datos y entidades de dominio se hace en infraestructura.
5. **Un caso de uso, una acción.** Cada caso de uso es una clase con una única responsabilidad y un único método público (por ejemplo, `execute`).
6. **Los errores HTTP se resuelven en infraestructura.** El dominio y la aplicación lanzan errores de dominio; es la infraestructura la que los traduce al código HTTP correspondiente (por ejemplo, con un exception filter). Ni el dominio ni la aplicación deben lanzar `HttpException`.
