import { formatDateTime } from './format-date.js'

function describeAvailability(event) {
  if (event.hasStarted) {
    return { label: 'Ya ocurrió', badgeClass: 'badge--muted' }
  }
  if (event.availableSeats === 0) {
    return { label: 'Sin cupo', badgeClass: 'badge--danger' }
  }
  return {
    label:
      event.availableSeats === 1
        ? `1 cupo disponible de ${event.capacity}`
        : `${event.availableSeats} cupos disponibles de ${event.capacity}`,
    badgeClass: 'badge--success',
  }
}

/**
 * Lista de eventos con su cupo disponible (respuesta de `GET /events`).
 *
 * @param {{ events: Array<{ id: string, name: string, location: string, startsAt: string, capacity: number, reservedSeats: number, availableSeats: number, hasStarted: boolean }> }} props
 */
export function EventList({ events }) {
  if (events.length === 0) {
    return <p className="empty-state">No hay eventos para mostrar.</p>
  }

  return (
    <ul className="event-list">
      {events.map((event) => {
        const availability = describeAvailability(event)
        return (
          <li key={event.id} className="event-card">
            <h3>{event.name}</h3>
            <p className="event-card__meta">{formatDateTime(event.startsAt)}</p>
            <p className="event-card__meta">{event.location}</p>
            <p className="event-card__meta">
              {event.reservedSeats} {event.reservedSeats === 1 ? 'reserva vigente' : 'reservas vigentes'}
            </p>
            <p className={`badge ${availability.badgeClass}`}>{availability.label}</p>
          </li>
        )
      })}
    </ul>
  )
}
