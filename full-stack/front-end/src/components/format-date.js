const dateTimeFormatter = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export function formatDateTime(isoDate) {
  return dateTimeFormatter.format(new Date(isoDate))
}
