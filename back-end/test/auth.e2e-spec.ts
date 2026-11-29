import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

/**
 * Requiere la base de datos levantada (`npm run db:up`) y el archivo `.env`.
 * Usa los usuarios que crean las migraciones.
 */
describe('Authentication (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('signs in a seeded user and returns them from /auth/me', async () => {
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'admin@helisa.com', password: 'Prueba123*' })
      .expect(200);

    const me = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(200);

    expect(me.body).toMatchObject({ email: 'admin@helisa.com' });
    expect(me.body).not.toHaveProperty('passwordHash');
  });

  it('rejects a wrong password with the shared error shape', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'admin@helisa.com', password: 'wrong-password' })
      .expect(401);

    expect(response.body).toMatchObject({
      statusCode: 401,
      code: 'INVALID_CREDENTIALS',
    });
  });

  it('protects routes without @Public()', async () => {
    const response = await request(app.getHttpServer())
      .get('/auth/me')
      .expect(401);

    expect(response.body).toMatchObject({ code: 'MISSING_CREDENTIALS' });
  });

  it('answers 409 when the email is already registered', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'VIEWER@helisa.com',
        fullName: 'Duplicado',
        password: 'Prueba123*',
      })
      .expect(409);

    expect(response.body).toMatchObject({ code: 'EMAIL_ALREADY_REGISTERED' });
  });
});
