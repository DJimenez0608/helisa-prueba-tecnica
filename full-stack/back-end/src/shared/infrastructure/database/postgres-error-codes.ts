import { QueryFailedError } from 'typeorm';

/** Códigos de error de PostgreSQL: https://www.postgresql.org/docs/current/errcodes-appendix.html */
export const PostgresErrorCode = {
  UNIQUE_VIOLATION: '23505',
  FOREIGN_KEY_VIOLATION: '23503',
  CHECK_VIOLATION: '23514',
} as const;

export type PostgresErrorCode =
  (typeof PostgresErrorCode)[keyof typeof PostgresErrorCode];

export function isPostgresError(
  error: unknown,
  code: PostgresErrorCode,
): boolean {
  if (!(error instanceof QueryFailedError)) {
    return false;
  }
  const driverError = error.driverError as { code?: string } | undefined;
  return driverError?.code === code;
}
