import { useState } from 'react'
import { describeError } from '../api/api-error.js'

const EMPTY_RESERVATION = { eventId: '', attendeeName: '', attendeeEmail: '' }

function describeEventOption(event) {
  if (event.availableSeats === 0) {
    return `${event.name} (sin cupo)`
  }
  return `${event.name} (${event.availableSeats} ${event.availableSeats === 1 ? 'cupo' : 'cupos'})`
}

function describeSuccess({ reservation, wasAlreadyRegistered }) {
  return wasAlreadyRegistered
    ? `La reserva de ${reservation.attendeeName} ya estaba registrada; no se creó un duplicado.`
    : `Reserva creada para ${reservation.attendeeName}.`
}

/**
 * Formulario para crear una reserva. Solo ofrece eventos que no han empezado.
 * Los que no tienen cupo siguen seleccionables: el cupo puede cambiar entre la
 * carga y el envío, y una solicitud repetida debe llegar al back-end para que
 * responda con la reserva existente.
 *
 * @param {{
 *   events: Array<{ id: string, name: string, availableSeats: number, hasStarted: boolean }>,
 *   onSubmit: (reservation: { eventId: string, attendeeName: string, attendeeEmail: string })
 *     => Promise<{ reservation: { attendeeName: string }, wasAlreadyRegistered: boolean }>,
 * }} props
 */
export function ReservationForm({ events, onSubmit }) {
  const [reservation, setReservation] = useState(EMPTY_RESERVATION)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [outcome, setOutcome] = useState(null)

  const upcomingEvents = events.filter((event) => !event.hasStarted)

  const updateField = (field) => (changeEvent) =>
    setReservation((current) => ({ ...current, [field]: changeEvent.target.value }))

  const submitReservation = async (submitEvent) => {
    submitEvent.preventDefault()
    setIsSubmitting(true)
    setOutcome(null)
    try {
      const result = await onSubmit(reservation)
      setOutcome({ isError: false, message: describeSuccess(result) })
      setReservation((current) => ({ ...EMPTY_RESERVATION, eventId: current.eventId }))
    } catch (error) {
      setOutcome({ isError: true, message: describeError(error) })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form className="form" onSubmit={submitReservation}>
      <label className="form__field">
        Evento
        <select value={reservation.eventId} onChange={updateField('eventId')} required>
          <option value="" disabled>
            Selecciona un evento
          </option>
          {upcomingEvents.map((event) => (
            <option key={event.id} value={event.id}>
              {describeEventOption(event)}
            </option>
          ))}
        </select>
      </label>

      <label className="form__field">
        Nombre del asistente
        <input
          type="text"
          maxLength={150}
          value={reservation.attendeeName}
          onChange={updateField('attendeeName')}
          required
        />
      </label>

      <label className="form__field">
        Correo del asistente
        <input
          type="email"
          maxLength={255}
          value={reservation.attendeeEmail}
          onChange={updateField('attendeeEmail')}
          required
        />
      </label>

      {outcome && (
        <p
          className={outcome.isError ? 'form__error' : 'notice notice--success'}
          role={outcome.isError ? 'alert' : 'status'}
        >
          {outcome.message}
        </p>
      )}

      <button type="submit" className="button button--primary" disabled={isSubmitting}>
        {isSubmitting ? 'Creando…' : 'Crear reserva'}
      </button>
    </form>
  )
}
