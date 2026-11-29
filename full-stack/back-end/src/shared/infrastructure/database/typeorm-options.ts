import { join } from 'node:path';
import type { DataSourceOptions } from 'typeorm';

/**
 * Compilado (`dist/`) las migraciones son `.js`; en las pruebas (Vitest corre
 * `src/` directamente) son `.ts`. No se usa `*.{js,ts}` porque en `dist/`
 * también hay archivos `.d.ts`.
 */
const MIGRATION_FILE_EXTENSION = import.meta.filename.endsWith('.ts')
  ? 'ts'
  : 'js';

export interface DatabaseConnectionSettings {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
}

/**
 * Opciones de TypeORM compartidas por la aplicación (TypeOrmModule) y por el
 * CLI de migraciones (data-source.ts), para que ambos usen la misma configuración.
 *
 * - `synchronize: false`: el esquema solo cambia mediante migraciones.
 * - `migrationsRun: true`: las migraciones pendientes se aplican al arrancar la app.
 */
export function buildPostgresOptions(
  settings: DatabaseConnectionSettings,
): DataSourceOptions {
  return {
    type: 'postgres',
    ...settings,
    synchronize: false,
    migrations: [
      join(import.meta.dirname, 'migrations', `*.${MIGRATION_FILE_EXTENSION}`),
    ],
    migrationsRun: true,
  };
}

export function readDatabaseSettingsFromEnv(
  env: NodeJS.ProcessEnv,
): DatabaseConnectionSettings {
  return {
    host: env.DB_HOST ?? 'localhost',
    port: Number(env.DB_PORT ?? 5432),
    username: env.DB_USERNAME ?? 'reservations',
    password: env.DB_PASSWORD ?? 'reservations',
    database: env.DB_NAME ?? 'reservations',
  };
}
