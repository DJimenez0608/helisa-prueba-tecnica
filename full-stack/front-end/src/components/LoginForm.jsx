import { useState } from 'react'

/**
 * @param {{
 *   onSubmit: (email: string, password: string) => void,
 *   isSubmitting: boolean,
 *   errorMessage: string | null,
 * }} props
 */
export function LoginForm({ onSubmit, isSubmitting, errorMessage }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const handleSubmit = (submitEvent) => {
    submitEvent.preventDefault()
    onSubmit(email, password)
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <label className="form__field">
        Correo
        <input
          type="email"
          autoComplete="username"
          value={email}
          onChange={(changeEvent) => setEmail(changeEvent.target.value)}
          required
        />
      </label>

      <label className="form__field">
        Contraseña
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(changeEvent) => setPassword(changeEvent.target.value)}
          required
        />
      </label>

      {errorMessage && (
        <p className="form__error" role="alert">
          {errorMessage}
        </p>
      )}

      <button type="submit" className="button button--primary" disabled={isSubmitting}>
        {isSubmitting ? 'Ingresando…' : 'Ingresar'}
      </button>
    </form>
  )
}
