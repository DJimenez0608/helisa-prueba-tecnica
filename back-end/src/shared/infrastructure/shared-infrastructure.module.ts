import { Global, Module } from '@nestjs/common';
import { Clock } from '../domain/ports/clock.js';
import { TransactionRunner } from '../domain/ports/transaction-runner.js';
import { TransactionalEntityManager } from './database/transactional-entity-manager.js';
import { TypeOrmTransactionRunner } from './database/typeorm-transaction-runner.js';
import { SystemClock } from './time/system-clock.js';

@Global()
@Module({
  providers: [
    TransactionalEntityManager,
    { provide: TransactionRunner, useClass: TypeOrmTransactionRunner },
    { provide: Clock, useClass: SystemClock },
  ],
  exports: [TransactionalEntityManager, TransactionRunner, Clock],
})
export class SharedInfrastructureModule {}
