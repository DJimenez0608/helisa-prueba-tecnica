import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import type { User } from '../../domain/entities/user.entity.js';
import { UserRepository } from '../../domain/ports/user.repository.js';
import './authentication-types.js';

/**
 * Autentica las peticiones con `Authorization: Bearer <token>`.
 * Carga el usuario desde la base de datos en cada petición: si el usuario
 * se elimina, su token deja de servir de inmediato.
 */
@Injectable()
export class JwtBearerAuthProvider extends JwtBearerProvider<User> {
  constructor(
    private readonly userRepository: UserRepository,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  protected validate({ sub }: JwtClaims): Promise<User | null> | null {
    return sub ? this.userRepository.findById(sub) : null;
  }
}
