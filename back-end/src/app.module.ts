import { Module, ValidationPipe } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { AuthenticationModule, type Duration } from '@nestjs/authentication';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  buildPostgresOptions,
  readDatabaseSettingsFromEnv,
} from './shared/infrastructure/database/typeorm-options.js';
import { EventsModule } from './events/infrastructure/events.module.js';
import { ReservationsModule } from './reservations/infrastructure/reservations.module.js';
import { GlobalExceptionFilter } from './shared/infrastructure/http/global-exception.filter.js';
import { SharedInfrastructureModule } from './shared/infrastructure/shared-infrastructure.module.js';
import { UsersModule } from './users/infrastructure/users.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        ...buildPostgresOptions(readDatabaseSettingsFromEnv(process.env)),
        autoLoadEntities: true,
      }),
    }),
    // Registra un guard global: toda ruta exige un token válido, salvo las marcadas con @Public().
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        accessToken: {
          key: config.getOrThrow<string>('JWT_SECRET'),
          ttl: config.get<Duration>('JWT_TTL', '8h'),
        },
        refreshToken: false,
      }),
    }),
    SharedInfrastructureModule,
    UsersModule,
    EventsModule,
    ReservationsModule,
  ],
  providers: [
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    },
  ],
})
export class AppModule {}
