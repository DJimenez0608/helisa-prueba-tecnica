import type {
  ColumnSchema,
  DatabaseSchema,
  ForeignKeySchema,
  TableSchema,
} from './database-schema.js';

export const DATABASE_SCHEMA_DOC_COMMAND = 'npm run db:diagram';

/**
 * Convierte el esquema en un documento Markdown con:
 * - un diagrama entidad-relación en Mermaid (lo dibujan GitHub, GitLab y VS Code), y
 * - el detalle de cada tabla: columnas, restricciones e índices.
 */
export function renderDatabaseSchemaMarkdown(schema: DatabaseSchema): string {
  const sections = [
    '# Esquema de la base de datos',
    `> Generado automáticamente con \`${DATABASE_SCHEMA_DOC_COMMAND}\` a partir de la base de datos. No lo edites a mano: vuelve a generarlo después de cada migración.`,
    '## Diagrama entidad-relación',
    ['```mermaid', renderMermaidErDiagram(schema), '```'].join('\n'),
    '## Tablas',
    ...schema.tables.map(renderTableDetails),
  ];
  return `${sections.join('\n\n')}\n`;
}

export function renderMermaidErDiagram(schema: DatabaseSchema): string {
  const lines = ['erDiagram'];

  for (const table of schema.tables) {
    lines.push(`  ${table.name} {`);
    for (const column of table.columns) {
      lines.push(`    ${renderMermaidAttribute(table, column)}`);
    }
    lines.push('  }');
  }

  for (const table of schema.tables) {
    for (const foreignKey of table.foreignKeys) {
      lines.push(`  ${renderMermaidRelationship(table, foreignKey)}`);
    }
  }

  return lines.join('\n');
}

function renderMermaidAttribute(
  table: TableSchema,
  column: ColumnSchema,
): string {
  const keys = describeColumnKeys(table, column.name);
  const notes = [
    column.isNullable ? 'nullable' : null,
    column.maxLength === null ? null : `max ${column.maxLength}`,
  ].filter((note) => note !== null);

  return [
    column.dataType,
    column.name,
    keys.length > 0 ? keys.join(', ') : null,
    notes.length > 0 ? `"${notes.join(', ')}"` : null,
  ]
    .filter((part) => part !== null)
    .join(' ');
}

/**
 * La tabla con la clave foránea es el lado "muchos" (o "uno", si esas columnas
 * son únicas). El lado referenciado es obligatorio salvo que la clave admita nulos.
 */
function renderMermaidRelationship(
  table: TableSchema,
  foreignKey: ForeignKeySchema,
): string {
  const isOptional = foreignKey.columns.some(
    (columnName) =>
      table.columns.find((column) => column.name === columnName)?.isNullable,
  );
  const referencedSide = isOptional ? '|o' : '||';
  const referencingSide = areColumnsUnique(table, foreignKey.columns)
    ? 'o|'
    : 'o{';

  return `${foreignKey.referencedTable} ${referencedSide}--${referencingSide} ${table.name} : "${foreignKey.columns.join(', ')}"`;
}

function renderTableDetails(table: TableSchema): string {
  const parts = [`### ${table.name}`, renderColumnsTable(table)];

  const constraints = [
    ...table.uniqueConstraints.map(
      (constraint) => `- \`${constraint.name}\`: \`${constraint.definition}\``,
    ),
    ...table.foreignKeys.map(
      (foreignKey) =>
        `- \`${foreignKey.name}\`: (${foreignKey.columns.join(', ')}) → \`${foreignKey.referencedTable}\` (${foreignKey.referencedColumns.join(', ')}), ON DELETE ${foreignKey.onDelete}`,
    ),
    ...table.checkConstraints.map(
      (constraint) => `- \`${constraint.name}\`: \`${constraint.definition}\``,
    ),
  ];
  if (constraints.length > 0) {
    parts.push(['**Restricciones**', '', ...constraints].join('\n'));
  }

  if (table.indexes.length > 0) {
    parts.push(
      [
        '**Índices**',
        '',
        ...table.indexes.map(
          (index) => `- \`${index.name}\`: \`${index.definition}\``,
        ),
      ].join('\n'),
    );
  }

  return parts.join('\n\n');
}

function renderColumnsTable(table: TableSchema): string {
  const header = [
    '| Columna | Tipo | Nulo | Por defecto | Claves |',
    '|---|---|---|---|---|',
  ];
  const rows = table.columns.map((column) => {
    const type =
      column.maxLength === null
        ? column.dataType
        : `${column.dataType}(${column.maxLength})`;
    const cells = [
      `\`${column.name}\``,
      type,
      column.isNullable ? 'Sí' : 'No',
      column.defaultValue === null ? '' : `\`${column.defaultValue}\``,
      describeColumnKeys(table, column.name).join(', '),
    ];
    return `| ${cells.map(escapeTableCell).join(' | ')} |`;
  });
  return [...header, ...rows].join('\n');
}

function describeColumnKeys(table: TableSchema, columnName: string): string[] {
  const keys: string[] = [];
  if (table.primaryKey.includes(columnName)) {
    keys.push('PK');
  }
  if (
    table.foreignKeys.some((foreignKey) =>
      foreignKey.columns.includes(columnName),
    )
  ) {
    keys.push('FK');
  }
  if (
    table.uniqueConstraints.some((constraint) =>
      constraint.columns.includes(columnName),
    )
  ) {
    keys.push('UK');
  }
  return keys;
}

function areColumnsUnique(table: TableSchema, columns: string[]): boolean {
  const candidateKeys = [
    table.primaryKey,
    ...table.uniqueConstraints.map((constraint) => constraint.columns),
  ];
  return candidateKeys.some(
    (key) =>
      key.length === columns.length &&
      key.every((columnName) => columns.includes(columnName)),
  );
}

function escapeTableCell(value: string): string {
  return value.replaceAll('|', '\\|');
}
