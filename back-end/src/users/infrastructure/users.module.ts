import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RegisterUserUseCase } from '../application/use-cases/register-user.use-case.js';
import { SignInUseCase } from '../application/use-cases/sign-in.use-case.js';
import { AccessTokenIssuer } from '../domain/ports/access-token-issuer.js';
import { PasswordHashingService } from '../domain/ports/password-hashing.service.js';
import { UserRepository } from '../domain/ports/user.repository.js';
import { JwtAccessTokenIssuer } from './auth/jwt-access-token.issuer.js';
import { JwtBearerAuthProvider } from './auth/jwt-bearer-auth.provider.js';
import { ScryptPasswordHashingService } from './auth/scrypt-password-hashing.service.js';
import { AuthController } from './controllers/auth.controller.js';
import { UserDataEntity } from './persistence/user.data-entity.js';
import { UserRepositoryImpl } from './persistence/user.repository.impl.js';

@Module({
  imports: [TypeOrmModule.forFeature([UserDataEntity])],
  controllers: [AuthController],
  providers: [
    RegisterUserUseCase,
    SignInUseCase,
    JwtBearerAuthProvider,
    { provide: UserRepository, useClass: UserRepositoryImpl },
    { provide: PasswordHashingService, useClass: ScryptPasswordHashingService },
    { provide: AccessTokenIssuer, useClass: JwtAccessTokenIssuer },
  ],
  exports: [UserRepository],
})
export class UsersModule {}
