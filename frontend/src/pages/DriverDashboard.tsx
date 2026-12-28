import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, Loader2, Play, RefreshCw } from 'lucide-react'
import { RideMap } from '../components/RideMap'
import { StatusBadge } from '../components/StatusBadge'
import { getApiErrorMessage, ridesApi } from '../services/api'
import type { Ride } from '../types'
import {
  formatCurrency,
  formatDateTime,
  sortRidesNewestFirst,
} from '../utils/formatters'

export function DriverDashboard() {
  const [availableRides, setAvailableRides] = useState<Ride[]>([])
  const [myRides, setMyRides] = useState<Ride[]>([])
  const sortedMyRides = sortRidesNewestFirst(myRides)
  const [isLoading, setIsLoading] = useState(true)
  const [busyRideId, setBusyRideId] = useState<number | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const loadDriverData = useCallback(async () => {
    try {
      const [avail, mine] = await Promise.all([
        ridesApi.getAvailableRides(),
        ridesApi.getMyRides(),
      ])
      setAvailableRides(avail)
      setMyRides(mine)
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getApiErrorMessage(err, 'Failed to load driver rides.'),
      })
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadDriverData()
  }, [loadDriverData])

  const activeRide = useMemo(
    () => myRides.find((r) => r.status === 'ACCEPTED' || r.status === 'STARTED') ?? null,
    [myRides]
  )

  const handleAction = async (
    rideId: number,
    action: 'accept' | 'start' | 'complete',
    successMessage: string
  ) => {
    setBusyRideId(rideId)
    setFeedback(null)
    try {
      if (action === 'accept') await ridesApi.acceptRide(rideId)
      if (action === 'start') await ridesApi.startRide(rideId)
      if (action === 'complete') await ridesApi.completeRide(rideId)
      setFeedback({ type: 'success', text: successMessage })
      await loadDriverData()
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getApiErrorMessage(err, `Could not ${action} ride #${rideId}.`),
      })
    } finally {
      setBusyRideId(null)
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-neutral-950">Driver Dispatch</h1>
          <p className="text-xs text-neutral-500">
            Accept nearby passenger requests, manage active trips, and view ride history.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadDriverData()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-800 shadow-sm transition hover:bg-neutral-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh requests
        </button>
      </div>

      {feedback && (
        <div
          className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Available & Assigned Rides */}
        <div className="space-y-6 lg:col-span-6">
          {/* Available Requests */}
          <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-neutral-950">Available Ride Requests</h2>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                {availableRides.length} open
              </span>
            </div>

            {isLoading ? (
              <div className="flex items-center gap-2 py-6 text-sm text-neutral-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading requests...
              </div>
            ) : availableRides.length === 0 ? (
              <p className="py-6 text-sm text-neutral-500">
                No open ride requests right now. Refresh to check again.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {availableRides.map((ride) => (
                  <div
                    key={ride.id}
                    className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 transition hover:border-neutral-300"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-neutral-500">#{ride.id}</span>
                          <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-neutral-800 shadow-sm">
                            {ride.vehicle_type}
                          </span>
                          <span className="text-xs text-neutral-500">
                            {ride.passenger_name || 'Passenger'}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-neutral-900">
                          {ride.pickup_name} <span className="text-neutral-400">→</span>{' '}
                          {ride.destination_name}
                        </p>
                        <p className="text-xs text-neutral-500">
                          {ride.road_distance_km} km · {ride.estimated_duration_min} min
                        </p>
                      </div>
                      <span className="text-base font-bold text-neutral-950">
                        {formatCurrency(ride.fare)}
                      </span>
                    </div>

                    <div className="mt-3 flex justify-end">
                      <button
                        type="button"
                        disabled={busyRideId === ride.id}
                        onClick={() =>
                          void handleAction(ride.id, 'accept', `Accepted ride #${ride.id}.`)
                        }
                        className="rounded-xl bg-black px-4 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-60"
                      >
                        {busyRideId === ride.id ? 'Accepting...' : 'Accept Ride'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Assigned Rides & History */}
          <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-neutral-950">My Assigned Rides & History</h2>
            {myRides.length === 0 ? (
              <p className="py-6 text-sm text-neutral-500">
                You have not accepted any rides yet.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-neutral-100">
                {sortedMyRides.map((ride) => (
                  <div key={ride.id} className="space-y-2.5 py-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-neutral-500">#{ride.id}</span>
                          <StatusBadge status={ride.status} />
                          <span className="text-xs text-neutral-400">
                            {formatDateTime(ride.created_at)}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-neutral-900">
                          {ride.pickup_name} <span className="text-neutral-400">→</span>{' '}
                          {ride.destination_name}
                        </p>
                        <p className="text-xs text-neutral-500">
                          Passenger: {ride.passenger_name || 'Passenger'} · {ride.road_distance_km} km
                        </p>
                      </div>
                      <span className="text-sm font-bold text-neutral-950">
                        {formatCurrency(ride.fare)}
                      </span>
                    </div>

                    {ride.status === 'ACCEPTED' && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={busyRideId === ride.id}
                          onClick={() =>
                            void handleAction(ride.id, 'start', `Ride #${ride.id} started.`)
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                        >
                          <Play className="h-3.5 w-3.5" />
                          {busyRideId === ride.id ? 'Starting...' : 'Start Ride'}
                        </button>
                      </div>
                    )}

                    {ride.status === 'STARTED' && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={busyRideId === ride.id}
                          onClick={() =>
                            void handleAction(ride.id, 'complete', `Ride #${ride.id} completed.`)
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-black px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-60"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {busyRideId === ride.id ? 'Completing...' : 'Complete Ride'}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Map of Pickup Locations & Active Ride */}
        <div className="h-[420px] lg:col-span-6 lg:h-[640px]">
          <RideMap mode="driver" availableRides={availableRides} activeRide={activeRide} />
        </div>
      </div>
    </div>
  )
}
