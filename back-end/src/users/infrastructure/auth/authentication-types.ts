import type { User } from '../../domain/entities/user.entity.js';

/**
 * Le indica a `@nestjs/authentication` el tipo del usuario autenticado, para
 * que `@CurrentUser()` y `AuthenticationContext` devuelvan la entidad `User`.
 */
declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: User;
    refreshTokens: false;
  }
}
