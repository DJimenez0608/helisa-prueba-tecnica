import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddRoleToUsers1764500000000 implements MigrationInterface {
  name = 'AddRoleToUsers1764500000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    // Los usuarios existentes quedan como VIEWER, el rol de menos privilegios.
    await queryRunner.query(`
      ALTER TABLE "users"
        ADD COLUMN "role" character varying(20) NOT NULL DEFAULT 'VIEWER',
        ADD CONSTRAINT "CHK_users_role" CHECK ("role" IN ('ADMIN', 'MANAGER', 'VIEWER'))
    `);

    await queryRunner.query(
      `UPDATE "users" SET "role" = 'ADMIN' WHERE "email" = 'admin@helisa.com'`,
    );
    await queryRunner.query(
      `UPDATE "users" SET "role" = 'MANAGER' WHERE "email" = 'manager@helisa.com'`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "users"
        DROP CONSTRAINT "CHK_users_role",
        DROP COLUMN "role"
    `);
  }
}
