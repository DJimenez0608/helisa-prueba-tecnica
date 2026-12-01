// Matriz de HU-01, igual a la del back-end (StaffRolePermissions). Aquí solo
// decide qué acciones se muestran: quien autoriza de verdad es el back-end.

export const Permission = Object.freeze({
  VIEW_EVENTS: 'VIEW_EVENTS',
  VIEW_RESERVATIONS: 'VIEW_RESERVATIONS',
  CREATE_RESERVATION: 'CREATE_RESERVATION',
  CANCEL_RESERVATION: 'CANCEL_RESERVATION',
  DELETE_RESERVATION: 'DELETE_RESERVATION',
})

const PERMISSIONS_BY_ROLE = {
  ADMIN: [
    Permission.VIEW_EVENTS,
    Permission.VIEW_RESERVATIONS,
    Permission.CREATE_RESERVATION,
    Permission.CANCEL_RESERVATION,
    Permission.DELETE_RESERVATION,
  ],
  MANAGER: [
    Permission.VIEW_EVENTS,
    Permission.VIEW_RESERVATIONS,
    Permission.CREATE_RESERVATION,
    Permission.CANCEL_RESERVATION,
  ],
  VIEWER: [Permission.VIEW_EVENTS, Permission.VIEW_RESERVATIONS],
}

export const ROLE_LABELS = {
  ADMIN: 'Administrador',
  MANAGER: 'Gestor',
  VIEWER: 'Consulta',
}

export function hasPermission(user, permission) {
  return PERMISSIONS_BY_ROLE[user?.role]?.includes(permission) ?? false
}
