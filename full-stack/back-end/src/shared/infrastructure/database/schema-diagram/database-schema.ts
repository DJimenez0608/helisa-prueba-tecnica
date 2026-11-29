/** Estructura de la base de datos tal como la describe PostgreSQL. */

export interface ColumnSchema {
  name: string;
  /** Tipo interno de PostgreSQL: `uuid`, `varchar`, `int4`, `timestamptz`... */
  dataType: string;
  isNullable: boolean;
  maxLength: number | null;
  defaultValue: string | null;
}

export type ForeignKeyDeleteRule =
  'NO ACTION' | 'RESTRICT' | 'CASCADE' | 'SET NULL' | 'SET DEFAULT';

export interface ForeignKeySchema {
  name: string;
  columns: string[];
  referencedTable: string;
  referencedColumns: string[];
  onDelete: ForeignKeyDeleteRule;
}

export interface NamedConstraintSchema {
  name: string;
  /** Definición SQL, por ejemplo `UNIQUE (email)` o `CHECK ((capacity > 0))`. */
  definition: string;
}

export interface UniqueConstraintSchema extends NamedConstraintSchema {
  columns: string[];
}

export interface IndexSchema {
  name: string;
  isUnique: boolean;
  /** Sentencia `CREATE INDEX` completa, incluida la condición `WHERE` si es parcial. */
  definition: string;
}

export interface TableSchema {
  name: string;
  columns: ColumnSchema[];
  primaryKey: string[];
  uniqueConstraints: UniqueConstraintSchema[];
  foreignKeys: ForeignKeySchema[];
  checkConstraints: NamedConstraintSchema[];
  /** Índices que no pertenecen a una restricción (los de PK y UNIQUE ya se listan aparte). */
  indexes: IndexSchema[];
}

export interface DatabaseSchema {
  tables: TableSchema[];
}
