import { useState } from 'react'
import { Navbar } from './components/Navbar'
import { AdminDashboard } from './pages/AdminDashboard'
import { DriverDashboard } from './pages/DriverDashboard'
import { LoginPage } from './pages/LoginPage'
import { PassengerDashboard } from './pages/PassengerDashboard'
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from './services/api'
import type { User } from './types'

function readStoredUser(): User | null {
  try {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY)
    const rawUser = localStorage.getItem(USER_STORAGE_KEY)
    if (!token || !rawUser) return null
    return JSON.parse(rawUser) as User
  } catch {
    return null
  }
}

export function App() {
  const [user, setUser] = useState<User | null>(() => readStoredUser())

  const handleLoginSuccess = (token: string, loggedInUser: User) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, token)
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(loggedInUser))
    setUser(loggedInUser)
  }

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    localStorage.removeItem(USER_STORAGE_KEY)
    setUser(null)
  }

  if (!user) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-950">
      <Navbar user={user} onLogout={handleLogout} />
      <main>
        {user.role === 'PASSENGER' && <PassengerDashboard />}
        {user.role === 'DRIVER' && <DriverDashboard />}
        {user.role === 'ADMIN' && <AdminDashboard />}
      </main>
    </div>
  )
}

export default App
