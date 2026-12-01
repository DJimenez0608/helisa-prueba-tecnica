import { formatDateTime } from './format-date.js'

const STATUS_LABELS = {
  ACTIVE: 'Vigente',
  CANCELLED: 'Cancelada',
}

/**
 * Tabla de reservas (respuesta de `GET /reservations`). La reserva solo trae
 * `eventId`; el nombre del evento sale de `eventNamesById`.
 *
 * @param {{
 *   reservations: Array<{ id: string, eventId: string, attendeeName: string, attendeeEmail: string, status: 'ACTIVE' | 'CANCELLED', createdAt: string, cancelledAt: string | null }>,
 *   eventNamesById: Map<string, string>,
 * }} props
 */
export function ReservationsTable({ reservations, eventNamesById }) {
  if (reservations.length === 0) {
    return <p className="empty-state">Todavía no hay reservas.</p>
  }

  return (
    <div className="table-wrapper">
      <table className="table">
        <thead>
          <tr>
            <th>Evento</th>
            <th>Asistente</th>
            <th>Correo</th>
            <th>Estado</th>
            <th>Creada</th>
            <th>Cancelada</th>
          </tr>
        </thead>
        <tbody>
          {reservations.map((reservation) => {
            const isActive = reservation.status === 'ACTIVE'
            return (
              <tr key={reservation.id}>
                <td>{eventNamesById.get(reservation.eventId) ?? 'Evento desconocido'}</td>
                <td>{reservation.attendeeName}</td>
                <td>{reservation.attendeeEmail}</td>
                <td>
                  <span className={isActive ? 'badge badge--success' : 'badge badge--muted'}>
                    {STATUS_LABELS[reservation.status] ?? reservation.status}
                  </span>
                </td>
                <td>{formatDateTime(reservation.createdAt)}</td>
                <td>{reservation.cancelledAt ? formatDateTime(reservation.cancelledAt) : '—'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
