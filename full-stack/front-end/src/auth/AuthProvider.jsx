import { useCallback, useEffect, useMemo, useState } from 'react'
import { fetchAuthenticatedUser, signIn as requestAccessToken } from '../api/auth-api.js'
import { AuthContext } from './auth-context.js'
import { clearAccessToken, readAccessToken, saveAccessToken } from './token-storage.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isRestoringSession, setIsRestoringSession] = useState(() => readAccessToken() !== null)

  // Al recargar la página, si hay un token guardado se valida pidiendo el usuario actual.
  useEffect(() => {
    if (!readAccessToken()) {
      return
    }
    fetchAuthenticatedUser()
      .then(setUser)
      .catch(clearAccessToken)
      .finally(() => setIsRestoringSession(false))
  }, [])

  const signIn = useCallback(async (email, password) => {
    const { accessToken } = await requestAccessToken(email, password)
    saveAccessToken(accessToken)
    setUser(await fetchAuthenticatedUser())
  }, [])

  const signOut = useCallback(() => {
    clearAccessToken()
    setUser(null)
  }, [])

  const session = useMemo(
    () => ({ user, isRestoringSession, signIn, signOut }),
    [user, isRestoringSession, signIn, signOut],
  )

  return <AuthContext.Provider value={session}>{children}</AuthContext.Provider>
}
