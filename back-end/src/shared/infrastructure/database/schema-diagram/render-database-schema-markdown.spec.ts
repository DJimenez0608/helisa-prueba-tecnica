import type { DatabaseSchema, TableSchema } from './database-schema.js';
import {
  renderDatabaseSchemaMarkdown,
  renderMermaidErDiagram,
} from './render-database-schema-markdown.js';

function buildTable(
  table: Partial<TableSchema> & Pick<TableSchema, 'name'>,
): TableSchema {
  return {
    columns: [],
    primaryKey: [],
    uniqueConstraints: [],
    foreignKeys: [],
    checkConstraints: [],
    indexes: [],
    ...table,
  };
}

const authors = buildTable({
  name: 'authors',
  columns: [
    {
      name: 'id',
      dataType: 'uuid',
      isNullable: false,
      maxLength: null,
      defaultValue: 'gen_random_uuid()',
    },
    {
      name: 'email',
      dataType: 'varchar',
      isNullable: false,
      maxLength: 255,
      defaultValue: null,
    },
  ],
  primaryKey: ['id'],
  uniqueConstraints: [
    {
      name: 'UQ_authors_email',
      definition: 'UNIQUE (email)',
      columns: ['email'],
    },
  ],
});

const books = buildTable({
  name: 'books',
  columns: [
    {
      name: 'id',
      dataType: 'uuid',
      isNullable: false,
      maxLength: null,
      defaultValue: null,
    },
    {
      name: 'author_id',
      dataType: 'uuid',
      isNullable: false,
      maxLength: null,
      defaultValue: null,
    },
    {
      name: 'editor_id',
      dataType: 'uuid',
      isNullable: true,
      maxLength: null,
      defaultValue: null,
    },
  ],
  primaryKey: ['id'],
  foreignKeys: [
    {
      name: 'FK_books_author',
      columns: ['author_id'],
      referencedTable: 'authors',
      referencedColumns: ['id'],
      onDelete: 'CASCADE',
    },
    {
      name: 'FK_books_editor',
      columns: ['editor_id'],
      referencedTable: 'authors',
      referencedColumns: ['id'],
      onDelete: 'SET NULL',
    },
  ],
  indexes: [
    {
      name: 'IDX_books_author',
      isUnique: false,
      definition:
        'CREATE INDEX "IDX_books_author" ON public.books USING btree (author_id)',
    },
  ],
});

const bookCovers = buildTable({
  name: 'book_covers',
  columns: [
    {
      name: 'book_id',
      dataType: 'uuid',
      isNullable: false,
      maxLength: null,
      defaultValue: null,
    },
  ],
  primaryKey: ['book_id'],
  foreignKeys: [
    {
      name: 'FK_book_covers_book',
      columns: ['book_id'],
      referencedTable: 'books',
      referencedColumns: ['id'],
      onDelete: 'CASCADE',
    },
  ],
});

const schema: DatabaseSchema = { tables: [authors, books, bookCovers] };

describe('renderMermaidErDiagram', () => {
  const diagram = renderMermaidErDiagram(schema);

  it('lists every column with its type, keys and notes', () => {
    expect(diagram).toContain('    uuid id PK');
    expect(diagram).toContain('    varchar email UK "max 255"');
    expect(diagram).toContain('    uuid editor_id FK "nullable"');
  });

  it('draws a required one-to-many relationship for a NOT NULL foreign key', () => {
    expect(diagram).toContain('  authors ||--o{ books : "author_id"');
  });

  it('draws an optional relationship for a nullable foreign key', () => {
    expect(diagram).toContain('  authors |o--o{ books : "editor_id"');
  });

  it('draws a one-to-one relationship when the foreign key is also unique', () => {
    expect(diagram).toContain('  books ||--o| book_covers : "book_id"');
  });
});

describe('renderDatabaseSchemaMarkdown', () => {
  const markdown = renderDatabaseSchemaMarkdown(schema);

  it('wraps the diagram in a mermaid block', () => {
    expect(markdown).toContain('```mermaid\nerDiagram');
  });

  it('documents the constraints and indexes of each table', () => {
    expect(markdown).toContain('- `UQ_authors_email`: `UNIQUE (email)`');
    expect(markdown).toContain(
      '- `FK_books_author`: (author_id) → `authors` (id), ON DELETE CASCADE',
    );
    expect(markdown).toContain('- `IDX_books_author`: `CREATE INDEX');
  });

  it('shows the column details in a table', () => {
    expect(markdown).toContain('| `email` | varchar(255) | No |  | UK |');
  });
});
