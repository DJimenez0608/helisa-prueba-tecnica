import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import pg from '../../../../../node_modules/@types/pg/index.js';
import { loadEnvFileIfPresent } from '../load-env-file.js';
import { readDatabaseSettingsFromEnv } from '../typeorm-options.js';
import { readDatabaseSchema } from './read-database-schema.js';
import { renderDatabaseSchemaMarkdown } from './render-database-schema-markdown.js';

/**
 * Comando `npm run db:diagram`: lee el esquema de la base de datos y escribe
 * `docs/database-schema.md` con el diagrama entidad-relación y el detalle de
 * cada tabla. Solo lee: no aplica migraciones ni modifica datos.
 */
const OUTPUT_FILE = 'docs/database-schema.md';
const SCHEMA_NAME = 'public';
/** Tabla interna de TypeORM con el historial de migraciones. */
const EXCLUDED_TABLES = ['migrations'];

loadEnvFileIfPresent();

const { username, ...connectionSettings } = readDatabaseSettingsFromEnv(
  process.env,
);
const client = new pg.Client({ ...connectionSettings, user: username });
await client.connect();
try {
  const schema = await readDatabaseSchema(client, SCHEMA_NAME, EXCLUDED_TABLES);
  await mkdir(dirname(OUTPUT_FILE), { recursive: true });
  await writeFile(OUTPUT_FILE, renderDatabaseSchemaMarkdown(schema));
  console.log(
    `Esquema con ${schema.tables.length} tablas escrito en ${OUTPUT_FILE}`,
  );
} finally {
  await client.end();
}
