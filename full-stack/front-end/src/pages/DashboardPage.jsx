import { useAuth } from '../auth/auth-context.js'
import { hasPermission, Permission, ROLE_LABELS } from '../auth/permissions.js'
import { EventList } from '../components/EventList.jsx'
import { ReservationForm } from '../components/ReservationForm.jsx'
import { ReservationsTable } from '../components/ReservationsTable.jsx'
import { sampleEvents, sampleReservations } from '../mocks/sample-data.js'

/**
 * Pantalla principal. Los componentes todavía muestran datos de ejemplo y sus
 * acciones no hacen nada: falta conectarlos a la API.
 */
export function DashboardPage() {
  const { user, signOut } = useAuth()

  const createReservation = (reservation) => {
    console.info('Pendiente: crear la reserva en la API', reservation)
  }

  const cancelReservation = (reservationId) => {
    console.info('Pendiente: cancelar la reserva en la API', reservationId)
  }

  const deleteReservation = (reservationId) => {
    console.info('Pendiente: eliminar la reserva en la API', reservationId)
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
          <EventList events={sampleEvents} />
        </section>

        <section className="card">
          <h2>Nueva reserva</h2>
          {hasPermission(user, Permission.CREATE_RESERVATION) ? (
            <ReservationForm events={sampleEvents} onSubmit={createReservation} />
          ) : (
            <p className="notice notice--info">
              Tu rol solo permite consultar eventos y reservas.
            </p>
          )}
        </section>

        <section className="card dashboard__full-width">
          <h2>Reservas</h2>
          <ReservationsTable
            reservations={sampleReservations}
            onCancel={cancelReservation}
            onDelete={deleteReservation}
          />
        </section>
      </main>
    </>
  )
}
