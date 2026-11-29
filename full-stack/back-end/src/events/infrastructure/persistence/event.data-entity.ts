import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

/** Entidad de datos de la tabla `events`. La tabla y sus datos los crean las migraciones. */
@Entity({ name: 'events' })
@Check('CHK_events_capacity_positive', '"capacity" > 0')
export class EventDataEntity {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'PK_events_id' })
  id: string;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'varchar', length: 150 })
  location: string;

  @Column({ name: 'starts_at', type: 'timestamptz' })
  startsAt: Date;

  @Column({ type: 'integer' })
  capacity: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
