import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable } from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';

/**
 * Entrega a los repositorios el `EntityManager` de la transacción en curso, o el
 * del `DataSource` si no hay ninguna. Así los repositorios participan de la
 * transacción sin recibirla como parámetro.
 */
@Injectable()
export class TransactionalEntityManager {
  private readonly transactionManagerStorage =
    new AsyncLocalStorage<EntityManager>();

  constructor(private readonly dataSource: DataSource) {}

  current(): EntityManager {
    return this.transactionManagerStorage.getStore() ?? this.dataSource.manager;
  }

  runWithTransactionManager<T>(
    transactionManager: EntityManager,
    work: () => Promise<T>,
  ): Promise<T> {
    return this.transactionManagerStorage.run(transactionManager, work);
  }
}
