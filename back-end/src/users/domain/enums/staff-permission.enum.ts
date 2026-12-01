/** Acciones del sistema que se autorizan según el rol del miembro del personal. */
export enum StaffPermission {
  VIEW_EVENTS = 'VIEW_EVENTS',
  VIEW_RESERVATIONS = 'VIEW_RESERVATIONS',
  CREATE_RESERVATION = 'CREATE_RESERVATION',
  CANCEL_RESERVATION = 'CANCEL_RESERVATION',
  DELETE_RESERVATION = 'DELETE_RESERVATION',
}
