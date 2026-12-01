import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { TransactionRunner } from '../../domain/ports/transaction-runner.js';
import { TransactionalEntityManager } from './transactional-entity-manager.js';

@Injectable()
export class TypeOrmTransactionRunner extends TransactionRunner {
  constructor(
    private readonly dataSource: DataSource,
    private readonly transactionalEntityManager: TransactionalEntityManager,
  ) {
    super();
  }

  runInTransaction<T>(work: () => Promise<T>): Promise<T> {
    return this.dataSource.transaction((transactionManager) =>
      this.transactionalEntityManager.runWithTransactionManager(
        transactionManager,
        work,
      ),
    );
  }
}
