import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';

/**
 * Requiere la base de datos levantada (`npm run db:up`) y el archivo `.env`.
 * Usa los usuarios que crean las migraciones.
 */
describe('Staff roles (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  const REGISTERED_EMAIL = 'nuevo.rol.e2e@helisa.com';

  async function signIn(email: string): Promise<string> {
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password: 'Prueba123*' })
      .expect(200);
    return login.body.accessToken as string;
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    dataSource = app.get(DataSource);
    await dataSource.query(`DELETE FROM "users" WHERE "email" = $1`, [
      REGISTERED_EMAIL,
    ]);
  });

  afterAll(async () => {
    await dataSource.query(`DELETE FROM "users" WHERE "email" = $1`, [
      REGISTERED_EMAIL,
    ]);
    await app.close();
  });

  it.each([
    ['admin@helisa.com', 'ADMIN'],
    ['manager@helisa.com', 'MANAGER'],
    ['viewer@helisa.com', 'VIEWER'],
  ])('%s has the role %s', async (email, expectedRole) => {
    const accessToken = await signIn(email);

    const me = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(me.body).toMatchObject({ email, role: expectedRole });
  });

  it('registers new users as VIEWER', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: REGISTERED_EMAIL,
        fullName: 'Nuevo Rol',
        password: 'Prueba123*',
      })
      .expect(201);

    expect(response.body).toMatchObject({ role: 'VIEWER' });
  });

  it('does not let a new user choose their role', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'intento.admin.e2e@helisa.com',
        fullName: 'Intento Admin',
        password: 'Prueba123*',
        role: 'ADMIN',
      })
      .expect(400);

    expect(response.body).toMatchObject({ code: 'VALIDATION_FAILED' });
  });

  it('rejects an unknown role at the database level', async () => {
    await expect(
      dataSource.query(
        `UPDATE "users" SET "role" = 'SUPERADMIN' WHERE "email" = 'viewer@helisa.com'`,
      ),
    ).rejects.toThrow(/CHK_users_role/);
  });

  it('forbids a VIEWER from creating a reservation, without touching data', async () => {
    const accessToken = await signIn('viewer@helisa.com');
    const [{ count: countBefore }] = (await dataSource.query(
      `SELECT COUNT(*)::int AS "count" FROM "reservations"`,
    )) as { count: number }[];

    const response = await request(app.getHttpServer())
      .post('/reservations')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        eventId: '00000000-0000-4000-8000-000000000000',
        attendeeName: 'Ana Pérez',
        attendeeEmail: 'ana@correo.com',
      })
      .expect(403);

    expect(response.body).toMatchObject({
      code: 'PERMISSION_DENIED',
      message: 'Tu rol (VIEWER) no permite crear una reserva.',
      details: { role: 'VIEWER', permission: 'CREATE_RESERVATION' },
    });
    const [{ count: countAfter }] = (await dataSource.query(
      `SELECT COUNT(*)::int AS "count" FROM "reservations"`,
    )) as { count: number }[];
    expect(countAfter).toBe(countBefore);
  });

  it('answers 401, not 403, when there is no token', async () => {
    const response = await request(app.getHttpServer())
      .get('/events')
      .expect(401);

    expect(response.body).toMatchObject({ code: 'MISSING_CREDENTIALS' });
  });
});
