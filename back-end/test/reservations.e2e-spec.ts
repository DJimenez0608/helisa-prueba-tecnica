import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';

/**
 * Requiere la base de datos levantada (`npm run db:up`) y el archivo `.env`.
 * Crea sus propios eventos y los borra al terminar, junto con sus reservas.
 */
describe('Create reservation (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let accessToken: string;
  const createdEventIds: string[] = [];

  async function insertEvent(options: {
    startsIn: string;
    capacity: number;
  }): Promise<string> {
    const [row] = (await dataSource.query(
      `INSERT INTO "events" ("name", "description", "location", "starts_at", "capacity")
       VALUES ('Evento e2e', 'Creado por las pruebas e2e', 'Virtual', now() + $1::interval, $2)
       RETURNING "id"`,
      [options.startsIn, options.capacity],
    )) as { id: string }[];
    createdEventIds.push(row.id);
    return row.id;
  }

  function postReservation(body: Record<string, unknown>) {
    return request(app.getHttpServer())
      .post('/reservations')
      .set('Authorization', `Bearer ${accessToken}`)
      .send(body);
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    dataSource = app.get(DataSource);

    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'manager@helisa.com', password: 'Prueba123*' })
      .expect(200);
    accessToken = login.body.accessToken as string;
  });

  afterAll(async () => {
    await dataSource.query(
      `DELETE FROM "reservations" WHERE "event_id" = ANY($1)`,
      [createdEventIds],
    );
    await dataSource.query(`DELETE FROM "events" WHERE "id" = ANY($1)`, [
      createdEventIds,
    ]);
    await app.close();
  });

  it('creates an active reservation for a future event', async () => {
    const eventId = await insertEvent({ startsIn: '7 days', capacity: 10 });

    const response = await postReservation({
      eventId,
      attendeeName: 'Ana Pérez',
      attendeeEmail: 'Ana.Perez@Correo.com',
    }).expect(201);

    expect(response.body).toMatchObject({
      eventId,
      attendeeName: 'Ana Pérez',
      attendeeEmail: 'ana.perez@correo.com',
      status: 'ACTIVE',
    });
  });

  it('answers a repeated request with the same reservation instead of a duplicate', async () => {
    const eventId = await insertEvent({ startsIn: '7 days', capacity: 10 });
    const body = {
      eventId,
      attendeeName: 'Luis Gómez',
      attendeeEmail: 'luis@correo.com',
    };

    const first = await postReservation(body).expect(201);
    const repeated = await postReservation(body).expect(200);

    expect(repeated.body.id).toBe(first.body.id);
    const [{ count }] = (await dataSource.query(
      `SELECT COUNT(*)::int AS "count" FROM "reservations" WHERE "event_id" = $1`,
      [eventId],
    )) as { count: number }[];
    expect(count).toBe(1);
  });

  it('never exceeds the capacity under simultaneous requests', async () => {
    const eventId = await insertEvent({ startsIn: '7 days', capacity: 1 });

    const responses = await Promise.all(
      Array.from({ length: 5 }, (_, attendeeNumber) =>
        postReservation({
          eventId,
          attendeeName: `Asistente ${attendeeNumber}`,
          attendeeEmail: `asistente${attendeeNumber}@correo.com`,
        }),
      ),
    );

    const statuses = responses
      .map((response) => response.status)
      .sort((first, second) => first - second);
    expect(statuses).toEqual([201, 409, 409, 409, 409]);
    expect(
      responses
        .filter((response) => response.status === 409)
        .every((response) => response.body.code === 'EVENT_FULLY_BOOKED'),
    ).toBe(true);
  });

  it('rejects an email with an active reservation under another name', async () => {
    const eventId = await insertEvent({ startsIn: '7 days', capacity: 10 });
    await postReservation({
      eventId,
      attendeeName: 'Carla Ruiz',
      attendeeEmail: 'carla@correo.com',
    }).expect(201);

    const response = await postReservation({
      eventId,
      attendeeName: 'Otra Persona',
      attendeeEmail: 'CARLA@correo.com',
    }).expect(409);

    expect(response.body).toMatchObject({
      code: 'ATTENDEE_ALREADY_HAS_RESERVATION',
    });
  });

  it('rejects an event that already happened', async () => {
    const eventId = await insertEvent({ startsIn: '-1 days', capacity: 10 });

    const response = await postReservation({
      eventId,
      attendeeName: 'Ana Pérez',
      attendeeEmail: 'ana@correo.com',
    }).expect(422);

    expect(response.body).toMatchObject({ code: 'EVENT_ALREADY_STARTED' });
  });

  it('rejects an event that does not exist', async () => {
    const response = await postReservation({
      eventId: '00000000-0000-4000-8000-000000000000',
      attendeeName: 'Ana Pérez',
      attendeeEmail: 'ana@correo.com',
    }).expect(404);

    expect(response.body).toMatchObject({ code: 'EVENT_NOT_FOUND' });
  });

  it('rejects a body without attendeeEmail', async () => {
    const eventId = await insertEvent({ startsIn: '7 days', capacity: 10 });

    const response = await postReservation({
      eventId,
      attendeeName: 'Ana Pérez',
    }).expect(400);

    expect(response.body).toMatchObject({ code: 'VALIDATION_FAILED' });
  });

  it('requires authentication', async () => {
    await request(app.getHttpServer())
      .post('/reservations')
      .send({})
      .expect(401);
  });

  describe('GET /reservations', () => {
    function getReservations(token: string, query: Record<string, string>) {
      return request(app.getHttpServer())
        .get('/reservations')
        .query(query)
        .set('Authorization', `Bearer ${token}`);
    }

    it('lists active and cancelled reservations of the event, newest first', async () => {
      const eventId = await insertEvent({ startsIn: '7 days', capacity: 10 });
      const otherEventId = await insertEvent({
        startsIn: '7 days',
        capacity: 10,
      });
      const older = await postReservation({
        eventId,
        attendeeName: 'Primera Persona',
        attendeeEmail: 'primera@correo.com',
      }).expect(201);
      const newer = await postReservation({
        eventId,
        attendeeName: 'Segunda Persona',
        attendeeEmail: 'segunda@correo.com',
      }).expect(201);
      await postReservation({
        eventId: otherEventId,
        attendeeName: 'De Otro Evento',
        attendeeEmail: 'otro@correo.com',
      }).expect(201);
      await dataSource.query(
        `UPDATE "reservations" SET "status" = 'CANCELLED', "cancelled_at" = now() WHERE "id" = $1`,
        [older.body.id],
      );

      const response = await getReservations(accessToken, { eventId }).expect(
        200,
      );

      expect(
        (response.body as { id: string; status: string }[]).map(
          ({ id, status }) => ({ id, status }),
        ),
      ).toEqual([
        { id: newer.body.id, status: 'ACTIVE' },
        { id: older.body.id, status: 'CANCELLED' },
      ]);
    });

    it('lets a VIEWER see the reservations', async () => {
      const viewerLogin = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'viewer@helisa.com', password: 'Prueba123*' })
        .expect(200);

      await getReservations(viewerLogin.body.accessToken as string, {}).expect(
        200,
      );
    });

    it('rejects an eventId that is not a UUID', async () => {
      const response = await getReservations(accessToken, {
        eventId: 'no-es-un-uuid',
      }).expect(400);

      expect(response.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    });

    it('requires authentication', async () => {
      await request(app.getHttpServer()).get('/reservations').expect(401);
    });
  });
});
