import { useState, type FormEvent } from 'react'
import { ArrowRight, Car, Loader2, Navigation, Shield, User as UserIcon } from 'lucide-react'
import { authApi, getApiErrorMessage } from '../services/api'
import type { User } from '../types'

interface LoginPageProps {
  onLoginSuccess: (token: string, user: User) => void
}

const DEMO_ACCOUNTS = [
  {
    label: 'Passenger',
    sublabel: 'Book & track rides',
    email: 'passenger@rideflow.demo',
    icon: UserIcon,
  },
  {
    label: 'Driver 1',
    sublabel: 'Vikram · Car',
    email: 'driver@rideflow.demo',
    icon: Car,
  },
  {
    label: 'Driver 2',
    sublabel: 'Rohan · Auto',
    email: 'driver2@rideflow.demo',
    icon: Car,
  },
  {
    label: 'Admin',
    sublabel: 'Operations overview',
    email: 'admin@rideflow.demo',
    icon: Shield,
  },
]

export function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const performLogin = async (loginEmail: string, loginPassword: string) => {
    setError(null)
    setIsLoading(true)
    try {
      const response = await authApi.login(loginEmail, loginPassword)
      onLoginSuccess(response.access_token, response.user)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid credentials. Please try again.'))
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password) {
      setError('Please enter both email and password.')
      return
    }
    void performLogin(email.trim(), password)
  }

  const handleDemoLogin = (demoEmail: string) => {
    setEmail(demoEmail)
    setPassword('rideflow123')
    void performLogin(demoEmail, 'rideflow123')
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-950">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-4 py-10 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          {/* Brand Pitch */}
          <div className="space-y-6">
            <div className="inline-flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-black text-white shadow-md">
                <Navigation className="h-5 w-5" />
              </div>
              <span className="text-2xl font-bold tracking-tight">RideFlow</span>
            </div>

            <h1 className="text-4xl font-bold tracking-tight text-neutral-950 sm:text-5xl">
              Move through the city with clarity.
            </h1>
            <p className="max-w-md text-base leading-relaxed text-neutral-600">
              Search real-world locations, preview live OSRM road routes, compare Bike, Auto, and Car
              fares, and manage rides across Passenger, Driver, and Admin workspaces.
            </p>

            <div className="grid max-w-md grid-cols-3 gap-3 pt-2">
              <div className="rounded-2xl border border-neutral-200 bg-white p-3.5 shadow-sm">
                <p className="text-xs font-medium text-neutral-500">Routing</p>
                <p className="mt-1 text-sm font-bold text-neutral-950">Live OSRM</p>
              </div>
              <div className="rounded-2xl border border-neutral-200 bg-white p-3.5 shadow-sm">
                <p className="text-xs font-medium text-neutral-500">Geocoding</p>
                <p className="mt-1 text-sm font-bold text-neutral-950">Nominatim</p>
              </div>
              <div className="rounded-2xl border border-neutral-200 bg-white p-3.5 shadow-sm">
                <p className="text-xs font-medium text-neutral-500">Vehicles</p>
                <p className="mt-1 text-sm font-bold text-emerald-700">Bike · Auto · Car</p>
              </div>
            </div>
          </div>

          {/* Login Card */}
          <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-xl font-bold text-neutral-950">Sign in to RideFlow</h2>
            <p className="mt-1 text-sm text-neutral-500">
              Use your credentials or pick a demo role below.
            </p>

            {error && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="passenger@rideflow.demo"
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm text-neutral-900 placeholder-neutral-400 transition focus:border-neutral-900 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm text-neutral-900 placeholder-neutral-400 transition focus:border-neutral-900 focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-black px-4 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign in
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 border-t border-neutral-200 pt-5">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Quick Demo Login
                </span>
                <span className="text-xs text-neutral-400">Password: rideflow123</span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {DEMO_ACCOUNTS.map((acc) => {
                  const Icon = acc.icon
                  return (
                    <button
                      key={acc.email}
                      type="button"
                      disabled={isLoading}
                      onClick={() => handleDemoLogin(acc.email)}
                      className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 px-3 py-2.5 text-left transition hover:border-neutral-900 hover:bg-white disabled:opacity-60"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-neutral-900 shadow-sm">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-neutral-900">{acc.label}</p>
                        <p className="truncate text-[11px] text-neutral-500">{acc.sublabel}</p>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
