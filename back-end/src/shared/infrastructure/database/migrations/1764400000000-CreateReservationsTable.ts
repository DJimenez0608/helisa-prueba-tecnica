import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateReservationsTable1764400000000 implements MigrationInterface {
  name = 'CreateReservationsTable1764400000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "reservations" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "event_id" uuid NOT NULL,
        "attendee_name" character varying(150) NOT NULL,
        "attendee_email" character varying(255) NOT NULL,
        "status" character varying(20) NOT NULL DEFAULT 'ACTIVE',
        "created_by_user_id" uuid NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "cancelled_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_reservations_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_reservations_event_id" FOREIGN KEY ("event_id")
          REFERENCES "events" ("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_reservations_created_by_user_id" FOREIGN KEY ("created_by_user_id")
          REFERENCES "users" ("id") ON DELETE RESTRICT,
        CONSTRAINT "CHK_reservations_status" CHECK ("status" IN ('ACTIVE', 'CANCELLED')),
        CONSTRAINT "CHK_reservations_cancelled_at_matches_status"
          CHECK (("status" = 'CANCELLED') = ("cancelled_at" IS NOT NULL))
      )
    `);

    // Un correo solo puede tener una reserva vigente por evento; las canceladas no cuentan.
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_reservations_event_id_attendee_email_active"
        ON "reservations" ("event_id", "attendee_email")
        WHERE "status" = 'ACTIVE'
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_reservations_event_id_status"
        ON "reservations" ("event_id", "status")
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "reservations"`);
  }
}
