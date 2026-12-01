import { useCallback, useMemo, useState } from 'react'
import { fetchEventsWithAvailability } from '../api/events-api.js'
import { createReservation, fetchReservations } from '../api/reservations-api.js'
import { useAuth } from '../auth/auth-context.js'
import { hasPermission, Permission, ROLE_LABELS } from '../auth/permissions.js'
import { EventList } from '../components/EventList.jsx'
import { LoadErrorNotice } from '../components/LoadErrorNotice.jsx'
import { ReservationForm } from '../components/ReservationForm.jsx'
import { ReservationsTable } from '../components/ReservationsTable.jsx'
import { useApiResource } from '../hooks/use-api-resource.js'

const ALL_EVENTS = ''

/** Pantalla principal: eventos con su disponibilidad, nueva reserva y reservas. */
export function DashboardPage() {
  const { user, signOut } = useAuth()
  const events = useApiResource(fetchEventsWithAvailability)

  const [eventIdFilter, setEventIdFilter] = useState(ALL_EVENTS)
  const fetchFilteredReservations = useCallback(
    () => fetchReservations({ eventId: eventIdFilter || undefined }),
    [eventIdFilter],
  )
  const reservations = useApiResource(fetchFilteredReservations)

  const eventNamesById = useMemo(
    () => new Map((events.data ?? []).map((event) => [event.id, event.name])),
    [events.data],
  )

  // Se recarga también si falla: un 409 por cupo lleno significa que la disponibilidad cambió.
  const submitReservation = async (newReservation) => {
    try {
      return await createReservation(newReservation)
    } finally {
      events.reload()
      reservations.reload()
    }
  }

  return (
    <>
      <header className="app-header">
        <h1>Reservas de eventos</h1>
        <div className="app-header__session">
          <span>{user.fullName}</span>
          <span className="badge badge--muted" title={user.role}>
            {ROLE_LABELS[user.role] ?? user.role}
          </span>
          <button type="button" className="button button--secondary" onClick={signOut}>
            Cerrar sesión
          </button>
        </div>
      </header>

      <main className="dashboard">
        <section className="card">
          <h2>Eventos</h2>
          {events.error && <LoadErrorNotice error={events.error} onRetry={events.reload} />}
          {events.isLoading ? (
            <p className="empty-state">Cargando eventos…</p>
          ) : (
            events.data && <EventList events={events.data} />
          )}
        </section>

        <section className="card">
          <h2>Nueva reserva</h2>
          {hasPermission(user, Permission.CREATE_RESERVATION) ? (
            <ReservationForm events={events.data ?? []} onSubmit={submitReservation} />
          ) : (
            <p className="notice notice--info">
              Tu rol solo permite consultar eventos y reservas.
            </p>
          )}
        </section>

        <section className="card dashboard__full-width">
          <div className="section-header">
            <h2>Reservas</h2>
            <label className="form__field form__field--inline">
              Evento
              <select
                value={eventIdFilter}
                onChange={(changeEvent) => setEventIdFilter(changeEvent.target.value)}
              >
                <option value={ALL_EVENTS}>Todos los eventos</option>
                {(events.data ?? []).map((event) => (
                  <option key={event.id} value={event.id}>
                    {event.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {reservations.error && (
            <LoadErrorNotice error={reservations.error} onRetry={reservations.reload} />
          )}
          {reservations.isLoading ? (
            <p className="empty-state">Cargando reservas…</p>
          ) : (
            reservations.data && (
              <ReservationsTable
                reservations={reservations.data}
                eventNamesById={eventNamesById}
              />
            )
          )}
        </section>
      </main>
    </>
  )
}
