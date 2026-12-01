import { httpClient } from './http-client.js'

/**
 * Eventos con su disponibilidad en este momento, ordenados por fecha (HU-02).
 *
 * @returns {Promise<Array<{
 *   id: string, name: string, description: string, location: string, startsAt: string,
 *   capacity: number, reservedSeats: number, availableSeats: number, hasStarted: boolean,
 * }>>}
 */
export function fetchEventsWithAvailability() {
  return httpClient.get('/events')
}
