/**
 * Ejecuta un trabajo de forma atómica: o se aplican todas sus escrituras o ninguna.
 * Los repositorios usados dentro de `work` participan de la misma transacción.
 */
export abstract class TransactionRunner {
  abstract runInTransaction<T>(work: () => Promise<T>): Promise<T>;
}
