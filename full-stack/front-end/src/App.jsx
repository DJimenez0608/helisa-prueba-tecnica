import { useAuth } from './auth/auth-context.js'
import { DashboardPage } from './pages/DashboardPage.jsx'
import { LoginPage } from './pages/LoginPage.jsx'

function App() {
  const { user, isRestoringSession } = useAuth()

  if (isRestoringSession) {
    return <p className="empty-state">Cargando…</p>
  }

  return user ? <DashboardPage /> : <LoginPage />
}

export default App
