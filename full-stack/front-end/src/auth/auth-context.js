import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)

/**
 * Sesión actual:
 * - `user`: el usuario autenticado (`GET /auth/me`) o `null`.
 * - `isRestoringSession`: `true` mientras se valida un token guardado al recargar la página.
 * - `signedOutNotice`: por qué se cerró la sesión sin que el usuario lo pidiera (token expirado), o `null`.
 * - `signIn(email, password)` y `signOut()`.
 */
export function useAuth() {
  const auth = useContext(AuthContext)
  if (!auth) {
    throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  }
  return auth
}
