import { httpClient } from './http-client.js'

/**
 * @typedef {{
 *   id: string, eventId: string, attendeeName: string, attendeeEmail: string,
 *   status: 'ACTIVE' | 'CANCELLED', createdByUserId: string, createdAt: string, cancelledAt: string | null,
 * }} Reservation
 */

/**
 * Registra una reserva (HU-03). El back-end responde `201` si la creó y `200`
 * si la solicitud repetía una reserva vigente con los mismos datos.
 *
 * @param {{ eventId: string, attendeeName: string, attendeeEmail: string }} newReservation
 * @returns {Promise<{ reservation: Reservation, wasAlreadyRegistered: boolean }>}
 */
export async function createReservation({ eventId, attendeeName, attendeeEmail }) {
  const { status, body } = await httpClient.send('POST', '/reservations', {
    eventId,
    attendeeName,
    attendeeEmail,
  })
  return { reservation: body, wasAlreadyRegistered: status === 200 }
}
