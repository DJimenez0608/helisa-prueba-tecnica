import { useState } from 'react'

const EMPTY_RESERVATION = { eventId: '', attendeeName: '', attendeeEmail: '' }

/**
 * Formulario para crear una reserva.
 *
 * @param {{
 *   events: Array<{ id: string, name: string }>,
 *   onSubmit: (reservation: { eventId: string, attendeeName: string, attendeeEmail: string }) => void,
 * }} props
 */
export function ReservationForm({ events, onSubmit }) {
  const [reservation, setReservation] = useState(EMPTY_RESERVATION)

  const updateField = (field) => (changeEvent) =>
    setReservation((current) => ({ ...current, [field]: changeEvent.target.value }))

  const handleSubmit = (submitEvent) => {
    submitEvent.preventDefault()
    onSubmit(reservation)
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <label className="form__field">
        Evento
        <select value={reservation.eventId} onChange={updateField('eventId')} required>
          <option value="" disabled>
            Selecciona un evento
          </option>
          {events.map((event) => (
            <option key={event.id} value={event.id}>
              {event.name}
            </option>
          ))}
        </select>
      </label>

      <label className="form__field">
        Nombre del asistente
        <input
          type="text"
          value={reservation.attendeeName}
          onChange={updateField('attendeeName')}
          required
        />
      </label>

      <label className="form__field">
        Correo del asistente
        <input
          type="email"
          value={reservation.attendeeEmail}
          onChange={updateField('attendeeEmail')}
          required
        />
      </label>

      <button type="submit" className="button button--primary">
        Crear reserva
      </button>
    </form>
  )
}
