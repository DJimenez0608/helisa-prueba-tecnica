import { PasswordHasher } from '@nestjs/authentication';
import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Contraseña de los usuarios de prueba (solo para desarrollo). */
const SEED_USERS_PASSWORD = 'Prueba123*';

const SEED_USERS = [
  { email: 'admin@helisa.com', fullName: 'Administrador' },
  { email: 'manager@helisa.com', fullName: 'Coordinador de eventos' },
  { email: 'viewer@helisa.com', fullName: 'Consultor' },
];

/**
 * Las fechas son relativas al momento en que corre la migración, para que
 * siempre existan eventos futuros y eventos que ya pasaron.
 */
const SEED_EVENTS = [
  {
    name: 'Conferencia de Arquitectura de Software',
    description:
      'Charlas sobre diseño de sistemas, arquitectura limpia y buenas prácticas.',
    location: 'Auditorio principal',
    startsIn: '30 days',
    capacity: 100,
  },
  {
    name: 'Taller de NestJS avanzado',
    description:
      'Taller práctico de módulos, inyección de dependencias y pruebas.',
    location: 'Sala de capacitación 1',
    startsIn: '10 days',
    capacity: 20,
  },
  {
    name: 'Meetup de Front-end',
    description:
      'Encuentro informal sobre las últimas tendencias de desarrollo web.',
    location: 'Terraza del piso 5',
    startsIn: '5 days',
    capacity: 3,
  },
  {
    name: 'Charla: Seguridad en APIs',
    description: 'Sesión privada con el equipo de seguridad.',
    location: 'Sala de juntas',
    startsIn: '2 days',
    capacity: 1,
  },
  {
    name: 'Hackatón interna',
    description: 'Jornada de 24 horas para construir prototipos en equipo.',
    location: 'Piso 3',
    startsIn: '-15 days',
    capacity: 50,
  },
  {
    name: 'Webinar de bases de datos',
    description: 'Introducción a índices, transacciones y modelado de datos.',
    location: 'Virtual',
    startsIn: '-1 days',
    capacity: 200,
  },
];

export class SeedUsersAndEvents1764300000001 implements MigrationInterface {
  name = 'SeedUsersAndEvents1764300000001';

  async up(queryRunner: QueryRunner): Promise<void> {
    const passwordHash = await new PasswordHasher().hash(SEED_USERS_PASSWORD);

    for (const user of SEED_USERS) {
      await queryRunner.query(
        `INSERT INTO "users" ("email", "full_name", "password_hash") VALUES ($1, $2, $3)`,
        [user.email, user.fullName, passwordHash],
      );
    }

    for (const event of SEED_EVENTS) {
      await queryRunner.query(
        `INSERT INTO "events" ("name", "description", "location", "starts_at", "capacity")
         VALUES ($1, $2, $3, now() + $4::interval, $5)`,
        [
          event.name,
          event.description,
          event.location,
          event.startsIn,
          event.capacity,
        ],
      );
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM "events" WHERE "name" = ANY($1)`, [
      SEED_EVENTS.map((event) => event.name),
    ]);
    await queryRunner.query(`DELETE FROM "users" WHERE "email" = ANY($1)`, [
      SEED_USERS.map((user) => user.email),
    ]);
  }
}
