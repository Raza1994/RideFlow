import { useEffect, useMemo, useState } from 'react'
import L from 'leaflet'
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet'
import type { GeoJsonLineString, Ride, VehicleType } from '../types'
import { formatCurrency } from '../utils/formatters'

const DELHI_CENTER: [number, number] = [28.6139, 77.209]

function createPinIcon(variant: 'pickup' | 'destination'): L.DivIcon {
  const isPickup = variant === 'pickup'
  const outer = isPickup ? '#10b981' : '#111827'
  const shape = isPickup
    ? `<circle cx="16" cy="16" r="10" fill="${outer}" stroke="#ffffff" stroke-width="3"/>`
    : `<rect x="7" y="7" width="18" height="18" rx="4" fill="${outer}" stroke="#ffffff" stroke-width="3"/>`

  return L.divIcon({
    className: 'rideflow-marker-icon',
    html: `<svg width="32" height="32" viewBox="0 0 32 32" style="filter: drop-shadow(0 2px 6px rgba(0,0,0,0.35));">${shape}</svg>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -14],
  })
}

function createVehicleIcon(vehicleType: VehicleType, isSelected = false): L.DivIcon {
  const bg = isSelected ? '#059669' : '#111827'
  const border = isSelected ? '#d1fae5' : '#ffffff'

  let glyph = ''
  if (vehicleType === 'BIKE') {
    // Recognisable motorcycle / scooter silhouette
    glyph = `
      <circle cx="11" cy="21" r="3.2" fill="none" stroke="#ffffff" stroke-width="1.8"/>
      <circle cx="23" cy="21" r="3.2" fill="none" stroke="#ffffff" stroke-width="1.8"/>
      <path d="M11 21 L15.5 14 H20 L23 21 M14.5 14 L13 11.5 H10.5 M19 14 L21 12" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    `
  } else if (vehicleType === 'AUTO') {
    // Recognisable three-wheeler auto-rickshaw silhouette
    glyph = `
      <path d="M9 19 V13.5 C9 11.5 10.5 10 13 10 H21 L24 14.5 V19 H9 Z" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M15 10 V19" stroke="#ffffff" stroke-width="1.5"/>
      <circle cx="12" cy="21.5" r="2.3" fill="#ffffff"/>
      <circle cx="22" cy="21.5" r="2.3" fill="#ffffff"/>
    `
  } else {
    // Recognisable sedan car silhouette
    glyph = `
      <path d="M8.5 18.5 L10.5 13 C11 11.8 12 11 13.5 11 H20.5 C22 11 23 11.8 23.5 13 L25.5 18.5 V20.5 H8.5 V18.5 Z" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round"/>
      <circle cx="12.5" cy="21.2" r="2.2" fill="#ffffff"/>
      <circle cx="21.5" cy="21.2" r="2.2" fill="#ffffff"/>
      <path d="M12 14.5 H22" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round"/>
    `
  }

  return L.divIcon({
    className: 'rideflow-marker-icon',
    html: `
      <div style="
        width: 38px;
        height: 38px;
        border-radius: 9999px;
        background: ${bg};
        border: 2.5px solid ${border};
        box-shadow: 0 4px 10px rgba(0,0,0,0.28);
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        <svg width="34" height="34" viewBox="0 0 34 34">${glyph}</svg>
      </div>
    `,
    iconSize: [38, 38],
    iconAnchor: [19, 19],
    popupAnchor: [0, -18],
  })
}

interface ViewportControllerProps {
  points: [number, number][]
}

function ViewportController({ points }: ViewportControllerProps) {
  const map = useMap()

  useEffect(() => {
    if (points.length === 0) {
      map.setView(DELHI_CENTER, 12)
      return
    }
    if (points.length === 1) {
      map.setView(points[0], 14, { animate: true })
      return
    }
    const bounds = L.latLngBounds(points)
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15, animate: true })
  }, [map, points])

  return null
}

interface PassengerMapProps {
  mode?: 'passenger'
  pickup?: { name: string; lat: number; lng: number } | null
  destination?: { name: string; lat: number; lng: number } | null
  routeGeometry?: GeoJsonLineString | null
  selectedVehicle?: VehicleType
}

interface DriverMapProps {
  mode: 'driver'
  availableRides: Ride[]
  activeRide?: Ride | null
}

type RideMapProps = PassengerMapProps | DriverMapProps

type SimulatedVehicle = {
  id: number
  type: VehicleType
  lat: number
  lng: number
}

export function RideMap(props: RideMapProps) {
  const pickupIcon = useMemo(() => createPinIcon('pickup'), [])
  const destinationIcon = useMemo(() => createPinIcon('destination'), [])
  const passengerPickup = props.mode === 'driver' ? null : props.pickup
  const passengerDestination = props.mode === 'driver' ? null : props.destination
  const routeGeometry = props.mode === 'driver' ? null : props.routeGeometry

  const routePositions: [number, number][] = useMemo(() => {
    if (!routeGeometry?.coordinates?.length) return []
    return routeGeometry.coordinates.map(([lng, lat]) => [lat, lng])
  }, [routeGeometry])

  const fitPoints: [number, number][] = useMemo(() => {
    if (routePositions.length > 0) return routePositions
    const pts: [number, number][] = []
    if (passengerPickup) pts.push([passengerPickup.lat, passengerPickup.lng])
    if (passengerDestination) pts.push([passengerDestination.lat, passengerDestination.lng])
    return pts
  }, [routePositions, passengerPickup, passengerDestination])

  // These nearby vehicles are deliberately simulated for the workshop demo; they are not live GPS locations.
  const fleetSeed = useMemo<SimulatedVehicle[]>(() => {
    const baseLat = passengerPickup?.lat ?? DELHI_CENTER[0]
    const baseLng = passengerPickup?.lng ?? DELHI_CENTER[1]
    const types: VehicleType[] = ['CAR', 'AUTO', 'BIKE']
    return Array.from({ length: 15 }, (_, index) => ({
      id: index + 1,
      type: types[index % types.length],
      lat: baseLat + (Math.random() - 0.5) * 0.026,
      lng: baseLng + (Math.random() - 0.5) * 0.032,
    }))
  }, [passengerPickup?.lat, passengerPickup?.lng])

  const [nearbyVehicles, setNearbyVehicles] = useState<SimulatedVehicle[]>(fleetSeed)

  useEffect(() => {
    setNearbyVehicles(fleetSeed)
    const movement = window.setInterval(() => {
      setNearbyVehicles((current) => current.map((vehicle) => ({
        ...vehicle,
        lat: vehicle.lat + (Math.random() - 0.5) * 0.0007,
        lng: vehicle.lng + (Math.random() - 0.5) * 0.0007,
      })))
    }, 7000)
    return () => window.clearInterval(movement)
  }, [fleetSeed])

  if (props.mode === 'driver') {
    const { availableRides, activeRide } = props
    const points: [number, number][] = []

    if (activeRide) {
      points.push([activeRide.pickup_lat, activeRide.pickup_lng])
      points.push([activeRide.destination_lat, activeRide.destination_lng])
    } else {
      availableRides.forEach((ride) => {
        points.push([ride.pickup_lat, ride.pickup_lng])
      })
    }

    return (
      <div className="relative h-full w-full overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100 shadow-sm">
        <MapContainer
          center={DELHI_CENTER}
          zoom={12}
          className="h-full w-full"
          scrollWheelZoom
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ViewportController points={points} />

          {availableRides.map((ride) => (
            <Marker
              key={`avail-${ride.id}`}
              position={[ride.pickup_lat, ride.pickup_lng]}
              icon={createVehicleIcon(ride.vehicle_type, false)}
            >
              <Popup>
                <div className="min-w-[180px] space-y-1 text-xs">
                  <p className="font-bold text-neutral-900">
                    Request #{ride.id} · {ride.vehicle_type}
                  </p>
                  <p className="text-neutral-700">
                    <span className="font-semibold">Pickup:</span> {ride.pickup_name}
                  </p>
                  <p className="text-neutral-700">
                    <span className="font-semibold">Drop:</span> {ride.destination_name}
                  </p>
                  <p className="font-semibold text-emerald-700">
                    {ride.road_distance_km} km · {formatCurrency(ride.fare)}
                  </p>
                </div>
              </Popup>
            </Marker>
          ))}

          {activeRide && (
            <>
              <Marker position={[activeRide.pickup_lat, activeRide.pickup_lng]} icon={pickupIcon}>
                <Popup>
                  <div className="text-xs">
                    <p className="font-bold">Active Pickup #{activeRide.id}</p>
                    <p>{activeRide.pickup_name}</p>
                  </div>
                </Popup>
              </Marker>
              <Marker
                position={[activeRide.destination_lat, activeRide.destination_lng]}
                icon={destinationIcon}
              >
                <Popup>
                  <div className="text-xs">
                    <p className="font-bold">Destination #{activeRide.id}</p>
                    <p>{activeRide.destination_name}</p>
                  </div>
                </Popup>
              </Marker>
              <Polyline
                positions={[
                  [activeRide.pickup_lat, activeRide.pickup_lng],
                  [activeRide.destination_lat, activeRide.destination_lng],
                ]}
                pathOptions={{ color: '#111827', weight: 4, dashArray: '6 8' }}
              />
            </>
          )}
        </MapContainer>
      </div>
    )
  }

  const { pickup, destination, selectedVehicle = 'CAR' } = props

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100 shadow-sm">
      <div className="pointer-events-none absolute right-3 top-3 z-[500] rounded-lg bg-white/95 px-2.5 py-1.5 text-[10px] font-semibold text-neutral-600 shadow">
        Nearby vehicles · simulated demo positions
      </div>
      <MapContainer center={DELHI_CENTER} zoom={12} className="h-full w-full" scrollWheelZoom>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ViewportController points={fitPoints} />

        {nearbyVehicles.map((vehicle) => (
          <Marker
            key={vehicle.id}
            position={[vehicle.lat, vehicle.lng]}
            icon={createVehicleIcon(vehicle.type, selectedVehicle === vehicle.type)}
          >
            <Popup>
              <div className="text-xs font-semibold text-neutral-900">
                Nearby {vehicle.type === 'BIKE' ? 'Bike' : vehicle.type === 'AUTO' ? 'Auto' : 'Car'} · Simulated
              </div>
            </Popup>
          </Marker>
        ))}

        {pickup && (
          <Marker position={[pickup.lat, pickup.lng]} icon={pickupIcon}>
            <Popup>
              <div className="text-xs">
                <p className="font-bold text-emerald-700">Pickup</p>
                <p className="text-neutral-800">{pickup.name}</p>
              </div>
            </Popup>
          </Marker>
        )}

        {destination && (
          <Marker position={[destination.lat, destination.lng]} icon={destinationIcon}>
            <Popup>
              <div className="text-xs">
                <p className="font-bold text-neutral-900">Destination</p>
                <p className="text-neutral-800">{destination.name}</p>
              </div>
            </Popup>
          </Marker>
        )}

        {routePositions.length > 0 && (
          <Polyline
            positions={routePositions}
            pathOptions={{ color: '#111827', weight: 5, opacity: 0.9 }}
          />
        )}
      </MapContainer>
    </div>
  )
}
