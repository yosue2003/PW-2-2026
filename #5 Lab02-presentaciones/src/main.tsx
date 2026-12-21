import React, { Component, useEffect, useState, type ErrorInfo, type ReactNode } from 'react'
import ReactDOM from 'react-dom/client'
import App from './views/App.tsx'
import { LoginView } from './views/LoginView.tsx'
import { clearAccessToken, getAccessToken, setAccessToken } from './infrastructure/authSession.ts'
import { revokeAccessToken } from './infrastructure/authApi.ts'
import './styles.css'

const usesRestApi = typeof __PROJECT_STORAGE__ !== 'undefined' && __PROJECT_STORAGE__ === 'http'

class AppErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('La interfaz no pudo renderizarse:', error, info.componentStack)
  }

  render() {
    if (this.state.error) {
      return (
        <main role="alert" style={{ margin: '10vh auto', maxWidth: 620, padding: 24, fontFamily: 'system-ui', color: '#572d2d' }}>
          <h1>No se pudo cargar el editor</h1>
          <p>Ocurrió un error al iniciar la interfaz. Recarga la página y revisa el mensaje técnico:</p>
          <pre style={{ overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}>{this.state.error.message}</pre>
        </main>
      )
    }
    return this.props.children
  }
}

function Application() {
  const [authenticated, setAuthenticated] = useState(!usesRestApi || Boolean(getAccessToken()))

  useEffect(() => {
    const handleExpiredToken = () => setAuthenticated(false)
    window.addEventListener('auth:expired', handleExpiredToken)
    return () => window.removeEventListener('auth:expired', handleExpiredToken)
  }, [])

  if (!usesRestApi) return <App />
  if (!authenticated) {
    return <LoginView onAuthenticated={(token) => {
      setAccessToken(token)
      setAuthenticated(true)
    }} />
  }

  async function logout() {
    const token = getAccessToken()
    clearAccessToken()
    setAuthenticated(false)
    if (token) await revokeAccessToken(token)
  }

  return <App onLogout={() => {
    void logout()
  }} />
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppErrorBoundary><Application /></AppErrorBoundary>
  </React.StrictMode>,
)
