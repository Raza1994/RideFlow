import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  Route as RouteIcon,
  XCircle,
} from 'lucide-react'
import { LocationAutocomplete } from '../components/LocationAutocomplete'
import { RideMap } from '../components/RideMap'
import { StatusBadge } from '../components/StatusBadge'
import { VehicleSelector } from '../components/VehicleSelector'
import { getApiErrorMessage, ridesApi } from '../services/api'
import type { LocationSuggestion, Ride, RoutePreviewResponse, VehicleType } from '../types'
import {
  formatCurrency,
  formatDateTime,
  sortRidesNewestFirst,
} from '../utils/formatters'

export function PassengerDashboard() {
  const [pickup, setPickup] = useState<LocationSuggestion | null>(null)
  const [destination, setDestination] = useState<LocationSuggestion | null>(null)
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleType>('CAR')

  const [routePreview, setRoutePreview] = useState<RoutePreviewResponse | null>(null)
  const [isLoadingRoute, setIsLoadingRoute] = useState(false)
  const [routeError, setRouteError] = useState<string | null>(null)

  const [isBooking, setIsBooking] = useState(false)
  const [bookingSuccess, setBookingSuccess] = useState<string | null>(null)
  const [bookingError, setBookingError] = useState<string | null>(null)

  const [rides, setRides] = useState<Ride[]>([])
  const sortedRides = sortRidesNewestFirst(rides)
  const [isLoadingRides, setIsLoadingRides] = useState(true)
  const [cancellingId, setCancellingId] = useState<number | null>(null)

  const fetchMyRides = useCallback(async () => {
    try {
      const data = await ridesApi.getMyRides()
      setRides(data)
    } catch (err) {
      setBookingError(getApiErrorMessage(err, 'Unable to load your ride history.'))
    } finally {
      setIsLoadingRides(false)
    }
  }, [])

  useEffect(() => {
    void fetchMyRides()
  }, [fetchMyRides])

  const loadRoutePreview = useCallback(async () => {
    if (!pickup || !destination) {
      setRoutePreview(null)
      setRouteError(null)
      return
    }

    setIsLoadingRoute(true)
    setRouteError(null)
    setBookingSuccess(null)
    setBookingError(null)

    try {
      const preview = await ridesApi.routePreview({
        pickup_lat: pickup.lat,
        pickup_lng: pickup.lng,
        destination_lat: destination.lat,
        destination_lng: destination.lng,
      })
      setRoutePreview(preview)
    } catch (err) {
      setRoutePreview(null)
      setRouteError(getApiErrorMessage(err, 'Could not calculate road route. Please retry.'))
    } finally {
      setIsLoadingRoute(false)
    }
  }, [pickup, destination])

  useEffect(() => {
    void loadRoutePreview()
  }, [loadRoutePreview])

  const handleBookRide = async () => {
    if (!pickup || !destination || !routePreview) {
      setBookingError('Please select both pickup and destination locations first.')
      return
    }

    setIsBooking(true)
    setBookingError(null)
    setBookingSuccess(null)

    try {
      const created = await ridesApi.createRide({
        pickup_name: pickup.short_name,
        pickup_lat: pickup.lat,
        pickup_lng: pickup.lng,
        destination_name: destination.short_name,
        destination_lat: destination.lat,
        destination_lng: destination.lng,
        road_distance_km: routePreview.distance_km,
        estimated_duration_min: routePreview.duration_min,
        vehicle_type: selectedVehicle,
      })
      setBookingSuccess(
        `Ride #${created.id} booked (${created.vehicle_type}) · Fare recorded: ${formatCurrency(created.fare)}`
      )
      await fetchMyRides()
    } catch (err) {
      setBookingError(getApiErrorMessage(err, 'Failed to book ride. Please try again.'))
    } finally {
      setIsBooking(false)
    }
  }

  const handleCancelRide = async (rideId: number) => {
    setCancellingId(rideId)
    setBookingError(null)
    setBookingSuccess(null)
    try {
      await ridesApi.cancelRide(rideId)
      setBookingSuccess(`Ride #${rideId} has been cancelled.`)
    } catch (err) {
      setBookingError(getApiErrorMessage(err, 'Could not cancel ride.'))
    } finally {
      setCancellingId(null)
    }
  }

  const selectedFare = routePreview?.fares.find((f) => f.vehicle_type === selectedVehicle)?.fare

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Main Booking + Map Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Booking Panel */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
            <h1 className="text-lg font-bold text-neutral-950">Book a ride</h1>
            <p className="mt-0.5 text-xs text-neutral-500">
              Search Delhi NCR or any supported city for real-time road routing.
            </p>

            <div className="mt-4 space-y-3.5">
              <LocationAutocomplete
                label="Pickup"
                placeholder="Search pickup (e.g. Connaught Place)"
                value={pickup}
                onSelect={setPickup}
                markerColor="green"
              />
              <LocationAutocomplete
                label="Destination"
                placeholder="Search destination (e.g. India Gate)"
                value={destination}
                onSelect={setDestination}
                markerColor="black"
              />
            </div>

            {/* Route Preview Status */}
            {isLoadingRoute && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-3 text-xs font-medium text-neutral-700">
                <Loader2 className="h-4 w-4 animate-spin text-neutral-900" />
                Calculating road route via OSRM...
              </div>
            )}

            {routeError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3.5">
                <div className="flex items-start gap-2 text-xs text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div className="flex-1">
                    <p className="font-semibold">Route unavailable</p>
                    <p className="mt-0.5">{routeError}</p>
                    <button
                      type="button"
                      onClick={() => void loadRoutePreview()}
                      className="mt-2 inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-red-700 shadow-sm ring-1 ring-red-200 hover:bg-red-50"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Retry route
                    </button>
                  </div>
                </div>
              </div>
            )}

            {routePreview && !isLoadingRoute && (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-neutral-950 p-3.5 text-white">
                  <div className="flex items-center gap-2.5">
                    <RouteIcon className="h-4 w-4 text-emerald-400" />
                    <div>
                      <p className="text-[11px] text-neutral-400">Road Distance</p>
                      <p className="text-sm font-bold">{routePreview.distance_km} km</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Clock className="h-4 w-4 text-emerald-400" />
                    <div>
                      <p className="text-[11px] text-neutral-400">Est. Duration</p>
                      <p className="text-sm font-bold">{routePreview.duration_min} min</p>
                    </div>
                  </div>
                </div>

                <VehicleSelector
                  fares={routePreview.fares}
                  selected={selectedVehicle}
                  onSelect={setSelectedVehicle}
                />

                <button
                  type="button"
                  disabled={isBooking}
                  onClick={() => void handleBookRide()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-black px-4 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isBooking ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Booking ride...
                    </>
                  ) : (
                    <>
                      Request {selectedVehicle} ·{' '}
                      {selectedFare !== undefined ? formatCurrency(selectedFare) : ''}
                    </>
                  )}
                </button>
              </div>
            )}

            {bookingSuccess && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{bookingSuccess}</span>
              </div>
            )}

            {bookingError && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs font-medium text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{bookingError}</span>
              </div>
            )}
          </div>
        </div>

        {/* Right Map Panel */}
        <div className="h-[420px] lg:col-span-7 lg:h-[600px]">
          <RideMap
            mode="passenger"
            pickup={
              pickup
                ? { name: pickup.short_name, lat: pickup.lat, lng: pickup.lng }
                : null
            }
            destination={
              destination
                ? { name: destination.short_name, lat: destination.lat, lng: destination.lng }
                : null
            }
            routeGeometry={routePreview?.geometry ?? null}
            selectedVehicle={selectedVehicle}
          />
        </div>
      </div>

      {/* Ride History */}
      <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-neutral-950">Your rides</h2>
            <p className="text-xs text-neutral-500">Current bookings and past trip history</p>
          </div>
          <button
            type="button"
            onClick={() => void fetchMyRides()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>

        {isLoadingRides ? (
          <div className="flex items-center gap-2 py-8 text-sm text-neutral-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading rides...
          </div>
        ) : rides.length === 0 ? (
          <div className="py-8 text-center text-sm text-neutral-500">
            No rides yet. Search pickup and destination above to book your first trip.
          </div>
        ) : (
          <div className="mt-4 divide-y divide-neutral-100">
            {sortedRides.map((ride) => {
              const canCancel = ride.status === 'REQUESTED' || ride.status === 'ACCEPTED'
              return (
                <div
                  key={ride.id}
                  className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-neutral-500">#{ride.id}</span>
                      <StatusBadge status={ride.status} />
                      <span className="rounded-md bg-neutral-100 px-2 py-0.5 text-[11px] font-semibold text-neutral-800">
                        {ride.vehicle_type}
                      </span>
                      <span className="text-xs text-neutral-400">
                        {formatDateTime(ride.created_at)}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-neutral-900">
                      {ride.pickup_name} <span className="text-neutral-400">→</span>{' '}
                      {ride.destination_name}
                    </p>
                    <p className="text-xs text-neutral-500">
                      {ride.road_distance_km} km · {ride.estimated_duration_min} min
                      {ride.driver_name ? ` · Driver: ${ride.driver_name}` : ' · Awaiting driver'}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-base font-bold text-neutral-950">
                      {formatCurrency(ride.fare)}
                    </span>
                    {canCancel && (
                      <button
                        type="button"
                        disabled={cancellingId === ride.id}
                        onClick={() => void handleCancelRide(ride.id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-60"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        {cancellingId === ride.id ? 'Cancelling...' : 'Cancel'}
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
