import { useState, type FormEvent } from 'react'
import { requestAccessToken } from '../infrastructure/authApi.ts'

interface LoginViewProps {
  onAuthenticated: (token: string) => void
}

export function LoginView({ onAuthenticated }: LoginViewProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const token = await requestAccessToken(email, password)
      setPassword('')
      onAuthenticated(token)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo iniciar sesión.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="login-title">
        <a className="brand auth-brand" href="#" aria-label="Slidecraft, inicio">
          <span className="brand-mark">S</span><span>slidecraft<span className="brand-dot">.</span></span>
        </a>
        <span className="eyebrow">ACCESO SEGURO</span>
        <h1 id="login-title">Inicia sesión</h1>
        <p className="auth-description">Ingresa tu correo y contraseña para acceder a tus proyectos.</p>
        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="login-email">Correo electrónico</label>
          <input
            id="login-email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="nombre@ejemplo.com"
            required
          />
          <label htmlFor="login-password">Contraseña</label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Tu contraseña"
            required
          />
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="button button-primary auth-submit" type="submit" disabled={submitting}>
            {submitting ? 'Validando…' : 'Iniciar sesión'}
          </button>
        </form>
      </section>
    </main>
  )
}
