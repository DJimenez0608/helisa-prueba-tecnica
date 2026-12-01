// Datos de ejemplo para ver los componentes mientras no están conectados a la API.
// Reemplázalos por los datos reales del back-end.

const DAY_IN_MS = 24 * 60 * 60 * 1000
const daysFromNow = (days) => new Date(Date.now() + days * DAY_IN_MS).toISOString()

export const sampleReservations = [
  {
    id: 'sample-reservation-1',
    eventName: 'Conferencia de Arquitectura de Software',
    attendeeName: 'Laura Gómez',
    attendeeEmail: 'laura.gomez@correo.com',
    status: 'ACTIVE',
    createdAt: daysFromNow(-2),
  },
  {
    id: 'sample-reservation-2',
    eventName: 'Conferencia de Arquitectura de Software',
    attendeeName: 'Andrés Pérez',
    attendeeEmail: 'andres.perez@correo.com',
    status: 'CANCELLED',
    createdAt: daysFromNow(-1),
  },
]
