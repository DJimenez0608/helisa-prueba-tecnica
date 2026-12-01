import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';

interface EventAvailabilityBody {
  id: string;
  startsAt: string;
  capacity: number;
  reservedSeats: number;
  availableSeats: number;
  hasStarted: boolean;
}

/**
 * Requiere la base de datos levantada (`npm run db:up`) y el archivo `.env`.
 * Crea su propio evento y lo borra al terminar, junto con sus reservas.
 */
describe('List events with availability (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let eventId: string;
  let managerUserId: string;

  async function signIn(email: string): Promise<string> {
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password: 'Prueba123*' })
      .expect(200);
    return login.body.accessToken as string;
  }

  async function listEvents(email: string): Promise<EventAvailabilityBody[]> {
    const response = await request(app.getHttpServer())
      .get('/events')
      .set('Authorization', `Bearer ${await signIn(email)}`)
      .expect(200);
    return response.body as EventAvailabilityBody[];
  }

  async function insertReservation(
    attendeeEmail: string,
    status: 'ACTIVE' | 'CANCELLED',
  ): Promise<string> {
    const [row] = (await dataSource.query(
      `INSERT INTO "reservations"
         ("event_id", "attendee_name", "attendee_email", "status", "created_by_user_id", "cancelled_at")
       VALUES ($1, 'Asistente e2e', $2, $3::varchar, $4, CASE WHEN $3::varchar = 'CANCELLED' THEN now() END)
       RETURNING "id"`,
      [eventId, attendeeEmail, status, managerUserId],
    )) as { id: string }[];
    return row.id;
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    dataSource = app.get(DataSource);

    const [manager] = (await dataSource.query(
      `SELECT "id" FROM "users" WHERE "email" = 'manager@helisa.com'`,
    )) as { id: string }[];
    managerUserId = manager.id;
    const [event] = (await dataSource.query(
      `INSERT INTO "events" ("name", "description", "location", "starts_at", "capacity")
       VALUES ('Evento disponibilidad e2e', 'Creado por las pruebas e2e', 'Virtual', now() + interval '3 days', 3)
       RETURNING "id"`,
    )) as { id: string }[];
    eventId = event.id;
  });

  afterAll(async () => {
    await dataSource.query(`DELETE FROM "reservations" WHERE "event_id" = $1`, [
      eventId,
    ]);
    await dataSource.query(`DELETE FROM "events" WHERE "id" = $1`, [eventId]);
    await app.close();
  });

  it.each(['admin@helisa.com', 'manager@helisa.com', 'viewer@helisa.com'])(
    'lets %s list the events, ordered by start date and with consistent seats',
    async (email) => {
      const events = await listEvents(email);

      expect(events.length).toBeGreaterThan(0);
      const startDates = events.map(({ startsAt }) => Date.parse(startsAt));
      expect(startDates).toEqual([...startDates].sort((a, b) => a - b));
      for (const event of events) {
        expect(event.availableSeats).toBe(event.capacity - event.reservedSeats);
        expect(event.availableSeats).toBeGreaterThanOrEqual(0);
      }
    },
  );

  it('counts only active reservations and reflects a cancellation at once', async () => {
    const activeReservationId = await insertReservation(
      'activa@correo.com',
      'ACTIVE',
    );
    await insertReservation('cancelada@correo.com', 'CANCELLED');

    const beforeCancellation = (await listEvents('viewer@helisa.com')).find(
      (event) => event.id === eventId,
    );
    expect(beforeCancellation).toMatchObject({
      capacity: 3,
      reservedSeats: 1,
      availableSeats: 2,
      hasStarted: false,
    });

    await dataSource.query(
      `UPDATE "reservations" SET "status" = 'CANCELLED', "cancelled_at" = now() WHERE "id" = $1`,
      [activeReservationId],
    );

    const afterCancellation = (await listEvents('viewer@helisa.com')).find(
      (event) => event.id === eventId,
    );
    expect(afterCancellation).toMatchObject({
      reservedSeats: 0,
      availableSeats: 3,
    });
  });

  it('marks past events as started', async () => {
    const events = await listEvents('viewer@helisa.com');

    const pastEvents = events.filter(
      ({ startsAt }) => Date.parse(startsAt) <= Date.now(),
    );
    expect(pastEvents.length).toBeGreaterThan(0);
    expect(pastEvents.every(({ hasStarted }) => hasStarted)).toBe(true);
  });

  it('requires authentication', async () => {
    await request(app.getHttpServer()).get('/events').expect(401);
  });
});
