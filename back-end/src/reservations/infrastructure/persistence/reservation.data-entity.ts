import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

/** Entidad de datos de la tabla `reservations`. La tabla la crea la migración `CreateReservationsTable`. */
@Entity({ name: 'reservations' })
@Check('CHK_reservations_status', `"status" IN ('ACTIVE', 'CANCELLED')`)
@Check(
  'CHK_reservations_cancelled_at_matches_status',
  `("status" = 'CANCELLED') = ("cancelled_at" IS NOT NULL)`,
)
@Index(
  'UQ_reservations_event_id_attendee_email_active',
  ['eventId', 'attendeeEmail'],
  { unique: true, where: `"status" = 'ACTIVE'` },
)
@Index('IDX_reservations_event_id_status', ['eventId', 'status'])
export class ReservationDataEntity {
  @PrimaryGeneratedColumn('uuid', {
    primaryKeyConstraintName: 'PK_reservations_id',
  })
  id: string;

  @Column({ name: 'event_id', type: 'uuid' })
  eventId: string;

  @Column({ name: 'attendee_name', type: 'varchar', length: 150 })
  attendeeName: string;

  @Column({ name: 'attendee_email', type: 'varchar', length: 255 })
  attendeeEmail: string;

  @Column({ type: 'varchar', length: 20, default: 'ACTIVE' })
  status: string;

  @Column({ name: 'created_by_user_id', type: 'uuid' })
  createdByUserId: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @Column({ name: 'cancelled_at', type: 'timestamptz', nullable: true })
  cancelledAt: Date | null;
}
