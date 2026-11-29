import type { ClientBase } from '../../../../../node_modules/@types/pg/index.js';
import type {
  ColumnSchema,
  DatabaseSchema,
  ForeignKeyDeleteRule,
  ForeignKeySchema,
  IndexSchema,
  NamedConstraintSchema,
  TableSchema,
  UniqueConstraintSchema,
} from './database-schema.js';

interface ColumnRow {
  table_name: string;
  column_name: string;
  udt_name: string;
  is_nullable: boolean;
  character_maximum_length: number | null;
  column_default: string | null;
}

interface ConstraintRow {
  table_name: string;
  name: string;
  type: 'p' | 'u' | 'f' | 'c';
  columns: string[];
  referenced_table: string | null;
  referenced_columns: string[];
  on_delete: string;
  definition: string;
}

interface IndexRow {
  table_name: string;
  name: string;
  is_unique: boolean;
  definition: string;
}

const COLUMNS_QUERY = `
  SELECT c.table_name, c.column_name, c.udt_name,
         c.is_nullable = 'YES' AS is_nullable,
         c.character_maximum_length, c.column_default
  FROM information_schema.columns c
  JOIN information_schema.tables t
    ON t.table_schema = c.table_schema AND t.table_name = c.table_name
  WHERE c.table_schema = $1
    AND t.table_type = 'BASE TABLE'
    AND c.table_name <> ALL($2)
  ORDER BY c.table_name, c.ordinal_position`;

const CONSTRAINTS_QUERY = `
  SELECT rel.relname AS table_name, con.conname AS name, con.contype AS type,
         ARRAY(
           SELECT att.attname FROM unnest(con.conkey) WITH ORDINALITY AS k(attnum, ord)
           JOIN pg_attribute att ON att.attrelid = con.conrelid AND att.attnum = k.attnum
           ORDER BY k.ord
         )::text[] AS columns,
         foreign_rel.relname AS referenced_table,
         ARRAY(
           SELECT att.attname FROM unnest(con.confkey) WITH ORDINALITY AS k(attnum, ord)
           JOIN pg_attribute att ON att.attrelid = con.confrelid AND att.attnum = k.attnum
           ORDER BY k.ord
         )::text[] AS referenced_columns,
         con.confdeltype AS on_delete,
         pg_get_constraintdef(con.oid) AS definition
  FROM pg_constraint con
  JOIN pg_class rel ON rel.oid = con.conrelid
  JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
  LEFT JOIN pg_class foreign_rel ON foreign_rel.oid = con.confrelid
  WHERE nsp.nspname = $1
    AND con.contype IN ('p', 'u', 'f', 'c')
    AND rel.relname <> ALL($2)
  ORDER BY rel.relname, con.conname`;

const INDEXES_QUERY = `
  SELECT tbl.relname AS table_name, idx.relname AS name,
         ix.indisunique AS is_unique,
         pg_get_indexdef(ix.indexrelid) AS definition
  FROM pg_index ix
  JOIN pg_class idx ON idx.oid = ix.indexrelid
  JOIN pg_class tbl ON tbl.oid = ix.indrelid
  JOIN pg_namespace nsp ON nsp.oid = tbl.relnamespace
  WHERE nsp.nspname = $1
    AND tbl.relname <> ALL($2)
    AND NOT EXISTS (SELECT 1 FROM pg_constraint con WHERE con.conindid = ix.indexrelid)
  ORDER BY tbl.relname, idx.relname`;

const DELETE_RULES: Record<string, ForeignKeyDeleteRule> = {
  a: 'NO ACTION',
  r: 'RESTRICT',
  c: 'CASCADE',
  n: 'SET NULL',
  d: 'SET DEFAULT',
};

/**
 * Lee del catálogo de PostgreSQL las tablas de un esquema con sus columnas,
 * claves, restricciones e índices.
 *
 * @param excludedTables tablas que no se documentan (por ejemplo, la de control de migraciones).
 */
export async function readDatabaseSchema(
  client: ClientBase,
  schemaName: string,
  excludedTables: string[],
): Promise<DatabaseSchema> {
  const parameters = [schemaName, excludedTables];
  // Una conexión de pg ejecuta una consulta a la vez: se hacen en secuencia.
  const columns = await client.query<ColumnRow>(COLUMNS_QUERY, parameters);
  const constraints = await client.query<ConstraintRow>(
    CONSTRAINTS_QUERY,
    parameters,
  );
  const indexes = await client.query<IndexRow>(INDEXES_QUERY, parameters);

  const tablesByName = new Map<string, TableSchema>();
  const findOrCreateTable = (tableName: string): TableSchema => {
    let table = tablesByName.get(tableName);
    if (!table) {
      table = {
        name: tableName,
        columns: [],
        primaryKey: [],
        uniqueConstraints: [],
        foreignKeys: [],
        checkConstraints: [],
        indexes: [],
      };
      tablesByName.set(tableName, table);
    }
    return table;
  };

  for (const row of columns.rows) {
    findOrCreateTable(row.table_name).columns.push(toColumnSchema(row));
  }
  for (const row of constraints.rows) {
    addConstraint(findOrCreateTable(row.table_name), row);
  }
  for (const row of indexes.rows) {
    findOrCreateTable(row.table_name).indexes.push(toIndexSchema(row));
  }

  return {
    tables: [...tablesByName.values()].sort((a, b) =>
      a.name.localeCompare(b.name),
    ),
  };
}

function toColumnSchema(row: ColumnRow): ColumnSchema {
  return {
    name: row.column_name,
    dataType: row.udt_name,
    isNullable: row.is_nullable,
    maxLength: row.character_maximum_length,
    defaultValue: row.column_default,
  };
}

function toIndexSchema(row: IndexRow): IndexSchema {
  return {
    name: row.name,
    isUnique: row.is_unique,
    definition: row.definition,
  };
}

function addConstraint(table: TableSchema, row: ConstraintRow): void {
  switch (row.type) {
    case 'p':
      table.primaryKey = row.columns;
      return;
    case 'u':
      table.uniqueConstraints.push(toUniqueConstraint(row));
      return;
    case 'f':
      table.foreignKeys.push(toForeignKey(row));
      return;
    case 'c':
      table.checkConstraints.push(toNamedConstraint(row));
      return;
  }
}

function toNamedConstraint(row: ConstraintRow): NamedConstraintSchema {
  return { name: row.name, definition: row.definition };
}

function toUniqueConstraint(row: ConstraintRow): UniqueConstraintSchema {
  return { ...toNamedConstraint(row), columns: row.columns };
}

function toForeignKey(row: ConstraintRow): ForeignKeySchema {
  return {
    name: row.name,
    columns: row.columns,
    referencedTable: row.referenced_table ?? '',
    referencedColumns: row.referenced_columns,
    onDelete: DELETE_RULES[row.on_delete] ?? 'NO ACTION',
  };
}
