import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { loadEnvFileIfPresent } from './load-env-file.js';
import {
  buildPostgresOptions,
  readDatabaseSettingsFromEnv,
} from './typeorm-options.js';

loadEnvFileIfPresent();

/**
 * DataSource que usa el CLI de TypeORM (scripts `migration:*` de package.json).
 * Se ejecuta sobre el código compilado en `dist/`, por eso busca `*.data-entity.js`.
 */
export default new DataSource({
  ...buildPostgresOptions(readDatabaseSettingsFromEnv(process.env)),
  entities: [
    join(import.meta.dirname, '..', '..', '..', '**', '*.data-entity.js'),
  ],
});
