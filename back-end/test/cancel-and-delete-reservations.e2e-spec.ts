import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';

type StaffEmail =
  'admin@helisa.com' | 'manager@helisa.com' | 'viewer@helisa.com';

const MISSING_RESERVATION_ID = '00000000-0000-4000-8000-000000000000';

/**
 * Requiere la base de datos levantada (`npm run db:up`) y el archivo `.env`.
 * Crea sus propios eventos y los borra al terminar, junto con sus reservas.
 */
describe('Cancel and delete reservations (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  const accessTokenByEmail = new Map<StaffEmail, string>();
  const createdEventIds: string[] = [];
  let attendeeNumber = 0;

  function asStaff(email: StaffEmail) {
    const authorization = `Bearer ${accessTokenByEmail.get(email)}`;
    const server = app.getHttpServer();
    return {
      get: (path: string) =>
        request(server).get(path).set('Authorization', authorization),
      post: (path: string) =>
        request(server).post(path).set('Authorization', authorization),
      patch: (path: string) =>
        request(server).patch(path).set('Authorization', authorization),
      delete: (path: string) =>
        request(server).delete(path).set('Authorization', authorization),
    };
  }

  async function insertEvent(capacity: number): Promise<string> {
    const [row] = (await dataSource.query(
      `INSERT INTO "events" ("name", "description", "location", "starts_at", "capacity")
       VALUES ('Evento e2e', 'Creado por las pruebas e2e', 'Virtual', now() + interval '7 days', $1)
       RETURNING "id"`,
      [capacity],
    )) as { id: string }[];
    createdEventIds.push(row.id);
    return row.id;
  }

  async function createReservation(eventId: string): Promise<string> {
    attendeeNumber += 1;
    const response = await asStaff('manager@helisa.com')
      .post('/reservations')
      .send({
        eventId,
        attendeeName: `Asistente ${attendeeNumber}`,
        attendeeEmail: `asistente.cancelar${attendeeNumber}@correo.com`,
      })
      .expect(201);
    return response.body.id as string;
  }

  async function reservedSeatsOf(eventId: string): Promise<number> {
    const response = await asStaff('viewer@helisa.com')
      .get('/events')
      .expect(200);
    const event = (
      response.body as { id: string; reservedSeats: number }[]
    ).find(({ id }) => id === eventId);
    return event!.reservedSeats;
  }

  async function reservationIdsOf(eventId: string): Promise<string[]> {
    const response = await asStaff('viewer@helisa.com')
      .get(`/reservations?eventId=${eventId}`)
      .expect(200);
    return (response.body as { id: string }[]).map(({ id }) => id);
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    dataSource = app.get(DataSource);

    for (const email of [
      'admin@helisa.com',
      'manager@helisa.com',
      'viewer@helisa.com',
    ] as const) {
      const login = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email, password: 'Prueba123*' })
        .expect(200);
      accessTokenByEmail.set(email, login.body.accessToken as string);
    }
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

  describe('PATCH /reservations/:id/cancel', () => {
    it('cancels without deleting and frees the seat', async () => {
      const eventId = await insertEvent(5);
      const reservationId = await createReservation(eventId);
      expect(await reservedSeatsOf(eventId)).toBe(1);

      const response = await asStaff('manager@helisa.com')
        .patch(`/reservations/${reservationId}/cancel`)
        .expect(200);

      expect(response.body).toMatchObject({
        id: reservationId,
        status: 'CANCELLED',
      });
      expect(response.body.cancelledAt).not.toBeNull();
      expect(await reservationIdsOf(eventId)).toEqual([reservationId]);
      expect(await reservedSeatsOf(eventId)).toBe(0);
    });

    it('does not change anything when the reservation was already cancelled', async () => {
      const eventId = await insertEvent(5);
      await createReservation(eventId);
      const reservationId = await createReservation(eventId);
      const firstCancellation = await asStaff('manager@helisa.com')
        .patch(`/reservations/${reservationId}/cancel`)
        .expect(200);
      expect(await reservedSeatsOf(eventId)).toBe(1);

      const repeatedCancellations = await Promise.all(
        [1, 2, 3].map(() =>
          asStaff('admin@helisa.com').patch(
            `/reservations/${reservationId}/cancel`,
          ),
        ),
      );

      for (const repeated of repeatedCancellations) {
        expect(repeated.status).toBe(200);
        expect(repeated.body.cancelledAt).toBe(
          firstCancellation.body.cancelledAt,
        );
      }
      expect(await reservedSeatsOf(eventId)).toBe(1);
    });

    it('lets someone else take the seat of a full event once it is cancelled', async () => {
      const eventId = await insertEvent(1);
      const reservationId = await createReservation(eventId);
      await asStaff('manager@helisa.com')
        .patch(`/reservations/${reservationId}/cancel`)
        .expect(200);

      await createReservation(eventId);

      expect(await reservedSeatsOf(eventId)).toBe(1);
    });

    it('forbids a VIEWER and keeps the reservation active', async () => {
      const eventId = await insertEvent(5);
      const reservationId = await createReservation(eventId);

      const response = await asStaff('viewer@helisa.com')
        .patch(`/reservations/${reservationId}/cancel`)
        .expect(403);

      expect(response.body).toMatchObject({ code: 'PERMISSION_DENIED' });
      expect(await reservedSeatsOf(eventId)).toBe(1);
    });

    it('answers 404 for a reservation that does not exist and 400 for an invalid id', async () => {
      const notFound = await asStaff('manager@helisa.com')
        .patch(`/reservations/${MISSING_RESERVATION_ID}/cancel`)
        .expect(404);
      expect(notFound.body).toMatchObject({ code: 'RESERVATION_NOT_FOUND' });

      const invalidId = await asStaff('manager@helisa.com')
        .patch('/reservations/not-a-uuid/cancel')
        .expect(400);
      expect(invalidId.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    });
  });

  describe('DELETE /reservations/:id', () => {
    it('deletes permanently and frees the seat of an active reservation', async () => {
      const eventId = await insertEvent(5);
      const reservationId = await createReservation(eventId);

      await asStaff('admin@helisa.com')
        .delete(`/reservations/${reservationId}`)
        .expect(204);

      expect(await reservationIdsOf(eventId)).toEqual([]);
      expect(await reservedSeatsOf(eventId)).toBe(0);
    });

    it('answers 404 when the reservation was already deleted', async () => {
      const eventId = await insertEvent(5);
      const reservationId = await createReservation(eventId);
      await asStaff('admin@helisa.com')
        .delete(`/reservations/${reservationId}`)
        .expect(204);

      const response = await asStaff('admin@helisa.com')
        .delete(`/reservations/${reservationId}`)
        .expect(404);

      expect(response.body).toMatchObject({ code: 'RESERVATION_NOT_FOUND' });
    });

    it('deletes a cancelled reservation without changing the availability', async () => {
      const eventId = await insertEvent(5);
      await createReservation(eventId);
      const cancelledReservationId = await createReservation(eventId);
      await asStaff('manager@helisa.com')
        .patch(`/reservations/${cancelledReservationId}/cancel`)
        .expect(200);
      expect(await reservedSeatsOf(eventId)).toBe(1);

      await asStaff('admin@helisa.com')
        .delete(`/reservations/${cancelledReservationId}`)
        .expect(204);

      expect(await reservedSeatsOf(eventId)).toBe(1);
    });

    it.each(['manager@helisa.com', 'viewer@helisa.com'] as const)(
      'forbids %s and keeps the reservation',
      async (email) => {
        const eventId = await insertEvent(5);
        const reservationId = await createReservation(eventId);

        const response = await asStaff(email)
          .delete(`/reservations/${reservationId}`)
          .expect(403);

        expect(response.body).toMatchObject({ code: 'PERMISSION_DENIED' });
        expect(await reservationIdsOf(eventId)).toEqual([reservationId]);
      },
    );

    it('answers 400 for an invalid id', async () => {
      const response = await asStaff('admin@helisa.com')
        .delete('/reservations/not-a-uuid')
        .expect(400);

      expect(response.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    });
  });
});
