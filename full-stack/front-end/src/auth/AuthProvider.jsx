import { useCallback, useEffect, useMemo, useState } from 'react'
import { fetchAuthenticatedUser, signIn as requestAccessToken } from '../api/auth-api.js'
import { onRejectedSession } from '../api/http-client.js'
import { AuthContext } from './auth-context.js'
import { clearAccessToken, readAccessToken, saveAccessToken } from './token-storage.js'

const EXPIRED_SESSION_NOTICE = 'Tu sesión expiró. Vuelve a iniciar sesión.'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isRestoringSession, setIsRestoringSession] = useState(() => readAccessToken() !== null)
  const [signedOutNotice, setSignedOutNotice] = useState(null)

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

  useEffect(() => {
    onRejectedSession(() => {
      clearAccessToken()
      setUser(null)
      setSignedOutNotice(EXPIRED_SESSION_NOTICE)
    })
  }, [])

  const signIn = useCallback(async (email, password) => {
    const { accessToken } = await requestAccessToken(email, password)
    saveAccessToken(accessToken)
    setUser(await fetchAuthenticatedUser())
    setSignedOutNotice(null)
  }, [])

  const signOut = useCallback(() => {
    clearAccessToken()
    setUser(null)
  }, [])

  const session = useMemo(
    () => ({ user, isRestoringSession, signedOutNotice, signIn, signOut }),
    [user, isRestoringSession, signedOutNotice, signIn, signOut],
  )

  return <AuthContext.Provider value={session}>{children}</AuthContext.Provider>
}
