import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react'
import { StatusBadge } from '../components/StatusBadge'
import { adminApi, getApiErrorMessage } from '../services/api'
import type { AdminDashboardResponse } from '../types'
import { formatCurrency, formatDateTime } from '../utils/formatters'

export function AdminDashboard() {
  const [data, setData] = useState<AdminDashboardResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadDashboard = useCallback(async () => {
    setError(null)
    try {
      const resp = await adminApi.getDashboard()
      setData(resp)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load admin dashboard.'))
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadDashboard()
  }, [loadDashboard])

  const summaryCards = data
    ? [
        { label: 'Total Rides', value: data.total_rides, accent: 'text-neutral-950' },
        { label: 'Requested', value: data.status_counts.requested, accent: 'text-neutral-700' },
        { label: 'Accepted', value: data.status_counts.accepted, accent: 'text-emerald-700' },
        { label: 'Started', value: data.status_counts.started, accent: 'text-emerald-700' },
        { label: 'Completed', value: data.status_counts.completed, accent: 'text-neutral-950' },
        { label: 'Cancelled', value: data.status_counts.cancelled, accent: 'text-red-600' },
      ]
    : []

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-neutral-950">Admin Operations</h1>
          <p className="text-xs text-neutral-500">
            Platform-wide ride volume, status distribution, and recent trip logs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadDashboard()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-800 shadow-sm transition hover:bg-neutral-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center gap-2 py-12 text-sm text-neutral-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading platform metrics...
        </div>
      ) : (
        data && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {summaryCards.map((card) => (
                <div
                  key={card.label}
                  className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm"
                >
                  <p className="text-xs font-medium text-neutral-500">{card.label}</p>
                  <p className={`mt-1.5 text-2xl font-bold ${card.accent}`}>{card.value}</p>
                </div>
              ))}
            </div>

            <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
              <div className="border-b border-neutral-200 px-5 py-4">
                <h2 className="text-base font-bold text-neutral-950">Recent Rides</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-neutral-200 text-left text-sm">
                  <thead className="bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    <tr>
                      <th className="px-4 py-3">ID</th>
                      <th className="px-4 py-3">Route</th>
                      <th className="px-4 py-3">Passenger</th>
                      <th className="px-4 py-3">Driver</th>
                      <th className="px-4 py-3">Vehicle</th>
                      <th className="px-4 py-3">Distance</th>
                      <th className="px-4 py-3">Fare</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Created</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {data.recent_rides.map((ride) => (
                      <tr key={ride.id} className="hover:bg-neutral-50/70">
                        <td className="whitespace-nowrap px-4 py-3 font-semibold text-neutral-700">
                          #{ride.id}
                        </td>
                        <td className="max-w-xs px-4 py-3">
                          <p className="truncate font-medium text-neutral-900">
                            {ride.pickup_name}
                          </p>
                          <p className="truncate text-xs text-neutral-500">
                            → {ride.destination_name}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <p className="font-medium text-neutral-900">
                            {ride.passenger_name || '-'}
                          </p>
                          <p className="text-xs text-neutral-500">{ride.passenger_email || ''}</p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          {ride.driver_name ? (
                            <>
                              <p className="font-medium text-neutral-900">{ride.driver_name}</p>
                              <p className="text-xs text-neutral-500">{ride.driver_email}</p>
                            </>
                          ) : (
                            <span className="text-xs text-neutral-400">Unassigned</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-neutral-700">
                          {ride.vehicle_type}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-neutral-700">
                          {ride.road_distance_km} km
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-semibold text-neutral-950">
                          {formatCurrency(ride.fare)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <StatusBadge status={ride.status} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-neutral-500">
                          {formatDateTime(ride.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )
      )}
    </div>
  )
}
