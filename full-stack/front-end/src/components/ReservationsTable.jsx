import { formatDateTime } from './format-date.js'

const STATUS_LABELS = {
  ACTIVE: 'Activa',
  CANCELLED: 'Cancelada',
}

/**
 * Tabla de reservas con las acciones de cancelar y eliminar.
 *
 * @param {{
 *   reservations: Array<{ id: string, eventName: string, attendeeName: string, attendeeEmail: string, status: 'ACTIVE' | 'CANCELLED', createdAt: string }>,
 *   onCancel: (reservationId: string) => void,
 *   onDelete: (reservationId: string) => void,
 * }} props
 */
export function ReservationsTable({ reservations, onCancel, onDelete }) {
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
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {reservations.map((reservation) => {
            const isActive = reservation.status === 'ACTIVE'
            return (
              <tr key={reservation.id}>
                <td>{reservation.eventName}</td>
                <td>{reservation.attendeeName}</td>
                <td>{reservation.attendeeEmail}</td>
                <td>
                  <span className={isActive ? 'badge badge--success' : 'badge badge--muted'}>
                    {STATUS_LABELS[reservation.status] ?? reservation.status}
                  </span>
                </td>
                <td>{formatDateTime(reservation.createdAt)}</td>
                <td className="table__actions">
                  <button
                    type="button"
                    className="button button--secondary"
                    onClick={() => onCancel(reservation.id)}
                    disabled={!isActive}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className="button button--danger"
                    onClick={() => onDelete(reservation.id)}
                  >
                    Eliminar
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
