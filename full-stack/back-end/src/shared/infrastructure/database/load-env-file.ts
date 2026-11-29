import { existsSync } from 'node:fs';

/**
 * Carga `.env` en `process.env` para los comandos que corren fuera de Nest
 * (CLI de migraciones, generador del diagrama). Dentro de la app lo hace ConfigModule.
 */
export function loadEnvFileIfPresent(path = '.env'): void {
  if (existsSync(path)) {
    process.loadEnvFile(path);
  }
}
