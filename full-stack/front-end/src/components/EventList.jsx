import { formatDateTime } from './format-date.js'

/**
 * Lista de eventos con su cupo disponible.
 *
 * @param {{ events: Array<{ id: string, name: string, location: string, startsAt: string, capacity: number, availableSpots: number }> }} props
 */
export function EventList({ events }) {
  if (events.length === 0) {
    return <p className="empty-state">No hay eventos para mostrar.</p>
  }

  return (
    <ul className="event-list">
      {events.map((event) => {
        const isFull = event.availableSpots === 0
        return (
          <li key={event.id} className="event-card">
            <h3>{event.name}</h3>
            <p className="event-card__meta">{formatDateTime(event.startsAt)}</p>
            <p className="event-card__meta">{event.location}</p>
            <p className={isFull ? 'badge badge--danger' : 'badge badge--success'}>
              {isFull
                ? 'Sin cupo'
                : `${event.availableSpots} de ${event.capacity} cupos disponibles`}
            </p>
          </li>
        )
      })}
    </ul>
  )
}
