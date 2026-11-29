import { useState } from 'react'
import { useAuth } from '../auth/auth-context.js'
import { LoginForm } from '../components/LoginForm.jsx'

export function LoginPage() {
  const { signIn } = useAuth()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState(null)

  const handleSignIn = async (email, password) => {
    setIsSubmitting(true)
    setErrorMessage(null)
    try {
      await signIn(email, password)
    } catch {
      setErrorMessage('No fue posible iniciar sesión.')
      setIsSubmitting(false)
    }
  }

  return (
    <main className="login-page">
      <section className="card login-card">
        <h1>Reservas de eventos</h1>
        <p className="login-card__subtitle">Ingresa con tu cuenta del personal interno.</p>
        <LoginForm onSubmit={handleSignIn} isSubmitting={isSubmitting} errorMessage={errorMessage} />
      </section>
    </main>
  )
}
