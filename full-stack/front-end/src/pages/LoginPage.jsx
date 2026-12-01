import { useState } from 'react'
import { describeError } from '../api/api-error.js'
import { useAuth } from '../auth/auth-context.js'
import { LoginForm } from '../components/LoginForm.jsx'

export function LoginPage() {
  const { signIn, signedOutNotice } = useAuth()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState(null)

  const submitCredentials = async (email, password) => {
    setIsSubmitting(true)
    setErrorMessage(null)
    try {
      await signIn(email, password)
    } catch (error) {
      setErrorMessage(describeError(error))
      setIsSubmitting(false)
    }
  }

  return (
    <main className="login-page">
      <section className="card login-card">
        <h1>Reservas de eventos</h1>
        <p className="login-card__subtitle">Ingresa con tu cuenta del personal interno.</p>
        {signedOutNotice && !errorMessage && (
          <p className="notice notice--info" role="status">
            {signedOutNotice}
          </p>
        )}
        <LoginForm
          onSubmit={submitCredentials}
          isSubmitting={isSubmitting}
          errorMessage={errorMessage}
        />
      </section>
    </main>
  )
}
